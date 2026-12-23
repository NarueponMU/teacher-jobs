import { test } from 'node:test';
import assert from 'node:assert/strict';
import { date, time } from '../src/lib/format.ts';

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
