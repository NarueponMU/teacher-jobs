import { test, expect, type Page } from '@playwright/test';
import { open } from './open';

/** Jump every running animation to its end, so the resting page can be checked without waiting. */
const finish = (page: Page) => page.evaluate(() => document.getAnimations().forEach(a => a.finish()));
const opacityOf = (page: Page, selector: string) => page.evaluate(s => Number(getComputedStyle(document.querySelector(s)!).opacity), selector);
const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

test('says who we are, what counts and what the check means, then the shared footer', async ({ page }) => {
    await open(page, '/about');
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { level: 1 })).toHaveText('โอกาสที่ดี เริ่มต้นจากการรู้จักกัน');
    await expect(main.getByRole('heading', { level: 2 })).toHaveText(['เราดูที่ความสามารถ', 'เราตรวจโรงเรียนก่อน']);
    await expect(main.locator('.about-used li')).toHaveCount(7);
    await expect(main.locator('.about-unused li')).toHaveText(['เพศ', 'อายุ', 'ศาสนา', 'รูปลักษณ์']);
    await expect(main).toContainText('ไม่ใช่การรับรองคุณภาพ');
    await expect(main).toContainText('ข้อมูลสมมติทั้งหมด');
    await expect(main.getByRole('link', { name: 'สำรวจตำแหน่งงาน' })).toHaveAttribute('href', '/jobs');
    await expect(page.locator('.site-footer')).toHaveCount(1);
});

test('the opening plays once and rests on the open book', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, '/about');
    // At the start the two halves fill the stage, edge to edge.
    const cover = await page.evaluate(() => {
        document.getAnimations().forEach(a => { a.pause(); a.currentTime = 0; });
        const stage = document.querySelector('.about-stage')!.getBoundingClientRect();
        return [[.01, .01], [.99, .01], [.01, .99], [.99, .99]].every(([x, y]) => {
            const px = stage.left + stage.width * x, py = stage.top + stage.height * y;
            return [...document.querySelectorAll('.about-half')].some(half => {
                const b = half.getBoundingClientRect();
                return px >= b.left && px <= b.right && py >= b.top && py <= b.bottom;
            });
        });
    });
    expect(cover).toBe(true);
    await finish(page);
    expect(await opacityOf(page, '.about-copy')).toBe(1);
    expect(await opacityOf(page, '.about-lead')).toBe(0);
    const loops = await page.evaluate(() => document.getAnimations().filter(a => a.effect?.getTiming().iterations === Infinity).length);
    expect(loops).toBe(0);
});

test('each paper stands up when it is reached', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await open(page, '/about');
    const paper = page.locator('.about-stand').first();
    await expect(paper).toHaveAttribute('data-reveal', 'wait');
    await paper.scrollIntoViewIfNeeded();
    await expect(paper).toHaveAttribute('data-reveal', 'play');
    await expect.poll(() => opacityOf(page, '.about-seal')).toBe(1);
});

test('reduced motion shows the finished page at once', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, '/about');
    await expect(page.locator('[data-reveal]')).toHaveCount(0);
    expect(await opacityOf(page, '.about-copy')).toBe(1);
    expect(await opacityOf(page, '.about-lead')).toBe(0);
    expect(await opacityOf(page, '.about-seal')).toBe(1);
});

test('fits every width, with the button on the first screen', async ({ page }) => {
    for (const [width, height] of [[360, 740], [390, 844], [820, 1180], [1024, 768], [1440, 900], [1920, 1080]]) {
        await page.setViewportSize({ width, height });
        await open(page, '/about');
        expect(await overflow(page), `${width} at the start`).toBeLessThanOrEqual(0);
        await finish(page);
        expect(await overflow(page), `${width} at rest`).toBeLessThanOrEqual(0);
        await expect(page.getByRole('main').getByRole('link', { name: 'สำรวจตำแหน่งงาน' })).toBeInViewport({ ratio: 1 });
        const clash = await page.evaluate(() => {
            const button = document.querySelector('.about-copy .btn')!.getBoundingClientRect();
            const school = document.querySelector('.about-school')!.getBoundingClientRect();
            return button.right > school.left && button.bottom > school.top;
        });
        expect(clash, `button over the school at ${width}`).toBe(false);
    }
});
