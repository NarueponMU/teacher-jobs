import { test } from 'node:test';
import assert from 'node:assert/strict';
import { matchJob } from '../src/services/matching.ts';
import { canTransition, isJobOpen, isHeld, isJobPublic, jobMoves, profileCompletion, applicationMissing, validLicense, MAX_SALARY, isSchoolProfileComplete, offerProblem, stepProblem } from '../src/services/rules.ts';
import { jobSchema, registerSchema, profileSchema } from '../src/schemas/index.ts';
import { hashPassword, verifyPassword } from '../src/services/auth.ts';
import { profile, job } from './fixtures.ts';
test('all known criteria produce 100 and weight total stays 100', () => { const match = matchJob(profile, job)!; assert.equal(match.score, 100); assert.equal(match.coverage, 100); assert.deepEqual(match.gaps, []); assert.equal(match.criteria.reduce((s, c) => s + c.weight, 0), 100); });
test('missing subject loses its weight without renormalizing', () => { const match = matchJob({ ...profile, subject_id: '' }, job)!; assert.equal(match.score, 70); assert.equal(match.coverage, 70); });
test('salary not disclosed is unknown rather than an automatic match', () => { const match = matchJob(profile, { ...job, salary_min: null, salary_max: null })!; assert.equal(match.score, 90); assert.equal(match.coverage, 90); });
test('half experience receives proportional points and explains a required gap', () => { const result = matchJob({ ...profile, years: 1 }, job)!; assert.equal(result.score, 93); assert.ok(result.gaps.some(g => g.includes('2 ปี'))); });
test('expired license is an explicit gap', () => { const result = matchJob({ ...profile, license_expires: '2000-01-01' }, job)!; assert.equal(result.score, 80); assert.ok(result.gaps.some(g => g.includes('ใบอนุญาต'))); });
test('optional license does not penalize a new graduate', () => { assert.equal(matchJob({ ...profile, license: 'NONE', years: 0 }, { ...job, requires_license: 0, min_years: 0 })!.score, 100); });
test('no profile means no invented score', () => assert.equal(matchJob(null, job), null));
test('match is always bounded from 0 to 100', () => {
    for (let years = 0; years < 60; years++) {
        const result = matchJob({ ...profile, years }, job)!;
        assert.ok(result.score >= 0 && result.score <= 100);
    }
});
test('the parts of a score add up to it, however they are rounded', () => {
    const skills = Array.from({ length: 7 }, (_, index) => `skill ${index}`);
    for (let asked = 0; asked <= 10; asked++)
        for (let years = 0; years <= asked; years++)
            for (let named = 0; named <= skills.length; named++)
                for (let known = 0; known <= named; known++) {
                    const match = matchJob({ ...profile, years, skills: JSON.stringify(skills.slice(0, known)) }, { ...job, min_years: asked, skills: JSON.stringify(skills.slice(0, named)) })!;
                    assert.equal(match.criteria.reduce((sum, c) => sum + c.points, 0), match.score, `${years} of ${asked} years, ${known} of ${named} skills`);
                }
    // 7.5 and 2.5 are shown as 8 and 3, and count as that.
    const halves = matchJob({ ...profile, years: 1, skills: '["a"]' }, { ...job, min_years: 2, skills: '["a","b"]' })!;
    assert.deepEqual([halves.criteria.filter(c => c.points < c.weight).map(c => c.points), halves.score], [[8, 3], 91]);
});
test('sensitive personal attributes do not affect ranking', () => { assert.equal(matchJob({ ...profile, ...{ gender: 'X', age: 90, religion: 'Y' } }, job)!.score, matchJob(profile, job)!.score); });
test('skills are compared case insensitively', () => assert.equal(matchJob({ ...profile, skills: '["google classroom"]' }, job)!.score, 100));
test('teacher cannot hire or review themselves', () => { assert.equal(canTransition('SUBMITTED', 'HIRED', 'TEACHER'), false); assert.equal(canTransition('SUBMITTED', 'UNDER_REVIEW', 'TEACHER'), false); });
test('school cannot skip the recruitment pipeline', () => { assert.equal(canTransition('SUBMITTED', 'HIRED', 'SCHOOL'), false); assert.equal(canTransition('OFFERED', 'HIRED', 'SCHOOL'), true); });
test('withdrawal and offer decline are role specific and terminal', () => { assert.equal(canTransition('SHORTLISTED', 'WITHDRAWN', 'TEACHER'), true); assert.equal(canTransition('OFFERED', 'OFFER_DECLINED', 'TEACHER'), true); assert.equal(canTransition('HIRED', 'WITHDRAWN', 'TEACHER'), false); assert.equal(canTransition('WITHDRAWN', 'SUBMITTED', 'SCHOOL'), false); });
test('only an offer can be taken up by the teacher', () => {
    assert.equal(canTransition('OFFERED', 'HIRED', 'TEACHER'), true);
    for (const status of ['UNDER_REVIEW', 'SHORTLISTED', 'INTERVIEW_COMPLETED', 'REJECTED', 'WITHDRAWN', 'OFFER_DECLINED', 'HIRED'] as const)
        assert.equal(canTransition(status, 'HIRED', 'TEACHER'), false, status);
});
test('an offer cannot be taken up once the places are filled or the school is suspended', () => {
    assert.equal(offerProblem({ vacancies: 2, school_active: 1 }, 1), undefined);
    assert.match(offerProblem({ vacancies: 2, school_active: 1 }, 2)!, /ครบจำนวน/);
    assert.match(offerProblem({ vacancies: 2, school_active: 0 }, 0)!, /ระงับ/);
});
test('a school can always turn an applicant down, and otherwise waits for their account and for a place', () => {
    const steps = ['UNDER_REVIEW', 'SHORTLISTED', 'INTERVIEW_SCHEDULED', 'INTERVIEW_COMPLETED', 'OFFERED', 'HIRED', 'REJECTED'] as const;
    const refused = (teacher_active: number, hired: number) => steps.filter(step => stepProblem(step, { teacher_active }, { vacancies: 1, school_active: 1 }, hired));
    assert.deepEqual(refused(1, 0), []);
    assert.deepEqual(refused(1, 1), ['OFFERED', 'HIRED']);
    assert.deepEqual(refused(0, 0), steps.filter(step => step !== 'REJECTED'));
});
test('deadline equality is closed, future opening is closed', () => { assert.equal(isJobOpen({ ...job, closes_at: '2026-12-20T00:00:00.000Z' }, 1, 'VERIFIED', new Date('2026-12-20T00:00:00.000Z')), false); assert.equal(isJobOpen({ ...job, opens_at: '2099-01-01T00:00:00.000Z' }), false); });
test('a post is public once it was published by a school that is verified and not suspended', () => {
    assert.equal(isJobPublic(job), true);
    // What was public keeps its page after it closes.
    const closed = { ...job, status: 'CLOSED' };
    assert.equal(isJobPublic(closed), true);
    for (const hidden of [{ published_at: null }, { school_active: 0 }, { verification: 'NEEDS_INFO' }, { verification: 'PENDING' }, { admin_hold: 'เงินเดือนไม่ตรง' }])
        assert.equal(isJobPublic({ ...job, ...hidden }), false, JSON.stringify(hidden));
});
test('a school publishes the post it paused again, but not one that an administrator took off the site', () => {
    const paused = { ...job, status: 'PAUSED' }, held = { ...paused, admin_hold: 'เงินเดือนไม่ตรง' };
    assert.deepEqual([isHeld(paused), jobMoves(paused)], [false, ['PUBLISHED', 'CLOSED']]);
    assert.deepEqual([isHeld(held), jobMoves(held)], [true, ['CLOSED']]);
    // Closing it is the end of the matter, not a way back.
    const closed = { ...held, status: 'CLOSED' };
    assert.deepEqual([isHeld(closed), jobMoves(closed)], [false, ['ARCHIVED']]);
});
test('paused, suspended and unverified schools cannot receive applications', () => { assert.equal(isJobOpen({ ...job, status: 'PAUSED' }), false); assert.equal(isJobOpen(job, 0), false); assert.equal(isJobOpen(job, 1, 'PENDING'), false); });
test('completion and minimum application requirements are distinct', () => { assert.equal(profileCompletion(null), 0); assert.equal(profileCompletion(profile), 100); assert.deepEqual(applicationMissing(profile), []); assert.ok(applicationMissing({ ...profile, phone: '' }).includes('เบอร์โทรศัพท์')); });
test('license is valid through the end of its Bangkok calendar day', () => { assert.equal(validLicense({ ...profile, license_expires: '2026-12-20' }, new Date('2026-12-20T16:59:59Z')), true); assert.equal(validLicense({ ...profile, license_expires: '2026-12-20' }, new Date('2026-12-20T17:00:00Z')), false); });
const jobInput = { ...job, requires_license: true, skills: ['Google Classroom'], fields: [] };
test('salary and date validation reject reversed ranges', () => { assert.equal(jobSchema.safeParse({ ...jobInput, salary_min: 40000, salary_max: 20000 }).success, false); assert.equal(jobSchema.safeParse({ ...jobInput, closes_at: job.opens_at }).success, false); });
test('a post says what it pays within the same limits as its form, or leaves it open', () => {
    const says = (salary_min: number | null, salary_max: number | null) => jobSchema.safeParse({ ...jobInput, salary_min, salary_max }).error?.issues.map(i => i.message).join() ?? 'ok';
    for (const [min, max] of [[1, 1], [20000, 30000], [20000, MAX_SALARY], [MAX_SALARY, MAX_SALARY], [null, null]] as const)
        assert.equal(says(min, max), 'ok', `${min} to ${max}`);
    for (const [min, max] of [[0, 0], [0, 20000], [-1, 20000], [20000, MAX_SALARY + 1], [MAX_SALARY + 1, MAX_SALARY + 1], [20000, 3000000000]] as const)
        assert.match(says(min, max), /1 ถึง 500,000 บาท.*ตามตกลง.*เว้นว่างทั้งสองช่อง/, `${min} to ${max}`);
    for (const [min, max] of [[20000, null], [null, 20000], [30000, 20000]] as const)
        assert.match(says(min, max), /ช่วงเงินเดือนไม่ถูกต้อง/, `${min} to ${max}`);
});
test('duplicate field ids and empty dropdowns fail validation', () => { const field = { id: 'q', label: 'Question', type: 'text', required: true }; assert.equal(jobSchema.safeParse({ ...jobInput, fields: [field, field] }).success, false); assert.equal(jobSchema.safeParse({ ...jobInput, fields: [{ ...field, type: 'select', options: [] }] }).success, false); });
test('register cannot escalate to ADMIN or omit consent', () => { const input = { name: 'Example', email: 'a@example.test', password: 'VeryLongPassword123', role: 'ADMIN', consent: true }; assert.equal(registerSchema.safeParse(input).success, false); assert.equal(registerSchema.safeParse({ ...input, role: 'TEACHER', consent: false }).success, false); });
test('school sign-up carries a valid school identity, and teachers cannot attach one', () => {
    const account = { name: 'Example', email: 'a@example.test', password: 'VeryLongPassword123', consent: true };
    const school = { name: 'โรงเรียนตัวอย่าง', province: 'นครปฐม', school_type: 'โรงเรียนเอกชน' };
    const parsed = registerSchema.parse({ ...account, role: 'SCHOOL', school });
    assert.deepEqual(parsed.role === 'SCHOOL' && parsed.school, school);
    assert.equal(registerSchema.safeParse({ ...account, role: 'SCHOOL', school: { ...school, province: 'Atlantis' } }).success, false);
    assert.equal(registerSchema.safeParse({ ...account, role: 'SCHOOL', school: { ...school, name: 'ab' } }).success, false);
    assert.equal('school' in registerSchema.parse({ ...account, role: 'TEACHER', school }), false);
});
test('a school profile needs a district and a description before verification', () => {
    assert.equal(isSchoolProfileComplete({ district: '', about: 'โรงเรียนสมมติสำหรับการทดสอบระบบรับสมัคร' }), false);
    assert.equal(isSchoolProfileComplete({ district: 'บางนา', about: 'สั้นเกินไป' }), false);
    assert.equal(isSchoolProfileComplete({ district: 'บางนา', about: 'โรงเรียนสมมติสำหรับการทดสอบระบบรับสมัคร' }), true);
});
test('portfolio URLs exclude javascript and data protocols', () => { assert.equal(profileSchema.safeParse({ ...profile, skills: [], preferred_provinces: [], discoverable: true, open_to_work: true, portfolio_url: 'javascript:alert(1)' }).success, false); });
test('password verification uses salted hashes and rejects incorrect passwords', async () => { const a = await hashPassword('VeryLongPassword123'), b = await hashPassword('VeryLongPassword123'); assert.notEqual(a, b); assert.equal(await verifyPassword('VeryLongPassword123', a), true); assert.equal(await verifyPassword('wrong', a), false); });
test('higher degree requirements are explained separately from the score', () => { const result = matchJob(profile, { ...job, min_degree: 'ปริญญาโท' })!; assert.ok(result.gaps.some(g => g.includes('ปริญญาโท'))); assert.equal(result.score, 80); });
