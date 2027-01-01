import { test, expect, type Page } from '@playwright/test';
import { demoPdf } from '../../scripts/pdf-fixture';
import { arrived, open } from './open';

const password = 'TeachMatch!2026', origin = 'http://localhost:3100';
async function post(page: Page, path: string, data: unknown) {
    const response = await page.request.post('/api/' + path, { headers: { origin }, data });
    expect(response.ok(), `${path}: ${await response.text()}`).toBe(true);
    return response.json();
}
const signIn = (page: Page, email: string) => post(page, 'auth/login', { email, password });
const row = (page: Page, title: string) => page.getByRole('row').filter({ hasText: title });

/** A verified school with one open post. */
async function hiringSchool(page: Page, title: string) {
    const email = `hold-${Date.now()}@example.test`;
    await post(page, 'auth/register', { role: 'SCHOOL', name: 'เจ้าของโรงเรียนที่ถูกพัก', email, password, consent: true });
    const { id: school } = await post(page, 'schools', { name: 'โรงเรียนที่ถูกพักประกาศ', province: 'นครปฐม', district: 'พุทธมณฑล', school_type: 'โรงเรียนเอกชน', about: 'โรงเรียนสมมติสำหรับทดสอบการพักประกาศโดยทีมงาน', benefits: '', website: '' });
    const { id: job } = await post(page, 'jobs', {
        school_id: school, title, subject_id: 'math', level: 'ประถมศึกษา', description: 'ประกาศสมมติสำหรับทดสอบการพักประกาศ', requirements: '',
        min_years: 0, requires_license: false, salary_min: null, salary_max: null, job_type: 'งานประจำ', vacancies: 1, skills: [], fields: [],
        opens_at: new Date(Date.now() - 86400000).toISOString(), closes_at: new Date(Date.now() + 86400000 * 9).toISOString(),
    });
    const sent = await page.request.post('/api/documents', { headers: { origin }, multipart: { file: { name: 'proof.pdf', mimeType: 'application/pdf', buffer: demoPdf() } } });
    await post(page, 'schools/verification', { school_id: school, evidence_id: (await sent.json()).id });
    await signIn(page, 'admin@teachmatch.local');
    await post(page, 'admin', { action: 'verify', id: school });
    await signIn(page, email);
    await post(page, 'jobs/status', { id: job, status: 'PUBLISHED' });
    return { email, job };
}

test('the team takes a post off the site, the school asks for another look, and the team lets it back', async ({ page, browser }) => {
    const title = `ครูที่ทีมงานพัก ${Date.now()}`, { job } = await hiringSchool(page, title);
    const admin = await browser.newPage(), teacher = await browser.newPage();
    await signIn(admin, 'admin@teachmatch.local');
    await signIn(teacher, 'teacher@teachmatch.local');
    const teacherReads = async (heading: string) => {
        await open(teacher, `/jobs/${job}`);
        await expect(teacher.getByRole('heading', { level: 1 })).toHaveText(heading);
    };
    await teacherReads(title);

    // The reason is asked for before anything happens, and leaving the dialog changes nothing.
    await open(admin, '/admin/jobs');
    await row(admin, title).getByRole('button', { name: 'พักประกาศ' }).click();
    const dialog = admin.getByRole('dialog', { name: 'พักประกาศนี้' });
    await expect(dialog.getByRole('textbox')).toBeFocused();
    await expect(dialog).toContainText(title);
    await dialog.getByRole('button', { name: 'พักประกาศ' }).click();
    await expect(dialog).toBeVisible();
    await admin.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(row(admin, title)).toContainText('เปิดรับสมัคร');
    await row(admin, title).getByRole('button', { name: 'พักประกาศ' }).click();
    await dialog.getByRole('textbox').fill('เงินเดือนไม่ตรงกับที่โรงเรียนแจ้ง');
    await dialog.getByRole('button', { name: 'พักประกาศ' }).click();
    await expect(dialog).toHaveCount(0);
    await expect(row(admin, title)).toContainText('ทีมงานพักไว้');
    await expect(row(admin, title)).toContainText('เงินเดือนไม่ตรงกับที่โรงเรียนแจ้ง');

    // Teachers no longer find it, not even with its address; the team can still read it.
    await teacherReads('ไม่พบหน้าที่คุณกำลังมองหา');
    await row(admin, title).getByRole('link', { name: 'ดูประกาศ' }).click();
    await expect(admin.getByRole('heading', { level: 1 })).toHaveText(title);
    await expect(admin.locator('.job-detail-intro .badge')).toHaveText('ทีมงานพักไว้');

    // The school reads why, cannot open it by itself, and asks once.
    await open(page, '/school/notifications');
    await expect(page.locator('main')).toContainText('ทีมงานพักประกาศของคุณ');
    await open(page, '/school/jobs');
    await expect(row(page, title)).toContainText('เงินเดือนไม่ตรงกับที่โรงเรียนแจ้ง');
    await expect(row(page, title).getByRole('button', { name: 'เผยแพร่' })).toHaveCount(0);
    await row(page, title).getByRole('button', { name: 'ขอตรวจอีกครั้ง' }).click();
    await page.getByRole('dialog').getByRole('textbox').fill('เงินเดือนถูกต้องแล้ว ตามประกาศโรงเรียนฉบับล่าสุด');
    await page.getByRole('dialog').getByRole('button', { name: 'ส่งให้ทีมงาน' }).click();
    await expect(row(page, title)).toContainText('รอทีมงานตอบ');
    await expect(row(page, title).getByRole('button', { name: 'ขอตรวจอีกครั้ง' })).toHaveCount(0);

    // The request is the first thing on the team's page, with both sides of the story.
    await open(admin, '/admin/jobs');
    const request = admin.getByRole('article').filter({ hasText: title });
    await expect(request).toContainText('เงินเดือนไม่ตรงกับที่โรงเรียนแจ้ง');
    await expect(request).toContainText('เงินเดือนถูกต้องแล้ว ตามประกาศโรงเรียนฉบับล่าสุด');
    await request.getByRole('button', { name: 'ให้เผยแพร่ได้' }).click();
    await admin.getByRole('dialog').getByRole('button', { name: 'ยืนยัน' }).click();
    await expect(request).toHaveCount(0);

    await open(page, '/school/jobs');
    await row(page, title).getByRole('button', { name: 'เผยแพร่' }).click();
    await expect(row(page, title)).toContainText('เปิดรับสมัคร');
    await teacherReads(title);
    await admin.close();
    await teacher.close();
});

test('on a phone the dialog fits, and the school finds the way to answer beside the reason', async ({ page }) => {
    const title = `ครูบนมือถือ ${Date.now()}`;
    const { email, job } = await hiringSchool(page, title);
    await signIn(page, 'admin@teachmatch.local');
    await page.setViewportSize({ width: 320, height: 640 });
    await open(page, '/admin/jobs');
    await arrived(page);
    await row(page, title).getByRole('button', { name: 'พักประกาศ' }).click();
    const dialog = page.getByRole('dialog', { name: 'พักประกาศนี้' });
    await expect(dialog).toBeInViewport({ ratio: 1 });
    expect(await dialog.evaluate(box => box.scrollWidth - box.clientWidth)).toBeLessThanOrEqual(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);

    await post(page, 'admin', { action: 'pause-job', id: job, note: 'เงินเดือนไม่ตรงกับที่โรงเรียนแจ้ง' });
    await signIn(page, email);
    await open(page, '/school/jobs');
    // The table is wider than the phone, so only what stands in its first column is seen without scrolling sideways.
    const answer = row(page, title).getByRole('button', { name: 'ขอตรวจอีกครั้ง' });
    const { x, width } = (await answer.boundingBox())!;
    expect(x + width).toBeLessThanOrEqual(320);
});
