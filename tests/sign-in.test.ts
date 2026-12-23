import { test } from 'node:test';
import assert from 'node:assert/strict';
import { safeReturn, signInHref } from '../src/lib/sign-in.ts';

test('after signing in, people go back only to an address on this site', () => {
    for (const next of ['/', '/jobs?q=%E0%B8%84%E0%B8%93%E0%B8%B4%E0%B8%95&page=2', '/jobs/abc/apply', '/schools/1#jobs'])
        assert.equal(safeReturn(next), next);
    // Browsers drop tabs and line breaks from an address, and read a backslash as a slash.
    for (const next of ['https://evil.example', '//evil.example', '/\\evil.example', '/\t/evil.example', '/\n/evil.example', '/.//evil.example', 'javascript:alert(1)', 'jobs', '', undefined, ['/jobs', '/schools']])
        assert.equal(safeReturn(next), undefined, JSON.stringify(next));
});

test('the sign-in address carries the page to go back to and the job to save', () => {
    const url = new URL(signInHref('/login', '/jobs?q=คณิต&page=2', 'job-1'), 'https://site.test');
    assert.equal(url.pathname, '/login');
    assert.equal(url.searchParams.get('next'), '/jobs?q=คณิต&page=2');
    assert.equal(url.searchParams.get('save'), 'job-1');
});

test('the sign-in address can carry only the page to go back to', () => {
    assert.equal(signInHref('/register', '/jobs?sort=recommended'), '/register?next=%2Fjobs%3Fsort%3Drecommended');
});
