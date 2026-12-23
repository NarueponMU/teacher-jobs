import { test, expect, type Page } from '@playwright/test';
import { open } from './open';

const number = (text: string | null) => Number(text!.match(/[\d,]+/)![0].replace(',', ''));
const total = async (page: Page) => number(await page.locator('#job-results-title .live-count').textContent());
const param = (page: Page, name: string) => new URL(page.url()).searchParams.get(name);
const ways = (page: Page) => page.getByRole('list', { name: 'ทางเลือกอื่น' }).getByRole('link');

test('a minimum salary shows the jobs that start there, and offers those that may pay it', async ({ page }) => {
    const pay = page.locator('.job-card .job-salary');
    const lowest = async () => (await pay.allTextContents()).map(text => /\d/.test(text) ? number(text) : null);
    await open(page, '/jobs?salary=30000');
    const note = page.locator('.results-note');
    await expect(note).toContainText('อาจได้ถึง 30,000 บาท');
    const [found, hidden] = [await total(page), number(await note.textContent())];
    expect(hidden).toBeGreaterThan(0);
    const starts = await lowest();
    expect(starts.length).toBeGreaterThan(0);
    for (const start of starts)
        expect(start).toBeGreaterThanOrEqual(30000);
    await note.getByRole('link', { name: 'แสดงด้วย' }).click();
    await expect(page.locator('#job-results-title')).toHaveText(`พบ ${found + hidden} ตำแหน่งงาน`);
    await expect(page.locator('#job-results-title')).toBeFocused();
    await expect(note).toHaveCount(0);
    await page.getByRole('link', { name: 'นำตัวกรอง รวมงานที่อาจได้ถึง ออก' }).click();
    await expect(page.locator('#job-results-title')).toHaveText(`พบ ${found} ตำแหน่งงาน`);
    // The choice belongs to the salary filter and goes with it.
    await note.getByRole('link', { name: 'แสดงด้วย' }).click();
    await expect(note).toHaveCount(0);
    await page.getByRole('link', { name: 'นำตัวกรอง 30,000 บาทขึ้นไป ออก' }).click();
    await expect.poll(() => new URL(page.url()).search).toBe('');
});

test('a misspelled search offers the right word, with the number of jobs behind it', async ({ page }) => {
    await open(page, '/jobs?q=' + encodeURIComponent('ครูคณิตศาตร์'));
    await expect(page.getByRole('heading', { level: 3 })).toContainText('ครูคณิตศาสตร์');
    const way = ways(page).first();
    await expect(way).toContainText('ครูคณิตศาสตร์');
    const promised = number(await way.locator('b').textContent());
    await way.click();
    await expect(page.locator('#search-q')).toHaveValue('ครูคณิตศาสตร์');
    await expect(page.locator('#job-results-title')).toHaveText(`พบ ${promised} ตำแหน่งงาน`);
});

test('filters that leave nothing offer ways on, each finding what it says', async ({ page }) => {
    const start = '/jobs?q=' + encodeURIComponent('ปฐมวัย') + '&province=' + encodeURIComponent('ภูเก็ต') + '&salary=50000';
    await open(page, start);
    await expect(page.locator('.job-empty')).toBeVisible();
    const count = await ways(page).count();
    expect(count).toBeGreaterThan(1);
    for (let index = 0; index < count; index++) {
        const promised = number(await ways(page).nth(index).locator('b').textContent());
        expect(promised).toBeGreaterThan(0);
        await ways(page).nth(index).click();
        await expect(page.locator('#job-results-title')).toHaveText(`พบ ${promised} ตำแหน่งงาน`);
        await expect(page.locator('#job-results-title')).toBeFocused();
        await open(page, start);
    }
});

test('sorting by best match leads a visitor through sign-in and back to the sorted results', async ({ page }) => {
    await open(page, '/jobs');
    await page.getByLabel('เรียงตาม').selectOption('recommended');
    await page.locator('.results-note').getByRole('link', { name: 'เข้าสู่ระบบ' }).click();
    await page.locator('input[name=email]').fill('teacher@teachmatch.local');
    await page.locator('input[name=password]').fill('TeachMatch!2026');
    await page.getByRole('button', { name: 'เข้าสู่ระบบ', exact: true }).click();
    await expect(page).toHaveURL('/jobs?sort=recommended');
    await expect(page.locator('.match-score').first()).toBeVisible();
    await expect(page.locator('.results-note')).toHaveCount(0);
});

test('signing up on the way also comes back to the page that asked', async ({ page }) => {
    await open(page, '/login?next=' + encodeURIComponent('/jobs?sort=recommended'));
    await page.getByRole('link', { name: 'สร้างบัญชีได้ที่นี่' }).click();
    await page.locator('input[name=name]').fill('คุณครูทดสอบการเรียง');
    await page.locator('input[name=email]').fill(`sort-${Date.now()}@example.test`);
    await page.locator('input[name=password]').fill('TeachMatch!2026');
    await page.locator('input[name=consent]').check();
    await page.getByRole('button', { name: 'สร้างบัญชีคุณครู' }).click();
    await expect(page).toHaveURL('/jobs?sort=recommended');
    await expect(page.locator('.results-note').getByRole('link', { name: 'ไปที่โปรไฟล์' })).toBeVisible();
});

test('losing the connection keeps the results and searches again once it is back', async ({ page, context }) => {
    await open(page, '/jobs');
    await expect(page.locator('.job-card').first()).toBeVisible();
    await context.setOffline(true);
    await page.locator('#search-q').fill('ปฐมวัย');
    await expect(page.getByRole('status').filter({ hasText: 'ไม่ได้เชื่อมต่ออินเทอร์เน็ต' })).toBeVisible();
    await page.waitForTimeout(1500);
    await expect(page.locator('.job-card').first()).toBeVisible();
    await expect(page.locator('#search-q')).toHaveValue('ปฐมวัย');
    await context.setOffline(false);
    await expect.poll(() => param(page, 'q'), { timeout: 15000 }).toBe('ปฐมวัย');
    await expect(page.locator('.job-card').first()).toContainText('ปฐมวัย');
    await expect(page.getByText('ไม่ได้เชื่อมต่ออินเทอร์เน็ต')).toHaveCount(0);
});

test('a form sent without a connection says so in Thai', async ({ page, context }) => {
    await open(page, '/login');
    await page.locator('input[name=email]').fill('teacher@teachmatch.local');
    await page.locator('input[name=password]').fill('TeachMatch!2026');
    await context.setOffline(true);
    await page.getByRole('button', { name: 'เข้าสู่ระบบ', exact: true }).click();
    await expect(page.locator('main')).toContainText('เชื่อมต่อไม่ได้ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองอีกครั้ง');
});

test('a job that could not be saved after signing in says so on its card', async ({ page }) => {
    await page.route('**/api/saved', route => route.abort());
    await open(page, '/jobs');
    await page.locator('.job-card').nth(2).getByRole('button', { name: 'บันทึกงาน' }).click();
    await page.locator('input[name=email]').fill('teacher@teachmatch.local');
    await page.locator('input[name=password]').fill('TeachMatch!2026');
    await page.getByRole('button', { name: 'เข้าสู่ระบบ', exact: true }).click();
    await expect(page).toHaveURL('/jobs');
    await expect(page.locator('.job-card').nth(2).getByRole('alert')).toContainText('ยังไม่ได้บันทึก');
});

test('quick searches come from what is open, so each one finds jobs', async ({ page }) => {
    for (const address of ['/jobs', '/']) {
        await open(page, address);
        const chips = page.getByRole('list', { name: 'เปิดรับมากที่สุด' }).getByRole('button');
        await expect(chips.first()).toBeVisible();
        const names = await chips.allTextContents();
        for (const name of names) {
            await open(page, '/jobs?q=' + encodeURIComponent(name));
            await expect(page.locator('.job-card').first(), name).toBeVisible();
            expect(await total(page), name).toBeGreaterThan(0);
        }
    }
});

test('schools are found by area too, and a misspelled one is corrected', async ({ page }) => {
    await open(page, '/schools?q=' + encodeURIComponent('สาธิต นครปฐม'));
    await expect(page.locator('.school-card').first()).toContainText('สาธิต');
    await expect(page.locator('.school-card').first().locator('mark').filter({ hasText: 'นครปฐม' })).toBeVisible();
    await open(page, '/schools?q=' + encodeURIComponent('เชียงไหม่'));
    await ways(page).first().click();
    await expect(page).toHaveURL('/schools?q=' + encodeURIComponent('เชียงใหม่'));
    await expect(page.locator('.school-card').first()).toBeVisible();
});

test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false });
    test('the job search shows its results and still searches', async ({ page }) => {
        await page.goto('/jobs');
        await expect(page.locator('.job-card').first()).toBeVisible();
        await expect(page.locator('.loading-state')).toBeHidden();
        await page.locator('#search-q').fill('ปฐมวัย');
        await page.getByRole('search').locator('.console-submit').click();
        expect(param(page, 'q')).toBe('ปฐมวัย');
        await expect(page.locator('.job-card').first()).toContainText('ปฐมวัย');
    });
});
