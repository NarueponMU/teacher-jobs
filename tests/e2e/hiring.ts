import { expect, type Page } from '@playwright/test';
import { demoPdf } from '../../scripts/pdf-fixture';
import { open } from './open';

const password = 'TeachMatch!2026', origin = 'http://localhost:3100', DAY = 86400000;
export const ADMIN = 'admin@teachmatch.local';
let made = 0;

export async function post(page: Page, path: string, data: unknown) {
    const response = await page.request.post('/api/' + path, { headers: { origin }, data });
    expect(response.ok(), `${path}: ${await response.text()}`).toBe(true);
    return response.json();
}
export const signIn = (page: Page, email: string) => post(page, 'auth/login', { email, password });
export const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
export const row = (page: Page, text: string) => page.getByRole('row').filter({ hasText: text });
/** How far the page can be scrolled sideways, which should be nowhere. */
export const sideways = (page: Page) => page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - innerWidth));

/** A school account, signed in, with its school. Without `titles` the school is not verified. */
export async function newSchool(page: Page, about: string, titles: string[] = [], school_type = 'โรงเรียนเอกชน') {
    const email = `hiring-${Date.now()}-${made++}@example.test`, name = `โรงเรียน${about} ${Date.now()}`;
    await post(page, 'auth/register', { role: 'SCHOOL', name: `เจ้าของโรงเรียน${about}`, email, password, consent: true });
    const { id } = await post(page, 'schools', { name, province: 'นครปฐม', district: 'พุทธมณฑล', school_type, about: `โรงเรียนสมมติสำหรับทดสอบเรื่อง${about}`, benefits: '', website: '' });
    const jobs: string[] = [];
    for (const title of titles)
        jobs.push((await post(page, 'jobs', {
            school_id: id, title, subject_id: 'math', level: 'ประถมศึกษา', description: `ประกาศสมมติสำหรับทดสอบเรื่อง${about}`, requirements: '',
            min_years: 0, requires_license: false, salary_min: null, salary_max: null, job_type: 'งานประจำ', vacancies: 1, skills: [], fields: [],
            opens_at: new Date(Date.now() - DAY).toISOString(), closes_at: new Date(Date.now() + 9 * DAY).toISOString(),
        })).id);
    if (titles.length) {
        const sent = await page.request.post('/api/documents', { headers: { origin }, multipart: { file: { name: 'proof.pdf', mimeType: 'application/pdf', buffer: demoPdf() } } });
        await post(page, 'schools/verification', { school_id: id, evidence_id: (await sent.json()).id });
        await signIn(page, ADMIN);
        await post(page, 'admin', { action: 'verify', id });
        await signIn(page, email);
        for (const job of jobs)
            await post(page, 'jobs/status', { id: job, status: 'PUBLISHED' });
    }
    return { id, name, email, jobs };
}

/** Applies for a job with a sample teacher, who has a full profile. `beforeSending` looks at the last step. */
export async function applyAs(page: Page, teacher: string, job: string, beforeSending?: () => Promise<void>) {
    await signIn(page, teacher);
    await open(page, `/jobs/${job}/apply`);
    await button(page, 'ข้อมูลถูกต้อง ไปต่อ').click();
    await page.locator('input[name=consent]').check();
    await beforeSending?.();
    const sent = page.waitForResponse(response => response.url().endsWith('/api/applications'));
    await button(page, 'ส่งใบสมัคร').click();
    return (await (await sent).json()).id as string;
}

/** Takes applications through an interview that starts in a moment, up to an offer. */
export async function offerTo(page: Page, school: string, applications: string[]) {
    await signIn(page, school);
    for (const id of applications) {
        for (const status of ['UNDER_REVIEW', 'SHORTLISTED'])
            await post(page, 'applications/status', { id, status });
        await post(page, 'interviews', { application_id: id, starts_at: new Date(Date.now() + 1500).toISOString(), mode: 'ONSITE', location: 'ห้องประชุมโรงเรียน', details: '' });
    }
    for (const id of applications) {
        await expect(async () => {
            await open(page, `/school/applicants/${id}`);
            await button(page, 'สัมภาษณ์เสร็จสิ้น').click({ timeout: 1000 });
            await expect(button(page, 'เสนอการจ้าง')).toBeVisible();
        }).toPass();
        await post(page, 'applications/status', { id, status: 'OFFERED' });
    }
}
