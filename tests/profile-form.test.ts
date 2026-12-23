import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applicationNeeds, profileCompletion, profileSections } from '../src/services/rules.ts';
import { commonSkills, tidied, firstOpenPart, partOfField, profileErrors, profileParts, profilePayload, profileValues, withTag } from '../src/lib/profile-form.ts';
import { profileSchema } from '../src/schemas/index.ts';
import { courtesyName } from '../src/lib/format.ts';
import { flightAt } from '../src/lib/flight.ts';
import { profile, job } from './fixtures.ts';
import type { Profile } from '../src/lib/types.ts';

/** What a teacher has right after signing up. */
const blank: Profile = { ...profile, phone: '', headline: '', summary: '', province: '', subject_id: '', level: '', years: 0, license: 'NONE', license_expires: null, university: '', degree: '', major: '', experience: '', skills: '[]', preferred_provinces: '[]', expected_salary: null, portfolio_url: '', discoverable: 0, resume_id: null };
const errorsWith = (change: Partial<ReturnType<typeof profileValues>>) => profileErrors({ ...profileValues(profile), ...change });

test('the parts of a profile add up to its completeness', () => {
    for (const example of [blank, profile, { ...blank, phone: '0800000000' }, { ...profile, skills: '[]', resume_id: null, portfolio_url: '' }]) {
        const sections = profileSections(example);
        const filled = sections.reduce((sum, s) => sum + s.filled, 0), total = sections.reduce((sum, s) => sum + s.total, 0);
        assert.equal(Math.round(filled / total * 100), profileCompletion(example));
    }
    assert.deepEqual(profileSections(blank).map(s => s.filled), [0, 0, 0, 0, 0]);
    assert.ok(profileSections(profile).every(s => s.filled === s.total));
    assert.deepEqual(profileSections(null).map(s => s.id), profileParts.map(p => p.id));
});
test('the form opens at the first part with something left to fill', () => {
    assert.equal(firstOpenPart(blank), 'contact');
    assert.equal(firstOpenPart({ ...profile, degree: '' }), 'education');
    assert.equal(firstOpenPart(profile), 'contact');
});
test('a saved profile survives the trip through the form unchanged', () => {
    const payload = profilePayload(profileValues(profile));
    const parsed = profileSchema.parse(payload);
    assert.equal(parsed.phone, profile.phone);
    assert.deepEqual(parsed.skills, ['Google Classroom']);
    assert.deepEqual(parsed.preferred_provinces, ['กรุงเทพมหานคร']);
    assert.equal(parsed.expected_salary, 25000);
    assert.equal(parsed.license_expires, '2099-12-31');
    assert.equal(parsed.discoverable, true);
});
test('a new teacher is told every required field, each in its own part', () => {
    const errors = profileErrors(profileValues(blank));
    assert.deepEqual(Object.keys(errors).sort(), ['degree', 'level', 'phone', 'province', 'subject_id', 'university']);
    assert.deepEqual([...new Set(Object.keys(errors).map(key => partOfField(key as keyof typeof errors)))], ['contact', 'teaching', 'education']);
});
test('whatever the form accepts, the server accepts', () => {
    const tries = { phone: ['0812345678', '+66 81-234-5678', '081', 'โทรมาเลย', '', '0'.repeat(21)], province: ['กรุงเทพมหานคร', 'กทม', ''], level: ['ปฐมวัย', 'อื่น', ''], years: ['0', '60', '61', '-1', '2.5', '', 'สอง'], expected_salary: ['', '0', '500000', '500001', '25,000', '-1', '1.5'], portfolio_url: ['', 'https://example.test/a', 'http://example.test', 'example.test', 'javascript:alert(1)', 'https://'] };
    for (const [field, values] of Object.entries(tries))
        for (const value of values) {
            const changed = { ...profileValues(profile), [field]: value };
            const complaint = profileErrors(changed)[field as keyof typeof tries];
            assert.equal(!complaint, profileSchema.safeParse(profilePayload(changed)).success, `${field}: “${value}”`);
        }
});
test('a message says what to do, and an empty field is not called wrong', () => {
    assert.match(errorsWith({ phone: '' }).phone!, /^กรอกเบอร์โทรศัพท์/);
    assert.match(errorsWith({ phone: '081' }).phone!, /อย่างน้อย 9/);
    assert.match(errorsWith({ portfolio_url: 'example.test' }).portfolio_url!, /https:\/\//);
});
test('spaces around an answer do not count, and spaces alone are no answer', () => {
    assert.ok(errorsWith({ university: '   ' }).university);
    assert.equal(profilePayload({ ...profileValues(profile), phone: ' 0812345678 ' }).phone, '0812345678');
});
test('an expiry date goes with a licence, not without one', () => {
    const values = profileValues(profile);
    assert.equal(profilePayload({ ...values, license: 'EXPIRED' }).license_expires, '2099-12-31');
    assert.equal(profilePayload({ ...values, license: 'NONE' }).license_expires, null);
    assert.equal(profilePayload({ ...values, license_expires: '' }).license_expires, null);
});
test('skills are added one at a time or as a pasted list, without repeats', () => {
    assert.deepEqual(withTag(['Phonics'], ' Coding '), ['Phonics', 'Coding']);
    assert.deepEqual(withTag(['Phonics'], 'phonics, Coding,,Coding'), ['Phonics', 'Coding']);
    assert.deepEqual(withTag(['Phonics'], '  '), ['Phonics']);
    assert.equal(withTag([], Array.from({ length: 40 }, (_, i) => `ทักษะ ${i}`).join(',')).length, 30);
});
test('what is missing before applying points at the part that has it', () => {
    assert.deepEqual(applicationNeeds(profile, job), []);
    assert.deepEqual(applicationNeeds(blank, { ...job, requires_license: 0 }).map(n => n.part), ['contact', 'teaching', 'teaching', 'education']);
    const [degree] = applicationNeeds(profile, { ...job, min_degree: 'ปริญญาโท' });
    assert.equal(degree.part, 'education');
    assert.match(degree.text, /ปริญญาโท/);
    assert.match(applicationNeeds({ ...profile, license_expires: '2000-01-01' }, job)[0].text, /ใบอนุญาต/);
    assert.equal(applicationNeeds(null, job)[0].part, 'contact');
});
test('a greeting puts a space only before a name in another script', () => {
    assert.equal(courtesyName('ณัฐธิดา ใจการสอน'), 'คุณณัฐธิดา');
    assert.equal(courtesyName('Peter Parker'), 'คุณ Peter');
    assert.equal(courtesyName('  Ann  '), 'คุณ Ann');
});
test('the letter flies from the teacher to the school without a jump', () => {
    const start = flightAt(0), end = flightAt(1);
    assert.ok(end.x > start.x);
    for (let i = 1; i <= 200; i++) {
        const a = flightAt((i - 1) / 200), b = flightAt(i / 200);
        assert.ok(Math.hypot(b.x - a.x, b.y - a.y) < 12, `step ${i}`);
        assert.ok(Math.abs(b.angle - a.angle) < 25, `turn ${i}`);
    }
});
test('suggested skills are the ones open jobs ask for most', () => {
    const asking = (skills: string[]) => ({ skills: JSON.stringify(skills) });
    assert.deepEqual(commonSkills([asking(['Phonics', 'Coding']), asking(['coding']), asking(['Canva', 'Coding']), asking(['Phonics'])], 2), ['Coding', 'Phonics']);
    assert.deepEqual(commonSkills([], 5), []);
});

test('what was saved is what the form holds afterwards, so it does not ask to save again', () => {
    const typed = { ...profileValues(null), phone: ' 081 234 5678 ', university: 'จุฬา ', years: '05', expected_salary: ' 25000', license: 'NONE', license_expires: '2030-01-01', skills: ['Phonics'] };
    const kept = tidied(typed);
    assert.equal(kept.phone, '081 234 5678');
    assert.equal(kept.years, '5');
    assert.equal(kept.expected_salary, '25000');
    assert.equal(kept.license_expires, '');
    // The same as reading it back from the server.
    assert.deepEqual(kept, profileValues({ ...profilePayload(typed), skills: '["Phonics"]', preferred_provinces: '[]', open_to_work: 1, discoverable: 0 } as unknown as Profile));
});
