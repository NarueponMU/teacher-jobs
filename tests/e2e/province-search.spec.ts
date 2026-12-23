import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';

const field = (page: Page) => page.getByRole('combobox', { name: 'จังหวัด', exact: true });
const list = (page: Page) => page.getByRole('listbox', { name: 'จังหวัด' });
const province = (page: Page) => new URL(page.url()).searchParams.get('province');

/** Types once the page answers: the first keys can land before React has taken over the field. */
async function type(page: Page, text: string) {
    await expect(async () => {
        await field(page).fill('');
        await field(page).fill(text);
        await expect(list(page)).toBeVisible({ timeout: 1000 });
    }).toPass();
}

for (const path of ['/', '/jobs', '/schools']) {
    test(`${path}: a province can be typed, picked and taken back`, async ({ page }) => {
        await page.goto(path);
        await expect(field(page)).toHaveAttribute('placeholder', 'ทุกจังหวัด');
        await type(page, 'เชียง');
        await expect(list(page).getByRole('option')).toHaveText(['เชียงราย', 'เชียงใหม่']);
        // Typing only narrows the list; the search runs when a province is chosen.
        expect(province(page)).toBeNull();
        await field(page).press('ArrowDown');
        await field(page).press('Enter');
        await expect(page).toHaveURL(url => url.pathname === path && url.searchParams.get('province') === 'เชียงใหม่');
        await expect(field(page)).toHaveValue('เชียงใหม่');
        await expect(list(page)).toBeHidden();

        await field(page).click();
        await list(page).getByRole('option', { name: 'ทุกจังหวัด' }).click();
        await expect(page).toHaveURL(url => url.pathname === path && !url.searchParams.has('province'));
        await expect(field(page)).toHaveValue('');
    });
}

for (const size of [{ width: 1440, height: 900 }, { width: 1280, height: 720 }, { width: 1280, height: 640 }, { width: 390, height: 844 }, { width: 375, height: 667 }]) {
    for (const path of ['/', '/jobs', '/schools']) {
        test(`${path} at ${size.width}x${size.height}: the open list is not cut off or covered`, async ({ page }) => {
            await page.setViewportSize(size);
            await page.goto(path);
            // The dev server's own badge sits in the bottom corner.
            await page.addStyleTag({ content: 'nextjs-portal { display: none }' });
            await type(page, 'น');
            await page.waitForTimeout(700);
            const hidden = await list(page).evaluate(el => {
                const box = el.getBoundingClientRect();
                const points = [[box.left + 12, box.top + 12], [box.right - 24, box.top + 12], [box.left + 12, box.bottom - 12], [box.right - 24, box.bottom - 12]];
                return points.filter(([x, y]) => !el.contains(document.elementFromPoint(x, y))).map(point => point.map(Math.round));
            });
            expect(hidden).toEqual([]);
            // Scrolling the homepage plays the hero's animation, which would fade the search and its list.
            if (path === '/')
                expect(await page.evaluate(() => scrollY)).toBe(0);
            expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
        });
    }
}

test('short names people use find their province', async ({ page }) => {
    await page.goto('/jobs');
    for (const [typed, name] of [['กทม', 'กรุงเทพมหานคร'], ['กทม.', 'กรุงเทพมหานคร'], ['โคราช', 'นครราชสีมา'], ['อยุธยา', 'พระนครศรีอยุธยา']]) {
        await type(page, typed);
        await expect(list(page).getByRole('option').first(), typed).toHaveText(name);
    }
});

test('leaving the field without choosing keeps the province already searched', async ({ page }) => {
    await page.goto('/jobs?province=กรุงเทพมหานคร');
    await expect(field(page)).toHaveValue('กรุงเทพมหานคร');
    await type(page, 'ไม่มีจังหวัดนี้');
    await expect(page.getByText('ไม่พบจังหวัดที่ตรงกับ')).toBeVisible();
    await field(page).press('Escape');
    await expect(field(page)).toHaveValue('กรุงเทพมหานคร');
    await type(page, 'ไม่มีจังหวัดนี้');
    await page.locator('#search-q').click();
    await expect(field(page)).toHaveValue('กรุงเทพมหานคร');
    expect(province(page)).toBe('กรุงเทพมหานคร');
});

test('opening and leaving the field does not search again', async ({ page }) => {
    await page.goto('/jobs');
    await type(page, 'ก');
    await field(page).fill('');
    let searches = 0;
    page.on('request', request => { if (request.headers()['rsc'] && new URL(request.url()).pathname === '/jobs') searches++; });
    await page.locator('#search-q').click();
    await page.waitForTimeout(500);
    expect(searches).toBe(0);
});

test('Enter in either field on another page opens the jobs page', async ({ page }) => {
    await page.goto('/');
    await type(page, 'กทม');
    await field(page).press('Enter');
    await expect(page).toHaveURL(url => url.pathname === '/' && url.searchParams.get('province') === 'กรุงเทพมหานคร');
    // The first Enter picked the province; with the list closed, the next one submits the search.
    await field(page).press('Enter');
    await expect(page).toHaveURL(url => url.pathname === '/jobs' && url.searchParams.get('province') === 'กรุงเทพมหานคร');
});
