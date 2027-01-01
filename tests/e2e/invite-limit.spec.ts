import { test, expect } from '@playwright/test';
import { button, newSchool, post, sideways } from './hiring';
import { open } from './open';

test('a school sees how many invitations are left today, and none can be sent after the last', async ({ page }) => {
    const { jobs } = await newSchool(page, 'ที่ชวนครู', ['ครูที่ชวนงานแรก', 'ครูที่ชวนงานที่สอง']);
    const limit = page.locator('.notice.info'), invite = button(page, 'ชวนสมัครงานนี้');
    await open(page, `/school/candidates?job=${jobs[0]}`);
    await expect(limit).toContainText('วันนี้ส่งคำชวนได้อีก 30 จาก 30 ครั้ง');
    // Fifteen teachers, each asked about both posts, but for the very last.
    const asked = jobs.flatMap(job_id => Array.from({ length: 15 }, (_, index) => ({ job_id, teacher_id: `teacher-${index + 3}` })));
    for (const invitation of asked.slice(0, -1))
        await post(page, 'candidates/invite', invitation);

    await open(page, `/school/candidates?job=${jobs[1]}`);
    await expect(limit).toContainText('วันนี้ส่งคำชวนได้อีก 1 จาก 30 ครั้ง');
    const others = await invite.count();
    expect(others).toBeGreaterThan(1);
    await invite.first().click();
    await expect(limit).toContainText('วันนี้ส่งคำชวนครบ 30 ครั้งแล้ว ส่งต่อได้พรุ่งนี้');
    await expect(invite).toHaveCount(0);
    await expect(page.locator('.candidate-invited')).toHaveCount(15);

    // A page that was open since before says no as well, and why.
    const late = await page.request.post('/api/candidates/invite', { headers: { origin: 'http://localhost:3100' }, data: { job_id: jobs[0], teacher_id: 'teacher-18' } });
    expect([late.status(), (await late.json()).error]).toEqual([429, 'วันนี้โรงเรียนส่งคำชวนครบ 30 ครั้งแล้ว ส่งต่อได้พรุ่งนี้']);
    await page.setViewportSize({ width: 320, height: 640 });
    await open(page, `/school/candidates?job=${jobs[0]}`);
    await expect(limit).toContainText('ครบ 30 ครั้งแล้ว');
    expect(await sideways(page)).toBe(0);
});
