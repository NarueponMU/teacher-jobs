import { test, expect } from '@playwright/test';

test('homepage heading reads as one sentence and its chalk tick is decorative', async ({ page }) => {
    await page.goto('/');
    // The search is usable at once: the load sequence never holds it back.
    await expect(page.locator('#search-q')).toBeVisible();
    await expect(page.locator('#search-q')).toBeEditable();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('หางานสอนที่ใช่ในโรงเรียนที่ตรวจสอบแล้ว');
    await expect(page.locator('.home-hero h1 .hero-chalk')).toHaveAttribute('aria-hidden', 'true');
});

/** How much taller the hero is than its visible frame: the extra scroll the desktop dive adds. */
async function heroExtraHeight(page: import('@playwright/test').Page) {
    return page.evaluate(() => {
        const hero = document.querySelector('.home-hero')!.getBoundingClientRect().height;
        const frame = document.querySelector('.home-hero-inner')!.getBoundingClientRect().height;
        return hero - frame;
    });
}

test('desktop hero pins for the dive', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    expect(await heroExtraHeight(page)).toBeGreaterThanOrEqual(600);
});

test('reduced motion keeps the hero at its normal length', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    expect(await heroExtraHeight(page)).toBeLessThanOrEqual(1);
});

test('phones and short windows keep the hero at its normal length', async ({ page }) => {
    for (const [width, height] of [[390, 844], [1440, 650]]) {
        await page.setViewportSize({ width, height });
        await page.goto('/');
        expect(await heroExtraHeight(page), `${width}x${height}`).toBeLessThanOrEqual(1);
    }
});

test('the dive ends with the screen filling the view', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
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
    await page.goto('/');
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

const opacityOf = (page: import('@playwright/test').Page, selector: string) =>
    page.evaluate(s => getComputedStyle(document.querySelector(s)!).opacity, selector);

test('homepage cards wait below the fold until they scroll in', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const lastCard = '.home-jobs .note:last-child';
    expect(Number(await opacityOf(page, lastCard))).toBeLessThan(1);
    await page.locator(lastCard).evaluate(el => el.scrollIntoView({ block: 'center' }));
    await expect.poll(() => opacityOf(page, lastCard)).toBe('1');
});

test('reduced motion shows every homepage section without waiting', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    for (const selector of ['.home-jobs .note:last-child', '.home-subjects .subject-index-icon', '.schools-section .verified svg'])
        expect(await opacityOf(page, selector), selector).toBe('1');
});

test('every homepage section is fully visible once scrolled past', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    for (let y = 0; y < 8000; y += 400) {
        await page.evaluate(top => window.scrollTo(0, top), y);
        await page.waitForTimeout(30);
    }
    for (const selector of ['.home-jobs .note', '.home-subjects .subject-index-icon', '.schools-section .verified svg', '.schools-section .school-card'])
        await expect.poll(() => opacityOf(page, selector), selector).toBe('1');
});

test('keyboard focus in the openings is never hidden behind the hero', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.locator('.mb-more').focus();
    await page.keyboard.press('Tab');
    const focused = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement;
        const box = el.getBoundingClientRect();
        const top = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
        return { inJobs: !!el.closest('.home-jobs'), onTop: !!top && (top === el || el.contains(top)) };
    });
    expect(focused.inJobs).toBe(true);
    expect(focused.onTop).toBe(true);
    expect(await opacityOf(page, '.home-jobs .note')).toBe('1');
});
