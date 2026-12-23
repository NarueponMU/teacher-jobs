import { test, expect, type Page } from '@playwright/test';
import { open } from './open';

test('homepage heading reads as one sentence and its chalk tick is decorative', async ({ page }) => {
    await open(page, '/');
    // The search is usable at once: the load sequence never holds it back.
    await expect(page.locator('#search-q')).toBeVisible();
    await expect(page.locator('#search-q')).toBeEditable();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('หางานสอนที่ใช่ในโรงเรียนที่ตรวจสอบแล้ว');
    await expect(page.locator('.home-hero h1 .hero-chalk')).toHaveAttribute('aria-hidden', 'true');
});

/** How much taller the hero is than its visible frame: the extra scroll the desktop dive adds. */
async function heroExtraHeight(page: Page) {
    return page.evaluate(() => {
        const hero = document.querySelector('.home-hero')!.getBoundingClientRect().height;
        const frame = document.querySelector('.home-hero-inner')!.getBoundingClientRect().height;
        return hero - frame;
    });
}

test('desktop hero pins for the dive', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, '/');
    expect(await heroExtraHeight(page)).toBeGreaterThanOrEqual(600);
});

test('reduced motion keeps the hero at its normal length', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, '/');
    expect(await heroExtraHeight(page)).toBeLessThanOrEqual(1);
});

test('phones and short windows keep the hero at its normal length', async ({ page }) => {
    for (const [width, height] of [[390, 844], [1440, 650]]) {
        await page.setViewportSize({ width, height });
        await open(page, '/');
        expect(await heroExtraHeight(page), `${width}x${height}`).toBeLessThanOrEqual(1);
    }
});

test('the dive ends with the screen filling the view', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, '/');
    // The end of the dive: the hero's bottom edge reaches the bottom of the window.
    await page.evaluate(() => {
        const hero = document.querySelector('.home-hero')!.getBoundingClientRect();
        window.scrollTo(0, window.scrollY + hero.bottom - window.innerHeight);
    });
    await expect.poll(() => page.evaluate(() => new DOMMatrix(getComputedStyle(document.querySelector('.mb-float')!).transform).a)).toBeGreaterThanOrEqual(2.5);
    await expect.poll(() => page.evaluate(() => getComputedStyle(document.querySelector('.home-hero-inner')!, '::after').opacity)).toBe('1');
});

test('the dive hands over to the job list in place', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, '/');
    await page.evaluate(() => {
        const hero = document.querySelector('.home-hero')!.getBoundingClientRect();
        window.scrollTo(0, window.scrollY + hero.bottom - window.innerHeight);
    });
    // The screen has become the page: the hero is gone and the openings heading is already near the top.
    await expect.poll(() => page.evaluate(() => getComputedStyle(document.querySelector('.home-hero')!).visibility)).toBe('hidden');
    const headingTop = await page.evaluate(() => document.querySelector('.home-jobs h2')!.getBoundingClientRect().top);
    expect(headingTop).toBeGreaterThanOrEqual(0);
    expect(headingTop).toBeLessThan(450);
    // Every note can be read already; only the end of its swing is left to the next bit of scrolling.
    for (const note of await page.locator('.home-jobs .note').all())
        await expect.poll(() => note.evaluate(el => getComputedStyle(el).opacity)).toBe('1');
});

const opacityOf = (page: Page, selector: string) =>
    page.evaluate(s => getComputedStyle(document.querySelector(s)!).opacity, selector);

test('homepage cards wait below the fold until they scroll in', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, '/');
    const lastCard = '.home-jobs .note:last-child';
    expect(Number(await opacityOf(page, lastCard))).toBeLessThan(1);
    await page.locator(lastCard).evaluate(el => el.scrollIntoView({ block: 'center' }));
    await expect.poll(() => opacityOf(page, lastCard)).toBe('1');
});

/** Subjects whose picture has not finished rising out of its pocket. */
const sunkenPictures = (page: Page) => page.locator('.subject-index li').evaluateAll(tiles => tiles
    .filter(tile => ![...tile.querySelectorAll('.paper-art > g')].length || [...tile.querySelectorAll('.paper-art > g')].some(part => !['none', '0px'].includes(getComputedStyle(part).translate)))
    .map(tile => tile.getAttribute('data-subject')));

test('reduced motion shows every homepage section without waiting', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, '/');
    for (const selector of ['.home-jobs .note:last-child', '.schools-section .verified svg'])
        expect(await opacityOf(page, selector), selector).toBe('1');
    expect(await sunkenPictures(page)).toEqual([]);
});

test('every homepage section is fully visible once scrolled past', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, '/');
    for (let y = 0; y < 8000; y += 400) {
        await page.evaluate(top => window.scrollTo(0, top), y);
        await page.waitForTimeout(30);
    }
    for (const selector of ['.home-jobs .note', '.schools-section .verified svg', '.schools-section .school-card'])
        await expect.poll(() => opacityOf(page, selector), selector).toBe('1');
    await expect.poll(() => sunkenPictures(page)).toEqual([]);
});

test('a subject picture is complete as soon as its whole tile is on screen', async ({ page }) => {
    await page.setViewportSize({ width: 820, height: 1100 });
    await open(page, '/');
    await page.locator('.subject-index').evaluate(el => window.scrollTo(0, el.getBoundingClientRect().bottom + scrollY - innerHeight + 1));
    await expect.poll(() => sunkenPictures(page)).toEqual([]);
});

test('keyboard focus in the openings is never hidden behind the hero', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, '/');
    await page.locator('.mb-more').focus();
    await page.keyboard.press('Tab');
    const focused = () => page.evaluate(() => {
        const el = document.activeElement as HTMLElement;
        const box = el.getBoundingClientRect();
        const top = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
        return { inJobs: !!el.closest('.home-jobs'), onTop: !!top && (top === el || el.contains(top)) };
    });
    // With nothing open the first link is further down, and the page takes a moment to scroll to it.
    await expect.poll(focused).toEqual({ inJobs: true, onTop: true });
    expect(await opacityOf(page, '.home-jobs .note')).toBe('1');
});
