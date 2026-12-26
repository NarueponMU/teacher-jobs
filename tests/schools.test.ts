import { test } from 'node:test';
import assert from 'node:assert/strict';
import { matchesSchool, monogram, roomsOf, schoolFacets, searchSchools, unbrokenFrom } from '../src/lib/schools.ts';
import type { HiringSchool, Opening } from '../src/lib/schools.ts';
import type { School } from '../src/lib/types.ts';

const school = { name: 'โรงเรียนสาธิตพฤกษา', province: 'นครปฐม', district: 'พุทธมณฑล', school_type: 'โรงเรียนเอกชน' };

test('a school is found by its name, its area and its type, in any order', () => {
    for (const q of ['', '  ', 'สาธิต', 'โรงเรียนสาธิต', 'นครปฐม', 'พุทธมณฑล', 'สาธิต นครปฐม', 'นครปฐม สาธิต', 'เอกชน นครปฐม'])
        assert.ok(matchesSchool(school, q), q);
    for (const q of ['เชียงใหม่', 'สาธิต เชียงใหม่', 'นานาชาติ'])
        assert.ok(!matchesSchool(school, q), q);
    assert.ok(matchesSchool({ ...school, province: 'กรุงเทพมหานคร' }, 'กทม'));
});

const day = 86400000, now = Date.now();
let made = 0;
const opening = (subject_id: string, level: string, days: number, salary_min: number | null = 20000): Opening =>
    ({ id: `job-${++made}`, school_id: '', subject_id, subject_name: subject_id, level, salary_min, closes_at: new Date(now + days * day).toISOString() });
const at = (name: string, school_type: string, openings: Opening[], province = 'กรุงเทพมหานคร'): HiringSchool =>
    ({ school: { ...school, name, school_type, province } as School, openings });
const street = [
    at('โรงเรียนก', 'โรงเรียนเอกชน', [opening('math', 'ประถมศึกษา', 9), opening('thai', 'ปฐมวัย', 30)]),
    at('โรงเรียนข', 'โรงเรียนรัฐบาล', [opening('math', 'ปฐมวัย', 3)]),
    at('โรงเรียนค', 'โรงเรียนเอกชน', [], 'ภูเก็ต'),
    at('โรงเรียนง', 'โรงเรียนสาธิต', [opening('art', 'ประถมศึกษา', 20), opening('art', 'ปฐมวัย', 5), opening('thai', 'ประถมศึกษา', 40)]),
];
const names = (filters: Parameters<typeof searchSchools>[1]) => searchSchools(street, filters).map(({ school: { name } }) => name.slice(-1)).join('');

test('schools are kept by kind, by what they are hiring for and by whether they are hiring', () => {
    assert.equal(names({ type: 'โรงเรียนเอกชน', sort: 'name' }), 'กค');
    assert.equal(names({ type: 'โรงเรียนเอกชน,โรงเรียนสาธิต', sort: 'name' }), 'กคง');
    assert.equal(names({ subject: 'math', sort: 'name' }), 'กข');
    assert.equal(names({ subject: 'math,art', sort: 'name' }), 'กขง');
    assert.equal(names({ hiring: 'now', sort: 'name' }), 'กขง');
    assert.equal(names({ province: 'ภูเก็ต' }), 'ค');
    assert.equal(names({ type: 'no-such-kind' }), '');
    // One opening has to be for both. ก has mathematics and an early years class, but not together.
    assert.equal(names({ subject: 'math', level: 'ปฐมวัย' }), 'ข');
});

test('the most openings come first, or what closes soonest, and a school with nothing open comes last', () => {
    assert.equal(names({}), 'งกขค');
    assert.equal(names({ sort: 'closing' }), 'ขงกค');
    assert.equal(names({ sort: 'name' }), 'กขคง');
    assert.equal(names({ sort: 'no-such-order' }), 'งกขค');
});

test('an option counts the schools it would show by itself, with the other filters kept', () => {
    const facets = schoolFacets(street, { type: 'โรงเรียนเอกชน', subject: 'math' }, ['math', 'thai', 'art']);
    assert.equal(facets.anyType, 2);
    assert.equal(facets.type['โรงเรียนรัฐบาล'], 1);
    assert.equal(facets.type['โรงเรียนสาธิต'], 0);
    assert.deepEqual(facets.subject, { math: 1, thai: 1, art: 0 });
    assert.equal(facets.level['ประถมศึกษา'], 1);
    assert.equal(facets.level['ปฐมวัย'], 0);
    assert.equal(schoolFacets(street, {}, []).hiring, 3);
});

test('a school has one room for each subject: what was asked for first, then what closes soonest', () => {
    const rooms = (filters: Parameters<typeof roomsOf>[1]) => roomsOf(street[3].openings, filters).map(room => [room.subject_id, room.openings.length, room.wanted]);
    assert.deepEqual(rooms({}), [['art', 2, true], ['thai', 1, true]]);
    assert.deepEqual(rooms({ subject: 'thai' }), [['thai', 1, true], ['art', 2, false]]);
    assert.deepEqual(rooms({ level: 'ปฐมวัย' }), [['art', 2, true], ['thai', 1, false]]);
    assert.deepEqual(roomsOf([], {}), []);
});

test('a school without initials of its own gets them from its name', () => {
    assert.equal(monogram({ name: 'โรงเรียนกรีนวูดวิทยา', initials: 'GW' }), 'GW');
    for (const [name, letters] of [['โรงเรียนสาธิตพฤกษา', 'สพ'], ['Bangkok Patana School', 'BP'], ['โรงเรียน', 'ร'], ['โรงเรียน 123', '1']])
        assert.equal(monogram({ name, initials: 'TM' }), letters, name);
    // A vowel written before its consonant is no initial.
    assert.match(monogram({ name: 'โรงเรียนเมเปิลนานาชาติ', initials: 'TM' }), /^ม/);
    assert.equal(monogram({ name: '***', initials: 'TM' }), 'TM');
});

test('a short Thai name stays in one piece, and a long or foreign one may break before its last word', () => {
    const held = (name: string) => name.slice(unbrokenFrom(name));
    assert.equal(held('โรงเรียนเมเปิลนานาชาติ'), 'เมเปิลนานาชาติ');
    assert.equal(held('โรงเรียนอนุบาลและประถมศึกษาบ้านสวนริมทะเลนานาชาติ'), 'นานาชาติ');
    assert.equal(held('Bangkok Patana School'), 'School');
    assert.equal(held('โรงเรียนเส้นทาง 1798'), '1798');
    assert.equal(held('โรงเรียน'), 'โรงเรียน');
    assert.equal(held('A' + 'a'.repeat(60)), '');
});
