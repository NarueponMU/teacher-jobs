import { expect, type Page } from '@playwright/test';

/** Waits until the page itself has taken the place of loading.tsx, which can stay up after the address has changed. */
export const arrived = (page: Page) => expect(page.locator('.loading-state')).toHaveCount(0);

/** Opens an address and waits until a visitor could read and use the page. The browser's load event comes earlier:
 *  - loading.tsx stays up for as much as 300 ms after it, with the real page beside it in a hidden box;
 *  - React may not have taken over yet, so a click or a scroll goes unanswered. Next adds its route announcer in the
 *    same step that starts the menu bar's own listeners;
 *  - the bar notes where the page stands one frame after that. A test that scrolls sooner looks to it like a page
 *    opened halfway down, where the bar stays. */
export async function open(page: Page, address: string) {
    await page.goto(address);
    await arrived(page);
    await expect(page.locator('next-route-announcer')).toBeAttached();
    await page.evaluate(() => new Promise<void>(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
}

export type Who = 'teacher' | 'school' | 'admin';
const samples: Record<Who, string> = { teacher: 'คุณครู', school: 'เจ้าของโรงเรียน', admin: 'ผู้ดูแลระบบ' };

/** Signs in with one of the sample accounts and waits for its own first page. */
export async function login(page: Page, who: Who) {
    await page.goto('/login');
    // The sample-account button works only once the form does; text typed before that would be lost.
    await expect(async () => {
        await page.getByRole('button', { name: samples[who], exact: true }).click();
        await expect(page.locator('input[name=email]')).toHaveValue(`${who}@teachmatch.local`, { timeout: 500 });
    }).toPass();
    await page.getByRole('button', { name: 'เข้าสู่ระบบ', exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/${who}$`));
    await arrived(page);
}
