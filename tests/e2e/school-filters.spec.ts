import { test, expect, type Page } from '@playwright/test';
import { open } from './open';

const number = (text: string | null) => Number(text!.match(/[\d,]+/)![0].replace(',', ''));
const total = async (page: Page) => number(await page.locator('#school-results-title .live-count').textContent());
const finds = (page: Page, count: number) => expect(page.locator('#school-results-title')).toHaveText(`พบ ${count} โรงเรียนที่ผ่านการยืนยัน`);
const param = (page: Page, name: string) => new URL(page.url()).searchParams.get(name);
const tab = (page: Page, name: string) => page.locator('.type-tab', { hasText: name });
const count = async (page: Page, name: string) => number(await tab(page, name).locator('b').textContent());
const pill = (page: Page, name: string | RegExp) => page.locator('.filter-facets .filter-pill', { hasText: name });
const option = (page: Page, name: string) => page.locator('.filter-facets .filter-option').filter({ has: page.getByText(name, { exact: true }) });
const house = (page: Page, name: string) => page.locator('.house', { hasText: name });
const rooms = (page: Page, name: string) => house(page, name).locator('.room').filter({ visible: true });
const widths = [320, 390, 600, 700, 820, 1000, 1023, 1024, 1100, 1280, 1470, 1920];

/** The sample school with the most openings: three of its own and the seven below, for seven subjects in all. */
const BUSY = 'กรีนวูดวิทยา';
const added: [subject: string, level: string][] = [['early', 'ปฐมวัย'], ['early', 'ปฐมวัย'], ['english', 'ประถมศึกษา'], ['english', 'ปฐมวัย'], ['music', 'ประถมศึกษา'], ['thai', 'ประถมศึกษา'], ['art', 'ประถมศึกษา']];
const posted: string[] = [];
async function asSchool(page: Page) {
    const post = async (path: string, data: object) => {
        const response = await page.request.post('/api/' + path, { headers: { origin: 'http://localhost:3100' }, data });
        expect(response.ok(), `${path}: ${await response.text()}`).toBe(true);
        return response.json();
    };
    await post('auth/login', { email: 'school@teachmatch.local', password: 'TeachMatch!2026' });
    return post;
}
async function setStatus(page: Page, ids: readonly string[], status: string) {
    const post = await asSchool(page);
    for (const id of ids)
        await post('jobs/status', { id, status });
    await page.context().clearCookies();
}
test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    const post = await asSchool(page);
    for (const [index, [subject_id, level]] of added.entries()) {
        const { id } = await post('jobs', {
            school_id: 'school-1', title: `ครูทดสอบหน้าโรงเรียน ${index + 1}`, subject_id, level, description: 'ประกาศสมมติสำหรับทดสอบการ์ดของโรงเรียนที่เปิดรับหลายตำแหน่ง', requirements: '',
            min_years: 0, requires_license: false, salary_min: null, salary_max: null, job_type: 'งานประจำ', vacancies: 1, skills: [],
            opens_at: new Date(Date.now() - 86400000).toISOString(), closes_at: new Date(Date.now() + 86400000 * (40 + index)).toISOString(), fields: [],
        });
        posted.push(id);
    }
    await setStatus(page, posted, 'PUBLISHED');
    await page.close();
});
test.afterAll(async ({ browser }) => {
    const page = await browser.newPage();
    await setStatus(page, posted.splice(0), 'CLOSED');
    await page.close();
});

test('several kinds of school can be chosen, and their tabs say how many come', async ({ page }) => {
    await open(page, '/schools');
    const everything = await total(page);
    expect(await count(page, 'ทุกประเภท')).toBe(everything);
    await expect(page.locator('.house')).toHaveCount(everything);
    const owned = await count(page, 'เอกชน'), state = await count(page, 'รัฐบาล');
    await tab(page, 'เอกชน').click();
    await finds(page, owned);
    await tab(page, 'รัฐบาล').click();
    await finds(page, owned + state);
    expect(param(page, 'type')).toBe('โรงเรียนเอกชน,โรงเรียนรัฐบาล');
    const kinds = await page.locator('.house').evaluateAll(cards => [...new Set(cards.map(card => card.getAttribute('data-kind')))].sort());
    expect(kinds).toEqual(['รัฐบาล', 'เอกชน']);
    await page.getByRole('list', { name: 'ตัวกรองที่ใช้อยู่' }).getByRole('link', { name: 'นำตัวกรอง โรงเรียนเอกชน ออก' }).click();
    await finds(page, state);
    await expect(page.locator('#school-results-title')).toBeFocused();
    await tab(page, 'ทุกประเภท').click();
    await finds(page, everything);
    expect(param(page, 'type')).toBeNull();
});

test('old links, repeated parameters and values nobody offers are all understood', async ({ page }) => {
    await open(page, '/schools?type=' + encodeURIComponent('โรงเรียนเอกชน'));
    const owned = await total(page);
    await expect(page.getByRole('checkbox', { name: /^เอกชน/ })).toBeChecked();
    await open(page, `/schools?type=${encodeURIComponent('โรงเรียนเอกชน')}&type=${encodeURIComponent('โรงเรียนสาธิต')}`);
    expect(await total(page)).toBeGreaterThan(owned);
    // A subject nobody is hiring for is still named in the filters while it is chosen, and the page says what does find something.
    await open(page, '/schools?subject=special');
    await expect(page.locator('.job-empty')).toBeVisible();
    await page.locator('.ways-on').getByRole('link', { name: /^ดูทุกกลุ่มสาระ/ }).click();
    await expect(page.locator('.house').first()).toBeVisible();
    const many = await page.goto('/schools?subject=' + Array.from({ length: 400 }, (_, index) => 'x' + index).join(',') + '&level=x&sort=x&hiring=x');
    expect(many!.status()).toBe(200);
});

test('schools are found by the subject and the level they are hiring for, in one and the same opening', async ({ page }) => {
    await open(page, '/schools');
    await pill(page, 'วิชาที่เปิดรับ').click();
    const music = number(await option(page, 'ดนตรี').locator('b').textContent());
    await option(page, 'ดนตรี').click();
    await finds(page, music);
    // The panel stays open for a second one.
    await option(page, 'ศิลปะ').click();
    await expect(pill(page, 'ดนตรี +1')).toBeVisible();
    await expect(page.locator('.filter-facet[open]')).toHaveCount(1);
    // What was asked for comes first, and the light goes down in the other rooms.
    await expect(rooms(page, BUSY).first()).toContainText('ดนตรี');
    await expect(rooms(page, BUSY).nth(1)).toContainText('ศิลปะ');
    await expect(rooms(page, BUSY).nth(1)).not.toHaveAttribute('data-dim');
    await expect(rooms(page, BUSY).nth(2)).toHaveAttribute('data-dim');
    // Nobody teaches music to the youngest here, though the school has openings for both.
    await open(page, '/schools?subject=music&level=' + encodeURIComponent('ปฐมวัย'));
    await expect(page.locator('.job-empty')).toBeVisible();
    await open(page, '/schools?subject=english&level=' + encodeURIComponent('ปฐมวัย'));
    await finds(page, 1);
});

test('an option that would find nothing cannot be pressed', async ({ page }) => {
    await open(page, '/schools');
    await pill(page, 'ระดับชั้น').click();
    const none = option(page, 'อาชีวศึกษา');
    await expect(none.locator('b')).toHaveText(/^0/);
    const before = page.url(), box = (await none.boundingBox())!;
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(400);
    expect(page.url()).toBe(before);
    await expect(none.getByRole('checkbox')).not.toBeChecked();
});

test('the order can be changed: the most openings, what closes soonest, or by name', async ({ page }) => {
    await open(page, '/schools');
    await expect(page.locator('.house').first()).toContainText(BUSY);
    await expect(page.locator('.house').first()).toContainText('10 ตำแหน่ง');
    await page.locator('#school-sort').selectOption('closing');
    await expect.poll(() => param(page, 'sort')).toBe('closing');
    // Today is before tomorrow, and a school with nothing open comes last.
    const days = await page.locator('.house-foot').evaluateAll(feet => feet.map(foot => foot.textContent!.includes('วันนี้') ? 0 : Number(foot.textContent!.match(/ใน (\d+) วัน/)?.[1] ?? 999)));
    expect(days).toEqual(days.toSorted((a, b) => a - b));
    await page.locator('#school-sort').selectOption('name');
    await expect.poll(() => param(page, 'sort')).toBe('name');
    await expect(page.locator('.house').first()).toContainText(BUSY);
    await page.locator('#school-sort').selectOption('openings');
    await expect.poll(() => param(page, 'sort')).toBeNull();
});

test('a school with ten openings shows three subjects and opens to all of them without moving anything', async ({ page }) => {
    await page.setViewportSize({ width: 1470, height: 900 });
    await open(page, '/schools');
    const more = house(page, BUSY).locator('.more-rooms');
    const places = () => page.locator('.house').evaluateAll(cards => cards.map(card => { const { x, y, height } = card.getBoundingClientRect(); return [x, y + scrollY, height]; }));
    const before = await places();
    const folded = async () => { await expect(rooms(page, BUSY)).toHaveCount(3); await expect(more).toHaveText('อีก 4 วิชา'); };
    await folded();
    await more.click();
    await expect(rooms(page, BUSY)).toHaveCount(7);
    await expect(more).toHaveText('ย่อ');
    await expect(more).toBeFocused();
    // By less than a pixel: the opened card rounds the height of its row, which moves the rows below by a fifth of one.
    const after = await places();
    expect(after).toHaveLength(before.length);
    expect(Math.max(...after.flatMap((place, card) => place.map((side, i) => Math.abs(side - before[card][i]))))).toBeLessThan(1);
    // One row for a subject, with its number of openings; together they are the ten.
    const each = await rooms(page, BUSY).evaluateAll(rows => rows.map(row => Number(row.querySelector('em')?.firstChild?.nodeValue ?? 1)));
    expect(each.reduce((sum, openings) => sum + openings, 0)).toBe(10);
    // It lies over the row below, down to its last line.
    expect(await house(page, BUSY).evaluate(card => {
        const foot = card.querySelector('.house-foot')!;
        foot.scrollIntoView({ block: 'center', behavior: 'instant' });
        const { left, top, width, height } = foot.getBoundingClientRect();
        return card.contains(document.elementFromPoint(left + width / 2, top + height / 2));
    })).toBe(true);
    await page.keyboard.press('Escape');
    await folded();
    await more.click();
    await expect(rooms(page, BUSY)).toHaveCount(7);
    await page.getByRole('heading', { level: 1 }).click();
    await folded();
    await more.click();
    await page.keyboard.press('Tab');
    await folded();
    await more.click();
    await page.setViewportSize({ width: 1100, height: 900 });
    await folded();
    await more.click();
    await expect(rooms(page, BUSY)).toHaveCount(7);
    await page.keyboard.press('/');
    await folded();
});

test('an opened card goes under the bar of filters, and is whole in the last row', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 700 });
    await open(page, '/schools?subject=music');
    await finds(page, 1);
    await house(page, BUSY).locator('.more-rooms').click();
    await expect(rooms(page, BUSY)).toHaveCount(7);
    const last = rooms(page, BUSY).last();
    expect(await last.evaluate(room => {
        room.scrollIntoView({ block: 'center', behavior: 'instant' });
        const { left, top, width, height } = room.getBoundingClientRect();
        return room.contains(document.elementFromPoint(left + width / 2, top + height / 2));
    })).toBe(true);
    await open(page, '/schools');
    await house(page, BUSY).locator('.more-rooms').click();
    await page.mouse.move(640, 500);
    await page.mouse.wheel(0, 420);
    await expect.poll(() => page.evaluate(() => {
        const bar = document.querySelector('.filter-bar')!.getBoundingClientRect(), card = document.querySelector('.house[data-over] .house-wall')!.getBoundingClientRect();
        return card.top < bar.top && card.bottom > bar.bottom && Boolean(document.elementFromPoint(card.left + 30, bar.top + 4)?.closest('.filter-bar'));
    })).toBe(true);
});

test('on a phone an opened card gets longer and stays open until it is folded', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, '/schools');
    const more = house(page, BUSY).locator('.more-rooms');
    await more.click();
    await expect(rooms(page, BUSY)).toHaveCount(7);
    expect(await page.evaluate(() => {
        const [first, second] = [...document.querySelectorAll('.house')];
        return first.querySelector('.house-wall')!.getBoundingClientRect().bottom < second.getBoundingClientRect().top;
    })).toBe(true);
    // Folding it on a press elsewhere would pull what was pressed from under the finger.
    await page.locator('.house').nth(1).locator('.house-foot').scrollIntoViewIfNeeded();
    await page.locator('#school-results-title').click();
    await expect(rooms(page, BUSY)).toHaveCount(7);
    await more.click();
    await expect(rooms(page, BUSY)).toHaveCount(3);
    // A new search starts with every card folded.
    await more.click();
    await tab(page, 'เอกชน').click();
    await expect.poll(() => param(page, 'type')).toBe('โรงเรียนเอกชน');
    await expect(rooms(page, BUSY)).toHaveCount(3);
});

test('up to four subjects are all shown, with nothing left to press', async ({ page }) => {
    const paused = posted.filter((_, index) => added[index][0] !== 'music');
    await setStatus(page, paused, 'PAUSED');
    try {
        await open(page, '/schools');
        await expect(house(page, BUSY)).toContainText('4 ตำแหน่ง');
        await expect(rooms(page, BUSY)).toHaveCount(4);
        await expect(house(page, BUSY).locator('.more-rooms')).toHaveCount(0);
    }
    finally {
        await setStatus(page, paused, 'PUBLISHED');
    }
});

test('a room leads to its opening, or to all of them when the subject has several', async ({ page }) => {
    await open(page, '/schools');
    await rooms(page, BUSY).filter({ hasText: 'คณิตศาสตร์' }).click();
    await expect(page).toHaveURL(/\/jobs\/job-1$/);
    await open(page, '/schools?subject=english');
    const english = rooms(page, BUSY).filter({ hasText: 'ภาษาต่างประเทศ' });
    await expect(english.locator('em')).toHaveText('3 ตำแหน่ง');
    await english.click();
    await expect(page).toHaveURL(/\/jobs\?/);
    await expect(page.locator('#job-results-title')).toHaveText('พบ 3 ตำแหน่งงาน');
    await expect(page.locator('.job-card .school-name', { hasText: BUSY })).toHaveCount(3);
    // The rest of the card is the school's.
    await open(page, '/schools');
    const place = (await house(page, BUSY).locator('.house-where').boundingBox())!;
    await page.mouse.click(place.x + place.width / 2, place.y + place.height / 2);
    await expect(page).toHaveURL(/\/schools\/school-1$/);
});

test('on a phone the filters come up in a sheet that says how many schools are left', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, '/schools');
    const button = page.getByRole('button', { name: /^ตัวกรอง/ }), sheet = page.getByRole('dialog', { name: 'ตัวกรอง' });
    await button.click();
    await sheet.locator('.filter-option', { hasText: 'คณิตศาสตร์' }).click();
    await expect.poll(() => param(page, 'subject')).toBe('math');
    await sheet.getByText('กำลังเปิดรับ').click();
    await expect.poll(() => param(page, 'hiring')).toBe('now');
    await expect(sheet.getByRole('button', { name: /^ดู \d+ โรงเรียน$/ })).toHaveText(`ดู ${await total(page)} โรงเรียน`);
    await sheet.getByRole('button', { name: 'ปิดตัวกรอง' }).click();
    await expect(sheet).toBeHidden();
    await expect(button).toHaveText('ตัวกรอง (2)');
    await expect(button).toBeFocused();
    await button.click();
    await sheet.getByRole('button', { name: 'ล้างทั้งหมด' }).click();
    await expect.poll(() => new URL(page.url()).search).toBe('');
    await page.mouse.click(195, 10);
    await expect(sheet).toBeHidden();
});

test('the page fits every width, with as many schools in a row as there is room for', async ({ page }) => {
    const columns: number[] = [];
    for (const address of ['/schools', `/schools?subject=math,english,music&type=${encodeURIComponent('โรงเรียนเอกชน,โรงเรียนนานาชาติ')}&hiring=now`])
        for (const width of widths) {
            await page.setViewportSize({ width, height: 800 });
            await open(page, address);
            const seen = await page.evaluate(() => {
                const left = (selector: string) => Math.round(document.querySelector(selector)!.getBoundingClientRect().left);
                const right = (element: Element) => { const range = document.createRange(); range.selectNodeContents(element); return range.getBoundingClientRect().right; };
                const cut = [...document.querySelectorAll<HTMLElement>('.house-held, .house-where > span, .house-kind, .room > b, .more-rooms, .house-foot > *, .type-tab > span, .active-filters a, .filter-pill')]
                    .filter(element => element.checkVisibility() && !element.closest('.filter-sheet'))
                    .filter(element => right(element) > (element.closest('.house-wall, .house-top, li, .filter-pill') ?? element).getBoundingClientRect().right + 1)
                    .map(element => element.textContent);
                return {
                    over: document.documentElement.scrollWidth - document.documentElement.clientWidth, cut,
                    columns: getComputedStyle(document.querySelector('.house-grid')!).gridTemplateColumns.split(' ').length,
                    lefts: [...new Set([left('h1'), left('.type-tabs li'), left('.results-toolbar'), left('.house')])],
                    small: [...document.querySelectorAll('.room, .more-rooms')].filter(row => row.checkVisibility() && row.getBoundingClientRect().height < (innerWidth < 1024 ? 44 : 40)).length,
                };
            });
            expect(seen, `${address} at ${width}`).toMatchObject({ over: 0, cut: [], small: 0 });
            // With a kind chosen, the tabs may have run on to it.
            if (address === '/schools') {
                expect(seen.lefts, `${address} at ${width}`).toHaveLength(1);
                columns.push(seen.columns);
            }
        }
    expect(columns).toEqual([1, 1, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4]);
});

test('with less motion asked for, nothing slides', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, '/schools');
    await tab(page, 'เอกชน').click();
    await expect.poll(() => param(page, 'type')).toBe('โรงเรียนเอกชน');
    await house(page, BUSY).locator('.more-rooms').click();
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false, contextOptions: { reducedMotion: 'reduce' } });
    test('every room shows and the filters still work', async ({ page }) => {
        await page.goto('/schools?q=' + encodeURIComponent('บางนา'));
        await expect(page.locator('.loading-state')).toBeHidden();
        await expect(rooms(page, BUSY)).toHaveCount(7);
        await expect(house(page, BUSY).locator('.more-rooms')).toBeHidden();
        await page.locator('.filter-facets summary').first().click();
        await option(page, 'ดนตรี').click();
        await option(page, 'ศิลปะ').click();
        await page.getByRole('button', { name: 'ใช้ตัวกรอง' }).click();
        expect(new URL(page.url()).searchParams.getAll('subject').sort()).toEqual(['art', 'music']);
        expect(param(page, 'q')).toBe('บางนา');
        await tab(page, 'เอกชน').click();
        await page.getByRole('button', { name: 'ดูประเภทที่เลือก' }).click();
        expect(new URL(page.url()).searchParams.getAll('type')).toEqual(['โรงเรียนเอกชน']);
        await expect(rooms(page, BUSY).first()).toBeVisible();
    });
});
