import { expect, type Page } from '@playwright/test';

/** Waits until the page itself has taken the place of loading.tsx, which can stay up after the address has changed. */
export const arrived = (page: Page) => expect(page.locator('.loading-state')).toHaveCount(0);

/** Opens an address and waits until a visitor could read and use the page. The browser's load event comes earlier:
 *  - loading.tsx stays up for as much as 300 ms after it, with the real page beside it in a hidden box;
 *  - React may not have taken over yet, so a click or a scroll goes unanswered. Next adds its route announcer in the
 *    same step that starts the menu bar's own listeners. */
export async function open(page: Page, address: string) {
    await page.goto(address);
    await arrived(page);
    await expect(page.locator('next-route-announcer')).toBeAttached();
}
