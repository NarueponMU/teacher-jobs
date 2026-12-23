import { test } from 'node:test';
import assert from 'node:assert/strict';
import { testDatabase } from './test-database.ts';

test('database tests use their own SQLite file unless a PostgreSQL test database is named', () => {
    // What the app itself is configured with is never used.
    const app = { DATABASE_DRIVER: 'postgres', DATABASE_URL: 'postgres://app:secret@db.example.com/teachmatch' };
    assert.deepEqual(testDatabase(app, 7), { DATABASE_DRIVER: 'sqlite', SQLITE_PATH: '.data/test-7.sqlite' });
    for (const url of ['postgres://postgres:postgres@localhost:5432/teachmatch_test', 'postgresql://t:p@127.0.0.1:55432/teachmatch_test'])
        assert.deepEqual(testDatabase({ ...app, TEST_DATABASE_URL: url }, 7), { DATABASE_DRIVER: 'postgres', DATABASE_URL: url });
});

test('database tests refuse any database that could hold real data', () => {
    for (const url of [
        'postgres://postgres:secret@db.project.supabase.co:5432/teachmatch_test',
        'postgres://postgres:secret@localhost.example.com/teachmatch_test',
        'postgres://postgres:secret@localhost:5432/teachmatch',
        'postgres://postgres:secret@localhost:5432/',
        // The driver lets these settings override the host and the database before them.
        'postgres://postgres:secret@localhost:5432/teachmatch_test?host=db.example.com',
        'mysql://postgres:secret@localhost:5432/teachmatch_test',
        'secret',
    ])
        assert.throws(() => testDatabase({ TEST_DATABASE_URL: url }), (error: Error) => /TEST_DATABASE_URL/.test(error.message) && !error.message.includes('secret'), url);
});
