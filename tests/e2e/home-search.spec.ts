import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import { open } from './open';

const results = (page: Page) => page.locator('.home-hero .search-handoff');
const count = async (page: Page) => Number((await results(page).innerText()).match(/(\d+) ตำแหน่ง/)?.[1]);

test('the homepage search is the one from the jobs page, without a button', async ({ page }) => {
    await open(page, '/');
    const search = page.getByRole('search', { name: 'ค้นหางาน' });
    await expect(search.getByLabel('คำค้น')).toBeVisible();
    await expect(search.getByRole('combobox', { name: 'จังหวัด' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'ค้นหางาน', exact: true })).toHaveCount(0);
});

test('typing shows the matching openings on the laptop, as many as the jobs page finds', async ({ page }) => {
    await open(page, '/');
    await expect(async () => {
        await page.locator('#search-q').fill('คณิตศาสตร์');
        await expect(page).toHaveURL(url => url.pathname === '/' && url.searchParams.get('q') === 'คณิตศาสตร์', { timeout: 3000 });
    }).toPass();
    await expect(results(page)).toContainText('ดูงานที่พบ');
    await expect(page.locator('#latest-jobs-title')).toHaveText('งานที่พบ');
    const rows = await page.locator('.mb-list a').evaluateAll(links => links.map(link => link.getAttribute('href')));
    expect(rows.length).toBeGreaterThan(0);
    const found = await count(page);
    expect(found).toBeGreaterThan(0);
    await results(page).getByRole('link').click();
    await expect(page.locator('#job-results-title')).toHaveText(`พบ ${found} ตำแหน่งงาน`);
    // The same openings, and not only their number. The word may be the subject's, and in no title.
    for (const href of rows)
        await expect(page.locator(`.job-title-link[href="${href}"]`)).toBeVisible();
});

test('Enter opens the jobs page with both fields, and Back keeps the search', async ({ page }) => {
    await open(page, '/');
    await expect(async () => {
        await page.locator('#search-province').fill('กรุงเทพมหานคร');
        await page.locator('#search-province').press('Enter');
        await expect(page).toHaveURL(/\/\?province=/, { timeout: 3000 });
    }).toPass();
    await page.locator('#search-q').fill('ครู');
    await expect(page).toHaveURL(url => url.pathname === '/' && url.searchParams.get('q') === 'ครู');
    await page.locator('#search-q').press('Enter');
    await expect(page).toHaveURL(url => url.pathname === '/jobs' && url.searchParams.get('q') === 'ครู' && url.searchParams.get('province') === 'กรุงเทพมหานคร');
    await page.goBack();
    await expect(page).toHaveURL(url => url.pathname === '/');
    await expect(page.locator('#search-q')).toHaveValue('ครู');
    await expect(page.locator('#search-province')).toHaveValue('กรุงเทพมหานคร');
});

test('Enter right after typing searches for what is in the box', async ({ page }) => {
    await open(page, '/');
    await expect(async () => {
        await open(page, '/');
        await page.locator('#search-q').fill('ศิลปะ');
        await page.locator('#search-q').press('Enter');
        await expect(page).toHaveURL(url => url.pathname === '/jobs' && url.searchParams.get('q') === 'ศิลปะ', { timeout: 5000 });
    }).toPass();
});

test('a search with no match says so and still leads to every opening', async ({ page }) => {
    await open(page, '/?q=ไม่มีคำนี้แน่นอน');
    await expect(results(page)).toContainText('ไม่พบงานที่ตรง');
    await expect(results(page).getByRole('link')).toHaveAttribute('href', '/jobs');
    await expect(page.locator('.mb-empty')).toContainText('ไม่พบงานที่ตรง');
    // The board is not the results: it keeps showing what is open.
    await expect(page.locator('.home-jobs .note').first()).toBeAttached();
});

test('every note on the board names its subject in the colour its tile uses', async ({ page }) => {
    await open(page, '/');
    const notes = page.locator('.home-jobs .note');
    expect(await notes.count()).toBeGreaterThan(0);
    expect(await notes.count()).toBeLessThanOrEqual(6);
    for (const note of await notes.all()) {
        await expect(note.locator('.note-subject')).not.toBeEmpty();
        const subject = await note.getAttribute('data-subject');
        const tile = page.locator(`.subject-index [data-subject="${subject}"]`);
        if (await tile.count())
            expect(await note.locator('.job-note').evaluate(el => getComputedStyle(el).backgroundColor))
                .toBe(await tile.locator('a').evaluate(el => getComputedStyle(el).backgroundColor));
    }
});

test('subject names can be read as soon as their tiles are on screen', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, '/');
    await page.locator('.subject-index').evaluate(el => window.scrollTo(0, el.getBoundingClientRect().bottom + scrollY - innerHeight));
    for (const name of await page.locator('.subject-index-name').all())
        expect(await name.evaluate(el => el.checkVisibility({ opacityProperty: true }) && getComputedStyle(el).opacity)).toBe('1');
});

test('the hero starts on the same line as the menu and the sections below', async ({ page }) => {
    for (const width of [1100, 1200, 1280, 1440, 1920]) {
        await page.setViewportSize({ width, height: 900 });
        await open(page, '/');
        await page.waitForTimeout(1200);
        const [brand, headline, board] = await page.evaluate(() => ['.site-bar .brand', '.home-hero h1', '.home-jobs']
            .map(selector => { const el = document.querySelector(selector)!; return el.getBoundingClientRect().left + parseFloat(getComputedStyle(el).paddingLeft); }));
        expect(Math.abs(headline - brand), `${width}: menu`).toBeLessThanOrEqual(1);
        expect(Math.abs(headline - board), `${width}: board`).toBeLessThanOrEqual(1);
    }
});
