import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir, rm } from 'node:fs/promises';
import { query, closeDatabase } from '../src/lib/db.ts';
import { register, login } from '../src/services/auth.ts';
import { UNIDENTIFIED_CLIENT } from '../src/lib/client-ip.ts';
process.env.DATABASE_DRIVER = 'sqlite';
process.env.SQLITE_PATH = `.data/test-rate-limit-${process.pid}.sqlite`;
const tooMany = /คำขอมากเกินไป/;
const password = 'TeacherPassword123';
let serial = 0;
const signUp = (client: string) => register({ name: 'Rate Limit Teacher', email: `teacher-${++serial}@example.test`, password, role: 'TEACHER', consent: true }, client);
const wrongLogin = (email: string, client: string) => login({ email, password: 'WrongPassword123' }, client);
// Returns the attempt number that was rate limited, or Infinity if none was within `cap`.
async function attemptsUntilLimited(attempt: () => Promise<unknown>, cap: number) {
    for (let n = 1; n <= cap; n++) {
        try {
            await attempt();
        }
        catch (error) {
            if (!(error instanceof Error))
                throw error;
            if (tooMany.test(error.message))
                return n;
            if (!/ไม่ถูกต้อง/.test(error.message))
                throw error;
        }
    }
    return Infinity;
}
test('auth rate limits are keyed per client', async (t) => {
    try {
        for (const name of (await readdir('database/migrations')).filter(n => n.endsWith('.sql')).sort())
            for (const statement of (await readFile('database/migrations/' + name, 'utf8')).split(';').map(s => s.trim()).filter(Boolean))
                await query(statement);
        let perClientSignUps = 0;
        await t.test('one client reaching the sign-up limit does not block another client', async () => {
            const limitedAt = await attemptsUntilLimited(() => signUp('203.0.113.1'), 50);
            assert.ok(limitedAt <= 50, 'the first client is eventually rate limited');
            perClientSignUps = limitedAt - 1;
            await assert.rejects(signUp('203.0.113.1'), tooMany);
            assert.ok((await signUp('203.0.113.2')).user);
        });
        await t.test('unidentified clients share one bucket with a higher ceiling than a single client', async () => {
            for (let n = 0; n <= perClientSignUps; n++)
                assert.ok((await signUp(UNIDENTIFIED_CLIENT)).user);
        });
        await t.test('the per-client login limit trips across different emails', async () => {
            const limitedAt = await attemptsUntilLimited(() => wrongLogin(`stuffing-${++serial}@example.test`, '198.51.100.1'), 60);
            assert.ok(limitedAt <= 60, 'credential stuffing from one client is eventually rate limited');
            await assert.rejects(wrongLogin('another@example.test', '198.51.100.1'), tooMany);
            await assert.rejects(wrongLogin('another@example.test', '198.51.100.2'), /ไม่ถูกต้อง/);
        });
        await t.test('the per-email login limit still applies across clients and resets after success', async () => {
            const email = (await signUp('192.0.2.250')).user!.email;
            for (let n = 0; n < 7; n++)
                await assert.rejects(wrongLogin(email, `192.0.2.${n}`), /ไม่ถูกต้อง/);
            assert.ok((await login({ email, password }, '192.0.2.100')).token);
            for (let n = 0; n < 8; n++)
                await assert.rejects(wrongLogin(email, `192.0.2.${10 + n}`), /ไม่ถูกต้อง/);
            await assert.rejects(login({ email, password }, '192.0.2.101'), tooMany);
        });
    }
    finally {
        await closeDatabase();
        for (const suffix of ['', '-wal', '-shm'])
            await rm(process.env.SQLITE_PATH + suffix, { force: true });
    }
});
