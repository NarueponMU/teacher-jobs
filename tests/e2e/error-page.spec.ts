import { test, expect } from '@playwright/test';

test('an error is explained in plain words, and trying again asks the server again', async ({ page }) => {
    // The menu bar fails to start in this browser until the test says it has recovered.
    await page.addInitScript(() => {
        window.ResizeObserver = class extends ResizeObserver {
            constructor(callback: ResizeObserverCallback) {
                if (!('recovered' in window))
                    throw new Error('Failure made by the test');
                super(callback);
            }
        };
    });
    await page.goto('/jobs');
    const message = page.locator('main.system-state');
    await expect(message.getByRole('heading', { level: 1 })).toHaveText('เปิดหน้านี้ไม่สำเร็จ');
    await expect(message).toContainText('ระบบขัดข้องชั่วคราว');
    await expect(message).not.toContainText(/migration|npm|ฐานข้อมูล/);
    await expect(message.getByRole('link', { name: 'กลับหน้าหลัก' })).toHaveAttribute('href', '/');

    await page.evaluate(() => Object.assign(window, { recovered: true }));
    const asked = page.waitForRequest(request => request.headers().rsc === '1' && new URL(request.url()).pathname === '/jobs', { timeout: 10000 });
    // The development overlay covers the page after an error; there is none in production.
    await message.getByRole('button', { name: 'ลองอีกครั้ง' }).dispatchEvent('click');
    await asked;
    await expect(page.getByRole('heading', { level: 1, name: 'ค้นหางานครู' })).toBeVisible();
});
