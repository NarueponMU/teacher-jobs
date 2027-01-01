import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applicationProgress, daysAway, teacherJourney } from '../src/services/journey.ts';
import type { JourneyFacts } from '../src/services/journey.ts';
import type { ApplicationStatus, ApplicationView } from '../src/lib/types.ts';
import { flightAt, flightKeyframes, overviewRests } from '../src/lib/flight.ts';
import { profile, job } from './fixtures.ts';

const at = new Date('2026-12-23T03:00:00.000Z');
const nothing: JourneyFacts = { profile: null, jobs: [], saved: [], applications: [], interviews: [] };
const ready = { ...nothing, profile };
const application = (status: ApplicationStatus, more: Partial<ApplicationView> = {}): ApplicationView => ({
    id: `a-${status}`, job_id: 'j', teacher_id: 't', school_id: 's', status, snapshot: '{}', answers: '{}', form_version_id: null,
    created_at: '2026-12-20T00:00:00.000Z', updated_at: '2026-12-21T00:00:00.000Z', job_title: 'ครูคณิตศาสตร์', school_name: 'โรงเรียนทดสอบ',
    teacher_name: 'ครู', teacher_email: 't@example.test', teacher_active: 1, province: 'กรุงเทพมหานคร', subject_id: 'math', ...more,
});
const interview = (status: string, starts_at = '2026-12-25T16:26:00.000Z', application_id = 'a-INTERVIEW_SCHEDULED') => ({
    id: `i-${status}-${starts_at}`, application_id, starts_at, mode: 'ONLINE', location: '', details: '', status, created_at: '2026-12-20T00:00:00.000Z',
    job_title: 'ครูคณิตศาสตร์', school_name: 'โรงเรียนทดสอบ',
});
const states = (facts: JourneyFacts) => teacherJourney(facts, at).stops.map(stop => stop.state).join(' ');
const notes = (facts: JourneyFacts) => teacherJourney(facts, at).stops.map(stop => stop.note);

test('a new teacher stands at the start, and every number says so without a zero', () => {
    const journey = teacherJourney(nothing, at);
    assert.equal(journey.here, 0);
    assert.equal(journey.arrived, false);
    assert.equal(states(nothing), 'here ahead ahead ahead ahead');
    assert.deepEqual(notes(nothing), ['ยังไม่ได้เริ่ม', 'ยังไม่มีงานเปิดรับ', 'ยังไม่มีใบสมัคร', 'ยังไม่มีนัด', 'ยังไม่มีข้อเสนอ']);
    assert.equal(journey.next.label, 'เริ่มทำโปรไฟล์');
    assert.equal(journey.next.href, '/teacher/profile?part=contact');
});
test('a profile with gaps says how many are left and leads to the first', () => {
    const facts = { ...nothing, jobs: [job], profile: { ...profile, university: '', degree: '' } };
    const { next, here } = teacherJourney(facts, at);
    assert.equal(here, 0);
    assert.equal(next.title, 'อีก 2 ช่องก็สมัครงานได้');
    assert.equal(next.href, '/teacher/profile?part=education');
});
test('a profile that can apply moves the teacher on to choosing a job', () => {
    assert.equal(states(ready), 'done here ahead ahead ahead');
    assert.equal(teacherJourney({ ...ready, jobs: [job] }, at).next.href, '/jobs?sort=recommended');
    assert.equal(notes({ ...ready, jobs: [job] })[1], 'เปิดรับ 1 ตำแหน่ง');
    assert.equal(notes(ready)[0], 'ครบ 100%');
});
test('with nothing open, a finished profile is not asked for more, and an unfinished one is', () => {
    assert.equal(teacherJourney(ready, at).next.label, 'ดูโปรไฟล์ของฉัน');
    const { next } = teacherJourney({ ...ready, profile: { ...profile, summary: '' } }, at);
    assert.equal(next.label, 'เติมโปรไฟล์ให้สมบูรณ์');
    assert.equal(next.href, '/teacher/profile?part=story');
});
test('a saved job comes before looking for more, the one that closes first on top', () => {
    const soon = { ...job, id: 'soon', title: 'ครูศิลปะ', closes_at: '2026-12-26T03:00:00.000Z' };
    const facts = { ...ready, jobs: [job, soon], saved: ['j', 'soon'] };
    const { next } = teacherJourney(facts, at);
    assert.equal(next.href, '/jobs/soon');
    assert.match(next.text, /ครูศิลปะ.*ปิดรับใน 3 วัน/);
    const today = { ...soon, closes_at: '2026-12-23T09:30:00.000Z' };
    assert.match(teacherJourney({ ...facts, jobs: [job, today] }, at).next.text, /ครูศิลปะ.*ปิดรับวันนี้ 16:30 น\./);
    // One already applied for, or no longer open, is not something to do.
    assert.equal(teacherJourney({ ...facts, saved: ['j', 'gone'], applications: [application('REJECTED')] }, at).next.href, '/jobs?sort=recommended');
});
test('an application with a school moves the teacher on; one that ended does not', () => {
    assert.equal(states({ ...ready, applications: [application('SUBMITTED'), application('UNDER_REVIEW')] }), 'done done here ahead ahead');
    assert.equal(notes({ ...ready, applications: [application('SUBMITTED'), application('UNDER_REVIEW')] })[2], 'รอผล 2 ใบ');
    for (const status of ['REJECTED', 'WITHDRAWN', 'OFFER_DECLINED'] as const) {
        const ended = { ...ready, applications: [application(status)] };
        assert.equal(teacherJourney(ended, at).here, 1);
        assert.equal(notes(ended)[2], 'ไม่มีใบที่รอผล');
    }
    assert.equal(teacherJourney({ ...ready, jobs: [{ ...job, id: 'other' }], applications: [application('SUBMITTED')] }, at).next.href, '/teacher/applications');
});
test('an interview to answer is the next thing to do, before one already answered', () => {
    const facts = { ...ready, applications: [application('INTERVIEW_SCHEDULED')], interviews: [interview('ACCEPTED', '2026-12-24T03:00:00.000Z', 'first'), interview('SCHEDULED')] };
    const journey = teacherJourney(facts, at);
    assert.equal(journey.here, 3);
    assert.equal(journey.next.href, '/teacher/applications/a-INTERVIEW_SCHEDULED');
    assert.equal(journey.next.label, 'ดูนัดและตอบกลับ');
    assert.equal(notes(facts)[3], 'มีนัด 2 ครั้ง');
    assert.deepEqual(journey.upcoming.map(i => i.status), ['ACCEPTED', 'SCHEDULED']);
});
test('an answered interview says how near it is; past, declined and cancelled ones are left out', () => {
    const facts = { ...ready, applications: [application('INTERVIEW_SCHEDULED')] };
    assert.equal(teacherJourney({ ...facts, interviews: [interview('ACCEPTED')] }, at).next.title, 'สัมภาษณ์อีก 2 วัน');
    const over = teacherJourney({ ...facts, interviews: [interview('ACCEPTED', '2026-12-22T03:00:00.000Z'), interview('DECLINED'), interview('CANCELLED')] }, at);
    assert.deepEqual(over.upcoming, []);
    assert.equal(over.next.href, '/teacher/applications');
});
test('days are counted on the Bangkok calendar', () => {
    assert.equal(daysAway('2026-12-23T16:59:00.000Z', at), 'วันนี้');
    assert.equal(daysAway('2026-12-23T17:00:00.000Z', at), 'พรุ่งนี้');
    assert.equal(daysAway('2026-12-25T16:26:00.000Z', at), 'อีก 2 วัน');
});
test('an offer comes before everything, and is the only stop that opens with it', () => {
    assert.equal(teacherJourney(ready, at).stops[4].href, undefined);
    const journey = teacherJourney({ ...ready, applications: [application('SUBMITTED'), application('OFFERED')], interviews: [interview('SCHEDULED')] }, at);
    assert.equal(journey.here, 4);
    assert.equal(journey.arrived, true);
    assert.equal(journey.next.label, 'ดูข้อเสนอ');
    assert.equal(journey.stops[4].note, 'มี 1 ข้อเสนอ');
    assert.equal(journey.stops[4].href, '/teacher/applications/a-OFFERED');
    assert.equal(journey.stops[2].note, 'รอผล 1 ใบ');
});
test('a teacher can be found by schools only when both settings are on', () => {
    assert.equal(teacherJourney(ready, at).found, true);
    assert.equal(teacherJourney({ ...ready, profile: { ...profile, open_to_work: 0 } }, at).found, false);
    assert.equal(teacherJourney({ ...ready, profile: { ...profile, discoverable: 0 } }, at).found, false);
    assert.equal(teacherJourney(nothing, at).found, false);
});
test('a job won counts until the teacher applies for another', () => {
    const hired = application('HIRED');
    const won = teacherJourney({ ...ready, applications: [application('SUBMITTED', { created_at: '2026-12-19T00:00:00.000Z' }), hired] }, at);
    assert.equal(won.here, 4);
    assert.equal(won.stops[4].state, 'done');
    assert.equal(won.stops[4].note, 'ได้งานแล้ว');
    assert.equal(teacherJourney({ ...ready, applications: [application('SUBMITTED', { created_at: '2026-12-22T00:00:00.000Z' }), hired] }, at).here, 2);
});
test('a profile that lost a required answer is no longer ticked, even with an application out', () => {
    const { stops, here } = teacherJourney({ ...nothing, profile: { ...profile, phone: '' }, applications: [application('SUBMITTED')] }, at);
    assert.equal(here, 2);
    assert.equal(stops[0].state, 'ahead');
});
test('the progress of an application follows its status, and an ended one has none', () => {
    const progress = (['SUBMITTED', 'UNDER_REVIEW', 'SHORTLISTED', 'INTERVIEW_SCHEDULED', 'INTERVIEW_COMPLETED', 'OFFERED', 'HIRED'] as const).map(applicationProgress);
    assert.deepEqual(progress, [1, 2, 3, 4, 4, 5, 5]);
    assert.deepEqual((['REJECTED', 'WITHDRAWN', 'OFFER_DECLINED'] as const).map(applicationProgress), [0, 0, 0]);
});
test('the plane goes on towards the school from stop to stop, the right way up, and flies no further than its stop', () => {
    assert.equal(overviewRests.length, 5);
    const rests = overviewRests.map(t => flightAt(t, 'overview'));
    rests.slice(1).forEach((point, i) => assert.ok(point.x > rests[i].x + 30));
    rests.forEach(point => assert.ok(Math.abs(point.angle) < 60));
    const last = flightKeyframes('overview', 10, overviewRests[2]).match(/translate\(([\d.]+)px/g)!.pop();
    assert.equal(last, `translate(${rests[2].x}px`);
});
