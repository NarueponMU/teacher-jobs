import { test, expect } from '@playwright/test';
import { button, newSchool, post } from './hiring';
import { open } from './open';

test('a post pays between 1 and 500,000 baht, or leaves the salary open', async ({ page }) => {
    const title = `ครูที่ระบุเงินเดือน ${Date.now()}`, school = await newSchool(page, 'ที่ระบุเงินเดือน');
    const next = button(page, 'ถัดไป'), [least, most] = ['salary_min', 'salary_max'].map(name => page.locator(`input[name=${name}]`));
    const accepted = (field: typeof least) => field.evaluate((input: HTMLInputElement) => input.validity.valid);
    await open(page, '/school/jobs/new');
    await page.locator('input[name=title]').fill(title);
    await page.locator('select[name=subject_id]').selectOption('math');
    await page.locator('select[name=level]').selectOption({ label: 'ประถมศึกษา' });
    await next.click();
    await next.click();
    await page.locator('textarea[name=description]').fill('ประกาศสมมติสำหรับทดสอบช่วงเงินเดือนในประกาศ');
    for (const [min, max, right] of [['0', '0', false], ['0', '20000', false], ['20000', '500001', false], ['500001', '500001', false], ['20000', '500000', true], ['1', '1', true], ['', '', true]] as const) {
        await least.fill(min);
        await most.fill(max);
        expect(await accepted(least) && await accepted(most), `${min} to ${max}`).toBe(right);
        if (!right) {
            await next.click();
            await expect(least).toBeVisible();
        }
    }
    await next.click();
    await next.click();
    await expect(page.locator('.read-only-info')).toContainText('เงินเดือนตามตกลง');

    // Whatever sends it, the server keeps to the same limits and says what to do.
    const data = { school_id: school.id, title, subject_id: 'math', level: 'ประถมศึกษา', description: 'ประกาศสมมติสำหรับทดสอบช่วงเงินเดือน', requirements: '', min_years: 0, requires_license: false,
        job_type: 'งานประจำ', vacancies: 1, skills: [], fields: [], opens_at: new Date().toISOString(), closes_at: new Date(Date.now() + 86400000).toISOString() };
    for (const [salary_min, salary_max] of [[0, 0], [20000, 3000000000]]) {
        const refused = await page.request.post('/api/jobs', { headers: { origin: 'http://localhost:3100' }, data: { ...data, salary_min, salary_max } });
        expect([refused.status(), (await refused.json()).error]).toEqual([400, 'ระบุเงินเดือนได้ตั้งแต่ 1 ถึง 500,000 บาท ถ้าเป็น ‘ตามตกลง’ ให้เว้นว่างทั้งสองช่อง']);
    }
    await post(page, 'jobs', { ...data, salary_min: 1, salary_max: 500000 });
});
