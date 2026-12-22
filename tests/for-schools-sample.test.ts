import { test } from 'node:test';
import assert from 'node:assert/strict';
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
