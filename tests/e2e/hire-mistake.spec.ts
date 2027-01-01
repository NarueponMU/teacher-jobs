import { test, expect } from '@playwright/test';
import { ADMIN, applyAs, button, newSchool, offerTo, row, sideways, signIn } from './hiring';
import { arrived, open } from './open';

const WRONG = { email: 'teacher13@teachmatch.local', name: 'ธีรภัทร วิชากร' }, MEANT = { email: 'teacher14@teachmatch.local', name: 'มนัสนันท์ วัฒนกิจ' };

test('the team takes back a hire recorded for the wrong person, and the place goes to the right one', async ({ page, browser }) => {
    const title = `ครูที่จ้างผิดคน ${Date.now()}`, school = await newSchool(page, 'ที่จ้างผิดคน', [title]);
    const [wrong, meant] = [await applyAs(page, WRONG.email, school.jobs[0]), await applyAs(page, MEANT.email, school.jobs[0])];
    await offerTo(page, school.email, [wrong, meant]);
    await open(page, `/school/applicants/${wrong}`);
    await button(page, 'ยืนยันการจ้าง').click();
    await page.getByRole('dialog').getByRole('button', { name: 'ยืนยัน', exact: true }).click();
    await expect(page.locator('.page-heading .badge')).toHaveText('ได้รับการจ้างงาน');

    // The hires are the second tab of the posts, under the same entry of the menu.
    const admin = await browser.newPage();
    await signIn(admin, ADMIN);
    await open(admin, '/admin/jobs');
    await expect(row(admin, title)).toContainText('ปิดรับสมัคร');
    await admin.getByRole('navigation', { name: 'ประกาศงานและการจ้าง' }).getByRole('link', { name: 'การจ้าง' }).click();
    await expect(admin).toHaveURL(/\/admin\/hires$/);
    await arrived(admin);
    await expect(admin.getByRole('navigation', { name: 'เมนูหลัก' }).getByRole('link', { name: 'ประกาศงาน' })).toHaveAttribute('aria-current', 'location');
    const hire = row(admin, title), dialog = admin.getByRole('dialog', { name: 'แก้การจ้างที่บันทึกผิด' });
    await expect(hire).toContainText(WRONG.name);
    await expect(hire).toContainText(school.name);
    await expect(hire).toContainText('โรงเรียนเป็นผู้บันทึก');
    await expect(admin.locator('main')).not.toContainText(WRONG.email);

    // It says what will happen, asks why, and leaving the question changes nothing.
    await hire.getByRole('button', { name: 'แก้การจ้าง' }).click();
    await expect(dialog.getByRole('textbox')).toBeFocused();
    await expect(dialog).toContainText(WRONG.name);
    await expect(dialog).toContainText('ประกาศที่ปิดไปแล้วไม่เปิดกลับเอง');
    await dialog.getByRole('button', { name: 'แก้การจ้าง' }).click();
    await expect(dialog).toBeVisible();
    await admin.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(hire).toBeVisible();
    await hire.getByRole('button', { name: 'แก้การจ้าง' }).click();
    await dialog.getByRole('textbox').fill('โรงเรียนแจ้งว่ากดจ้างผิดคน');
    await dialog.getByRole('button', { name: 'แก้การจ้าง' }).click();
    await expect(hire).toHaveCount(0);
    await open(admin, '/admin/jobs');
    await expect(row(admin, title)).toContainText('ปิดรับสมัคร');

    // The school reads why, and both applicants stand where they stood before.
    await open(page, '/school/notifications');
    await expect(page.locator('.notification-item').first()).toContainText('ทีมงานแก้การจ้างที่บันทึกผิด');
    for (const id of [wrong, meant]) {
        await open(page, `/school/applicants/${id}`);
        await expect(page.locator('.page-heading .badge')).toHaveText('ได้รับข้อเสนอ');
        await expect(button(page, 'ยืนยันการจ้าง')).toBeVisible();
    }
    await signIn(page, WRONG.email);
    await open(page, `/teacher/applications/${wrong}`);
    await expect(page.locator('.offer')).toContainText('เสนอจ้างคุณ');
    await expect(page.locator('.timeline li').first()).toContainText('ทีมงานแก้การจ้างที่บันทึกผิด: โรงเรียนแจ้งว่ากดจ้างผิดคน');
    await signIn(page, MEANT.email);
    await open(page, `/teacher/applications/${meant}`);
    await button(page, 'ตอบรับข้อเสนอ').click();
    await page.getByRole('dialog').getByRole('button', { name: 'ยืนยัน', exact: true }).click();
    await expect(page.locator('.offer')).toContainText('คุณได้งานนี้แล้ว');
    await open(admin, '/admin/hires');
    await expect(hire).toContainText(MEANT.name);
    await expect(hire).toContainText('คุณครูตอบรับเอง');

    // On a phone everything but the table itself stays within the screen.
    await admin.setViewportSize({ width: 320, height: 640 });
    await open(admin, '/admin/hires');
    expect(await sideways(admin)).toBe(0);
    await hire.getByRole('button', { name: 'แก้การจ้าง' }).click();
    await expect(dialog).toBeInViewport({ ratio: 1 });
    expect(await dialog.evaluate(box => box.scrollWidth - box.clientWidth)).toBeLessThanOrEqual(0);
    await admin.close();
});
