import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bangkokMidnight, closingIn, date, daysLeft, time } from '../src/lib/format.ts';

// Node 26.13 writes "23:52 น." for a Thai time by itself; Node 22 and browsers write "23:52". The page must not depend on it.
test('a time is written the same on every version of Node', () => {
    assert.equal(time('2026-12-25T16:52:00.000Z'), '23:52 น.');
    assert.equal(time('2026-12-25T17:05:00.000Z'), '00:05 น.');
    assert.equal(date('2026-12-25T16:52:00.000Z', true), '25 ธ.ค. 2569 23:52 น.');
    assert.equal(date('2026-12-25T17:05:00.000Z', true), '26 ธ.ค. 2569 00:05 น.');
});
test('a date without a time stays as it was', () => {
    assert.equal(date('2026-12-25T16:52:00.000Z'), '25 ธ.ค. 2569');
    assert.equal(date(null, true), 'ยังไม่ระบุ');
});
test('the days left are the ones on the calendar in Thailand, and the last day says what time', () => {
    const at = Date.parse('2026-12-31T10:00:00+07:00'), left = (closes: string, now = at) => [daysLeft(closes, now), closingIn(closes, now)];
    assert.deepEqual(left('2026-12-31T16:30:00+07:00'), [0, 'วันนี้ 16:30 น.']);
    assert.deepEqual(left('2026-12-31T23:59:59+07:00'), [0, 'วันนี้ 23:59 น.']);
    assert.deepEqual(left('2027-01-01T00:00:00+07:00'), [1, 'ใน 1 วัน']);
    assert.deepEqual(left('2027-01-01T23:59:00+07:00'), [1, 'ใน 1 วัน']);
    // An hour before midnight, tomorrow morning is still tomorrow.
    assert.deepEqual(left('2027-01-01T08:00:00+07:00', Date.parse('2026-12-31T23:00:00+07:00')), [1, 'ใน 1 วัน']);
    // Seven in the morning in Thailand is where the day changes in UTC, and nothing changes here.
    assert.deepEqual(left('2026-12-31T09:00:00+07:00', Date.parse('2026-12-31T06:00:00+07:00')), [0, 'วันนี้ 09:00 น.']);
    assert.deepEqual(left('2027-01-30T10:00:00+07:00'), [30, 'ใน 30 วัน']);
});
test('a day in Thailand starts at its own midnight', () => {
    const started = (at: string) => bangkokMidnight(Date.parse(at));
    assert.equal(started('2027-01-01T00:00:00+07:00'), '2026-12-31T17:00:00.000Z');
    assert.equal(started('2027-01-01T06:59:59+07:00'), '2026-12-31T17:00:00.000Z');
    assert.equal(started('2027-01-01T23:59:59+07:00'), '2026-12-31T17:00:00.000Z');
    assert.equal(started('2026-12-31T23:59:59+07:00'), '2026-12-30T17:00:00.000Z');
});
