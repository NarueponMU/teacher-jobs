import { test, expect, type Page } from '@playwright/test';
import { demoPdf } from '../../scripts/pdf-fixture';
import { open } from './open';

const password = 'TeachMatch!2026', origin = 'http://localhost:3100', DAY = 86400000;
let made = 0;
async function post(page: Page, path: string, data: unknown) {
    const response = await page.request.post('/api/' + path, { headers: { origin }, data });
    expect(response.ok(), `${path}: ${await response.text()}`).toBe(true);
    return response.json();
}
const signIn = (page: Page, email: string) => post(page, 'auth/login', { email, password });
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
/** 23:59 in Thailand, `days` from today. */
const lastMinute = (days: number) => new Date((Math.floor((Date.now() + 7 * 3600000) / DAY) + days + 1) * DAY - 7 * 3600000 - 60000).toISOString();

/** A verified school, signed in, with an open post for each title that closes at the time beside it. */
async function hiringSchool(page: Page, posts: Record<string, string>) {
    const email = `closing-${Date.now()}-${made++}@example.test`, name = `โรงเรียนทดสอบวันปิดรับ ${Date.now()}`;
    await post(page, 'auth/register', { role: 'SCHOOL', name: 'เจ้าของโรงเรียนทดสอบวันปิดรับ', email, password, consent: true });
    const { id } = await post(page, 'schools', { name, province: 'นครปฐม', district: 'พุทธมณฑล', school_type: 'โรงเรียนเอกชน', about: 'โรงเรียนสมมติสำหรับทดสอบวันปิดรับและการนัดสัมภาษณ์', benefits: '', website: '' });
    const jobs: string[] = [];
    for (const [title, closes_at] of Object.entries(posts))
        jobs.push((await post(page, 'jobs', {
            school_id: id, title, subject_id: 'math', level: 'ประถมศึกษา', description: 'ประกาศสมมติสำหรับทดสอบวันปิดรับและการนัดสัมภาษณ์', requirements: '',
            min_years: 0, requires_license: false, salary_min: null, salary_max: null, job_type: 'งานประจำ', vacancies: 1, skills: [], fields: [],
            opens_at: new Date(Date.now() - DAY).toISOString(), closes_at,
        })).id);
    const sent = await page.request.post('/api/documents', { headers: { origin }, multipart: { file: { name: 'proof.pdf', mimeType: 'application/pdf', buffer: demoPdf() } } });
    await post(page, 'schools/verification', { school_id: id, evidence_id: (await sent.json()).id });
    await signIn(page, 'admin@teachmatch.local');
    await post(page, 'admin', { action: 'verify', id });
    await signIn(page, email);
    for (const job of jobs)
        await post(page, 'jobs/status', { id: job, status: 'PUBLISHED' });
    return { id, name, email, jobs };
}

test('the last day to apply is called today, with the time, wherever a post is shown', async ({ page }) => {
    const stamp = Date.now(), today = `ครูปิดรับวันนี้ ${stamp}`, tomorrow = `ครูปิดรับพรุ่งนี้ ${stamp}`;
    const school = await hiringSchool(page, { [today]: lastMinute(0), [tomorrow]: lastMinute(1) });
    await page.context().clearCookies();
    const says = { [today]: 'ปิดรับวันนี้ 23:59 น.', [tomorrow]: 'ปิดรับใน 1 วัน' };
    for (const width of [1280, 320]) {
        await page.setViewportSize({ width, height: 800 });
        await open(page, `/jobs?q=${stamp}`);
        for (const [title, closing] of Object.entries(says))
            await expect(page.locator('.job-card', { hasText: title }).locator('.job-card-footer')).toContainText(closing);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
        await open(page, `/schools?q=${encodeURIComponent(school.name)}`);
        await expect(page.locator('.house-foot')).toHaveText(/2 ตำแหน่ง\s*ปิดรับเร็วสุดวันนี้ 23:59 น\./);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
        await open(page, '/');
        for (const [title, closing] of Object.entries(says))
            await expect(page.locator('.mb-list li', { hasText: title })).toContainText(closing);
    }
    // The page of the post always gives the time.
    for (const [index, days] of [0, 1].entries()) {
        await open(page, `/jobs/${school.jobs[index]}`);
        const day = new Intl.DateTimeFormat('th-TH', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Bangkok' }).format(new Date(lastMinute(days)));
        await expect(page.locator('.application-deadline')).toHaveText(`ปิดรับ ${day} 23:59 น.`);
    }
});

test('a teacher who asked for another time takes the first one after all, and a no stays in the record', async ({ page, browser }) => {
    const school = await hiringSchool(page, { [`ครูที่นัดสัมภาษณ์ ${Date.now()}`]: lastMinute(9) });
    const teacher = await browser.newPage();
    await signIn(teacher, 'teacher17@teachmatch.local');
    await open(teacher, `/jobs/${school.jobs[0]}/apply`);
    const sent = teacher.waitForResponse(response => response.url().endsWith('/api/applications'));
    await button(teacher, 'ข้อมูลถูกต้อง ไปต่อ').click();
    await teacher.locator('input[name=consent]').check();
    await button(teacher, 'ส่งใบสมัคร').click();
    const application = (await (await sent).json()).id as string;
    const invite = (hours: number) => post(page, 'interviews', { application_id: application, starts_at: new Date(Date.now() + hours * 3600000).toISOString(), mode: 'ONSITE', location: 'ห้องประชุมโรงเรียน', details: '' });
    for (const status of ['UNDER_REVIEW', 'SHORTLISTED'])
        await post(page, 'applications/status', { id: application, status });
    await invite(48);

    const cards = teacher.locator('.interview-card'), answers = cards.getByRole('button'), badges = cards.locator('.badge');
    await open(teacher, `/teacher/applications/${application}`);
    await expect(answers).toHaveText(['ตอบรับนัด', 'ขอเลื่อนนัด', 'ปฏิเสธนัด']);
    await button(teacher, 'ขอเลื่อนนัด').click();
    await expect(badges).toHaveText(['ขอเลื่อนนัด']);
    await expect(cards).toContainText('ตอบรับนัดเดิมได้จนกว่าโรงเรียนจะส่งนัดใหม่');
    await expect(answers).toHaveText(['ตอบรับนัด', 'ปฏิเสธนัด']);
    await button(teacher, 'ตอบรับนัด').click();
    await expect(badges).toHaveText(['ตอบรับแล้ว']);
    await expect(cards).not.toContainText('ตอบรับนัดเดิมได้');
    await expect(answers).toHaveText(['ขอเลื่อนนัด', 'ปฏิเสธนัด']);
    await open(page, '/school/notifications');
    await expect(page.locator('main')).toContainText('ตอบรับแล้ว');

    // A no ends it, and is still there beside the time that takes its place.
    await button(teacher, 'ปฏิเสธนัด').click();
    await teacher.getByRole('dialog').getByRole('button', { name: 'ยืนยัน', exact: true }).click();
    await expect(badges).toHaveText(['ปฏิเสธนัด']);
    await expect(answers).toHaveCount(0);
    await invite(72);
    for (const [viewer, address] of [[teacher, `/teacher/applications/${application}`], [page, `/school/applicants/${application}`]] as const) {
        await open(viewer, address);
        await expect.poll(async () => (await viewer.locator('.interview-card .badge').allTextContents()).sort()).toEqual(['ปฏิเสธนัด', 'รอตอบรับ']);
    }
    await teacher.close();
});
