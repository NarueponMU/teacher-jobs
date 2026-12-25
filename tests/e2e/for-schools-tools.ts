import type { Locator, Page } from '@playwright/test';

/** The one button of the story, then the one of the closing section. What they say depends on who is signed in. */
export const cta = (page: Page) => page.getByRole('main').locator('.fs-cta, .fs-start .btn');
/** Two frames: scroll-driven animations follow a scroll in the next one. */
const settled = (page: Page) => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
/** Until the page has stood still for a fifth of a second: a smooth scroll starts a frame or two after its cause. */
export const stoodStill = (page: Page) => page.evaluate(() => new Promise<void>(done => {
    let last = scrollY, frames = 0;
    const look = () => { frames = scrollY === last ? frames + 1 : 0; last = scrollY; if (frames < 12) requestAnimationFrame(look); else done(); };
    look();
}));
/** Scroll to a share (0 to 1) of the pinned story, and so many pixels further. */
export async function scrollStory(page: Page, share: number, further = 0) {
    await page.evaluate(([at, further]) => {
        const box = document.querySelector('.fs-tour')!.getBoundingClientRect();
        window.scrollTo({ top: window.scrollY + box.top + (box.height - window.innerHeight) * at + further, behavior: 'instant' });
    }, [share, further]);
    await settled(page);
}
/** Put the middle of an element at a share of the window's height. */
export async function scrollTo(page: Page, target: Locator, share = .5) {
    await target.evaluate((el, at) => {
        const box = el.getBoundingClientRect();
        window.scrollTo({ top: window.scrollY + box.top + box.height / 2 - window.innerHeight * at, behavior: 'instant' });
    }, share);
    await settled(page);
}
/** How opaque an element really is: its own opacity and that of everything around it. */
export const opacityOf = (target: Locator) => target.evaluate(el => {
    let opacity = 1;
    for (let at: Element | null = el; at; at = at.parentElement) opacity *= Number(getComputedStyle(at).opacity);
    return opacity;
});
/** The sets of words with anything to read on the screen. */
export const wordsShown = (page: Page) => page.locator('[data-words]').evaluateAll(sets => sets.filter(set => {
    const walker = document.createTreeWalker(set, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
        const range = document.createRange(); range.selectNodeContents(walker.currentNode);
        const box = range.getBoundingClientRect(), el = walker.currentNode.parentElement!;
        if (!walker.currentNode.textContent!.trim() || box.width < 2 || box.height < 2 || box.bottom < 0 || box.top > innerHeight || !el.checkVisibility({ visibilityProperty: true })) continue;
        let opacity = 1;
        for (let at: Element | null = el; at; at = at.parentElement) opacity *= Number(getComputedStyle(at).opacity);
        if (opacity > .02) return true;
    }
    return false;
}).map(set => (set as HTMLElement).dataset.words));
/** Whether a click in the middle of the element reaches it. */
export const isClickable = (target: Locator) => target.evaluate(el => {
    const box = el.getBoundingClientRect(), hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
    return hit === el || el.contains(hit);
});
/** Contrast of a text with what is really behind it: the text is hidden, the place it had photographed, and the pixel that is
 *  worse than all but 5% decides. */
export async function contrast(page: Page, target: Locator) {
    // What is written inside it (a unit after a number) goes too.
    const hide = (hidden: boolean) => target.evaluate((el, hidden) => {
        const color = getComputedStyle(el).color;
        for (const each of [el, ...el.querySelectorAll('*')] as HTMLElement[]) {
            if (hidden) { each.style.setProperty('color', 'transparent', 'important'); each.style.setProperty('transition', 'none', 'important'); }
            else { each.style.removeProperty('color'); each.style.removeProperty('transition'); }
        }
        return color;
    }, hidden);
    const color = await hide(true);
    await settled(page);
    const clip = await target.evaluate(el => {
        // Its own words only, without an icon before them.
        const own = [...el.childNodes].filter(node => node.nodeType === Node.TEXT_NODE && node.textContent!.trim()), range = document.createRange();
        if (own.length) { range.setStartBefore(own[0]); range.setEndAfter(own[own.length - 1]); } else range.selectNodeContents(el);
        const { x, y, width, height } = range.getBoundingClientRect();
        return { x, y, width, height };
    });
    const photo = (await page.screenshot({ animations: 'allow', clip })).toString('base64');
    await hide(false);
    return page.evaluate(async ([ink, png]) => {
        const picture = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob()), canvas = new OffscreenCanvas(picture.width, picture.height), pen = canvas.getContext('2d', { willReadFrequently: true })!;
        const light = (r: number, g: number, b: number) => [r, g, b].map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0);
        pen.fillStyle = ink; pen.fillRect(0, 0, 1, 1);
        const [r, g, b] = pen.getImageData(0, 0, 1, 1).data, text = light(r, g, b);
        pen.drawImage(picture, 0, 0);
        const { data } = pen.getImageData(0, 0, picture.width, picture.height), ratios: number[] = [];
        for (let i = 0; i < data.length; i += 4) { const back = light(data[i], data[i + 1], data[i + 2]); ratios.push((Math.max(text, back) + .05) / (Math.min(text, back) + .05)); }
        return ratios.sort((x, y) => x - y)[Math.floor(ratios.length * .05)];
    }, [color, photo] as const);
}
/** How many real pixels a picture is short of, as shown now: 1 or more is sharp. */
export const sharpness = (target: Locator) => target.evaluate(el => (el as HTMLImageElement).naturalWidth / (el.getBoundingClientRect().width * devicePixelRatio));
