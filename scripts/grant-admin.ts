// Makes an account that has already signed up an administrator. The site itself has no way to do this on purpose:
// it takes the database's own address. It asks for what it needs, shows whose account it is and changes it after a yes.
import { parseArgs } from 'node:util';
import { query, transaction, now, closeDatabase } from '../src/lib/db.ts';
import { AppError, assert } from '../src/lib/errors.ts';
import { date } from '../src/lib/format.ts';
import { audit } from '../src/services/organizations.ts';
import type { User } from '../src/lib/types.ts';
import { loadEnv } from './env.ts';

const roles = { TEACHER: 'คุณครู', SCHOOL: 'โรงเรียน', ADMIN: 'ผู้ดูแลระบบ' };
const unchanged = 'ไม่ได้เปลี่ยนอะไร';
const terminal = process.stdin.isTTY;
/** What has been typed or pasted and not used by a question yet. */
let typed = '', ended = false, arrived = () => {};
process.stdin.setEncoding('utf8').on('data', chunk => {
    if (terminal && /[\x03\x04]/.test(String(chunk))) {
        console.error('\nยกเลิกแล้ว');
        process.exit(1);
    }
    // Arrow keys and the marks some terminals put around a paste are not part of an answer.
    typed += String(chunk).replace(/\x1b\[[0-9;]*[A-Za-z~]/g, '');
    arrived();
}).on('end', () => { ended = true; arrived(); });
// From here to the end the terminal shows nothing by itself, or a secret pasted between two questions would be seen.
if (terminal)
    process.stdin.setRawMode(true);

/** Asks for one line. A secret is never shown, only how much of it has arrived: a prompt that stays empty makes people paste twice. */
async function ask(question: string, secret = false) {
    let line = '';
    const show = () => { if (terminal) process.stdout.write(`\r\x1b[K${question}${secret ? line && `(รับแล้ว ${line.length} ตัวอักษร)` : line}`); };
    // What came before the question was meant for an earlier one, perhaps a secret pasted a second time.
    if (terminal)
        typed = '';
    else
        process.stdout.write(question);
    for (;;) {
        while (typed) {
            const key = typed[0];
            typed = typed.slice(1);
            if (key === '\r' || key === '\n') {
                show();
                process.stdout.write('\n');
                return line.trim();
            }
            line = key === '\x7f' ? line.slice(0, -1) : line + key;
        }
        show();
        if (ended)
            return line.trim();
        await new Promise<void>(resolve => { arrived = resolve; });
    }
}
function readArguments() {
    try {
        const { positionals } = parseArgs({ allowPositionals: true });
        assert(positionals.length < 2, 'ใส่อีเมลได้ครั้งละหนึ่งบัญชี');
        return positionals[0];
    }
    catch (error) {
        throw new AppError(`${(error as Error).message}\nวิธีใช้: npm run admin:grant -- อีเมลของบัญชี`);
    }
}
/** Settles which database this is about and returns its name to show. Nothing of an address it cannot read is shown, as any part of it may be the password. */
async function chooseDatabase() {
    if (process.env.DATABASE_DRIVER === 'sqlite')
        return process.env.SQLITE_PATH || '.data/teachmatch.sqlite';
    let address = process.env.DATABASE_URL || await ask('วาง connection string ครั้งเดียวแล้วกด Enter: ', true);
    assert(address.split('://').length < 3, 'connection string ถูกวางซ้ำมากกว่าหนึ่งครั้ง รันคำสั่งใหม่แล้ววางครั้งเดียว');
    const gap = /\[YOUR-[A-Z-]*PASSWORD\]/;
    if (gap.test(address)) {
        const password = encodeURIComponent(await ask('รหัสผ่านฐานข้อมูล: ', true));
        address = address.replace(gap, () => password);
    }
    const url = URL.canParse(address) ? new URL(address) : null;
    assert(url && /^postgres(ql)?:$/.test(url.protocol) && url.username && url.password && /^\/[\w-]+$/.test(url.pathname),
        'อ่าน connection string ไม่ได้ ต้องขึ้นต้นด้วย postgresql:// คัดลอกจาก Supabase ทั้งบรรทัดโดยไม่ต้องแก้ แล้วคำสั่งจะถามรหัสผ่านให้เอง');
    process.env.DATABASE_URL = address;
    return url.host + url.pathname;
}
async function connect() {
    try {
        await query('SELECT 1');
    }
    catch (error) {
        const { code, message } = error as { code?: string; message: string };
        throw new AppError(code === '28P01' || /password authentication failed/.test(message) ? 'รหัสผ่านฐานข้อมูลไม่ถูกต้อง' : `เชื่อมต่อฐานข้อมูลไม่ได้: ${message || code}`);
    }
}
/** The account, if it may become an administrator. */
async function candidate(email: string) {
    const [user] = await query<User>('SELECT id,name,email,role,active,created_at FROM users WHERE email=$1', [email]);
    assert(user, `ไม่พบบัญชี ${email} ในฐานข้อมูลนี้ สมัครบัญชีคุณครูที่หน้า /register ก่อน แล้วรันคำสั่งนี้อีกครั้ง`);
    assert(user.active, 'บัญชีนี้ถูกระงับอยู่ จึงตั้งเป็นแอดมินไม่ได้');
    // An administrator cannot open the pages of a school or a teacher, so what the account has there would be out of reach.
    const [member] = await query('SELECT school_id FROM school_members WHERE user_id=$1 LIMIT 1', [user.id]);
    const [applied] = await query('SELECT id FROM applications WHERE teacher_id=$1 LIMIT 1', [user.id]);
    const separate = 'ให้สมัครบัญชีคุณครูใหม่ไว้เป็นแอดมินโดยเฉพาะ';
    assert(!member, `บัญชีนี้ดูแลโรงเรียนอยู่ ถ้าเป็นแอดมินจะเข้าหน้าโรงเรียนไม่ได้อีก ${separate}`);
    assert(!applied, `บัญชีนี้มีใบสมัครงานอยู่ ถ้าเป็นแอดมินจะเปิดใบสมัครไม่ได้อีก ${separate}`);
    return user;
}
async function grant(email: string) {
    const { id } = await candidate(email);
    await query("UPDATE users SET role='ADMIN',updated_at=$1 WHERE id=$2", [now(), id]);
    await query('UPDATE teacher_profiles SET discoverable=0 WHERE user_id=$1', [id]);
    // Whoever is signed in with the old role signs in again.
    await query('DELETE FROM sessions WHERE user_id=$1', [id]);
    await audit(null, 'ADMIN_GRANTED', id, 'npm run admin:grant');
}
async function run() {
    const email = (readArguments() ?? await ask('อีเมลของบัญชีที่จะเป็นแอดมิน: ')).trim().toLowerCase();
    const database = await chooseDatabase();
    console.log(`ฐานข้อมูล: ${database}`);
    await connect();
    const user = await candidate(email);
    console.log(`บัญชี: ${user.name} (${user.email}) บัญชี${roles[user.role]} สมัครเมื่อ ${date(user.created_at, true)}`);
    if (user.role === 'ADMIN')
        return `บัญชีนี้เป็นแอดมินอยู่แล้ว ${unchanged}`;
    if ((await ask('ใช่บัญชีของคุณและจะตั้งเป็นแอดมินไหม? พิมพ์ y แล้วกด Enter: ')).toLowerCase() !== 'y')
        return unchanged;
    await transaction(() => grant(email));
    return 'ตั้งเป็นแอดมินแล้ว เข้าสู่ระบบใหม่อีกครั้งเพื่อเปิดหน้า /admin';
}

loadEnv();
try {
    console.log(await run());
}
catch (error) {
    console.error(error instanceof AppError ? error.message : error);
    process.exitCode = 1;
}
finally {
    if (terminal)
        process.stdin.setRawMode(false);
    process.stdin.destroy();
    await closeDatabase();
}
