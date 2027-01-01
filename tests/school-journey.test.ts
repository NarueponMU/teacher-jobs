import { test } from 'node:test';
import assert from 'node:assert/strict';
import { schoolJourney } from '../src/services/school-journey.ts';
import type { SchoolFacts } from '../src/services/school-journey.ts';
import type { ApplicationStatus, ApplicationView, JobView, School } from '../src/lib/types.ts';
import { job } from './fixtures.ts';

const at = new Date('2026-12-23T03:00:00.000Z');
const school: School = {
    id: 's', name: 'โรงเรียนทดสอบ', slug: 's', province: 'นครปฐม', district: '', school_type: 'โรงเรียนเอกชน', about: '', benefits: '', website: '',
    verification: 'DRAFT', verification_note: '', active: 1, suspended_for: '', initials: 'TM', color: 'green', created_at: '2026-12-01T00:00:00.000Z',
};
const described = { ...school, district: 'พุทธมณฑล', about: 'โรงเรียนสมมติสำหรับทดสอบเส้นทางของโรงเรียน' };
const post = (status: string, more: Partial<JobView> = {}): JobView => ({
    ...job, id: `j-${status}`, status, title: 'ครูคณิตศาสตร์', opens_at: '2026-12-01T00:00:00.000Z', closes_at: '2027-01-15T00:00:00.000Z', ...more,
});
const applicant = (status: ApplicationStatus, more: Partial<ApplicationView> = {}): ApplicationView => ({
    id: `a-${status}`, job_id: 'j-PUBLISHED', teacher_id: 't', school_id: 's', status, snapshot: '{}', answers: '{}', form_version_id: null,
    created_at: '2026-12-20T00:00:00.000Z', updated_at: '2026-12-21T00:00:00.000Z', job_title: 'ครูคณิตศาสตร์', school_name: 'โรงเรียนทดสอบ',
    teacher_name: 'มานี ใจดี', teacher_email: 't@example.test', teacher_active: 1, province: 'นครปฐม', subject_id: 'math', ...more,
});
const meeting = (status: string, starts_at = '2026-12-25T03:00:00.000Z', application_id = 'a-INTERVIEW_SCHEDULED') => ({
    id: `i-${status}-${starts_at}`, application_id, starts_at, mode: 'ONLINE', location: '', details: '', status, created_at: '2026-12-20T00:00:00.000Z',
    job_title: 'ครูคณิตศาสตร์', school_name: 'โรงเรียนทดสอบ', teacher_name: 'มานี ใจดี',
});
const start: SchoolFacts = { school, canManage: true, jobs: [], applications: [], interviews: [] };
const verified: SchoolFacts = { ...start, school: { ...described, verification: 'VERIFIED' } };
const hiring: SchoolFacts = { ...verified, jobs: [post('PUBLISHED')] };
const journey = (facts: SchoolFacts) => schoolJourney(facts, at);
const states = (facts: SchoolFacts) => journey(facts).stops.map(stop => stop.state).join(' ');
const notes = (facts: SchoolFacts) => journey(facts).stops.map(stop => stop.note);
const next = (facts: SchoolFacts) => { const { label, href } = journey(facts).next; return [label, href]; };

test('a new school starts with its own details, and no number is a bare zero', () => {
    assert.equal(states(start), 'here ahead ahead ahead ahead');
    assert.deepEqual(notes(start), ['ขาด 2 อย่าง', 'ยังไม่ส่งเอกสาร', 'ยังไม่มีประกาศ', 'ยังไม่มีผู้สมัคร', 'ยังไม่มีการจ้าง']);
    assert.deepEqual(next(start), ['เติมข้อมูลโรงเรียน', '/school/profile']);
    assert.match(journey(start).next.text, /อำเภอ.*คำแนะนำโรงเรียน/);
    assert.equal(journey(start).started, false);
});
test('each step of the verification names the one after it', () => {
    const facts = (verification: School['verification'], more: Partial<SchoolFacts> = {}): SchoolFacts => ({ ...start, school: { ...described, verification }, ...more });
    assert.equal(states(facts('DRAFT')), 'done here ahead ahead ahead');
    assert.deepEqual(next(facts('DRAFT')), ['ส่งเอกสารยืนยัน', '/school/verification']);
    assert.deepEqual(next(facts('PENDING')), ['เตรียมประกาศงาน', '/school/jobs/new']);
    assert.deepEqual(next(facts('PENDING', { jobs: [post('DRAFT')] })), ['ดูฉบับร่าง', '/school/jobs']);
    assert.equal(notes(facts('PENDING', { jobs: [post('DRAFT')] }))[2], 'ฉบับร่าง 1 ฉบับ');
    const asked = { ...facts('NEEDS_INFO'), school: { ...described, verification: 'NEEDS_INFO' as const, verification_note: 'ขอหนังสือมอบหมายเพิ่ม' } };
    assert.deepEqual(next(asked), ['ส่งข้อมูลเพิ่มเติม', '/school/verification']);
    assert.equal(journey(asked).next.text, 'ขอหนังสือมอบหมายเพิ่ม');
});
test('a verified school goes from a draft to an open post, and then looks for teachers itself', () => {
    assert.equal(states(verified), 'done done here ahead ahead');
    assert.deepEqual(next(verified), ['สร้างประกาศงาน', '/school/jobs/new']);
    assert.deepEqual(next({ ...verified, jobs: [post('DRAFT')] }), ['ไปเผยแพร่ประกาศ', '/school/jobs']);
    // A draft written while waiting can run out before anyone may publish it.
    assert.deepEqual(next({ ...verified, jobs: [post('DRAFT', { closes_at: '2026-12-20T00:00:00.000Z' })] }), ['แก้วันปิดรับสมัคร', '/school/jobs/j-DRAFT/edit']);
    assert.deepEqual(next(hiring), ['หาครูที่ตรงกับตำแหน่ง', '/school/candidates?job=j-PUBLISHED']);
    assert.equal(notes(hiring)[2], 'เปิดรับ 1 ตำแหน่ง');
    assert.equal(journey(hiring).started, true);
    // A post past its last day is not open, whatever its status says.
    assert.deepEqual(next({ ...verified, jobs: [post('PUBLISHED', { closes_at: '2026-12-20T00:00:00.000Z' })] }), ['ดูประกาศงาน', '/school/jobs']);
});
test('the applicant who has waited for the school the longest way in comes first', () => {
    const one = (status: ApplicationStatus, interviews: SchoolFacts['interviews'] = []) => ({ ...hiring, applications: [applicant(status)], interviews });
    assert.deepEqual(next(one('SUBMITTED')), ['ดูผู้สมัครใหม่', '/school/applicants/a-SUBMITTED']);
    assert.deepEqual(next(one('UNDER_REVIEW')), ['คัดเลือกต่อ', '/school/applicants/a-UNDER_REVIEW']);
    assert.deepEqual(next(one('SHORTLISTED')), ['นัดสัมภาษณ์', '/school/applicants/a-SHORTLISTED']);
    assert.deepEqual(next(one('INTERVIEW_COMPLETED')), ['ตัดสินใจเสนอจ้าง', '/school/applicants/a-INTERVIEW_COMPLETED']);
    assert.equal(states(one('SUBMITTED')), 'done done done here ahead');
    // Several at the same step open the list with only those in it.
    const two = { ...hiring, applications: [applicant('SUBMITTED'), applicant('SUBMITTED', { id: 'b' })] };
    assert.deepEqual(next(two), ['ดูผู้สมัครใหม่', '/school/applicants?status=SUBMITTED']);
    assert.equal(journey(two).next.title, 'มีใบสมัครใหม่ 2 ใบ');
    assert.equal(notes(two)[3], 'ใบสมัครใหม่ 2 ใบ');
    assert.deepEqual(next({ ...hiring, applications: [applicant('SUBMITTED'), applicant('INTERVIEW_COMPLETED')] }), ['ตัดสินใจเสนอจ้าง', '/school/applicants/a-INTERVIEW_COMPLETED']);
});
test('an interview asks for a new time, for its outcome, or for nothing yet', () => {
    const facts = (...interviews: ReturnType<typeof meeting>[]) => ({ ...hiring, applications: [applicant('INTERVIEW_SCHEDULED')], interviews });
    const page = '/school/applicants/a-INTERVIEW_SCHEDULED';
    assert.deepEqual(next(facts(meeting('RESCHEDULE_REQUESTED'))), ['เลือกเวลาใหม่', page]);
    assert.deepEqual(next(facts(meeting('DECLINED'))), ['นัดสัมภาษณ์อีกครั้ง', page]);
    assert.deepEqual(next(facts(meeting('ACCEPTED', '2026-12-22T03:00:00.000Z'))), ['บันทึกผลสัมภาษณ์', page]);
    assert.deepEqual(next(facts(meeting('ACCEPTED'))), ['ดูนัดสัมภาษณ์', page]);
    assert.match(journey(facts(meeting('ACCEPTED'))).next.title, /อีก 2 วัน/);
    // A time that was replaced does not count beside the one that took its place.
    assert.deepEqual(next(facts(meeting('ACCEPTED'), meeting('CANCELLED', '2026-12-22T03:00:00.000Z'))), ['ดูนัดสัมภาษณ์', page]);
    assert.equal(journey(facts(meeting('ACCEPTED'), meeting('DECLINED'))).upcoming.length, 1);
});
test('an offer waits at the last stop, and a hire ends there', () => {
    const offered = { ...hiring, applications: [applicant('OFFERED')] };
    assert.equal(states(offered), 'done done done done here');
    assert.deepEqual(next(offered), ['เปิดใบสมัคร', '/school/applicants/a-OFFERED']);
    assert.match(schoolJourney(offered, at).next.text, /คุณครูตอบรับ/);
    assert.equal(journey(offered).arrived, false);
    const filled = { ...verified, jobs: [post('CLOSED')], applications: [applicant('HIRED')] };
    assert.equal(states(filled), 'done done done done done');
    assert.equal(journey(filled).arrived, true);
    assert.equal(notes(filled)[4], 'จ้างแล้ว 1 คน');
    assert.deepEqual(next(filled), ['ลงประกาศตำแหน่งต่อไป', '/school/jobs/new']);
    // With another post open, the school is on its way again.
    assert.equal(states({ ...filled, jobs: [post('CLOSED'), post('PUBLISHED')] }), 'done done here ahead ahead');
    // Rejected and withdrawn applications hold nobody at the applicants.
    assert.equal(states({ ...hiring, applications: [applicant('REJECTED'), applicant('WITHDRAWN')] }), 'done done here ahead ahead');
});
test('a school that must be verified again is told so before anything else', () => {
    const again = { ...hiring, school: { ...described, verification: 'NEEDS_INFO' as const }, applications: [applicant('SUBMITTED')] };
    assert.equal(journey(again).here, 1);
    assert.equal(journey(again).next.href, '/school/verification');
    assert.equal(journey(again).stops[1].state, 'here');
    // Its posts are hidden from teachers until then.
    assert.equal(journey(again).open.length, 0);
    // While that is being checked, the applicants go on.
    const checking = { ...again, school: { ...described, verification: 'PENDING' as const } };
    assert.equal(journey(checking).next.label, 'ดูผู้สมัครใหม่');
    assert.equal(journey(checking).stops[1].state, 'ahead');
});
test('a recruiter is never sent to do what only the owner may', () => {
    const owners = [start, { ...start, school: described }, { ...start, school: { ...described, verification: 'PENDING' as const } }, verified, { ...verified, jobs: [post('DRAFT')] }, { ...verified, jobs: [post('CLOSED')], applications: [applicant('HIRED')] }];
    for (const facts of owners) {
        const { label, href } = journey({ ...facts, canManage: false }).next;
        assert.ok(['/school/verification', '/school/jobs', '/school/applicants/a-HIRED'].includes(href), `${label} ${href}`);
        assert.doesNotMatch(label, /เติม|ส่ง|สร้าง|เผยแพร่|ลงประกาศ/);
    }
    assert.equal(journey({ ...hiring, canManage: false, applications: [applicant('SUBMITTED')] }).next.label, 'ดูผู้สมัครใหม่');
});
test('a school whose post the team took off the site is told so, not to open it again', () => {
    const held = post('PAUSED', { title: 'ครูที่ถูกพัก', admin_hold: 'เงินเดือนไม่ตรงกับที่แจ้ง' });
    const { title, text, href } = journey({ ...verified, jobs: [held] }).next;
    assert.deepEqual([title, text, href], ['ทีมงานพักประกาศของคุณไว้', 'ครูที่ถูกพัก: เงินเดือนไม่ตรงกับที่แจ้ง', '/school/jobs']);
    // One that the school paused itself is its own to open.
    assert.match(journey({ ...verified, jobs: [post('PAUSED')] }).next.text, /เปิดประกาศที่พักไว้อีกครั้ง/);
});
