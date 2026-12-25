import { test, expect, type Page } from '@playwright/test';
import { stoodStill } from './for-schools-tools';
import { arrived, login, open, type Who } from './open';

const entries: Record<Who, string[]> = {
    teacher: ['ภาพรวม', 'ค้นหางาน', 'ค้นหาโรงเรียน', 'งานที่บันทึก', 'ใบสมัคร'],
    school: ['ภาพรวม', 'ประกาศงาน', 'ผู้สมัคร', 'นัดสัมภาษณ์', 'ค้นหาครู'],
    admin: ['ภาพรวม', 'โรงเรียน', 'ผู้ใช้งาน', 'ประกาศงาน', 'ประวัติ'],
};
const mainMenu = (page: Page) => page.getByRole('banner').getByRole('navigation', { name: 'เมนูหลัก' });
const dock = (page: Page) => page.locator('.dock');
const bar = (page: Page) => page.locator('.site-header');
const barTop = (page: Page) => bar(page).evaluate(el => el.getBoundingClientRect().bottom);

for (const who of ['teacher', 'school', 'admin'] as const) {
    test(`a ${who} has the same menu on their own pages and on public ones`, async ({ page }) => {
        // Visiting first caches the visitor's bar: signing in must replace it.
        await open(page, '/');
        await expect(mainMenu(page).getByRole('link')).toHaveText(['ค้นหางาน', 'ค้นหาโรงเรียน', 'สำหรับโรงเรียน']);
        await page.getByRole('banner').getByRole('link', { name: 'เข้าสู่ระบบ' }).click();
        await expect(page).toHaveURL(/\/login$/);
        await expect(bar(page)).toHaveCount(0);
        await login(page, who);
        await expect(mainMenu(page).getByRole('link')).toHaveText(entries[who]);
        await expect(mainMenu(page).locator('[aria-current=page]')).toHaveText('ภาพรวม');
        for (const address of ['/', '/jobs', '/schools', '/about']) {
            await open(page, address);
            await expect(mainMenu(page).getByRole('link')).toHaveText(entries[who]);
        }
        // Signing out hands the bar back to a visitor without a reload.
        await page.getByRole('button', { name: /^บัญชีของ/ }).click();
        await page.getByRole('button', { name: 'ออกจากระบบ' }).click();
        await expect(mainMenu(page).getByRole('link', { name: 'สำหรับโรงเรียน' })).toBeVisible();
    });
}

test('the account menu opens, closes and gives focus back', async ({ page }) => {
    await login(page, 'teacher');
    const toggle = page.getByRole('button', { name: /^บัญชีของ/ });
    const profile = page.getByRole('link', { name: 'โปรไฟล์ของฉัน' });
    await expect(profile).toBeHidden();
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(profile).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(profile).toBeHidden();
    await expect(toggle).toBeFocused();
    await toggle.click();
    await page.getByRole('heading', { level: 1 }).click();
    await expect(profile).toBeHidden();
    await toggle.click();
    await profile.click();
    await expect(page).toHaveURL(/\/teacher\/profile$/);
    await expect(profile).toBeHidden();
    await expect(mainMenu(page).locator('[data-chosen]')).toHaveCount(0);
});

test('the stroke follows the chosen entry from page to page', async ({ page }) => {
    await login(page, 'teacher');
    const header = await bar(page).elementHandle();
    /** How far the visible part of the stroke is from the chosen label, on its two sides. */
    const miss = () => mainMenu(page).evaluate(nav => {
        const label = nav.querySelector('[data-chosen] .menu-label')!.getBoundingClientRect();
        const stroke = nav.querySelector<SVGSVGElement>('.menu-stroke')!;
        const box = stroke.getBoundingClientRect();
        const style = getComputedStyle(stroke);
        return Math.max(Math.abs(box.left + parseFloat(style.getPropertyValue('--strip-l')) - label.left),
            Math.abs(box.right - parseFloat(style.getPropertyValue('--strip-r')) - label.right));
    });
    for (const [name, address] of [['ใบสมัคร', /\/teacher\/applications$/], ['ค้นหางาน', /\/jobs$/], ['งานที่บันทึก', /\/teacher\/saved$/]] as const) {
        await mainMenu(page).getByRole('link', { name }).click();
        await expect(page).toHaveURL(address);
        await expect(mainMenu(page).locator('[data-chosen]')).toHaveText(name);
        await expect(mainMenu(page).getByRole('link', { name })).toHaveAttribute('aria-current', 'page');
        await expect.poll(miss).toBeLessThan(1.5);
    }
    // Going back is not mistaken for the entry last clicked there.
    await page.goBack();
    await expect(page).toHaveURL(/\/jobs$/);
    await expect(mainMenu(page).locator('[data-chosen]')).toHaveText('ค้นหางาน');
    // The bar was never replaced on the way.
    expect(await header!.evaluate(el => el.isConnected)).toBe(true);
});

test('a page outside the menu shows no stroke', async ({ page }) => {
    await login(page, 'school');
    await page.getByRole('button', { name: /^บัญชีของ/ }).click();
    await page.getByRole('link', { name: 'ดูประกาศงานบนเว็บ' }).click();
    await expect(page).toHaveURL(/\/jobs$/);
    await expect(mainMenu(page).locator('[data-chosen]')).toHaveCount(0);
    await expect(mainMenu(page).locator('.menu-stroke')).toHaveCSS('opacity', '0');
});

test('the bar leaves on the way down, returns on the way up and for the keyboard', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, '/jobs');
    await page.mouse.move(700, 600);
    await expect(bar(page)).toHaveAttribute('data-bar', 'top');
    await page.mouse.wheel(0, 700);
    await expect.poll(() => barTop(page)).toBeLessThanOrEqual(0);
    await page.mouse.wheel(0, -120);
    await expect(bar(page)).toHaveAttribute('data-bar', 'floating');
    await expect.poll(() => barTop(page)).toBeGreaterThan(70);
    await page.mouse.wheel(0, 300);
    await expect.poll(() => barTop(page)).toBeLessThanOrEqual(0);
    await page.getByRole('link', { name: 'TeachMatch หน้าหลัก' }).first().focus();
    await page.keyboard.press('Tab');
    await expect(mainMenu(page).getByRole('link').first()).toBeFocused();
    await expect.poll(() => barTop(page)).toBeGreaterThan(70);
});

for (const who of [null, 'teacher'] as const) for (const [width, height] of [[1470, 760], [390, 844]]) test(`the keyboard goes through the menu without moving the page: ${who ?? 'visitor'} at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    if (who)
        await login(page, who);
    // The dock is the same menu on a phone.
    const stops = page.locator('.site-header, .dock').locator('a, button').filter({ visible: true });
    for (const address of ['/', '/about', '/jobs']) {
        await open(page, address);
        await page.evaluate(() => window.scrollTo({ top: (document.documentElement.scrollHeight - innerHeight) / 2, behavior: 'instant' }));
        await expect(bar(page)).toHaveAttribute('data-bar', 'hidden');
        await stoodStill(page);
        const before = await page.evaluate(() => scrollY), moved: number[] = [];
        await page.keyboard.press('Tab');
        await expect(page.locator('.skip-link')).toBeFocused();
        for (const stop of await stops.all()) {
            await page.keyboard.press('Tab');
            await expect(stop).toBeFocused();
            await stoodStill(page);
            moved.push(Math.abs(await page.evaluate(() => scrollY) - before));
        }
        expect(moved.length).toBeGreaterThan(2);
        expect(Math.max(...moved), `${address} after each entry: ${moved.map(Math.round)}`).toBeLessThanOrEqual(1);
    }
});

test('a link to a heading stops below the bar', async ({ page }) => {
    for (const size of [{ width: 1470, height: 760 }, { width: 390, height: 844 }]) {
        await page.setViewportSize(size);
        await open(page, '/');
        await page.evaluate(() => { location.hash = 'steps-title'; });
        const top = () => page.locator('#steps-title').evaluate(el => el.getBoundingClientRect().top);
        await expect.poll(top).toBeLessThan(size.height / 2);
        await stoodStill(page);
        expect(await top(), `at ${size.width}`).toBeGreaterThanOrEqual(await bar(page).evaluate(el => (el as HTMLElement).offsetHeight));
    }
});

test('reduced motion never takes the bar away', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, '/jobs');
    await page.mouse.move(700, 600);
    await page.mouse.wheel(0, 700);
    await expect(bar(page)).toHaveAttribute('data-bar', 'hidden');
    expect(await barTop(page)).toBeGreaterThan(70);
});

test('a visitor on a phone has a full-screen menu', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, '/');
    const menu = page.locator('#phone-menu');
    await expect(menu).toBeHidden();
    await page.getByRole('button', { name: 'เปิดเมนู' }).click();
    await expect(menu.getByRole('link')).toHaveText(['ค้นหางาน', 'ค้นหาโรงเรียน', 'สำหรับโรงเรียน', 'สร้างบัญชี', 'เข้าสู่ระบบ']);
    await expect(page.locator('#main-content')).toHaveJSProperty('inert', true);
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(page.getByRole('button', { name: 'เปิดเมนู' })).toBeFocused();
    // Followed from the menu, a link leaves a page that works.
    await page.getByRole('button', { name: 'เปิดเมนู' }).click();
    await menu.getByRole('link', { name: 'ค้นหาโรงเรียน' }).click();
    await expect(page).toHaveURL(/\/schools$/);
    await expect(menu).toBeHidden();
    await expect(page.locator('#main-content')).toHaveJSProperty('inert', false);
    // Widened while open (a tablet turned on its side), the page is not left locked.
    await page.getByRole('button', { name: 'เปิดเมนู' }).click();
    await page.setViewportSize({ width: 1024, height: 700 });
    await expect(page.locator('#main-content')).toHaveJSProperty('inert', false);
    await expect(page.locator('html')).not.toHaveCSS('overflow', 'hidden');
    await expect(mainMenu(page).first()).toBeVisible();
});

test('a page that arrives after the phone menu was opened stays behind it', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, '/');
    await page.getByRole('button', { name: 'เปิดเมนู' }).click();
    // When the database is slow the page itself comes in under a menu opened over loading.tsx.
    await page.evaluate(() => {
        const late = document.createElement('main');
        late.id = 'main-content';
        late.className = 'late';
        document.body.append(late);
    });
    await expect(page.locator('main.late')).toHaveJSProperty('inert', true);
    await page.keyboard.press('Escape');
    await expect(page.locator('main.late')).toHaveJSProperty('inert', false);
});

test('signed in on a phone, the dock holds the five entries and clears the page end', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await login(page, 'teacher');
    await expect(dock(page).getByRole('link')).toHaveText(['ภาพรวม', 'ค้นหางาน', 'โรงเรียน', 'งานที่บันทึก', 'ใบสมัคร']);
    await dock(page).getByRole('link', { name: 'ใบสมัคร' }).click();
    await expect(page).toHaveURL(/\/teacher\/applications$/);
    await expect(dock(page).locator('[aria-current=page]')).toHaveText('ใบสมัคร');
    await arrived(page);
    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
    const [last, top] = await page.evaluate(() => [document.querySelector('.portal-footer a')!.getBoundingClientRect().bottom, document.querySelector('.dock')!.getBoundingClientRect().top]);
    expect(last).toBeLessThanOrEqual(top);
});

test('nothing is cut off or wider than the window at any size', async ({ page }) => {
    const fits = () => page.evaluate(() => {
        const wide = document.documentElement.scrollWidth > window.innerWidth;
        const bar = document.querySelector('.site-bar')!.getBoundingClientRect();
        const parts = [...document.querySelectorAll('.site-bar > *, .site-actions > *, .dock .menu-label')].map(el => el.getBoundingClientRect()).filter(box => box.width);
        const brand = document.querySelector('.site-bar .brand')!.getBoundingClientRect();
        const menu = document.querySelector('.site-menu')!.getBoundingClientRect();
        const labels = [...document.querySelectorAll('.dock .menu-label')].map(el => el.getBoundingClientRect()).filter(box => box.width);
        return { wide, inside: parts.every(box => box.left >= 0 && box.right <= Math.max(bar.right, window.innerWidth) + .5),
            apart: (!menu.width || menu.left >= brand.right) && labels.every((box, i) => !i || box.left >= labels[i - 1].right) };
    });
    const widths = [320, 360, 390, 768, 851, 900, 1024, 1440];
    for (const who of [null, 'teacher', 'school'] as const) {
        await page.setViewportSize({ width: 1440, height: 900 });
        if (who)
            await login(page, who);
        else
            await open(page, '/jobs');
        for (const width of widths) {
            await page.setViewportSize({ width, height: 800 });
            expect(await fits(), `${who ?? 'visitor'} at ${width}`).toEqual({ wide: false, inside: true, apart: true });
        }
        if (who)
            await page.context().clearCookies();
    }
});

test('merged pages keep their old addresses', async ({ page }) => {
    await login(page, 'teacher');
    await page.goto('/teacher/recommended');
    await expect(page).toHaveURL(/\/jobs\?sort=recommended$/);
    await expect(page.locator('#job-sort')).toHaveValue('recommended');
    await page.goto('/teacher/interviews');
    await expect(mainMenu(page).locator('[data-chosen]')).toHaveText('ใบสมัคร');
    const tabs = page.getByRole('navigation', { name: 'ใบสมัครและนัดสัมภาษณ์' });
    await expect(tabs.locator('[aria-current=page]')).toHaveText('นัดสัมภาษณ์');
    await tabs.getByRole('link', { name: 'ใบสมัคร' }).click();
    await expect(page).toHaveURL(/\/teacher\/applications$/);
    await page.context().clearCookies();
    await login(page, 'school');
    await page.goto('/school/verification');
    await page.getByRole('navigation', { name: 'ข้อมูลและการยืนยันโรงเรียน' }).getByRole('link', { name: 'ข้อมูลโรงเรียน' }).click();
    await expect(page).toHaveURL(/\/school\/profile$/);
});

test('an address that does not exist still has the menu', async ({ page }) => {
    const missing = page.getByRole('heading', { name: 'ไม่พบหน้าที่คุณกำลังมองหา' });
    expect((await page.goto('/no-such-page'))!.status()).toBe(404);
    await expect(missing).toBeVisible();
    await expect(mainMenu(page).getByRole('link')).toHaveText(['ค้นหางาน', 'ค้นหาโรงเรียน', 'สำหรับโรงเรียน']);
    await expect(mainMenu(page).locator('[data-chosen]')).toHaveCount(0);
    await mainMenu(page).getByRole('link', { name: 'ค้นหางาน' }).click();
    await expect(page).toHaveURL(/\/jobs$/);
    await expect(bar(page)).toHaveCount(1);
    // A missing job is a page of the site already: its bar must not come twice.
    await page.goto('/jobs/no-such-job');
    await expect(missing).toBeVisible();
    await expect(bar(page)).toHaveCount(1);
    await login(page, 'teacher');
    await page.goto('/no-such-page');
    await expect(mainMenu(page).getByRole('link')).toHaveText(entries.teacher);
    await expect(page.getByRole('button', { name: /^บัญชีของ/ })).toBeVisible();
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(dock(page).getByRole('link')).toHaveCount(5);
});
