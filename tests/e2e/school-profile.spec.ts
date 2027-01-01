import { test, expect, type Page } from '@playwright/test';
import { demoPdf } from '../../scripts/pdf-fixture';
import { arrived, open } from './open';

const password = 'TeachMatch!2026', origin = 'http://localhost:3100';
let made = 0;
async function post(page: Page, path: string, data: unknown) {
    const response = await page.request.post('/api/' + path, { headers: { origin }, data });
    expect(response.ok(), `${path}: ${await response.text()}`).toBe(true);
    return response.json();
}
/** Signs up, with a school or, as an account that joins one later, without. */
const signUp = (page: Page, school?: object) => post(page, 'auth/register', { role: 'SCHOOL', name: 'ผู้ดูแลอาคาร', email: `hall-${Date.now()}-${made++}@example.test`, password, consent: true, school });
const newSchool = (page: Page) => signUp(page, { name: 'บ้านสวนวิทยา', province: 'นครปฐม', school_type: 'โรงเรียนเอกชน' });
const signIn = (page: Page, who: string) => post(page, 'auth/login', { email: `${who}@teachmatch.local`, password });
const roof = (page: Page) => page.locator('.hall-roof');
const bar = (page: Page) => page.locator('.hall-bar');
const board = (page: Page) => page.getByRole('complementary', { name: 'คุณครูจะได้อ่าน' });
const save = (page: Page) => bar(page).getByRole('button', { name: /^บันทึก/ });
const about = (page: Page) => page.getByLabel('เล่าให้คุณครูรู้จักโรงเรียน');
const saves = (page: Page) => {
    const sent: Record<string, string>[] = [];
    page.on('request', request => { if (request.url().endsWith('/api/schools')) sent.push(request.postDataJSON()); });
    return sent;
};

test('a new school is told what is left, taken there, and sees itself on the roof and the board', async ({ page }) => {
    await newSchool(page);
    await open(page, '/school/profile');
    await expect(bar(page)).toContainText('เหลืออีก 2 อย่าง');
    const sent = saves(page);
    await save(page).click();
    await expect(page.getByLabel('อำเภอหรือเขต')).toBeFocused();
    await expect(page.locator('.field-error')).toHaveText(['กรอกอำเภอหรือเขตที่โรงเรียนตั้งอยู่', 'เล่าถึงโรงเรียนอย่างน้อย 20 ตัวอักษร']);
    expect(sent).toEqual([]);

    await page.getByLabel('อำเภอหรือเขต').fill('พุทธมณฑล');
    await expect(roof(page)).toContainText('พุทธมณฑล, นครปฐม');
    await page.locator('.choice', { hasText: 'สาธิต' }).click();
    await expect(page.locator('.hall')).toHaveAttribute('data-kind', 'สาธิต');
    await page.getByLabel('ชื่อโรงเรียนภาษาไทย').fill('โรงเรียนบ้านสวน');
    await expect(roof(page)).toContainText('โรงเรียนบ้านสวน');

    // What is missing on the board leads to its field.
    await board(page).getByRole('button', { name: 'เพิ่มคำแนะนำโรงเรียน' }).click();
    await expect(about(page)).toBeFocused();
    await page.getByRole('button', { name: 'นักเรียนเป็นอย่างไร' }).click();
    await expect(about(page)).toBeFocused();
    await page.keyboard.type('มีไม่เกิน 25 คนต่อห้อง');
    await expect(board(page)).toContainText('นักเรียนของเรามีไม่เกิน 25 คนต่อห้อง');
    // First words that nobody goes on from are not saved.
    await page.getByRole('button', { name: 'ดูแลครูใหม่อย่างไร' }).click();
    await expect(about(page)).toHaveValue(/\nครูใหม่จะได้$/);

    await page.locator('.benefit', { hasText: 'ที่พักครู' }).click();
    await page.getByLabel('สวัสดิการอื่นของโรงเรียน').fill('ค่าเดินทาง, ค่าโทรศัพท์');
    await page.keyboard.press('Enter');
    await expect(page.getByLabel('สวัสดิการอื่นของโรงเรียน')).toBeFocused();
    await expect(board(page).getByRole('listitem')).toHaveText(['ที่พักครู', 'ค่าเดินทาง, ค่าโทรศัพท์']);
    await page.locator('#website').fill('www.bansuan.ac.th');
    await expect(board(page)).toContainText('bansuan.ac.th');

    await save(page).click();
    await expect(page).toHaveURL(/\/school\/verification$/);
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ name: 'โรงเรียนบ้านสวน', school_type: 'โรงเรียนสาธิต', province: 'นครปฐม', district: 'พุทธมณฑล', website: 'https://www.bansuan.ac.th', about: 'นักเรียนของเรามีไม่เกิน 25 คนต่อห้อง', benefits: 'ที่พักครู\nค่าเดินทาง, ค่าโทรศัพท์' });
    await page.getByRole('link', { name: 'ข้อมูลโรงเรียน', exact: true }).click();
    await expect(bar(page)).toContainText('ข้อมูลครบแล้ว');
    await expect(bar(page).getByRole('link', { name: 'ไปยืนยันโรงเรียน' })).toHaveAttribute('href', '/school/verification');
});

test('an account without a school makes one here', async ({ page }) => {
    await signUp(page);
    await open(page, '/school/profile');
    await expect(bar(page)).toContainText('เหลืออีก 5 อย่าง');
    await expect(roof(page)).toContainText('ชื่อโรงเรียนของคุณ');
    await page.getByLabel('ชื่อโรงเรียนภาษาไทย').fill('โรงเรียนเริ่มต้น');
    await page.locator('.choice', { hasText: 'รัฐบาล' }).click();
    await page.getByLabel('อำเภอหรือเขต').fill('เมืองนครราชสีมา');
    await page.getByRole('combobox', { name: 'จังหวัด' }).fill('โคราช');
    await page.keyboard.press('Enter');
    await expect(roof(page)).toContainText('เมืองนครราชสีมา, นครราชสีมา');
    await about(page).fill('โรงเรียนที่เพิ่งเริ่มต้นกับครูรุ่นแรกของเรา');
    await save(page).click();
    await expect(page).toHaveURL(/\/school\/verification$/);
});

test('a verified school saves in place, and its changes can be dropped and taken back', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 700 });
    await signIn(page, 'school2');
    await open(page, '/school/profile');
    await expect(bar(page)).toHaveCount(0);
    const kept = await about(page).inputValue(), changed = `${kept} แก้ไข ${Date.now()}`;
    await about(page).fill(changed);
    await expect(bar(page)).toContainText('ยังไม่ได้บันทึก');
    await bar(page).getByRole('button', { name: 'ยกเลิกการแก้ไข' }).click();
    await expect(about(page)).toHaveValue(kept);
    await bar(page).getByRole('button', { name: 'เอาที่แก้กลับมา' }).click();
    await expect(about(page)).toHaveValue(changed);

    // A failed save keeps what was typed and says why.
    await page.route('**/api/schools', route => route.abort(), { times: 1 });
    await save(page).click();
    await expect(bar(page).getByRole('alert')).toContainText('เชื่อมต่อไม่ได้');
    await expect(about(page)).toHaveValue(changed);
    await page.keyboard.press('ControlOrMeta+s');
    const saved = page.getByRole('status').filter({ hasText: 'บันทึกข้อมูลแล้ว' });
    await expect(saved).toBeInViewport({ ratio: 1 });
    await expect(page).toHaveURL(/\/school\/profile$/);
    await open(page, '/school/profile');
    await expect(about(page)).toHaveValue(changed);
});

test('a verified school is asked before a change that takes its posts down', async ({ page }) => {
    await signIn(page, 'school4');
    await open(page, '/school/profile');
    const sent = saves(page), name = page.getByLabel('ชื่อโรงเรียนภาษาไทย'), old = await name.inputValue();
    await expect(roof(page)).toContainText('ยืนยันโรงเรียนแล้ว');
    await name.fill('โรงเรียนชื่อใหม่');
    await expect(roof(page)).not.toContainText('ยืนยันโรงเรียนแล้ว');
    await expect(bar(page)).toContainText('ต้องยืนยันใหม่');
    await save(page).click();
    const dialog = page.getByRole('dialog', { name: 'ต้องยืนยันโรงเรียนใหม่' });
    await expect(dialog).toContainText(old);
    await expect(dialog).toContainText(/ประกาศที่เปิดรับอยู่ \d+ ตำแหน่งจะหยุดแสดง/);
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    expect(sent).toEqual([]);
    // The answer stays in the form, and typing the old name back asks for nothing.
    await expect(name).toHaveValue('โรงเรียนชื่อใหม่');
    await name.fill(old);
    await expect(bar(page)).toHaveCount(0);
});

test('a school whose papers are being checked is asked before a change that needs new ones', async ({ page, browser }) => {
    const name = `โรงเรียนรอตรวจ ${Date.now()}`;
    await signUp(page, { name, province: 'นครปฐม', school_type: 'โรงเรียนเอกชน' });
    const sendPapers = async () => {
        await page.locator('input[type=file]').setInputFiles({ name: 'evidence.pdf', mimeType: 'application/pdf', buffer: demoPdf() });
        await expect(page.getByText('evidence.pdf', { exact: true })).toBeVisible();
        await page.getByRole('button', { name: 'ส่งตรวจสอบโรงเรียน' }).click();
        await expect(page.getByText('สถานะปัจจุบัน: รอตรวจสอบ')).toBeVisible();
    };
    await open(page, '/school/profile');
    await page.getByLabel('อำเภอหรือเขต').fill('พุทธมณฑล');
    await about(page).fill('โรงเรียนสมมติสำหรับทดสอบการแก้ชื่อระหว่างรอตรวจ');
    await save(page).click();
    await expect(page).toHaveURL(/\/school\/verification$/);
    await arrived(page);
    await sendPapers();
    const admin = await browser.newPage(), waiting = (name: string) => admin.getByRole('article').filter({ hasText: name });
    await signIn(admin, 'admin');
    await open(admin, '/admin/schools');
    await expect(waiting(name)).toHaveCount(1);

    // What the papers do not prove is saved as before.
    await open(page, '/school/profile');
    await expect(page.locator('.hall-note')).toContainText('ต้องส่งเอกสารใหม่');
    await about(page).fill('โรงเรียนสมมติที่แก้คำแนะนำระหว่างรอตรวจได้ตามปกติ');
    await save(page).click();
    await expect(page.getByRole('status').filter({ hasText: 'บันทึกข้อมูลแล้ว' })).toBeVisible();

    await page.getByLabel('ชื่อโรงเรียนภาษาไทย').fill(name + ' ใหม่');
    await expect(bar(page)).toContainText('ต้องส่งเอกสารใหม่');
    await save(page).click();
    const dialog = page.getByRole('dialog', { name: 'ต้องส่งเอกสารใหม่' });
    await expect(dialog).toContainText('เอกสารที่ส่งไว้จะถูกยกเลิก');
    await dialog.getByRole('button', { name: 'บันทึกและไปส่งเอกสาร' }).click();
    await expect(page).toHaveURL(/\/school\/verification$/);
    await arrived(page);
    await expect(page.locator('main')).toContainText('ยกเลิกเพราะข้อมูลโรงเรียนเปลี่ยน');

    // The page the team still has open cannot approve the new name on the old papers.
    await waiting(name).getByRole('button', { name: 'อนุมัติโรงเรียน' }).click();
    await expect(waiting(name).getByRole('alert')).toContainText('ไม่ได้อยู่ระหว่างตรวจสอบ');
    await sendPapers();
    await waiting(name).getByRole('button', { name: 'อนุมัติโรงเรียน' }).click();
    await expect(waiting(name).getByRole('alert')).toContainText('เอกสารชุดใหม่');
    await open(admin, '/admin/schools');
    await waiting(name + ' ใหม่').getByRole('button', { name: 'อนุมัติโรงเรียน' }).click();
    await expect(waiting(name + ' ใหม่')).toHaveCount(0);
    await admin.close();
    await open(page, '/school/profile');
    await expect(roof(page)).toContainText('ยืนยันโรงเรียนแล้ว');
});

test('a recruiter reads the profile without a form', async ({ page }) => {
    await signIn(page, 'recruiter');
    await open(page, '/school/profile');
    await expect(roof(page)).toContainText('กรีนวูด');
    await expect(page.locator('.hall-wall')).toContainText('เฉพาะเจ้าของและผู้ดูแลโรงเรียนที่แก้ไขข้อมูลส่วนนี้ได้');
    await expect(page.locator('.hall').locator('input, textarea, button')).toHaveCount(0);
});

test('it fits every screen, keeps the focus clear of the bar and has targets to press', async ({ page }) => {
    await newSchool(page);
    for (const [width, height] of [[320, 640], [390, 760], [768, 1024], [1024, 768], [1440, 900]]) {
        await page.setViewportSize({ width, height });
        await open(page, '/school/profile');
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${width} px`).toBeLessThanOrEqual(0);
        const small = await page.locator('.hall').locator('.choice, .benefit, .tag-offers button, .hall-bar .btn').evaluateAll(all => all.filter(one => one.getBoundingClientRect().height < 44).map(one => one.textContent));
        expect(small, `${width} px`).toEqual([]);
        for (const field of [about(page), page.getByLabel('สวัสดิการอื่นของโรงเรียน')]) {
            await field.focus();
            await expect.poll(async () => {
                const [under, over] = await Promise.all([bar(page).boundingBox(), field.boundingBox()]);
                return over!.y >= 0 && over!.y < under!.y;
            }, { message: `${width} px` }).toBe(true);
        }
    }
});

test('with reduced motion the roof changes its colour at once', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await newSchool(page);
    await open(page, '/school/profile');
    await page.locator('.choice', { hasText: 'นานาชาติ' }).click();
    await expect(page.locator('.hall-coat').last()).toHaveAttribute('data-kind', 'นานาชาติ');
    expect(await page.evaluate(() => document.querySelector('.hall')!.getAnimations({ subtree: true }).filter(a => Number(a.effect?.getComputedTiming().duration) > 50).length)).toBe(0);
});
