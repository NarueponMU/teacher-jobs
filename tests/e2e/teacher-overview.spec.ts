import { test, expect, type Page } from '@playwright/test';
import { arrived, open } from './open';

const password = 'TeachMatch!2026', origin = 'http://localhost:3100';
let made = 0;
async function newTeacher(page: Page) {
    const response = await page.request.post('/api/auth/register', {
        headers: { origin },
        data: { role: 'TEACHER', name: 'มานี เริ่มใหม่', email: `overview-${Date.now()}-${made++}@example.test`, password, consent: true },
    });
    expect(response.ok()).toBe(true);
}
/** The sample teacher, who has three applications out and an interview to answer. */
async function busyTeacher(page: Page) {
    const response = await page.request.post('/api/auth/login', { headers: { origin }, data: { email: 'teacher@teachmatch.local', password } });
    expect(response.ok()).toBe(true);
}
const stops = (page: Page) => page.getByRole('list', { name: 'เส้นทางสู่ห้องเรียนใหม่' }).getByRole('listitem');
const section = (page: Page, name: string) => page.getByRole('region', { name });

test('a new teacher sees where they stand, the one thing to do next, and no dead end', async ({ page }) => {
    await newTeacher(page);
    await open(page, '/teacher');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('สวัสดี คุณมานี');
    await expect(stops(page)).toHaveCount(5);
    await expect(stops(page).first()).toContainText('ยังไม่ได้เริ่ม');
    await expect(stops(page).first()).toContainText('คุณอยู่ตรงนี้');
    await expect(stops(page).first().getByRole('link')).toHaveAttribute('aria-current', 'step');
    await expect(stops(page).nth(2)).toContainText('ยังไม่มีใบสมัคร');
    // There is no offer to open yet, so the last stop is not a link.
    await expect(stops(page).last().getByRole('link')).toHaveCount(0);
    // Nothing is known about what this teacher teaches, so no job is said to match.
    const openings = section(page, 'งานที่เปิดรับตอนนี้');
    await expect(openings.getByRole('article')).toHaveCount(3);
    await expect(openings).not.toContainText('ตรงกับคุณ');
    await expect(section(page, 'ใบสมัครและนัดสัมภาษณ์').getByRole('link')).toHaveAttribute('href', '/jobs?sort=recommended');
    await page.getByRole('link', { name: 'เริ่มทำโปรไฟล์' }).click();
    await expect(page).toHaveURL(/\/teacher\/profile\?part=contact$/);
});

test('a teacher with applications out goes from the overview to each of them', async ({ page }) => {
    await busyTeacher(page);
    await open(page, '/teacher');
    await expect(page.getByRole('heading', { level: 2, name: 'โรงเรียนนัดสัมภาษณ์คุณแล้ว' })).toBeVisible();
    await expect(stops(page).nth(2)).toContainText('รอผล 3 ใบ');
    await expect(stops(page).nth(2)).toContainText('ผ่านแล้ว');
    await expect(stops(page).nth(3)).toContainText('คุณอยู่ตรงนี้');
    const sent = section(page, 'ใบสมัครล่าสุดของคุณ').getByRole('listitem');
    await expect(sent).toHaveCount(3);
    await expect(sent.filter({ hasText: 'ผ่านการคัดกรอง' })).toHaveCount(1);
    await expect(section(page, 'งานที่ตรงกับคุณ').getByRole('article')).toHaveCount(3);
    await expect(section(page, 'งานที่ตรงกับคุณ')).toContainText('% ตรงกับคุณ');
    const meeting = section(page, 'นัดสัมภาษณ์ถัดไป');
    await expect(meeting).toContainText('รอตอบรับ');
    await expect(meeting).toContainText(/\d\d:\d\d น\. เวลาไทย/);

    for (const [name, address] of [['เลือกงาน', /\/jobs\?sort=recommended$/], ['ใบสมัคร', /\/teacher\/applications$/], ['สัมภาษณ์', /\/teacher\/interviews$/]] as const) {
        await stops(page).getByRole('link', { name: new RegExp(`^${name}`) }).click();
        await expect(page).toHaveURL(address);
        await arrived(page);
        await open(page, '/teacher');
    }
    await page.getByRole('link', { name: 'ดูนัดและตอบกลับ' }).click();
    await expect(page).toHaveURL(/\/teacher\/applications\/.+/);
    await arrived(page);
    await expect(page.getByRole('button', { name: 'ตอบรับนัด' })).toBeVisible();
});

test('the next step is the first thing in the page the keyboard reaches', async ({ page }) => {
    await newTeacher(page);
    await open(page, '/teacher');
    await page.locator('#main-content').focus();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'เริ่มทำโปรไฟล์' })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(stops(page).first().getByRole('link')).toBeFocused();
});

for (const who of ['new', 'busy'] as const) {
    test(`the overview of a ${who} teacher fits every screen, with targets big enough for a finger`, async ({ page }) => {
        await (who === 'new' ? newTeacher : busyTeacher)(page);
        for (const [width, height] of [[320, 640], [390, 844], [768, 1024], [1024, 768], [1440, 900]]) {
            await page.setViewportSize({ width, height });
            await open(page, '/teacher');
            expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `at ${width}`).toBeLessThanOrEqual(0);
            const small = await page.locator('main').evaluate(main => [...main.querySelectorAll<HTMLElement>('a, button')].filter(el => {
                const { width, height } = el.getBoundingClientRect();
                // The title of a job is a link stretched over its whole card.
                return el.checkVisibility() && !el.matches('.job-title-link') && (width < 43.5 || height < 43.5);
            }).map(el => el.outerHTML.slice(0, 120)));
            expect(small, `at ${width}`).toEqual([]);
            // The words keep clear of the picture, whatever the width.
            const [words, teacher] = await Promise.all(['.journey-next', '.journey .teacher-portrait'].map(part => page.locator(part).evaluate(el => { const { right, bottom, left, top } = el.getBoundingClientRect(); return { right, bottom, left, top }; })));
            expect(words.right <= teacher.left + 1 || words.bottom <= teacher.top + 1, `at ${width}`).toBe(true);
        }
    });
}

test('with reduced motion the plane is already where the teacher is', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await busyTeacher(page);
    await open(page, '/teacher');
    expect(await page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').length)).toBe(0);
    await expect(page.locator('.journey-scene')).toHaveAttribute('data-here', '3');
    await expect(page.locator('.journey-plane')).toBeVisible();
});
