import { test } from 'node:test';
import assert from 'node:assert/strict';
import { benefitsIn, commonBenefits, linkFrom, schoolErrors, schoolPayload, schoolValues, storyOpenings, toldIn, withBenefits, withoutBenefit } from '../src/lib/school-form.ts';
import type { SchoolValues } from '../src/lib/school-form.ts';
import { schoolSchema } from '../src/schemas/index.ts';
import { identityChanges, schoolDetailsMissing } from '../src/services/rules.ts';

const filled: SchoolValues = { name: 'โรงเรียนบ้านสวน', school_type: 'โรงเรียนเอกชน', province: 'นครปฐม', district: 'พุทธมณฑล', website: 'https://school.example', about: 'โรงเรียนเล็กที่ครูทุกคนรู้จักนักเรียนทุกคน', benefits: 'ประกันสังคม\nอาหารกลางวัน' };
const errorsWith = (change: Partial<SchoolValues>) => schoolErrors({ ...filled, ...change });

test('a school that has just signed up is told what is left, in the order of the form', () => {
    const start = { ...filled, district: '', website: '', about: '', benefits: '' };
    assert.deepEqual(Object.keys(schoolErrors(start)), ['district', 'about']);
    assert.equal(schoolDetailsMissing(start).length, 2);
    assert.deepEqual(Object.keys(schoolErrors(schoolValues(null))), ['name', 'school_type', 'district', 'province', 'about']);
});
test('what the form lets through, the server takes', () => {
    assert.deepEqual(schoolErrors(filled), {});
    for (const values of [filled, { ...filled, website: 'www.school.ac.th' }, { ...filled, website: '', benefits: '' }, { ...filled, name: '  โรงเรียนบ้านสวน ' }]) {
        assert.deepEqual(schoolErrors(values), {});
        assert.deepEqual(schoolSchema.parse(schoolPayload(values)), schoolPayload(values));
    }
    assert.ok(errorsWith({ about: 'สั้นไป' }).about?.includes('14'), 'says how much is left to write');
    assert.ok(errorsWith({ district: '   ' }).district);
});
test('a website may be typed the way it is said', () => {
    assert.equal(linkFrom(' www.school.ac.th '), 'https://www.school.ac.th');
    assert.equal(linkFrom('http://school.ac.th'), 'http://school.ac.th');
    assert.equal(linkFrom('  '), '');
    for (const website of ['ไม่มี', 'school', 'ftp://school.ac.th', 'javascript://school.ac.th/%0aalert(1)', 'two words.th'])
        assert.ok(errorsWith({ website }).website, website);
});
test('first words nobody went on from are not a description', () => {
    const opened = storyOpenings.map(({ words }) => words).join('\n');
    assert.equal(toldIn(opened), '');
    assert.ok(errorsWith({ about: opened }).about);
    const about = `${storyOpenings[0].words}\n${storyOpenings[1].words}มีนักเรียนไม่เกิน 25 คน`;
    assert.equal(schoolPayload({ ...filled, about }).about, `${storyOpenings[1].words}มีนักเรียนไม่เกิน 25 คน`);
});
test('benefits come and go without touching the lines around them', () => {
    const own = 'ประกันสังคม\n\nบ้านพักในโรงเรียน พร้อมน้ำและไฟ';
    assert.deepEqual(benefitsIn(own), ['ประกันสังคม', 'บ้านพักในโรงเรียน พร้อมน้ำและไฟ']);
    const more = withBenefits(own, commonBenefits[3]);
    assert.equal(more, `${own}\n${commonBenefits[3]}`);
    assert.equal(withoutBenefit(more, commonBenefits[3]), own);
    assert.equal(withBenefits(own, ' ประกันสังคม '), own, 'a repeat adds nothing');
    assert.equal(withBenefits('', 'หนึ่ง\n สอง \n\nหนึ่ง'), 'หนึ่ง\nสอง', 'a pasted list becomes one benefit to a line');
});
test('only the name, the kind and the province ask for a new verification', () => {
    const retold: SchoolValues = { ...filled, about: 'ใหม่', district: 'เมือง', website: '', benefits: '' };
    assert.deepEqual(identityChanges(filled, retold), []);
    assert.deepEqual(identityChanges(filled, { ...filled, province: 'ราชบุรี', name: 'โรงเรียนใหม่' }), ['name', 'province']);
});
