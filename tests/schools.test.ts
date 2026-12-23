import { test } from 'node:test';
import assert from 'node:assert/strict';
import { matchesSchool } from '../src/lib/schools.ts';

const school = { name: 'โรงเรียนสาธิตพฤกษา', province: 'นครปฐม', district: 'พุทธมณฑล', school_type: 'โรงเรียนเอกชน' };

test('a school is found by its name, its area and its type, in any order', () => {
    for (const q of ['', '  ', 'สาธิต', 'โรงเรียนสาธิต', 'นครปฐม', 'พุทธมณฑล', 'สาธิต นครปฐม', 'นครปฐม สาธิต', 'เอกชน นครปฐม'])
        assert.ok(matchesSchool(school, q), q);
    for (const q of ['เชียงใหม่', 'สาธิต เชียงใหม่', 'นานาชาติ'])
        assert.ok(!matchesSchool(school, q), q);
    assert.ok(matchesSchool({ ...school, province: 'กรุงเทพมหานคร' }, 'กทม'));
});
