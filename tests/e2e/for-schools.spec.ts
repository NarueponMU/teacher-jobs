import { test, expect, type Page } from '@playwright/test';
import { open } from './open';

const cta = (page: Page) => page.getByRole('main').getByRole('link', { name: 'ลงทะเบียนโรงเรียน' });
/** How many windows tall the tour is. */
const tourScreens = (page: Page) => page.evaluate(() => document.querySelector('.fs-tour')!.getBoundingClientRect().height / window.innerHeight);
/** Scroll to a share (0 to 1) of the pinned tour. */
const scrollTour = (page: Page, share: number) => page.evaluate(p => {
    const box = document.querySelector('.fs-tour')!.getBoundingClientRect();
    window.scrollTo({ top: window.scrollY + box.top + (box.height - window.innerHeight) * p, behavior: 'instant' });
}, share);
const opacityOf = (page: Page, selector: string) => page.evaluate(s => Number(getComputedStyle(document.querySelector(s)!).opacity), selector);

test('registering is one click away on the first screen', async ({ page }) => {
    for (const [width, height] of [[1440, 900], [1280, 720], [390, 844]]) {
        await page.setViewportSize({ width, height });
        await open(page, '/for-schools');
        await expect(cta(page).first()).toBeInViewport({ ratio: 1 });
        await expect(cta(page).first()).toHaveAttribute('href', '/register?role=SCHOOL');
    }
});

test('the sample is labelled and its score adds up', async ({ page }) => {
    await open(page, '/for-schools');
    await expect(page.locator('.fs-window')).toHaveCount(5);
    await expect(page.locator('.fs-window .fs-sample')).toHaveCount(5);
    const points = await page.locator('.fs-criteria [data-points]').evaluateAll(els => els.map(el => Number((el as HTMLElement).dataset.points)));
    expect(points).toHaveLength(7);
    await expect(page.locator('.fs-score .sr-only')).toHaveText(`${points.reduce((a, b) => a + b, 0)} จาก 100 คะแนน`);
});

test('desktop pins one window and the score has the longest stay', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, '/for-schools');
    expect(await tourScreens(page)).toBeGreaterThan(5);
    await scrollTour(page, .5);
    const top = await page.locator('.fs-stage').evaluate(el => el.getBoundingClientRect().top);
    expect(Math.abs(top)).toBeLessThanOrEqual(1);
    // One heading at a time: the score's is up from 54% to 80% and no other is.
    for (const share of [.56, .68, .8]) {
        await scrollTour(page, share);
        await expect.poll(() => opacityOf(page, '.fs-score-act .fs-copy')).toBe(1);
        for (const other of ['.fs-draft h1', '.fs-verify .fs-copy', '.fs-inbox .fs-copy', '.fs-decide .fs-copy'])
            expect(await opacityOf(page, other), `${other} at ${share}`).toBe(0);
    }
    // The button never leaves while the story runs, and nothing covers it.
    const clickable = await cta(page).first().evaluate(el => {
        const box = el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2));
    });
    expect(clickable).toBe(true);
});

test('the score is assembled by the scroll', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, '/for-schools');
    const last = '.fs-criteria li:last-child';
    await scrollTour(page, .56);
    await expect.poll(() => opacityOf(page, last)).toBeLessThan(.1);
    await scrollTour(page, .8);
    await expect.poll(() => opacityOf(page, last)).toBe(1);
});

test('phones, short windows and reduced motion get every part in order, without a pin', async ({ page }) => {
    for (const [width, height, motion] of [[390, 844, 'no-preference'], [820, 1180, 'no-preference'], [1440, 650, 'no-preference'], [1440, 900, 'reduce']] as const) {
        await page.emulateMedia({ reducedMotion: motion });
        await page.setViewportSize({ width, height });
        await open(page, '/for-schools');
        const label = `${width}x${height} ${motion}`;
        expect(await page.locator('.fs-stage').evaluate(el => getComputedStyle(el).position), label).not.toBe('sticky');
        const tops = await page.locator('.fs-window').evaluateAll(els => els.map(el => el.getBoundingClientRect().top));
        expect(tops, label).toEqual([...tops].sort((a, b) => a - b));
        expect(new Set(tops).size, label).toBe(5);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), label).toBeLessThanOrEqual(0);
    }
});

test('reduced motion shows everything at once', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, '/for-schools');
    const hidden = await page.locator('.fs-tour *').evaluateAll(els => els.filter(el => getComputedStyle(el).opacity !== '1').map(el => el.className));
    expect(hidden).toEqual([]);
});
