import { test } from 'node:test';
import assert from 'node:assert/strict';
import { safeReturn } from '../src/lib/sign-in.ts';

test('after signing in, people go back only to an address on this site', () => {
    for (const next of ['/', '/jobs?q=%E0%B8%84%E0%B8%93%E0%B8%B4%E0%B8%95&page=2', '/jobs/abc/apply', '/schools/1#jobs'])
        assert.equal(safeReturn(next), next);
    // Browsers drop tabs and line breaks from an address, and read a backslash as a slash.
    for (const next of ['https://evil.example', '//evil.example', '/\\evil.example', '/\t/evil.example', '/\n/evil.example', '/.//evil.example', 'javascript:alert(1)', 'jobs', '', undefined, ['/jobs', '/schools']])
        assert.equal(safeReturn(next), undefined, JSON.stringify(next));
});
