import { test, expect, type Page } from '@playwright/test';
import { demoPdf } from '../../scripts/pdf-fixture';
import { arrived, open } from './open';

const password = 'TeachMatch!2026', origin = 'http://localhost:3100', ADMIN = 'admin@teachmatch.local';
let made = 0;
async function post(page: Page, path: string, data: unknown) {
    const response = await page.request.post('/api/' + path, { headers: { origin }, data });
    expect(response.ok(), `${path}: ${await response.text()}`).toBe(true);
    return response.json();
}
const signIn = (page: Page, email: string) => post(page, 'auth/login', { email, password });
const row = (page: Page, name: string) => page.getByRole('row').filter({ hasText: name });
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

/** A verified school, signed in, with one open post for each of `titles`. */
async function hiringSchool(page: Page, titles: string[]) {
    const email = `suspension-${Date.now()}-${made++}@example.test`, name = `โรงเรียนทดสอบระงับ ${Date.now()}`;
    await post(page, 'auth/register', { role: 'SCHOOL', name: 'เจ้าของโรงเรียนทดสอบระงับ', email, password, consent: true });
    const { id } = await post(page, 'schools', { name, province: 'นครปฐม', district: 'พุทธมณฑล', school_type: 'โรงเรียนเอกชน', about: 'โรงเรียนสมมติสำหรับทดสอบการระงับและการเสนอจ้าง', benefits: '', website: '' });
    const jobs: string[] = [];
    for (const title of titles)
        jobs.push((await post(page, 'jobs', {
            school_id: id, title, subject_id: 'math', level: 'ประถมศึกษา', description: 'ประกาศสมมติสำหรับทดสอบการระงับและการเสนอจ้าง', requirements: '',
            min_years: 0, requires_license: false, salary_min: null, salary_max: null, job_type: 'งานประจำ', vacancies: 1, skills: [], fields: [],
            opens_at: new Date(Date.now() - 86400000).toISOString(), closes_at: new Date(Date.now() + 86400000 * 9).toISOString(),
        })).id);
    const sent = await page.request.post('/api/documents', { headers: { origin }, multipart: { file: { name: 'proof.pdf', mimeType: 'application/pdf', buffer: demoPdf() } } });
    await post(page, 'schools/verification', { school_id: id, evidence_id: (await sent.json()).id });
    await signIn(page, ADMIN);
    await post(page, 'admin', { action: 'verify', id });
    await signIn(page, email);
    for (const job of jobs)
        await post(page, 'jobs/status', { id: job, status: 'PUBLISHED' });
    return { id, name, email, jobs };
}
/** Applies with a sample teacher, who has a full profile. */
async function apply(page: Page, teacher: string, job: string) {
    await signIn(page, teacher);
    await open(page, `/jobs/${job}/apply`);
    const sent = page.waitForResponse(response => response.url().endsWith('/api/applications'));
    await page.getByRole('button', { name: 'ข้อมูลถูกต้อง ไปต่อ' }).click();
    await page.locator('input[name=consent]').check();
    await button(page, 'ส่งใบสมัคร').click();
    return (await (await sent).json()).id as string;
}
/** Takes applications through an interview that starts, and so can be over, in a moment. */
async function interviewed(page: Page, school: string, applications: string[]) {
    await signIn(page, school);
    for (const id of applications) {
        await post(page, 'applications/status', { id, status: 'UNDER_REVIEW' });
        await post(page, 'applications/status', { id, status: 'SHORTLISTED' });
        await post(page, 'interviews', { application_id: id, starts_at: new Date(Date.now() + 1500).toISOString(), mode: 'ONSITE', location: 'ห้องประชุมโรงเรียน', details: '' });
    }
    for (const id of applications)
        await expect(async () => {
            await open(page, `/school/applicants/${id}`);
            await button(page, 'สัมภาษณ์เสร็จสิ้น').click({ timeout: 1000 });
            await expect(button(page, 'เสนอการจ้าง')).toBeVisible();
        }).toPass();
}
const steps = (page: Page) => page.locator('aside .panel', { hasText: 'ดำเนินการต่อ' }).getByRole('button');

test('a teacher who has a job is reminded of it before accepting another, and a full job cannot be offered', async ({ page }) => {
    const titles = [`ครูงานแรก ${Date.now()}`, `ครูงานที่สอง ${Date.now()}`], school = await hiringSchool(page, titles);
    const [first, second] = [await apply(page, 'teacher18@teachmatch.local', school.jobs[0]), await apply(page, 'teacher18@teachmatch.local', school.jobs[1])];
    const late = await apply(page, 'teacher19@teachmatch.local', school.jobs[0]);
    await interviewed(page, school.email, [first, second, late]);
    for (const id of [first, second])
        await post(page, 'applications/status', { id, status: 'OFFERED' });

    await signIn(page, 'teacher18@teachmatch.local');
    const question = page.getByRole('dialog');
    await open(page, `/teacher/applications/${first}`);
    await button(page, 'ตอบรับข้อเสนอ').click();
    await expect(question).toContainText(school.name);
    await expect(question).not.toContainText('คุณได้งาน');
    await question.getByRole('button', { name: 'ยืนยัน', exact: true }).click();
    await expect(page.locator('.offer')).toContainText('คุณได้งานนี้แล้ว');

    await open(page, `/teacher/applications/${second}`);
    await button(page, 'ตอบรับข้อเสนอ').click();
    await expect(question).toContainText(`คุณได้งาน${titles[0]}ที่${school.name}แล้ว`);
    await question.getByRole('button', { name: 'ยืนยัน', exact: true }).click();
    await expect(page.locator('.offer')).toContainText('คุณได้งานนี้แล้ว');

    // The only place went to someone else, so the school is told instead of being left to try.
    await signIn(page, school.email);
    await open(page, `/school/applicants/${late}`);
    await expect(page.locator('main')).toContainText('ตำแหน่งนี้รับครบจำนวนแล้ว');
    await expect(steps(page)).toHaveText(['ไม่ผ่านการคัดเลือก']);
});

test('a suspended teacher reads why on signing in, and the school waits', async ({ page, browser }) => {
    const school = await hiringSchool(page, [`ครูที่รอผู้สมัคร ${Date.now()}`]);
    const application = await apply(page, 'teacher20@teachmatch.local', school.jobs[0]);
    await signIn(page, school.email);
    await post(page, 'applications/status', { id: application, status: 'UNDER_REVIEW' });
    await post(page, 'applications/status', { id: application, status: 'SHORTLISTED' });
    await open(page, `/school/applicants/${application}`);
    await expect(button(page, 'สร้างนัดสัมภาษณ์')).toBeVisible();

    const admin = await browser.newPage();
    await signIn(admin, ADMIN);
    await open(admin, '/admin/users');
    const person = row(admin, 'teacher20@teachmatch.local'), dialog = admin.getByRole('dialog');
    await person.getByRole('button', { name: 'ระงับบัญชี' }).click();
    await dialog.getByRole('textbox').fill('ใช้เอกสารของผู้อื่นในการสมัคร');
    await dialog.getByRole('button', { name: 'ระงับบัญชี' }).click();
    await expect(dialog).toHaveCount(0);
    await expect(person).toContainText('ถูกระงับ');
    await expect(person).toContainText('ใช้เอกสารของผู้อื่นในการสมัคร');

    const visitor = await browser.newPage();
    await open(visitor, '/login');
    const enter = async (secret: string, says: string) => {
        await visitor.locator('input[name=email]').fill('teacher20@teachmatch.local');
        await visitor.locator('input[name=password]').fill(secret);
        await visitor.getByRole('button', { name: 'เข้าสู่ระบบ', exact: true }).click();
        await expect(visitor.locator('main').getByRole('alert')).toContainText(says);
    };
    await enter('NotThePassword1', 'อีเมลหรือรหัสผ่านไม่ถูกต้อง');
    await expect(visitor.locator('main')).not.toContainText('ระงับ');
    await enter(password, 'ใช้เอกสารของผู้อื่นในการสมัคร');

    // The school learns that it has to wait, not why.
    await open(page, `/school/applicants/${application}`);
    await expect(page.locator('main')).toContainText('บัญชีผู้สมัครใช้งานไม่ได้ในตอนนี้');
    await expect(page.locator('main')).not.toContainText('ใช้เอกสารของผู้อื่น');
    await expect(button(page, 'สร้างนัดสัมภาษณ์')).toHaveCount(0);
    await expect(steps(page)).toHaveText(['ไม่ผ่านการคัดเลือก']);

    await person.getByRole('button', { name: 'คืนสิทธิ์' }).click();
    await dialog.getByRole('button', { name: 'ยืนยัน' }).click();
    await expect(person).not.toContainText('ใช้เอกสารของผู้อื่นในการสมัคร');
    await open(page, `/school/applicants/${application}`);
    await expect(button(page, 'สร้างนัดสัมภาษณ์')).toBeVisible();
    await signIn(visitor, 'teacher20@teachmatch.local');
    await visitor.close();
    await admin.close();
});

test('a suspended school reads why, on a phone too', async ({ page, browser }) => {
    const school = await hiringSchool(page, []), admin = await browser.newPage({ viewport: { width: 320, height: 640 } });
    await signIn(admin, ADMIN);
    await open(admin, '/admin/schools');
    await arrived(admin);
    const line = row(admin, school.name), dialog = admin.getByRole('dialog');
    await line.getByRole('button', { name: 'ระงับโรงเรียน' }).click();
    await expect(dialog).toContainText(school.name);
    await expect(dialog).toBeInViewport({ ratio: 1 });
    await dialog.getByRole('button', { name: 'ระงับโรงเรียน' }).click();
    await expect(dialog, 'not without a reason').toBeVisible();
    await dialog.getByRole('textbox').fill('มีครูร้องเรียนว่าเรียกเก็บเงินค่าสมัคร');
    await dialog.getByRole('button', { name: 'ระงับโรงเรียน' }).click();
    await expect(dialog).toHaveCount(0);
    await expect(line).toContainText('มีครูร้องเรียนว่าเรียกเก็บเงินค่าสมัคร');

    await page.setViewportSize({ width: 320, height: 640 });
    for (const address of ['/school', '/school/jobs']) {
        await open(page, address);
        await expect(page.locator('main'), address).toContainText('โรงเรียนถูกระงับการใช้งาน');
        await expect(page.locator('main'), address).toContainText('มีครูร้องเรียนว่าเรียกเก็บเงินค่าสมัคร');
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), address).toBeLessThanOrEqual(0);
    }
    await open(page, '/school/notifications');
    await expect(page.locator('.notification-item', { hasText: 'โรงเรียนถูกระงับการใช้งาน' })).toContainText('มีครูร้องเรียนว่าเรียกเก็บเงินค่าสมัคร');

    await line.getByRole('button', { name: 'คืนสิทธิ์' }).click();
    await dialog.getByRole('button', { name: 'ยืนยัน' }).click();
    await expect(line).toContainText('ใช้งานปกติ');
    await open(page, '/school');
    await expect(page.locator('main')).not.toContainText('ถูกระงับ');
    await admin.close();
});
