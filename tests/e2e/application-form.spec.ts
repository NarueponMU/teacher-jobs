import { test, expect, type Page, type Locator } from '@playwright/test';
import { demoPdf } from '../../scripts/pdf-fixture';
import { arrived, open } from './open';

const JOB = '/jobs/job-5/apply';
let made = 0;
/** A new teacher, signed in. The sign-up form has its own tests. */
async function newTeacher(page: Page) {
    // Nobody who is signed in can make another account.
    await page.context().clearCookies();
    const response = await page.request.post('/api/auth/register', {
        headers: { origin: 'http://localhost:3100' },
        data: { role: 'TEACHER', name: 'Peter ทดสอบฟอร์ม', email: `form-${Date.now()}-${made++}@example.test`, password: 'TeachMatch!2026', consent: true },
    });
    expect(response.ok()).toBe(true);
}
const part = (page: Page, name: string) => page.getByRole('navigation', { name: 'ส่วนของโปรไฟล์' }).getByRole('button', { name: new RegExp(name) });
const heading = (page: Page, name: string) => page.getByRole('heading', { level: 2, name });
const next = (page: Page) => page.getByRole('button', { name: /^(บันทึกและ)?ไปต่อ$/ });
const choose = (page: Page, name: string) => page.getByRole('radio', { name, exact: true }).check();
async function chooseProvince(page: Page, typed: string, name: string) {
    await page.getByRole('combobox', { name: /^จังหวัดที่คุณอยู่/ }).fill(typed);
    await page.getByRole('option', { name, exact: true }).click();
}
async function fillContact(page: Page) {
    await page.getByLabel(/^เบอร์โทรศัพท์/).fill('081 234 5678');
    await chooseProvince(page, 'กทม', 'กรุงเทพมหานคร');
    await next(page).click();
    await expect(heading(page, 'คุณสอนอะไร')).toBeFocused();
}
async function fillRequired(page: Page) {
    await fillContact(page);
    await page.getByRole('group', { name: /^กลุ่มสาระ/ }).getByRole('radio', { name: 'ปฐมวัย' }).check();
    await page.getByRole('group', { name: /^ระดับชั้น/ }).getByRole('radio', { name: 'ปฐมวัย' }).check();
    await next(page).click();
    await expect(heading(page, 'คุณเรียนจบอะไรมา')).toBeFocused();
    await choose(page, 'ปริญญาตรี');
    await page.getByLabel(/^มหาวิทยาลัยหรือสถาบัน/).fill('มหาวิทยาลัยทดสอบ');
}

test('a new teacher fills the required parts and goes back to the job they were applying for', async ({ page }) => {
    await newTeacher(page);
    await open(page, JOB);
    // The job page says what is missing, one thing at a time, each a way to the part that has it.
    await expect(page.getByRole('heading', { name: /ก่อนสมัคร/ })).toBeVisible();
    await page.getByRole('link', { name: /เบอร์โทรศัพท์/ }).click();
    await arrived(page);
    await expect(heading(page, 'โรงเรียนติดต่อคุณได้ทางไหน')).toBeVisible();
    await expect(page.locator('main')).toContainText('ครูปฐมวัย');

    // Going on with nothing filled in says what to do beside each field, and puts the cursor in the first.
    await next(page).click();
    const phone = page.getByLabel(/^เบอร์โทรศัพท์/);
    await expect(phone).toBeFocused();
    await expect(phone).toHaveAccessibleDescription(/กรอกเบอร์โทรศัพท์/);
    await expect(page.getByText('เลือกจังหวัดที่คุณอยู่', { exact: true })).toBeVisible();
    await phone.fill('081');
    await expect(phone).toHaveAccessibleDescription(/อย่างน้อย 9/);
    await phone.fill('081 234 5678');
    await expect(phone).toHaveAttribute('aria-invalid', 'false');

    await fillRequired(page);
    await expect(part(page, 'ข้อมูลติดต่อ')).toHaveAccessibleName(/ครบแล้ว/);
    await expect(part(page, 'เรื่องราวของคุณ')).toHaveAccessibleName(/เหลือ 4 ช่อง/);
    await page.getByRole('button', { name: 'บันทึกและไปต่อ' }).click();
    // Enough for most jobs, not for this one: it says what is still needed and leads there.
    await expect(page.getByRole('status').filter({ hasText: 'งานนี้ยังต้องมีใบอนุญาต' })).toBeVisible();
    await page.getByRole('button', { name: 'ไปเพิ่ม' }).click();
    await choose(page, 'มีและยังใช้ได้');
    await page.getByRole('button', { name: 'บันทึกและไปต่อ' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'สมัครงานได้แล้ว' })).toBeVisible();
    await page.getByRole('link', { name: /กลับไปสมัคร/ }).click();
    await expect(page).toHaveURL(JOB);
    await expect(page.getByRole('heading', { name: 'นี่คือข้อมูลที่โรงเรียนจะเห็น' })).toBeVisible();
});

test('a slow answer from the server after saving neither holds the next part back nor takes an answer away', async ({ page }) => {
    await newTeacher(page);
    await open(page, `/teacher/profile?part=contact&next=${encodeURIComponent(JOB)}`);
    await fillRequired(page);
    // From here on the page asks the server again in vain: only saving itself gets through.
    let answer = () => {};
    const answered = new Promise<void>(done => { answer = done; });
    await page.route('**/teacher/profile**', async route => {
        if (route.request().headers().rsc)
            await answered;
        await route.continue();
    });
    await page.getByRole('button', { name: 'บันทึกและไปต่อ' }).click();
    await expect(heading(page, 'เล่าเรื่องของคุณ')).toBeFocused();
    await page.getByRole('button', { name: 'ไปเพิ่ม' }).click();
    await choose(page, 'มีและยังใช้ได้');
    answer();
    await page.unrouteAll({ behavior: 'wait' });
    await page.getByRole('button', { name: 'บันทึกและไปต่อ' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'สมัครงานได้แล้ว' })).toBeVisible();
    // The page they came from is renewed on the way back to it.
    await page.getByRole('link', { name: /กลับไปสมัคร/ }).click();
    await expect(page.getByRole('heading', { name: 'นี่คือข้อมูลที่โรงเรียนจะเห็น' })).toBeVisible();
});

test('nothing typed is lost when saving fails, on the way back, or on another page', async ({ page }) => {
    await newTeacher(page);
    await open(page, '/teacher/profile');
    await fillRequired(page);
    await page.route('**/api/profile', route => route.abort());
    await page.getByRole('button', { name: 'บันทึกและไปต่อ' }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'เชื่อมต่อไม่ได้' })).toBeVisible();
    await expect(page.getByLabel(/^มหาวิทยาลัยหรือสถาบัน/)).toHaveValue('มหาวิทยาลัยทดสอบ');

    // The browser's back button goes to the part before, not off the form.
    await page.goBack();
    await expect(heading(page, 'คุณสอนอะไร')).toBeVisible();
    await expect(page.getByRole('radio', { name: 'ปฐมวัย', exact: true }).first()).toBeChecked();
    await page.goForward();
    await page.getByRole('link', { name: 'ค้นหางาน' }).first().click();
    await expect(page).toHaveURL(/\/jobs$/);
    await arrived(page);
    await page.goBack();
    await arrived(page);
    await expect(page.getByText('ข้อมูลที่กรอกค้างไว้ยังอยู่')).toBeVisible();
    await expect(page.getByLabel(/^มหาวิทยาลัยหรือสถาบัน/)).toHaveValue('มหาวิทยาลัยทดสอบ');

    await page.unroute('**/api/profile');
    await page.getByRole('button', { name: 'บันทึกและไปต่อ' }).click();
    await expect(heading(page, 'เล่าเรื่องของคุณ')).toBeFocused();
    await page.reload();
    await part(page, 'วุฒิการศึกษา').click();
    await expect(page.getByLabel(/^มหาวิทยาลัยหรือสถาบัน/)).toHaveValue('มหาวิทยาลัยทดสอบ');
});

test('the picture and the numbers tell the truth, up to a finished profile', async ({ page }) => {
    await newTeacher(page);
    await open(page, '/teacher');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('สวัสดี คุณ Peter');
    const portrait = page.locator('.teacher-portrait');
    await expect(portrait).toHaveAttribute('data-percent', '0');
    await expect(portrait.locator('.portrait-piece[data-on]')).toHaveCount(0);
    await page.getByRole('link', { name: 'เริ่มทำโปรไฟล์' }).click();
    await arrived(page);
    await fillRequired(page);
    await expect(portrait.locator('.portrait-piece[data-on]')).toHaveCount(3);
    await expect(portrait).toHaveAttribute('data-percent', '50');
    await next(page).click();

    await page.getByLabel(/^แนะนำตัวสั้น ๆ/).fill('ครูปฐมวัยที่ชอบเล่านิทาน');
    await page.getByLabel(/^แนวการสอนของคุณ/).fill('เรียนผ่านการเล่น');
    await page.getByLabel(/^ประสบการณ์การสอน/).fill('ฝึกสอน 1 ปี');
    const skill = page.getByLabel(/^ทักษะที่ถนัด/);
    await skill.fill('เล่านิทาน');
    await skill.press('Enter');
    await skill.fill('Phonics');
    // A skill still in the field counts too.
    await next(page).click();
    await expect(heading(page, 'คุณกำลังมองหางานแบบไหน')).toBeFocused();
    await part(page, 'เรื่องราวของคุณ').click();
    await expect(page.getByRole('list', { name: 'ทักษะที่เลือกไว้' }).getByRole('listitem')).toHaveCount(2);
    await page.getByRole('button', { name: 'นำ Phonics ออก' }).click();
    await expect(page.getByRole('list', { name: 'ทักษะที่เลือกไว้' }).getByRole('listitem')).toHaveCount(1);
    await next(page).click();

    await page.getByLabel(/^เงินเดือนที่คาดหวัง/).fill('25000');
    const wanted = page.getByRole('combobox', { name: /^จังหวัดที่อยากทำงาน/ });
    await wanted.fill('โคราช');
    await wanted.press('Enter');
    await expect(page.getByRole('list', { name: 'จังหวัดที่เลือกไว้' })).toContainText('นครราชสีมา');
    await page.locator('input[type=file]').setInputFiles({ name: 'resume-ทดสอบ.pdf', mimeType: 'application/pdf', buffer: demoPdf() });
    await expect(page.getByText('resume-ทดสอบ.pdf', { exact: true })).toBeVisible();
    // Being found by schools stays the teacher's own choice.
    await expect(page.getByRole('checkbox', { name: /ให้โรงเรียนที่ผ่านการยืนยันค้นพบฉัน/ })).not.toBeChecked();
    await page.getByRole('button', { name: 'บันทึกโปรไฟล์' }).click();
    await expect(heading(page, 'โปรไฟล์ของคุณครบแล้ว')).toBeFocused();
    await expect(portrait).toHaveAttribute('data-percent', '100');
    await expect(portrait.locator('.portrait-piece[data-on]')).toHaveCount(5);
});

test('a teacher answers, checks and sends an application, and sees it arrive', async ({ page }) => {
    await newTeacher(page);
    await open(page, '/teacher/profile?part=contact&next=' + encodeURIComponent(JOB));
    await fillRequired(page);
    await choose(page, 'มีและยังใช้ได้');
    await page.getByRole('button', { name: 'บันทึกและไปต่อ' }).click();
    await page.getByRole('link', { name: /กลับไปสมัคร/ }).click();
    await page.getByRole('button', { name: 'ข้อมูลถูกต้อง ไปต่อ' }).click();
    await expect(heading(page, 'คำถามจากโรงเรียน')).toBeFocused();
    const why = page.getByLabel(/^ทำไมคุณจึงอยากร่วมงาน/);
    await page.getByRole('button', { name: 'ตรวจใบสมัคร' }).click();
    await expect(why).toBeFocused();
    await expect(why).toHaveAccessibleDescription(/ตอบคำถามนี้/);
    await why.fill('อยากสอนเด็กเล็ก');
    await choose(page, 'ทันที');

    // Putting the profile right on the way keeps the answers.
    await page.goBack();
    await page.getByRole('link', { name: 'แก้ข้อมูลติดต่อ' }).click();
    await arrived(page);
    await page.getByLabel(/^เบอร์โทรศัพท์/).fill('089 999 9999');
    await page.getByRole('button', { name: 'บันทึกและไปต่อ' }).click();
    await page.getByRole('link', { name: /กลับไปสมัคร/ }).click();
    await expect(page.getByText('089 999 9999')).toBeVisible();
    await page.getByRole('button', { name: 'ข้อมูลถูกต้อง ไปต่อ' }).click();
    await expect(why).toHaveValue('อยากสอนเด็กเล็ก');
    await page.getByRole('button', { name: 'ตรวจใบสมัคร' }).click();

    const send = page.getByRole('button', { name: 'ส่งใบสมัคร' });
    await send.click();
    await expect(page.getByRole('checkbox', { name: /ยินยอม/ })).toBeFocused();
    await page.getByRole('checkbox', { name: /ยินยอม/ }).check();
    await page.route('**/api/applications', route => route.abort());
    await send.click();
    await expect(page.getByRole('alert').filter({ hasText: 'เชื่อมต่อไม่ได้' })).toBeVisible();
    await page.unroute('**/api/applications');
    await send.click();
    await expect(heading(page, 'ส่งใบสมัครแล้ว')).toBeFocused();
    await expect(page.locator('.send-scene').filter({ visible: true })).toBeVisible();
    // Nobody has to wait for the plane.
    await page.getByRole('link', { name: 'ติดตามใบสมัคร' }).click();
    await expect(page).toHaveURL(/\/teacher\/applications\/.+/);
    await open(page, JOB);
    await expect(page).toHaveURL(/\/teacher\/applications\/.+/);
});

test('questions nobody has to answer say so, and are ticked once they have been passed', async ({ page }) => {
    const post = async (path: string, data: object) => {
        const response = await page.request.post(path, { headers: { origin: 'http://localhost:3100' }, data });
        expect(response.ok()).toBe(true);
        return response.json();
    };
    const school = { email: 'school@teachmatch.local', password: 'TeachMatch!2026' };
    await post('/api/auth/login', school);
    const { id } = await post('/api/jobs', {
        school_id: 'school-1', title: 'ครูทดสอบคำถามไม่บังคับ', subject_id: 'early', level: 'ปฐมวัย', description: 'ประกาศสมมติสำหรับทดสอบคำถามที่ไม่บังคับ', requirements: '',
        min_years: 0, requires_license: false, salary_min: null, salary_max: null, job_type: 'งานประจำ', vacancies: 1, skills: [],
        opens_at: new Date(Date.now() - 86400000).toISOString(), closes_at: new Date(Date.now() + 86400000 * 9).toISOString(),
        fields: [{ id: 'hello', label: 'อยากบอกอะไรเราเพิ่มไหม', type: 'textarea', required: false }],
    });
    await post('/api/jobs/status', { id, status: 'PUBLISHED' });
    try {
        await newTeacher(page);
        await open(page, '/teacher/profile?part=contact&next=' + encodeURIComponent(`/jobs/${id}/apply`));
        await fillRequired(page);
        await page.getByRole('button', { name: 'บันทึกและไปต่อ' }).click();
        await page.getByRole('link', { name: /กลับไปสมัคร/ }).click();
        const questions = page.getByRole('navigation', { name: 'ขั้นตอนสมัครงาน' }).getByRole('button', { name: /^คำถามจากโรงเรียน/ });
        await expect(questions).toHaveAccessibleName('คำถามจากโรงเรียน ไม่บังคับ');
        await expect(questions).not.toHaveAttribute('data-done');
        await page.getByRole('button', { name: 'ข้อมูลถูกต้อง ไปต่อ' }).click();
        await expect(questions).not.toHaveAttribute('data-done');
        await page.getByRole('button', { name: 'ตรวจใบสมัคร' }).click();
        await expect(heading(page, 'ตรวจอีกครั้งก่อนส่ง')).toBeFocused();
        await expect(questions).toHaveAttribute('data-done');
        await expect(questions).toHaveAccessibleName('คำถามจากโรงเรียน ไม่บังคับ');
    }
    finally {
        await post('/api/auth/login', school);
        await post('/api/jobs/status', { id, status: 'CLOSED' });
    }
});

test('the form can be filled in with the keyboard alone', async ({ page }) => {
    await newTeacher(page);
    await open(page, '/teacher/profile');
    await page.getByLabel(/^เบอร์โทรศัพท์/).focus();
    await page.keyboard.type('0812345678');
    await page.keyboard.press('Tab');
    await page.keyboard.type('โคราช');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    await expect(heading(page, 'คุณสอนอะไร')).toBeFocused();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Space');
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('group', { name: /^กลุ่มสาระ/ }).getByRole('radio').nth(1)).toBeChecked();
    await expect(page.getByRole('group', { name: /^กลุ่มสาระ/ }).getByRole('radio').nth(1)).toBeFocused();
});

/** Things to press that are smaller than 44 px one way or the other, leaving out links inside a sentence. */
const small = (form: Locator) => form.evaluate(root => [...root.querySelectorAll<HTMLElement>('button, a, input, select, textarea, summary')].filter(el => {
    const target = el.matches('input[type=radio], input[type=checkbox], input[type=file]') ? el.closest('label') ?? el : el;
    const { width, height } = target.getBoundingClientRect();
    return width > 0 && !el.closest('p') && (height < 43.5 || width < 43.5);
}).map(el => el.outerHTML.slice(0, 120)));

test('every part fits every screen, with targets big enough for a finger', async ({ page }) => {
    await newTeacher(page);
    await open(page, '/teacher/profile');
    await fillRequired(page);
    await page.getByRole('button', { name: 'บันทึกและไปต่อ' }).click();
    await expect(heading(page, 'เล่าเรื่องของคุณ')).toBeFocused();
    for (const [width, height] of [[320, 640], [390, 844], [768, 1024], [1024, 768], [1440, 900]]) {
        await page.setViewportSize({ width, height });
        for (const address of [...['contact', 'teaching', 'education', 'story', 'wishes'].map(id => `/teacher/profile?part=${id}`), JOB]) {
            await open(page, address);
            const form = page.locator('.step-form');
            await expect(form).toBeVisible();
            expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `${address} at ${width}`).toBeLessThanOrEqual(0);
            expect(await small(form), `${address} at ${width}`).toEqual([]);
        }
    }
});

test('with reduced motion everything is simply there', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await newTeacher(page);
    await open(page, '/teacher/profile');
    await fillRequired(page);
    await expect(page.locator('.portrait-piece[data-on]')).toHaveCount(3);
    expect(await page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').length)).toBe(0);
});
