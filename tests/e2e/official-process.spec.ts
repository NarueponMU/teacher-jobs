import { test, expect } from '@playwright/test';
import { applyAs, button, newSchool, sideways } from './hiring';
import { open } from './open';

const TEACHER = 'teacher15@teachmatch.local', words = 'ไม่ทดแทนการสอบหรือการบรรจุ';

test('a government school’s applicant is told before sending, and after, that the official process still applies', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    const school = await newSchool(page, 'ของรัฐ', [`ครูโรงเรียนรัฐ ${Date.now()}`], 'โรงเรียนรัฐบาล'), note = page.locator('.notice', { hasText: words });
    await open(page, `/jobs/${school.jobs[0]}`);
    await expect(note).toHaveCount(1);
    const application = await applyAs(page, TEACHER, school.jobs[0], async () => {
        await expect(note).toBeVisible();
        // It is read before the consent and the button that sends, not after them.
        const [top, consent] = [await note.boundingBox(), await page.locator('.step-consent').boundingBox()];
        expect(top!.y + top!.height).toBeLessThanOrEqual(consent!.y);
        expect(await sideways(page)).toBe(0);
    });
    await open(page, `/teacher/applications/${application}`);
    await expect(note).toBeVisible();
    expect(await sideways(page)).toBe(0);
    // Once the application has ended there is nothing left to follow up.
    await button(page, 'ถอนใบสมัคร').click();
    await page.getByRole('dialog').getByRole('button', { name: 'ยืนยัน', exact: true }).click();
    await expect(page.locator('.page-heading .badge')).toHaveText('ถอนใบสมัคร');
    await expect(note).toHaveCount(0);
});

test('a private school’s applicant reads nothing of an official process', async ({ page }) => {
    const school = await newSchool(page, 'เอกชน', [`ครูโรงเรียนเอกชน ${Date.now()}`]), note = page.locator('main', { hasText: words });
    await open(page, `/jobs/${school.jobs[0]}`);
    await expect(note).toHaveCount(0);
    const application = await applyAs(page, TEACHER, school.jobs[0], () => expect(note).toHaveCount(0));
    await open(page, `/teacher/applications/${application}`);
    await expect(page.locator('.page-heading .badge')).toHaveText('ส่งใบสมัครแล้ว');
    await expect(note).toHaveCount(0);
});
