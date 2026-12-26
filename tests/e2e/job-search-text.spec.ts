import { test, expect } from '@playwright/test';

test('a place typed as the search text finds its jobs, and the card shows why', async ({ page }) => {
    await page.goto('/jobs?q=เชียงใหม่');
    const cards = page.locator('.job-card');
    expect(await cards.count()).toBeGreaterThan(0);
    for (const card of await cards.all())
        await expect(card.locator('.job-location mark').last()).toHaveText('เชียงใหม่');
});

test('every card names its level, marked when the search asked for it', async ({ page }) => {
    await page.goto('/jobs?q=ครูคณิต ประถม');
    const tags = page.locator('.job-card').first().locator('.job-tags');
    await expect(tags.locator('mark').filter({ hasText: 'ประถม' })).toBeVisible();
    await page.goto('/jobs?q=คณิต');
    await expect(tags).toContainText(/ปฐมวัย|ประถมศึกษา|มัธยมศึกษา/);
    await expect(tags.locator('mark')).toHaveCount(0);
});

test('results stay on screen while everyday words are typed letter by letter', async ({ page }) => {
    await page.goto('/jobs');
    for (const word of ['ครูอังกฤษ', 'คณิต กรุงเทพ']) {
        await expect(async () => {
            await page.locator('#search-q').fill('');
            await page.locator('#search-q').pressSequentially(word, { delay: 30 });
            await expect(page).toHaveURL(url => url.searchParams.get('q') === word, { timeout: 3000 });
        }).toPass();
        await expect(page.locator('.job-card').first()).toBeVisible();
        await expect(page.locator('.job-empty')).toHaveCount(0);
    }
});
