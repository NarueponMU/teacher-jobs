import { test } from 'node:test';
import assert from 'node:assert/strict';
import { postgresPoolConfig } from '../src/lib/db-config.ts';
const PEM = '-----BEGIN CERTIFICATE-----\nMIIBfake\n-----END CERTIFICATE-----';
const supabase = 'postgresql://postgres.abcdefghijklmnopqrst:secret@aws-1-ap-southeast-1.pooler.supabase.com:6543/postgres';
const neon = 'postgresql://user:secret@ep-example-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require';
test('a database URL is required', () => {
    assert.throws(() => postgresPoolConfig({}), /DATABASE_URL is missing/);
});
test('a local database without TLS is passed through off Vercel', () => {
    const url = 'postgresql://teachmatch:pw@127.0.0.1:55432/teachmatch';
    assert.deepEqual(postgresPoolConfig({ DATABASE_URL: url }), { connectionString: url });
});
test('a URL that already asks for TLS is passed through unchanged, also on Vercel', () => {
    assert.deepEqual(postgresPoolConfig({ DATABASE_URL: neon, VERCEL: '1' }), { connectionString: neon });
});
test('on Vercel an unencrypted connection is refused instead of silently used', () => {
    assert.throws(() => postgresPoolConfig({ DATABASE_URL: supabase, VERCEL: '1' }), /DATABASE_CA_CERT/);
    assert.throws(() => postgresPoolConfig({ DATABASE_URL: `${supabase}?sslmode=disable`, VERCEL: '1' }), /DATABASE_CA_CERT/);
});
test('a CA certificate turns on full verification against that CA', () => {
    assert.deepEqual(postgresPoolConfig({ DATABASE_URL: supabase, DATABASE_CA_CERT: PEM, VERCEL: '1' }), { connectionString: supabase, ssl: { ca: PEM, rejectUnauthorized: true } });
});
test('with a CA, TLS settings in the URL are dropped so they cannot override it', () => {
    const config = postgresPoolConfig({ DATABASE_URL: `${supabase}?sslmode=require&application_name=teachmatch`, DATABASE_CA_CERT: PEM });
    assert.equal(config.connectionString, `${supabase}?application_name=teachmatch`);
    assert.equal(config.ssl?.ca, PEM);
});
test('a CA pasted on one line with \\n escapes is restored to PEM', () => {
    assert.equal(postgresPoolConfig({ DATABASE_URL: supabase, DATABASE_CA_CERT: PEM.replaceAll('\n', '\\n') }).ssl?.ca, PEM);
});
test('a CA value that is not a PEM certificate is rejected', () => {
    assert.throws(() => postgresPoolConfig({ DATABASE_URL: supabase, DATABASE_CA_CERT: 'prod-ca-2021.crt' }), /PEM/);
});
