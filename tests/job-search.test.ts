import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clearedFilters, listOf, searchName, searchParamsOf, toggled, waysToTry } from '../src/lib/job-search.ts';

const labels = (params: Record<string, string>, corrected?: string) => waysToTry(params, corrected).map(way => way.label);

test('the ways on give up the least first: spelling, pay that may be enough, one filter, then the rest', () => {
    assert.deepEqual(labels({ q: 'ปฐมวัย' }), []);
    assert.deepEqual(labels({ q: 'ปฐมวัน' }, 'ปฐมวัย'), ['ค้นหา “ปฐมวัย”']);
    assert.deepEqual(labels({ q: 'ปฐมวัย', province: 'ภูเก็ต', salary: '50000' }),
        ['รวมงานที่อาจได้ถึง 50,000 บาท', 'ไม่จำกัดเงินเดือน', 'ดูทุกจังหวัด', 'ค้นหา “ปฐมวัย” โดยไม่ใช้ตัวกรอง', 'ใช้ตัวกรองเดิม โดยไม่ใช้คำว่า “ปฐมวัย”']);
    assert.deepEqual(labels({ hiring: 'now', province: 'ภูเก็ต' }), ['รวมโรงเรียนที่ยังไม่เปิดรับ', 'ดูทุกจังหวัด']);
    assert.ok(!labels({ salary: '50000', mayPay: '1' }).includes('รวมงานที่อาจได้ถึง 50,000 บาท'));
});

test('a change survives the trip from the server to the browser', () => {
    // React drops keys whose value is undefined on the way, so "remove this" has to be said with a value.
    for (const changes of [clearedFilters, ...waysToTry({ q: 'ก', province: 'ข', salary: '1', level: 'ค' }, 'ง').map(way => way.changes)])
        assert.ok(Object.values(changes).every(value => typeof value === 'string'), JSON.stringify(changes));
});

test('a subject is named short enough for a button', () => {
    for (const [name, short] of [['วิทยาศาสตร์และเทคโนโลยี', 'วิทยาศาสตร์'], ['สังคมศึกษา ศาสนา และวัฒนธรรม', 'สังคมศึกษา'], ['Coding / Robotics', 'Coding'], ['คณิตศาสตร์', 'คณิตศาสตร์']])
        assert.equal(searchName(name), short);
});

test('a filter holds several values in one parameter', () => {
    assert.deepEqual(listOf(undefined), []);
    assert.deepEqual(listOf(''), []);
    assert.deepEqual(listOf('math'), ['math']);
    assert.deepEqual(listOf('math, science,,math'), ['math', 'science']);
    assert.equal(listOf(Array.from({ length: 500 }, (_, index) => `s${index}`).join(',')).length, 20);
    assert.equal(toggled(undefined, 'math'), 'math');
    assert.equal(toggled('math', 'science'), 'math,science');
    assert.equal(toggled('math,science', 'math'), 'science');
    assert.equal(toggled('math', 'math'), '');
});

test('a form sent without JavaScript repeats a parameter, which means the same', () => {
    assert.deepEqual(searchParamsOf({ subject: ['math', 'science'], q: 'ครู', level: undefined, province: '' }), { subject: 'math,science', q: 'ครู', province: '' });
});
