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
/** A school as it is right after signing up: a name, a province and a kind. */
async function newSchool(page: Page, name = `โรงเรียนเส้นทาง ${Date.now()}-${made++}`) {
    const email = `road-${Date.now()}-${made++}@example.test`;
    await post(page, 'auth/register', { role: 'SCHOOL', name: 'ผู้ดูแลเส้นทาง', email, password, consent: true, school: { name, province: 'นครปฐม', school_type: 'โรงเรียนเอกชน' } });
    return { name, email };
}
const signIn = (page: Page, who: string) => post(page, 'auth/login', { email: `${who}@teachmatch.local`, password });
const stops = (page: Page) => page.getByRole('list', { name: 'เส้นทางสู่ครูใหม่' }).getByRole('listitem');
const nextStep = (page: Page) => page.locator('.journey-next .btn');
const section = (page: Page, name: string) => page.getByRole('region', { name });

test('a new school is led from its details to an open post and its first invitation, one step at a time', async ({ page, browser }) => {
    const { name } = await newSchool(page);
    await open(page, '/school');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(name);
    await expect(stops(page)).toHaveCount(5);
    await expect(stops(page).first()).toContainText('คุณอยู่ตรงนี้');
    await expect(stops(page).first().getByRole('link')).toHaveAttribute('aria-current', 'step');
    // Nobody has applied yet, so there are no figures to read and no hire to open.
    await expect(page.locator('main')).not.toContainText(/(^|\s)0(\s|$)/);
    await expect(stops(page).last().getByRole('link')).toHaveCount(0);

    await nextStep(page).click();
    await expect(page).toHaveURL(/\/school\/profile$/);
    await arrived(page);
    // The district is what the verification needs, so the form does not let it be forgotten.
    await page.getByLabel('แนะนำโรงเรียนและวัฒนธรรมการทำงาน').fill('โรงเรียนสมมติสำหรับทดสอบเส้นทางของโรงเรียนใหม่');
    await page.getByRole('button', { name: 'บันทึกและไปยืนยันโรงเรียน' }).click();
    await expect(page.getByLabel('อำเภอ / เขต')).toBeFocused();
    await page.getByLabel('อำเภอ / เขต').fill('พุทธมณฑล');
    await page.getByRole('button', { name: 'บันทึกและไปยืนยันโรงเรียน' }).click();
    await expect(page).toHaveURL(/\/school\/verification$/);
    await arrived(page);

    await page.locator('input[type=file]').setInputFiles({ name: 'evidence.pdf', mimeType: 'application/pdf', buffer: demoPdf() });
    await expect(page.getByText('evidence.pdf', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'ส่งตรวจสอบโรงเรียน' }).click();
    await expect(page.getByText('สถานะปัจจุบัน: รอตรวจสอบ')).toBeVisible();
    await page.locator('main').getByRole('link', { name: 'เตรียมประกาศงาน' }).click();
    await expect(page).toHaveURL(/\/school\/jobs\/new$/);
    await arrived(page);

    await page.locator('input[name=title]').fill('ครูคณิตศาสตร์เส้นทาง');
    await page.locator('select[name=subject_id]').selectOption('math');
    await page.locator('select[name=level]').selectOption({ label: 'ประถมศึกษา' });
    await page.getByRole('button', { name: 'ถัดไป' }).click();
    await page.getByRole('button', { name: 'ถัดไป' }).click();
    await page.locator('textarea[name=description]').fill('วางแผนการเรียนรู้และจัดกิจกรรมในชั้นเรียนคณิตศาสตร์');
    await page.getByRole('button', { name: 'ถัดไป' }).click();
    await page.getByRole('button', { name: 'ถัดไป' }).click();
    await page.getByRole('button', { name: 'บันทึกฉบับร่าง' }).click();
    await expect(page).toHaveURL(/\/school\/jobs$/);
    await arrived(page);
    // Publishing is not offered before it can work, and the page says what it waits for.
    await expect(page.getByRole('row').filter({ hasText: 'ครูคณิตศาสตร์เส้นทาง' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'เผยแพร่', exact: true })).toHaveCount(0);
    await expect(page.locator('main')).toContainText('เผยแพร่ได้เมื่อโรงเรียนผ่านการยืนยัน');
    await open(page, '/school');
    await expect(nextStep(page)).toHaveText('ดูฉบับร่าง');
    await expect(stops(page).nth(1)).toContainText('รอตรวจสอบ');

    const admin = await browser.newPage();
    await signIn(admin, 'admin');
    await open(admin, '/admin/schools');
    await Promise.all([admin.waitForResponse(r => r.url().endsWith('/api/admin') && r.ok()), admin.locator('.school-verification-card').filter({ hasText: name }).getByRole('button', { name: 'อนุมัติโรงเรียน' }).click()]);
    await admin.close();

    await open(page, '/school');
    await expect(stops(page).nth(1)).toContainText('ผ่านแล้ว');
    await expect(nextStep(page)).toHaveText('ไปเผยแพร่ประกาศ');
    await nextStep(page).click();
    await expect(page).toHaveURL(/\/school\/jobs$/);
    await arrived(page);
    await page.getByRole('button', { name: 'เผยแพร่', exact: true }).click();
    await expect(page.getByRole('row').filter({ hasText: 'ครูคณิตศาสตร์เส้นทาง' }).getByText('เปิดรับสมัคร', { exact: true })).toBeVisible();

    await open(page, '/school');
    await expect(stops(page).nth(2)).toContainText('เปิดรับ 1 ตำแหน่ง');
    await nextStep(page).click();
    await expect(page).toHaveURL(/\/school\/candidates\?job=.+/);
    await arrived(page);
    const card = page.getByRole('article').filter({ hasText: 'ธนวัฒน์ ศึกษาดี' });
    await card.getByRole('button', { name: 'ชวนสมัครงานนี้' }).click();
    await expect(card).toContainText('ชวนแล้ว');
    await expect(card.getByRole('button')).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole('article').filter({ hasText: 'ธนวัฒน์ ศึกษาดี' })).toContainText('ชวนแล้ว');

    const teacher = await browser.newPage();
    await signIn(teacher, 'teacher2');
    await open(teacher, '/teacher/notifications');
    const letter = teacher.locator('.notification-item').filter({ hasText: name });
    await expect(letter).toContainText('โรงเรียนชวนคุณสมัครงาน');
    await letter.getByRole('link', { name: 'ดูรายละเอียด' }).click();
    await expect(teacher.getByRole('heading', { level: 1 })).toHaveText('ครูคณิตศาสตร์เส้นทาง');
    await teacher.close();
});

test('a school with applicants sees who needs it next, and the list opens on them', async ({ page }) => {
    await signIn(page, 'school');
    await open(page, '/school');
    await expect(nextStep(page)).toBeVisible();
    await expect(stops(page).nth(3)).toContainText('คุณอยู่ตรงนี้');
    await expect(section(page, 'ผู้สมัครล่าสุด').getByRole('listitem').first()).toBeVisible();
    await expect(section(page, 'นัดสัมภาษณ์ถัดไป')).toBeVisible();
    await expect(section(page, 'ผู้สมัครแต่ละขั้น')).toContainText('ผ่านการคัดกรอง');
    await expect(page.getByRole('link', { name: 'สร้างประกาศงาน' })).toHaveAttribute('href', '/school/jobs/new');

    await open(page, '/school/applicants?status=SHORTLISTED');
    await expect(page.getByLabel('กรองสถานะ')).toHaveValue('SHORTLISTED');
    const rows = page.getByRole('row').filter({ has: page.getByRole('cell') });
    await expect(rows.first()).toContainText('ผ่านการคัดกรอง');
    await expect(rows.filter({ hasNotText: 'ผ่านการคัดกรอง' })).toHaveCount(0);
});

test('an application speaks to the school, and its buttons say what they do', async ({ page }) => {
    await signIn(page, 'school');
    await open(page, '/school/applicants/application-1');
    await expect(page.getByRole('heading', { name: 'ผู้สมัครตรงกับตำแหน่งนี้แค่ไหน?' })).toBeVisible();
    await expect(page.locator('main')).not.toContainText('งานนี้เหมาะกับคุณ');
    // application-3 is new: the first thing to do with it is to start reading.
    await signIn(page, 'recruiter');
    await open(page, '/school/applicants');
    await page.getByLabel('กรองสถานะ').selectOption('SUBMITTED');
    await page.getByRole('link', { name: 'เปิดใบสมัคร' }).first().click();
    await arrived(page);
    await expect(page.getByRole('button', { name: 'เริ่มพิจารณา' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'กำลังพิจารณา' })).toHaveCount(0);
});

test('saving the details of a verified school says so where the button is', async ({ page }) => {
    await signIn(page, 'school2');
    await page.setViewportSize({ width: 390, height: 700 });
    await open(page, '/school/profile');
    await page.getByRole('button', { name: 'บันทึกข้อมูลโรงเรียน' }).click();
    const saved = page.getByRole('status').filter({ hasText: 'บันทึกข้อมูลโรงเรียนแล้ว' });
    await expect(saved).toBeInViewport({ ratio: 1 });
    await expect(page).toHaveURL(/\/school\/profile$/);
});

test('no page of a new school is a dead end', async ({ page }) => {
    await newSchool(page);
    for (const [address, link, to] of [
        ['/school/candidates', 'เติมข้อมูลโรงเรียน', '/school/profile'],
        ['/school/verification', 'เติมข้อมูลโรงเรียน', '/school/profile'],
        ['/school/applicants', 'ดูประกาศงาน', '/school/jobs'],
        ['/school/interviews', 'ดูผู้สมัคร', '/school/applicants'],
    ] as const) {
        await open(page, address);
        await expect(page.locator('main').getByRole('link', { name: link }), address).toHaveAttribute('href', to);
        expect(await page.locator('main .notice').count(), `${address} says it once`).toBeLessThan(2);
    }
    // There is nothing to filter while nobody has applied.
    await open(page, '/school/applicants');
    await expect(page.getByLabel('กรองสถานะ')).toHaveCount(0);
    await expect(page.locator('main')).toContainText('ยังไม่มีผู้สมัคร');
});

test('a link to a page of the school is still there after signing in', async ({ page }) => {
    for (const address of ['/school', '/school/applicants?status=SHORTLISTED', '/school/applicants/application-1', '/school/jobs/new', '/school/notifications']) {
        await page.context().clearCookies();
        await page.goto(address);
        await expect(page).toHaveURL(url => url.pathname === '/login' && url.searchParams.get('next') === address);
        await page.locator('input[name=email]').fill('school@teachmatch.local');
        await page.locator('input[name=password]').fill(password);
        await page.getByRole('button', { name: 'เข้าสู่ระบบ', exact: true }).click();
        await expect(page).toHaveURL(new RegExp(address.replace('?', '\\?') + '$'));
    }
    // A teacher who follows it goes to their own first page.
    await page.context().clearCookies();
    await signIn(page, 'teacher');
    await page.goto('/school/applicants');
    await expect(page).toHaveURL(/\/teacher$/);
});

test('the next step is the first thing in the page the keyboard reaches', async ({ page }) => {
    await newSchool(page);
    await open(page, '/school');
    await page.locator('#main-content').focus();
    await page.keyboard.press('Tab');
    await expect(nextStep(page)).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(stops(page).first().getByRole('link')).toBeFocused();
});

for (const who of ['new', 'busy'] as const) {
    test(`the overview of a ${who} school fits every screen, with targets big enough for a finger`, async ({ page }) => {
        if (who === 'new')
            await newSchool(page, `โรงเรียนสาธิตแห่งมหาวิทยาลัยทดสอบวิทยาเขตพุทธมณฑล ${Date.now()}`);
        else
            await signIn(page, 'school');
        for (const [width, height] of [[320, 640], [390, 844], [768, 1024], [1024, 768], [1440, 900]]) {
            await page.setViewportSize({ width, height });
            await open(page, '/school');
            expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `at ${width}`).toBeLessThanOrEqual(0);
            const small = await page.locator('main').evaluate(main => [...main.querySelectorAll<HTMLElement>('a, button')].filter(el => {
                const { width, height } = el.getBoundingClientRect();
                return el.checkVisibility() && (width < 43.5 || height < 43.5);
            }).map(el => el.outerHTML.slice(0, 120)));
            expect(small, `at ${width}`).toEqual([]);
            // The words keep clear of the picture, whatever the width.
            const [words, picture] = await Promise.all(['.journey-next', '.journey .school-board'].map(part => page.locator(part).evaluate(el => { const { right, bottom, left, top } = el.getBoundingClientRect(); return { right, bottom, left, top }; })));
            expect(words.right <= picture.left + 1 || words.bottom <= picture.top + 1, `at ${width}`).toBe(true);
        }
    });
}

test('with reduced motion the picture of the school is finished from the start', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await signIn(page, 'school');
    await open(page, '/school');
    expect(await page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').length)).toBe(0);
    await expect(page.locator('.school-scene')).toHaveAttribute('data-here', '3');
    // One piece of paper for each thing the school has done.
    await expect(page.locator('.school-scene .portrait-piece[data-on]')).toHaveCount(4);
});
