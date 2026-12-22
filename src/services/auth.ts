import { randomBytes, scrypt as scryptCallback, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { query, transaction, id, now } from '../lib/db.ts';
import { UNIDENTIFIED_CLIENT } from '../lib/client-ip.ts';
import { AppError, assert, isUniqueError } from '../lib/errors.ts';
import type { User } from '../lib/types.ts';
import { getUser } from '../repositories/index.ts';
import { registerSchema, loginSchema } from '../schemas/index.ts';
import { createSchool } from './organizations.ts';
const scrypt = promisify(scryptCallback);
export async function hashPassword(password: string) { const salt = randomBytes(16).toString('hex'); const key = await scrypt(password, salt, 64) as Buffer; return `${salt}:${key.toString('hex')}`; }
export async function verifyPassword(password: string, hash: string) {
    const [salt, key] = hash.split(':');
    if (!salt || !key)
        return false;
    const derived = await scrypt(password, salt, 64) as Buffer;
    const expected = Buffer.from(key, 'hex');
    return expected.length === derived.length && timingSafeEqual(derived, expected);
}
export const tokenHash = (token: string) => createHash('sha256').update(token).digest('hex');
export async function createSession(userId: string) { const token = randomBytes(32).toString('hex'); await query('INSERT INTO sessions(id,user_id,expires_at,created_at) VALUES($1,$2,$3,$4)', [tokenHash(token), userId, new Date(Date.now() + 7 * 86400000).toISOString(), now()]); return token; }
export async function sessionUser(token: string | undefined) {
    if (!token || !/^[a-f0-9]{64}$/.test(token))
        return null;
    const sessions = await query<{
        user_id: string;
    }>('SELECT user_id FROM sessions WHERE id=$1 AND expires_at>$2', [tokenHash(token), now()]);
    if (!sessions[0])
        return null;
    const user = await getUser(sessions[0].user_id);
    return user?.active ? user : null;
}
export async function rateLimit(key: string, limit: number, minutes: number) {
    await transaction(async () => {
        const row = (await query<{
            failures: number;
            locked_until: string;
        }>('SELECT * FROM login_limits WHERE id=$1', [key]))[0];
        if (row && row.locked_until > now()) {
            assert(row.failures < limit, 'มีคำขอมากเกินไป กรุณาลองใหม่ภายหลัง', 429);
            await query('UPDATE login_limits SET failures=failures+1,updated_at=$1 WHERE id=$2', [now(), key]);
        }
        else
            await query('INSERT INTO login_limits(id,failures,locked_until,updated_at) VALUES($1,1,$2,$3) ON CONFLICT(id) DO UPDATE SET failures=1,locked_until=excluded.locked_until,updated_at=excluded.updated_at', [key, new Date(Date.now() + minutes * 60000).toISOString(), now()]);
    });
}
// Requests allowed per client and window. Every unidentified client shares one bucket (see
// clientKey), so its ceiling is far higher: a backstop rather than a per-person limit.
const clientLimits = { register: { perClient: 10, unidentified: 100, minutes: 60 }, login: { perClient: 30, unidentified: 300, minutes: 15 } };
function limitClient(action: keyof typeof clientLimits, client: string) {
    const { perClient, unidentified, minutes } = clientLimits[action];
    return rateLimit(`${action}-client:${tokenHash(client)}`, client === UNIDENTIFIED_CLIENT ? unidentified : perClient, minutes);
}
/** `client` is the caller's rate-limit identity from clientKey(). */
export async function register(input: unknown, client: string) {
    const data = registerSchema.parse(input);
    await limitClient('register', client);
    const userId = id();
    const password = await hashPassword(data.password);
    try {
        await transaction(async () => {
            await query('INSERT INTO users(id,email,name,password_hash,role,created_at,updated_at) VALUES($1,$2,$3,$4,$5,$6,$6)', [userId, data.email, data.name, password, data.role, now()]);
            if (data.role === 'TEACHER')
                await query('INSERT INTO teacher_profiles(user_id,updated_at) VALUES($1,$2)', [userId, now()]);
            else if (data.school)
                await createSchool(userId, data.school);
        });
    }
    catch (error) {
        if (isUniqueError(error))
            throw new AppError('อีเมลนี้ถูกใช้งานแล้ว กรุณาเข้าสู่ระบบ');
        throw error;
    }
    return { user: await getUser(userId), token: await createSession(userId) };
}
/** `client` is the caller's rate-limit identity from clientKey(). */
export async function login(input: unknown, client: string) {
    const data = loginSchema.parse(input);
    const emailLimit = 'login:' + tokenHash(data.email);
    // Per client caps credential stuffing across many emails; per email caps guessing one password.
    await limitClient('login', client);
    await rateLimit(emailLimit, 8, 15);
    const row = (await query<User & {
        password_hash: string;
    }>('SELECT * FROM users WHERE email=$1', [data.email]))[0];
    // Fixed dummy hash keeps unknown accounts on the same password verification path.
    const dummy = '00000000000000000000000000000000:' + '00'.repeat(64);
    const valid = await verifyPassword(data.password, row?.password_hash ?? dummy);
    assert(valid && row?.active, 'อีเมลหรือรหัสผ่านไม่ถูกต้อง', 401);
    await query('DELETE FROM login_limits WHERE id=$1', [emailLimit]);
    return { user: await getUser(row.id), token: await createSession(row.id) };
}
