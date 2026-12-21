import { test } from 'node:test';
import assert from 'node:assert/strict';
import { X509Certificate } from 'node:crypto';
import { postgresPoolConfig } from '../src/lib/db-config.ts';
import { SUPABASE_ROOT_CA_2021 } from '../src/lib/supabase-ca.ts';
const PEM = '-----BEGIN CERTIFICATE-----\nMIIBfake\n-----END CERTIFICATE-----';
const supabase = 'postgresql://postgres.abcdefghijklmnopqrst:secret@aws-1-ap-southeast-1.pooler.supabase.com:6543/postgres';
const plain = 'postgresql://app:secret@db.example.net:5432/app';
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
    assert.throws(() => postgresPoolConfig({ DATABASE_URL: plain, VERCEL: '1' }), /must be encrypted/);
    assert.throws(() => postgresPoolConfig({ DATABASE_URL: `${plain}?sslmode=disable`, VERCEL: '1' }), /must be encrypted/);
});
test('Supabase hosts get the bundled Supabase root CA without any setting', () => {
    for (const url of [supabase, 'postgresql://postgres:secret@db.abcdefghijklmnopqrst.supabase.co:5432/postgres'])
        assert.deepEqual(postgresPoolConfig({ DATABASE_URL: url, VERCEL: '1' }), { connectionString: url, ssl: { ca: SUPABASE_ROOT_CA_2021, rejectUnauthorized: true } });
    assert.equal(postgresPoolConfig({ DATABASE_URL: `${supabase}?sslmode=require` }).connectionString, supabase);
});
test('look-alike hosts do not get the Supabase CA', () => {
    for (const host of ['pooler.supabase.com.example.net', 'notsupabase.com'])
        assert.throws(() => postgresPoolConfig({ DATABASE_URL: `postgresql://u:p@${host}:6543/postgres`, VERCEL: '1' }), /must be encrypted/);
});
test('DATABASE_CA_CERT overrides the bundled CA', () => {
    assert.equal(postgresPoolConfig({ DATABASE_URL: supabase, DATABASE_CA_CERT: PEM }).ssl?.ca, PEM);
});
test('the bundled CA is the Supabase Root 2021 CA and still valid', () => {
    const cert = new X509Certificate(SUPABASE_ROOT_CA_2021);
    assert.match(cert.subject, /CN=Supabase Root 2021 CA/);
    assert.equal(cert.fingerprint256, '80:70:25:AD:50:D4:ED:21:9D:2C:9C:7D:29:9C:00:4F:82:4E:B0:0C:F7:F6:5A:FE:F6:07:D0:7B:72:E6:CA:FA');
    assert.ok(new Date(cert.validTo) > new Date(), `expired on ${cert.validTo}`);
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
    assert.throws(() => postgresPoolConfig({ DATABASE_URL: supabase, DATABASE_CA_CERT: 'prod-ca-2021.crt' }), /PEM.*16 characters/);
});
