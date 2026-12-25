import { test, expect, type Page } from '@playwright/test';

const results = '/jobs?q=' + encodeURIComponent('ครู') + '&page=2';
const card = (page: Page) => page.locator('.job-card').nth(3);
const bookmark = (page: Page, title: string) => page.locator('.job-card').filter({ has: page.locator(`a[href="${title}"]`) }).locator('.bookmark');

/** Presses save as a visitor on the second page of a search, and returns the job's address. */
async function saveSignedOut(page: Page) {
    await page.goto(results);
    const href = (await card(page).locator('.job-title-link').getAttribute('href'))!;
    await card(page).getByRole('button', { name: 'บันทึกงาน' }).click();
    await expect(page).toHaveURL(/\/login\?/);
    await expect(page.locator('main')).toContainText('เพื่อบันทึกงานนี้');
    return href;
}
async function signIn(page: Page, email: string) {
    await page.locator('input[name=email]').fill(email);
    await page.locator('input[name=password]').fill('TeachMatch!2026');
    await page.getByRole('button', { name: 'เข้าสู่ระบบ', exact: true }).click();
}
async function expectSaved(page: Page, job: string) {
    await expect(page).toHaveURL(results);
    await expect(bookmark(page, job)).toHaveAttribute('aria-pressed', 'true');
    // Back where they were, not at the top of the list.
    await expect(bookmark(page, job)).toBeFocused();
    await expect(bookmark(page, job)).toBeInViewport();
}

test('a job saved before signing in is saved, and stays saved the second time', async ({ page }) => {
    for (let time = 1; time <= 2; time++) {
        const job = await saveSignedOut(page);
        await signIn(page, 'teacher@teachmatch.local');
        await expectSaved(page, job);
        await page.goto('/teacher/saved');
        await expect(page.locator(`a[href="${job}"]`).first()).toBeVisible();
        await page.context().clearCookies();
    }
});

test('a job saved before having an account is saved once the account is made', async ({ page }) => {
    const job = await saveSignedOut(page);
    await page.getByRole('link', { name: 'สร้างบัญชีได้ที่นี่' }).click();
    await expect(page.locator('main')).toContainText('บันทึกงานที่คุณเลือก');
    // Looking at the school form and coming back does not lose the job.
    await page.getByRole('radio', { name: /ฉันเป็นโรงเรียน/ }).check({ force: true });
    await page.getByRole('radio', { name: /ฉันเป็นคุณครู/ }).check({ force: true });
    await page.reload();
    await page.locator('input[name=name]').fill('คุณครูทดสอบบันทึกงาน');
    await page.locator('input[name=email]').fill(`save-${Date.now()}@example.test`);
    await page.locator('input[name=password]').fill('TeachMatch!2026');
    await page.locator('input[name=consent]').check();
    await page.getByRole('button', { name: 'สร้างบัญชีคุณครู' }).click();
    await expectSaved(page, job);
});

test('a school that signs in there goes back to the results, where the card says why nothing is saved', async ({ page }) => {
    const job = await saveSignedOut(page);
    await signIn(page, 'school@teachmatch.local');
    await expect(page).toHaveURL(results);
    const reason = page.locator('.job-card').filter({ has: page.locator(`a[href="${job}"]`) }).getByRole('alert');
    await expect(reason).toHaveText('บันทึกได้เฉพาะบัญชีคุณครู');
    await expect(reason).toBeFocused();
    await expect(reason).toBeInViewport();
    await expect(page.getByRole('button', { name: 'บันทึกงาน' })).toHaveCount(0);
});
