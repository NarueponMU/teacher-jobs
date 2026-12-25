import { test, expect, type Page } from '@playwright/test';
import { arrived, open } from './open';

const password = 'TeachMatch!2026', origin = 'http://localhost:3100';
async function signIn(page: Page, who: string) {
    await page.context().clearCookies();
    const response = await page.request.post('/api/auth/login', { headers: { origin }, data: { email: `${who}@teachmatch.local`, password } });
    expect(response.ok()).toBe(true);
}
const offer = (page: Page) => page.getByRole('region', { name: 'ข้อเสนอจ้างงาน' });
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

// Sample teachers 5 and 13 are the two with an offer. The job of teacher 5 has a second place, so it stays open for the other tests.
test('a teacher takes up an offer on a phone, and the school hears of it', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await signIn(page, 'teacher5');
    await open(page, '/teacher');
    await page.locator('.journey-next .btn').click();
    await expect(page).toHaveURL(/\/teacher\/applications\/application-5$/);
    await arrived(page);

    // The answer is what the page is about: in sight without scrolling, with one way to say no.
    await expect(offer(page)).toContainText('โรงเรียนอรุณรุ่งสองภาษา');
    await expect(button(page, 'ตอบรับข้อเสนอ')).toBeInViewport({ ratio: 1 });
    await expect(button(page, 'ปฏิเสธข้อเสนอ')).toHaveCount(1);
    await expect(button(page, 'ถอนใบสมัคร')).toHaveCount(0);

    // It cannot be taken back, so it asks first, and leaving the question changes nothing.
    await button(page, 'ตอบรับข้อเสนอ').click();
    const question = page.getByRole('dialog');
    await expect(question).toContainText('เปลี่ยนใจในระบบไม่ได้');
    await question.getByRole('button', { name: 'ยกเลิก' }).last().click();
    await expect(button(page, 'ตอบรับข้อเสนอ')).toBeVisible();
    await button(page, 'ตอบรับข้อเสนอ').click();
    await question.getByRole('button', { name: 'ยืนยัน', exact: true }).click();

    await expect(offer(page)).toContainText('คุณได้งานนี้แล้ว');
    await expect(button(page, 'ตอบรับข้อเสนอ')).toHaveCount(0);
    await expect(button(page, 'ปฏิเสธข้อเสนอ')).toHaveCount(0);
    await expect(page.locator('.timeline')).toContainText('คุณครูตอบรับข้อเสนอ');
    await open(page, '/teacher');
    await expect(page.getByRole('list', { name: 'เส้นทางสู่ห้องเรียนใหม่' }).getByRole('listitem').last()).toContainText('ได้งานแล้ว');

    await signIn(page, 'school2');
    await open(page, '/school/notifications');
    const news = page.locator('.notification-item', { hasText: 'คุณครูตอบรับข้อเสนอจ้างแล้ว' });
    await expect(news).toHaveCount(1);
    await open(page, '/school/applicants/application-5');
    await expect(page.locator('main')).toContainText('ได้รับการจ้างงาน');
    await expect(offer(page)).toHaveCount(0);
});

test('an offer fits every screen, and can be declined', async ({ page }) => {
    await signIn(page, 'teacher13');
    for (const width of [320, 390, 768, 1024, 1440]) {
        await page.setViewportSize({ width, height: 800 });
        await open(page, '/teacher/applications/application-13');
        expect(await page.evaluate(() => document.documentElement.scrollWidth), `at ${width}`).toBeLessThanOrEqual(width);
        await expect(offer(page).getByRole('button')).toHaveText(['ตอบรับข้อเสนอ', 'ปฏิเสธข้อเสนอ']);
        for (const target of await offer(page).getByRole('button').all())
            expect((await target.boundingBox())!.height, `at ${width}`).toBeGreaterThanOrEqual(44);
    }
    await button(page, 'ปฏิเสธข้อเสนอ').click();
    await page.getByRole('dialog').getByRole('button', { name: 'ยืนยัน', exact: true }).click();
    await expect(offer(page)).toHaveCount(0);
    await expect(page.locator('main')).toContainText('ปฏิเสธข้อเสนอ');
});
