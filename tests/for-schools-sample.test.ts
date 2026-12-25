import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { SceneData } from '../src/lib/for-schools-scene.ts';
import { sampleApplicants, featured, sampleJob } from '../src/lib/for-schools-sample.ts';
import { matchJob } from '../src/services/matching.ts';

test('the sample scores on /for-schools are what the real matching returns', () => {
    for (const applicant of sampleApplicants)
        assert.equal(applicant.match.score, matchJob(applicant.profile, sampleJob)!.score);
    const scores = sampleApplicants.map(a => a.match.score);
    assert.deepEqual(scores, [...scores].sort((a, b) => b - a));
});
test('the opened application adds up, and every missing point has a reason', () => {
    const { match, criteria } = featured;
    assert.equal(criteria.reduce((sum, c) => sum + c.points, 0), match.score);
    assert.equal(criteria.at(-1)!.total, match.score);
    assert.ok(match.score < 100, 'the example must show what is missing');
    for (const c of criteria)
        assert.equal(Boolean(c.reason), c.points < c.weight, c.label);
});

/** Written together with the pictures: what they were rendered from. Differing here means the pictures are out of
 *  date; `npm run render` in tools/school-model makes new ones. */
const scene = () => JSON.parse(readFileSync('src/assets/for-schools/scene.json', 'utf8')) as SceneData;
test('the rendered score layers have the real weights and points', () => {
    assert.deepEqual(scene().score.layers.map(l => [l.weight, l.points]), featured.criteria.map(c => [c.weight, c.points]));
});
test('the words painted into the pictures are the sample’s own', () => {
    const skills = JSON.parse(featured.profile.skills) as string[];
    assert.deepEqual(scene().words, {
        school: sampleJob.school_name, name: featured.name, job: `สมัคร${sampleJob.title}`, experience: featured.note,
        province: featured.profile.province, skills: `${skills.slice(0, 2).join(', ')} และอีก ${skills.length - 2}`,
    });
});
test('the page takes the subject from the sample, not from a second copy', () => {
    assert.doesNotMatch(readFileSync('src/components/for-schools-scenes.tsx', 'utf8'), new RegExp(sampleJob.subject_name));
});
