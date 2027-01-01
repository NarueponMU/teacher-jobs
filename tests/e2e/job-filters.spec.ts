import { test, expect, type Page } from '@playwright/test';
import { stoodStill } from './for-schools-tools';
import { open } from './open';

const number = (text: string | null) => Number(text!.match(/[\d,]+/)![0].replace(',', ''));
const total = async (page: Page) => number(await page.locator('#job-results-title .live-count').textContent());
const param = (page: Page, name: string) => new URL(page.url()).searchParams.get(name);
const tab = (page: Page, name: string) => page.locator('.subject-tab', { hasText: name });
const count = async (page: Page, name: string) => number(await tab(page, name).locator('b').textContent());
/** The button on the bar that opens these options, or the one that is pressed on and off. */
const pill = (page: Page, name: string | RegExp) => page.locator('.filter-facets .filter-pill', { hasText: name });
const option = (page: Page, name: string) => page.locator('.filter-facets .filter-option').filter({ has: page.getByText(name, { exact: true }) });
const widths = [320, 390, 600, 700, 820, 1000, 1023, 1024, 1100, 1280, 1470, 1920];

test('several subjects can be chosen, and their tabs say how many openings come', async ({ page }) => {
    await open(page, '/jobs');
    const everything = await total(page);
    expect(await count(page, 'ทุกวิชา')).toBe(everything);
    const math = await count(page, 'คณิตศาสตร์'), english = await count(page, 'ภาษาต่างประเทศ');
    await tab(page, 'คณิตศาสตร์').click();
    await expect(page.locator('#job-results-title')).toHaveText(`พบ ${math} ตำแหน่งงาน`);
    await tab(page, 'ภาษาต่างประเทศ').click();
    await expect(page.locator('#job-results-title')).toHaveText(`พบ ${math + english} ตำแหน่งงาน`);
    expect(param(page, 'subject')).toBe('math,english');
    for (const name of ['คณิตศาสตร์', 'ภาษาต่างประเทศ'])
        await expect(page.getByRole('checkbox', { name: new RegExp(name) })).toBeChecked();
    // Every folder has one of the two colours, and the tabs still count as if they were chosen alone.
    const shown = await page.locator('.job-card').evaluateAll(cards => [...new Set(cards.map(card => card.getAttribute('data-subject')))].sort());
    expect(shown).toEqual(['english', 'math']);
    expect(await count(page, 'คณิตศาสตร์')).toBe(math);
    await tab(page, 'คณิตศาสตร์').click();
    await expect(page.locator('#job-results-title')).toHaveText(`พบ ${english} ตำแหน่งงาน`);
    await tab(page, 'ทุกวิชา').click();
    await expect(page.locator('#job-results-title')).toHaveText(`พบ ${everything} ตำแหน่งงาน`);
    expect(param(page, 'subject')).toBeNull();
});

test('old links, repeated parameters and values nobody offers are all understood', async ({ page }) => {
    await open(page, '/jobs?subject=math');
    const math = await total(page);
    await open(page, '/jobs?subject=math&subject=science');
    const both = await total(page);
    expect(both).toBeGreaterThan(math);
    await expect(page.getByRole('checkbox', { name: /วิทยาศาสตร์/ })).toBeChecked();
    await open(page, '/jobs?subject=math,no-such-subject&level=');
    expect(await total(page)).toBe(math);
    const many = await page.goto('/jobs?subject=' + Array.from({ length: 400 }, (_, index) => 'x' + index).join(','));
    expect(many!.status()).toBe(200);
    await expect(page.locator('.job-empty')).toBeVisible();
    // A subject with nothing open keeps a tab for as long as it is chosen, so it can be let go.
    await open(page, '/jobs?subject=math,music');
    const empty = page.locator('.subject-tabs [data-subject=music]');
    await expect(empty).toBeVisible();
    await empty.click();
    await expect(empty).toHaveCount(0);
    await expect.poll(() => param(page, 'subject')).toBe('math');
});

test('the address cannot ask what somebody else saved', async ({ page }) => {
    await open(page, '/jobs');
    const everything = await total(page);
    await open(page, '/jobs?savedBy=somebody');
    expect(await total(page)).toBe(everything);
});

test('each option says how many openings it leaves, and one that leaves none cannot be pressed', async ({ page }) => {
    await open(page, '/jobs');
    await pill(page, 'ระดับชั้น').click();
    const primary = number(await option(page, 'ประถมศึกษา').locator('b').textContent());
    const early = number(await option(page, 'ปฐมวัย').locator('b').textContent());
    await option(page, 'ประถมศึกษา').click();
    await expect(page.locator('#job-results-title')).toHaveText(`พบ ${primary} ตำแหน่งงาน`);
    // The panel stays open for a second one.
    await option(page, 'ปฐมวัย').click();
    await expect(page.locator('#job-results-title')).toHaveText(`พบ ${primary + early} ตำแหน่งงาน`);
    await expect(pill(page, 'ประถมศึกษา +1')).toBeVisible();
    const none = option(page, 'อาชีวศึกษา');
    await expect(none.locator('b')).toHaveText(/^0/);
    const before = page.url();
    // Pressed like a person does: Playwright's own click waits for a control that is not disabled. Its clicks
    // above can scroll the page, which glides, and a place measured on the way is no longer the option's.
    await stoodStill(page);
    const box = (await none.boundingBox())!;
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(400);
    expect(page.url()).toBe(before);
    await expect(none.getByRole('checkbox')).not.toBeChecked();
    await expect(none.getByRole('checkbox')).toHaveAttribute('aria-disabled', 'true');
});

test('a filter panel closes on Escape, on a press elsewhere and once the focus moves on', async ({ page }) => {
    await open(page, '/jobs');
    const summary = page.locator('.filter-facets summary').first();
    const panel = page.locator('.filter-facet').first().locator('.filter-panel');
    await summary.press('Enter');
    await expect(panel).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(panel.getByRole('checkbox').first()).toBeFocused();
    await page.keyboard.press('Space');
    await expect.poll(() => param(page, 'level')).toBe('ปฐมวัย');
    await expect(panel.getByRole('checkbox').first()).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(panel).toBeHidden();
    await expect(summary).toBeFocused();
    await summary.click();
    await expect(panel).toBeVisible();
    await page.getByRole('heading', { level: 1 }).click();
    await expect(panel).toBeHidden();
    await summary.click();
    await page.locator('.filter-facets summary').nth(1).click();
    await expect(panel).toBeHidden();
    await expect(page.locator('.filter-facet[open]')).toHaveCount(1);
    await page.locator('.filter-facets summary').nth(2).focus();
    await expect(page.locator('.filter-facet[open]')).toHaveCount(0);
});

test('the filter sheet closes on its cross, on its button and on a press beside it, and keeps what was chosen', async ({ page }) => {
    for (const width of [390, 820]) {
        await page.setViewportSize({ width, height: 800 });
        await open(page, '/jobs');
        const opener = page.locator('.filter-open'), sheet = page.locator('#job-filter-sheet');
        const ways = [
            () => sheet.getByRole('button', { name: 'ปิดตัวกรอง' }).click(),
            () => sheet.getByRole('button', { name: /^ดู \d+ ตำแหน่ง$/ }).click(),
            () => page.mouse.click(width / 2, 10),
        ];
        for (const close of ways) {
            await opener.click();
            await expect(sheet).toBeVisible();
            await close();
            await expect(sheet).toBeHidden();
            await expect(opener).toBeFocused();
        }
        await opener.click();
        await sheet.locator('.filter-option', { hasText: 'สัญญาจ้าง' }).click();
        await expect.poll(() => param(page, 'type')).toBe('สัญญาจ้าง');
        await ways[0]();
        await expect(sheet).toBeHidden();
        expect(param(page, 'type')).toBe('สัญญาจ้าง');
    }
});

test('the salary slider searches once it rests and never jumps back', async ({ page }) => {
    await open(page, '/jobs');
    await pill(page, 'เงินเดือน').click();
    const slider = page.locator('#bar-salary');
    let searches = 0;
    page.on('request', request => { if (request.headers()['rsc'] && !request.headers()['next-router-prefetch'] && new URL(request.url()).searchParams.has('salary')) searches++; });
    await slider.focus();
    const seen: string[] = [];
    for (let step = 0; step < 4; step++) {
        await page.keyboard.press('ArrowRight');
        seen.push(await slider.inputValue());
    }
    expect(seen).toEqual(['20000', '25000', '30000', '35000']);
    await expect.poll(() => param(page, 'salary')).toBe('35000');
    expect(searches).toBe(1);
    for (let time = 0; time < 5; time++) {
        expect(await slider.inputValue()).toBe('35000');
        await page.waitForTimeout(60);
    }
    // What it says it will find is what is found.
    const said = (await slider.getAttribute('aria-valuetext'))!;
    expect(said).toContain('35,000 บาทขึ้นไป');
    expect(Number(said.match(/มี (\d+) งาน/)![1])).toBe(await total(page));
    await page.keyboard.press('Home');
    await expect(slider).toHaveAttribute('aria-valuetext', 'ไม่จำกัด');
    await expect.poll(() => param(page, 'salary')).toBeNull();
});

test('on a phone the filters come up in a sheet that says how many openings are left', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, '/jobs');
    await expect(page.locator('.filter-facets')).toBeHidden();
    const button = page.getByRole('button', { name: /^ตัวกรอง/ });
    await button.click();
    const sheet = page.getByRole('dialog', { name: 'ตัวกรอง' });
    await sheet.locator('.filter-option', { hasText: 'ประถมศึกษา' }).click();
    await sheet.getByText('ไม่บังคับใบอนุญาต').click();
    await expect.poll(() => param(page, 'license')).toBe('no');
    await expect(sheet.getByRole('button', { name: /^ดู \d+ ตำแหน่ง$/ })).toHaveText(`ดู ${await total(page)} ตำแหน่ง`);
    await sheet.getByRole('button', { name: 'ล้างทั้งหมด' }).click();
    await expect.poll(() => new URL(page.url()).search).toBe('');
    await sheet.locator('.filter-option', { hasText: 'สัญญาจ้าง' }).click();
    await expect.poll(() => param(page, 'type')).toBe('สัญญาจ้าง');
    await sheet.getByRole('button', { name: /^ดู/ }).click();
    await expect(sheet).toBeHidden();
    await expect(button).toHaveText('ตัวกรอง (1)');
    await expect(button).toBeFocused();
});

test('a subject chosen by the address is on screen, also where the tabs run off a phone', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, '/jobs?subject=guidance');
    await expect(tab(page, 'แนะแนว')).toBeInViewport({ ratio: 1 });
});

test('the page fits every width, with as many folders in a row as there is room for', async ({ page }) => {
    const columns: number[] = [];
    for (const address of ['/jobs', '/jobs?subject=math,english,social&level=' + encodeURIComponent('ประถมศึกษา,ปฐมวัย') + '&salary=20000&mayPay=1'])
        for (const width of widths) {
            await page.setViewportSize({ width, height: 800 });
            await open(page, address);
            const seen = await page.evaluate(() => {
                const left = (selector: string) => Math.round(document.querySelector(selector)!.getBoundingClientRect().left);
                const cut = [...document.querySelectorAll<HTMLElement>('.job-card p > span:not(.verified), .job-title-link, .subject-tab > span, .active-filters a, .filter-pill')]
                    .filter(element => element.checkVisibility() && element.closest('.filter-sheet, .sr-only') === null)
                    .filter(element => { const range = document.createRange(); range.selectNodeContents(element); return range.getBoundingClientRect().right > (element.closest('.job-card, li, .filter-pill') ?? element).getBoundingClientRect().right + 1; })
                    .map(element => element.textContent);
                return {
                    over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
                    columns: getComputedStyle(document.querySelector('.jobs-grid')!).gridTemplateColumns.split(' ').length,
                    lefts: [...new Set([left('h1'), left('.subject-tab'), left('.results-toolbar'), left('.job-card')])], cut,
                };
            });
            expect(seen.over, `${address} at ${width}`).toBe(0);
            expect(seen.cut, `${address} at ${width}`).toEqual([]);
            expect(seen.lefts, `${address} at ${width}`).toHaveLength(1);
            if (address === '/jobs')
                columns.push(seen.columns);
        }
    expect(columns).toEqual([1, 1, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4]);
});

test('a filter panel stays inside the window and above the folders', async ({ page }) => {
    for (const width of [1024, 1100, 1280]) {
        await page.setViewportSize({ width, height: 800 });
        await open(page, '/jobs');
        for (const index of [0, 1, 2, 3]) {
            await page.locator('.filter-facets summary').nth(index).click();
            const panel = page.locator('.filter-facet[open] .filter-panel');
            await expect(panel).toBeVisible();
            const box = (await panel.boundingBox())!;
            expect(box.x).toBeGreaterThanOrEqual(0);
            expect(box.x + box.width).toBeLessThanOrEqual(width);
            // Nothing of a card shows through, not even its save button.
            expect(await panel.evaluate(element => {
                const { left, top, right, bottom } = element.getBoundingClientRect();
                for (let x = left + 6; x < right - 6; x += 12)
                    for (let y = top + 18; y < Math.min(bottom, innerHeight) - 18; y += 12)
                        if (!element.contains(document.elementFromPoint(x, y)))
                            return document.elementFromPoint(x, y)?.className;
                return '';
            })).toBe('');
        }
    }
});

test('the filters stay in reach while reading on, and never cover what has the focus', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await open(page, '/jobs');
    await page.mouse.move(640, 500);
    await page.mouse.wheel(0, 900);
    await expect(pill(page, 'ระดับชั้น')).toBeInViewport();
    // Backwards through the cards with the keyboard (WCAG 2.4.11).
    await page.locator('.job-card').last().locator('.job-title-link').focus();
    for (let step = 0; step < 20; step++) {
        await page.keyboard.press('Shift+Tab');
        // The page may still be gliding there.
        await expect.poll(() => page.evaluate(() => {
            const focused = document.activeElement!;
            if (!focused.closest('.job-card'))
                return '';
            const bar = document.querySelector('.filter-bar')!.getBoundingClientRect();
            return focused.getBoundingClientRect().bottom <= bar.bottom ? focused.textContent || focused.className : '';
        })).toBe('');
    }
});

test('the list of provinces lies over the filters', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, '/jobs');
    await page.locator('#search-province').click();
    const list = page.locator('.combo-popup');
    await expect(list).toBeVisible();
    expect(await list.evaluate(element => {
        const bar = document.querySelector('.filter-bar')!.getBoundingClientRect(), box = element.getBoundingClientRect();
        return box.bottom > bar.top + 10 ? element.contains(document.elementFromPoint(box.left + box.width / 2, bar.top + 10)) : true;
    })).toBe(true);
});

test('with less motion asked for, nothing slides', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, '/jobs');
    await page.getByRole('button', { name: /^ตัวกรอง/ }).click();
    const moving = await page.evaluate(() => document.getAnimations().length);
    expect(moving).toBe(0);
});

test.describe('without JavaScript', () => {
    // Without scripts Playwright waits for ever on something that moves, so nothing does.
    test.use({ javaScriptEnabled: false, contextOptions: { reducedMotion: 'reduce' } });
    for (const width of [390, 1280])
        test(`the filters and the subjects still work at ${width}`, async ({ page }) => {
            await page.setViewportSize({ width, height: 900 });
            await page.goto('/jobs?q=' + encodeURIComponent('ครู'));
            await expect(page.locator('.loading-state')).toBeHidden();
            await page.locator('.filter-facets summary').first().click();
            const panel = page.locator('.filter-facet[open] .filter-panel');
            const box = (await panel.boundingBox())!;
            expect(box.x + box.width).toBeLessThanOrEqual(width);
            await option(page, 'ประถมศึกษา').click();
            await option(page, 'ปฐมวัย').click();
            await page.locator('.filter-facets summary').nth(1).click();
            await page.locator('.filter-facets select[name=salary]').selectOption('25000');
            await page.locator('.filter-facets summary').nth(1).click();
            await page.getByRole('button', { name: 'ใช้ตัวกรอง' }).click();
            expect(new URL(page.url()).searchParams.getAll('level')).toEqual(['ปฐมวัย', 'ประถมศึกษา']);
            expect(param(page, 'salary')).toBe('25000');
            expect(param(page, 'q')).toBe('ครู');
            await tab(page, 'คณิตศาสตร์').click();
            await tab(page, 'ภาษาไทย').click();
            await page.getByRole('button', { name: 'ดูกลุ่มสาระที่เลือก' }).click();
            expect(new URL(page.url()).searchParams.getAll('subject').sort()).toEqual(['math', 'thai']);
            // The filters chosen before come along.
            await expect(page.getByRole('list', { name: 'ตัวกรองที่ใช้อยู่' })).toContainText('ปฐมวัย');
            await expect(page.locator('.job-card, .job-empty').first()).toBeVisible();
        });
});

test('the board keeps its foot when no subject has openings and there are no tabs', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const width of [390, 820, 1470]) {
        await page.setViewportSize({ width, height: 800 });
        await open(page, '/jobs');
        // The sample jobs are always open, so the tabs are taken away as the server leaves them out.
        const foot = await page.evaluate(() => {
            document.querySelector('.subject-rail')!.remove();
            const bottom = (name: string) => document.querySelector(name)!.getBoundingClientRect().bottom;
            return bottom('.job-search-hero') - bottom('.job-console');
        });
        expect(foot, `below the search at ${width}`).toBeGreaterThanOrEqual(16);
    }
});
