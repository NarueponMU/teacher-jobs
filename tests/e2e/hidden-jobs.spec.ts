import { test, expect, type Page } from '@playwright/test';
import { demoPdf } from '../../scripts/pdf-fixture';
import { open } from './open';

const password = 'TeachMatch!2026', origin = 'http://localhost:3100';
let made = 0;
async function post(page: Page, path: string, data: unknown) {
    const response = await page.request.post('/api/' + path, { headers: { origin }, data });
    expect(response.ok(), `${path}: ${await response.text()}`).toBe(true);
    return response.json();
}
const signIn = (page: Page, email: string) => post(page, 'auth/login', { email, password });
const asAdmin = async (page: Page, action: string, id: string, note?: string) => {
    await signIn(page, 'admin@teachmatch.local');
    await post(page, 'admin', { action, id, note });
};
const details = { province: 'นครปฐม', district: 'พุทธมณฑล', school_type: 'โรงเรียนเอกชน', about: 'โรงเรียนสมมติสำหรับทดสอบประกาศที่ยังไม่แสดงต่อสาธารณะ', benefits: '', website: '' };

/** A new school, signed in. Its posts are drafts until `verify` and `publish`. */
async function newSchool(page: Page) {
    const email = `hidden-${Date.now()}-${made++}@example.test`, name = `โรงเรียนซ่อนชื่อ ${made}`;
    await page.context().clearCookies();
    await post(page, 'auth/register', { role: 'SCHOOL', name: 'เจ้าของโรงเรียนซ่อนชื่อ', email, password, consent: true });
    const { id } = await post(page, 'schools', { ...details, name });
    const draft = async (title: string) => (await post(page, 'jobs', {
        school_id: id, title, subject_id: 'math', level: 'ประถมศึกษา', description: 'ประกาศสมมติสำหรับทดสอบการมองเห็นประกาศ', requirements: '',
        min_years: 0, requires_license: false, salary_min: null, salary_max: null, job_type: 'งานประจำ', vacancies: 1, skills: [], fields: [],
        opens_at: new Date(Date.now() - 86400000).toISOString(), closes_at: new Date(Date.now() + 86400000 * 9).toISOString(),
    })).id as string;
    return {
        id, name, draft,
        signIn: () => signIn(page, email),
        setStatus: (job: string, status: string) => post(page, 'jobs/status', { id: job, status }),
        async verify() {
            const sent = await page.request.post('/api/documents', { headers: { origin }, multipart: { file: { name: 'proof.pdf', mimeType: 'application/pdf', buffer: demoPdf() } } });
            await post(page, 'schools/verification', { school_id: id, evidence_id: (await sent.json()).id });
            await asAdmin(page, 'verify', id);
            await signIn(page, email);
        },
        /** Its papers are for the old name, so what it published is hidden until new ones are checked. */
        rename: () => post(page, 'schools', { ...details, id, name: name + ' ใหม่' }),
    };
}
const NOT_FOUND = 'ไม่พบหน้าที่คุณกำลังมองหา', CLOSED = 'ตำแหน่งนี้ปิดรับหรือหมดเขตแล้ว';

test('a teacher with the address of a hidden post does not learn its title or its school from the application page', async ({ page }) => {
    const school = await newSchool(page);
    const titles = { draft: 'ครูฉบับร่างลับ', open: 'ครูที่กำลังเปิดรับ', closed: 'ครูที่ปิดรับแล้ว' };
    const draft = await school.draft(titles.draft), openJob = await school.draft(titles.open), closed = await school.draft(titles.closed);
    await school.verify();
    await school.setStatus(openJob, 'PUBLISHED');
    await school.setStatus(closed, 'PUBLISHED');
    await school.setStatus(closed, 'CLOSED');

    const hidden = async (job: string, title: string) => {
        await signIn(page, 'teacher@teachmatch.local');
        await open(page, `/jobs/${job}/apply`);
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(NOT_FOUND);
        // Nor from what the server sent and the page left out.
        const sent = await (await page.request.get(`/jobs/${job}/apply`)).text();
        expect(sent.includes(title), title).toBe(false);
        expect(sent.includes(school.name), title).toBe(false);
    };
    await hidden(draft, titles.draft);
    // Everyone can read these two, so their application pages say which job it is.
    await open(page, `/jobs/${openJob}/apply`);
    await expect(page.locator('main')).toContainText(titles.open);
    await open(page, `/jobs/${closed}/apply`);
    await expect(page.locator('main')).toContainText(titles.closed);
    await expect(page.locator('main')).toContainText(CLOSED);

    await asAdmin(page, 'suspend-school', school.id, 'ตรวจสอบเอกสารของโรงเรียน');
    await hidden(openJob, titles.open);
    await asAdmin(page, 'restore-school', school.id);
    await school.signIn();
    await school.rename();
    await hidden(openJob, titles.open);
    await hidden(closed, titles.closed);
});

test('a school sees on its own post whether teachers can see it', async ({ page }) => {
    const school = await newSchool(page), job = await school.draft('ครูของโรงเรียนที่ต้องยืนยันใหม่');
    const head = page.locator('.job-detail-intro');
    await open(page, `/jobs/${job}`);
    await expect(head.locator('.badge')).toHaveText('ฉบับร่าง');
    await expect(head).not.toContainText('ยืนยันโรงเรียนแล้ว');

    await school.verify();
    await school.setStatus(job, 'PUBLISHED');
    await open(page, `/jobs/${job}`);
    await expect(head.locator('.badge')).toHaveText('เปิดรับสมัคร');
    await expect(head).toContainText('ยืนยันโรงเรียนแล้ว');

    await school.rename();
    await open(page, `/jobs/${job}`);
    await expect(head.locator('.badge')).toHaveText('ยังไม่แสดงต่อสาธารณะ');
    await expect(head).not.toContainText('ยืนยันโรงเรียนแล้ว');
});
