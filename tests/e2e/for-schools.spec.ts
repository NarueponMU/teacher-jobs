import { test, expect, type Page } from '@playwright/test';
import { login, open } from './open';
import { contrast, cta, isClickable, opacityOf, scrollStory, scrollTo, sharpness, stoodStill, wordsShown } from './for-schools-tools';

const address = '/for-schools';
/** The sets of words in the order of the story: the opening, the five parts, and the first morning. */
const sets = ['1', '2', '3', '4', '5', '6a', '6b'];

/* The whole story, one scene after another: phones, tablets, short windows and reduced motion. */

test('registering is one click away on every first screen', async ({ page }) => {
    for (const [width, height] of [[1470, 702], [1280, 720], [390, 844], [360, 640], [844, 390]]) {
        await page.setViewportSize({ width, height });
        await open(page, address);
        const button = cta(page).first(), at = `${width}x${height}`;
        await expect(button, at).toBeInViewport({ ratio: 1 });
        await expect(button).toHaveAttribute('href', '/register?role=SCHOOL');
        await expect(button).toHaveAccessibleName('ลงทะเบียนโรงเรียน');
        expect(await isClickable(button), at).toBe(true);
        await expect(page.getByRole('heading', { level: 1 }), at).toBeInViewport({ ratio: 1 });
    }
});

test('on a phone the button stays in reach through every scene, above the bottom menu', async ({ page }) => {
    await login(page, 'teacher');
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, address);
    // The words above the button make room for that menu.
    const words = (await page.locator('[data-words="1"] .fs-copy p').last().boundingBox())!, button = (await cta(page).first().boundingBox())!;
    expect(words.y + words.height).toBeLessThanOrEqual(button.y);
    for (const words of sets) {
        await scrollTo(page, page.locator(`[data-words="${words}"] :is(h1, h2)`));
        expect(await isClickable(cta(page).first()), `button at ${words}`).toBe(true);
        // Not the first link: the development server's own badge lies on it.
        expect(await isClickable(page.locator('.dock a').nth(1)), `menu at ${words}`).toBe(true);
    }
});

for (const [width, height, who] of [[375, 553], [360, 560], [390, 844, 'teacher'], [375, 667, 'teacher'], [844, 390], [844, 390, 'teacher'], [740, 360, 'teacher'], [667, 375, 'teacher'], [667, 331, 'teacher']] as const) test(`the first screen has room for its words at ${width}x${height}${who ? ', signed in' : ''}`, async ({ page }) => {
    if (who) await login(page, who);
    await page.setViewportSize({ width, height });
    await open(page, address);
    // The headline, what stands below it, the button and the bottom menu: none lies on another.
    const boxes = await page.locator('[data-words="1"] :is(h1 span, .fs-copy p), .fs-bar .fs-cta, .dock').evaluateAll(els => els.filter(el => el.checkVisibility()).map(el => {
        const range = document.createRange(); range.selectNodeContents(el);
        const { top, bottom, left, right } = (el.matches('.fs-cta, .dock') ? el : range).getBoundingClientRect(), size = parseFloat(getComputedStyle(el).fontSize);
        // A headline's box is taller than its letters, tone marks and vowels included.
        const spare = el.matches('h1 span') ? (bottom - top - size * 1.3) / 2 : 0;
        return { name: el.textContent!.trim().slice(0, 30), headline: el.matches('h1 span'), top: top + spare, bottom: bottom - spare, left, right };
    }));
    const crossing = boxes.flatMap((a, i) => boxes.slice(i + 1).filter(b => !(a.headline && b.headline) && a.left < b.right && a.right > b.left && a.top < b.bottom - 1 && a.bottom > b.top + 1).map(b => `${a.name} × ${b.name}: ${Math.round(Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top))} px`));
    expect(crossing).toEqual([]);
    await expect(page.getByRole('heading', { level: 1 })).toBeInViewport({ ratio: 1 });
    expect(await isClickable(cta(page).first())).toBe(true);
});

test('the samples are labelled and the score adds up', async ({ page }) => {
    await open(page, address);
    await expect(page.getByText('ข้อมูลตัวอย่าง')).toHaveCount(5);
    const points = await page.locator('.fs-criteria [data-points]').evaluateAll(els => els.map(el => Number((el as HTMLElement).dataset.points)));
    expect(points).toHaveLength(7);
    await expect(page.locator('[data-words="5"] .sr-only')).toHaveText(`${points.reduce((a, b) => a + b, 0)} จาก 100 คะแนน`);
    await expect(page.locator('[data-words="4"] li')).toHaveCount(4);
    await expect(page.locator('[data-words="6a"] li')).toHaveCount(5);
});

test('reduced motion tells the whole story, finished and in order', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const [width, height] of [[1470, 760], [390, 844]]) {
        await page.setViewportSize({ width, height });
        await open(page, address);
        const at = `${width}x${height}`;
        const faded = await page.locator('.fs-words *, .fs-picture').evaluateAll(els => els.filter(el => !el.closest('[aria-hidden=true]')).filter(el => {
            for (let up: Element | null = el; up; up = up.parentElement) if (getComputedStyle(up).opacity !== '1') return true;
            return false;
        }).map(el => el.className || el.tagName));
        expect(faded, at).toEqual([]);
        const tops = await page.locator('.fs-words :is(h1, h2)').evaluateAll(els => els.map(el => el.getBoundingClientRect().top));
        expect(tops, at).toHaveLength(sets.length);
        expect(tops, at).toEqual([...tops].sort((a, b) => a - b));
        expect(new Set(tops).size, at).toBe(sets.length);
    }
});

test('nothing is wider than the window', async ({ page }) => {
    for (const [width, height] of [[320, 568], [360, 640], [390, 844], [768, 1024], [820, 1180], [844, 390], [1024, 768], [1440, 500]]) {
        await page.setViewportSize({ width, height });
        await open(page, address);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `${width}x${height}`).toBeLessThanOrEqual(0);
        // The story clips what leaves it, so a sentence cut off at the edge would not show up above.
        const cut = await page.locator('.fs-words *').evaluateAll(els => els.filter(el => !el.closest('[aria-hidden=true], .sr-only') && el.childElementCount === 0 && el.textContent!.trim()).filter(el => {
            const box = el.getBoundingClientRect();
            return box.width > 0 && (box.left < 0 || box.right > innerWidth);
        }).map(el => el.textContent));
        expect(cut, `${width}x${height}`).toEqual([]);
    }
});

for (const [width, height] of [[390, 660], [1024, 768]]) test(`every word can be read on what is behind it at ${width}x${height}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width, height });
    await open(page, address);
    for (const text of await page.locator('.fs-words :is(h2, p, dt, dd, b, small, span, li)').all()) {
        if (!await text.evaluate(el => !el.closest('[aria-hidden=true], .sr-only, h1') && el.getClientRects().length > 0 && [...el.childNodes].some(node => node.nodeType === 3 && node.textContent!.trim()))) continue;
        await scrollTo(page, text, .4);
        expect(await contrast(page, text), `${width}: ${await text.textContent()}`).toBeGreaterThanOrEqual(4.5);
    }
});

/* The opening: the lights come on when the pictures are there. */

const media = /\/_next\/static\/media\/.*\.(avif|webp)/;
const lit = '.fs-stage[data-lit]', lastRoom = '[data-scene="1"] .fs-last';

test('a slow connection shows the headline and the button first', async ({ page }) => {
    await page.route(media, async route => { await new Promise(done => setTimeout(done, 4000)); await route.continue(); });
    await page.goto(address, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2500);
    await expect(page.locator(lit)).toHaveCount(0);
    for (const text of [page.getByRole('heading', { level: 1 }), cta(page).first()]) expect(await opacityOf(text)).toBe(1);
    await expect(page.locator(lit)).toHaveCount(1);
});

test('without pictures every scene still reads and the button works', async ({ page }) => {
    await page.route(media, route => route.abort());
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, address);
    await expect(page.locator(lit)).toHaveCount(1);
    for (const words of sets) {
        const heading = page.locator(`[data-words="${words}"] :is(h1, h2)`);
        await scrollTo(page, heading);
        await expect(heading).toBeInViewport();
        await expect.poll(() => opacityOf(heading), words).toBe(1);
        expect(await isClickable(cta(page).first()), words).toBe(true);
    }
});

test('without JavaScript the school is there', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false }), page = await context.newPage();
    await page.goto(address);
    await expect(page.locator('[data-scene="1"] .fs-model')).toHaveCSS('opacity', '1');
    await expect(page.locator('[data-scene="1"] .fs-room').first()).toHaveCSS('opacity', '1');
    await context.close();
});

for (const [width, height] of [[1470, 760], [390, 844]]) test(`when the site’s scripts do not arrive the school is there at ${width}x${height}`, async ({ page }) => {
    await page.route(/\/_next\/static\/.*\.js/, route => route.abort());
    await page.setViewportSize({ width, height });
    await page.goto(address);
    await expect(page.locator(lit)).toHaveCount(1);
    for (const part of ['.fs-model', '.fs-yard', '.fs-room >> nth=13']) await expect(page.locator(`[data-scene="1"] ${part}`), part).toHaveCSS('opacity', '1');
});

test('the button turns on the light in the empty room', async ({ page }) => {
    await page.setViewportSize({ width: 1470, height: 760 });
    await open(page, address);
    await expect(page.locator(lit)).toHaveCount(1);
    // Every other room is lit, and the lamp of this one has flickered and gone out.
    await expect(page.locator('[data-scene="1"] .fs-room')).toHaveCount(14);
    await expect.poll(() => page.locator('[data-scene="1"] .fs-model').evaluate(el => el.getAnimations({ subtree: true }).filter(a => a.timeline === document.timeline && a.playState !== 'finished').length)).toBe(0);
    for (const room of await page.locator('[data-scene="1"] .fs-room').all()) expect(await opacityOf(room)).toBe(1);
    expect(await opacityOf(page.locator(lastRoom))).toBe(0);
    await cta(page).first().focus();
    await expect.poll(() => opacityOf(page.locator(lastRoom))).toBe(1);
});

test('the opening is sharp on dense screens', async ({ browser }) => {
    for (const [width, height, deviceScaleFactor] of [[1470, 760, 2], [390, 844, 3]]) {
        const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor }), page = await context.newPage();
        await open(page, address);
        await expect(page.locator(lit)).toHaveCount(1);
        for (const picture of ['.fs-yard img', '.fs-room img', '.fs-last img']) {
            const image = page.locator(`[data-scene="1"] ${picture}`).first();
            await expect.poll(() => image.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
            expect(await sharpness(image), `${width} ${picture}`).toBeGreaterThanOrEqual(.995);
        }
        await context.close();
    }
});

/* Wide screens: one pinned stage that the scroll plays. */

const wide = { width: 1470, height: 760 };
/** Where each set of words has the stage to itself, in shares of the story. */
const turns = [[.02, '1'], [.26, '2'], [.39, '3'], [.52, '4'], [.73, '5'], [.87, '6a'], [.98, '6b']] as const;

test('the stage is pinned only where there is room and motion is welcome', async ({ page }) => {
    const stage = page.locator('.fs-stage');
    for (const [width, height, position] of [[1470, 760, 'sticky'], [1100, 600, 'sticky'], [1099, 760, 'relative'], [1470, 599, 'relative']] as const) {
        await page.setViewportSize({ width, height });
        await open(page, address);
        await expect(stage, `${width}x${height}`).toHaveCSS('position', position);
    }
    await page.setViewportSize(wide);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(stage).toHaveCSS('position', 'relative');
});

test('the words of the opening stand on the left, clear of the school', async ({ page }) => {
    await page.setViewportSize(wide);
    await open(page, address);
    await scrollStory(page, .01);
    // Safari gives this block the whole width, whatever its justify-self says; Chrome shrinks it, which hid the mistake.
    await page.locator('.fs-open .fs-words').evaluate(el => { (el as HTMLElement).style.width = '100%'; });
    const words = (await page.locator('.fs-open .fs-copy').boundingBox())!, button = (await cta(page).first().boundingBox())!;
    expect(Math.abs(words.x - button.x)).toBeLessThanOrEqual(1);
});

test('two sets of words are never on the screen together', async ({ page }) => {
    await page.setViewportSize(wide);
    await open(page, address);
    for (let at = 0; at <= 100; at += 2) {
        await scrollStory(page, at / 100);
        const shown = await wordsShown(page);
        expect(shown.length, `${at}%: ${shown}`).toBeLessThanOrEqual(1);
        expect(await isClickable(cta(page).first()), `button at ${at}%`).toBe(true);
        const tops = await page.locator('.fs-words :is(h1, h2)').evaluateAll(els => els.filter(el => el.checkVisibility({ opacityProperty: true })).map(el => el.getBoundingClientRect().top));
        // The first headline leaves upwards with the page; the others stay clear of the menu bar.
        if (at >= 14) for (const top of tops) expect(top, `heading at ${at}%`).toBeGreaterThanOrEqual(96);
    }
});

test('each set of words has its turn and can be read on its picture', async ({ page }) => {
    for (const size of [wide, { width: 1100, height: 600 }, { width: 1280, height: 720 }, { width: 1920, height: 1000 }]) {
        await page.setViewportSize(size);
        await open(page, address);
        for (const [at, words] of turns) {
            await scrollStory(page, at);
            await expect.poll(() => wordsShown(page), `${size.width} at ${at}`).toEqual([words]);
            const cut = await page.locator(`[data-words="${words}"] *`).evaluateAll(els => els.filter(el => !el.closest('[aria-hidden=true], .sr-only') && el.childElementCount === 0 && el.textContent!.trim() && el.getClientRects().length).filter(el => {
                const box = el.getBoundingClientRect();
                return box.left < 0 || box.right > innerWidth || box.bottom > innerHeight;
            }).map(el => el.textContent));
            expect(cut, `${size.width} at ${at}`).toEqual([]);
            // Labels stand around the picture; none may lie on another.
            const crowded = await page.locator(`[data-words="${words}"] :is(li, dl > div)`).evaluateAll(els => els.filter((el, i) => els.slice(0, i).some(other => {
                const a = el.getBoundingClientRect(), b = other.getBoundingClientRect();
                return a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1;
            })).map(el => el.textContent));
            expect(crowded, `${size.width} at ${at}`).toEqual([]);
            for (const over of [cta(page).first(), page.locator('.fs-map')]) {
                const under = await page.locator(`[data-words="${words}"] :is(h1, h2, p, li, dl > div)`).evaluateAll((els, b) => els.filter(el => {
                    const box = el.getBoundingClientRect();
                    return box.width > 0 && box.left < b.x + b.width && box.right > b.x && box.top < b.y + b.height && box.bottom > b.y;
                }).map(el => el.textContent), (await over.boundingBox())!);
                expect(under, `under ${over}, ${size.width} at ${at}`).toEqual([]);
            }
        }
    }
});

test('the words of every scene stand out from the picture behind them', async ({ page }) => {
    await page.setViewportSize(wide);
    await open(page, address);
    for (const [at, words] of turns.slice(1)) {
        await scrollStory(page, at);
        await expect.poll(() => wordsShown(page)).toEqual([words]);
        for (const text of await page.locator(`[data-words="${words}"] :is(h2, p, dt, dd, b, small, span, li)`).all()) {
            if (!await text.evaluate(el => !el.closest('[aria-hidden=true], .sr-only') && el.getClientRects().length > 0 && [...el.childNodes].some(node => node.nodeType === 3 && node.textContent!.trim()))) continue;
            expect(await contrast(page, text), `${words}: ${await text.textContent()}`).toBeGreaterThanOrEqual(4.5);
        }
    }
    for (const at of [.9, .915, .93]) {
        await scrollStory(page, at);
        const morning = page.locator('.fs-cta-morning'), words = await opacityOf(morning) === 1 ? morning : cta(page).first();
        expect(await contrast(page, words), `button at ${at}`).toBeGreaterThanOrEqual(4.5);
    }
});

test('the total holds still long enough to read', async ({ page }) => {
    await page.setViewportSize(wide);
    await open(page, address);
    const total = page.locator('.fs-tally b:last-child');
    for (const at of [.71, .735, .76]) {
        await scrollStory(page, at);
        await expect.poll(() => opacityOf(total), `${at}`).toBe(1);
    }
    await scrollStory(page, .585);
    await expect.poll(() => opacityOf(total)).toBe(0);
});

test('a scene’s pictures wait until the story is near', async ({ page }) => {
    const asked = new Set<string>();
    page.on('request', request => { const name = request.url().match(/media\/([a-z0-9-]+)\.[^/]*avif/)?.[1]; if (name) asked.add(name); });
    await page.setViewportSize(wide);
    await open(page, address);
    await expect.poll(() => asked.has('close')).toBe(true);
    await page.waitForTimeout(500);
    expect([...asked].sort()).toEqual(['close', 'dusk', 'last', 'lit']);
    await scrollStory(page, .45);
    await expect.poll(() => asked.has('layer-1')).toBe(true);
    expect([...asked]).not.toContain('dawn');
    // One layer each here; the picture of the whole stack is for phones.
    expect([...asked]).not.toContain('layers-phone');
});

test('coming back to the middle of the story shows that scene', async ({ page }) => {
    await page.setViewportSize(wide);
    await open(page, address);
    await scrollStory(page, .73);
    await cta(page).first().click();
    await page.waitForURL(/register/);
    await page.goBack();
    await expect.poll(() => wordsShown(page)).toEqual(['5']);
    await expect.poll(() => page.locator('.fs-layer img').first().evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
});

test('focusing the button does not move the story', async ({ page }) => {
    await page.setViewportSize(wide);
    await open(page, address);
    await scrollStory(page, .5);
    const before = await page.evaluate(() => scrollY);
    await cta(page).first().focus();
    expect(await page.evaluate(() => scrollY)).toBe(before);
});

for (const [width, height] of [[1470, 760], [1000, 700], [390, 844]]) test(`a reader with a keyboard keeps their place on the way to the button at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page, address);
    // As if they had come here with the space bar: nothing has the focus yet.
    await scrollStory(page, .6);
    await stoodStill(page);
    const before = await page.evaluate(() => scrollY), button = cta(page).first(), focused = () => button.evaluate(el => el === document.activeElement);
    for (let presses = 0; presses < 15 && !await focused(); presses++) {
        await page.keyboard.press('Tab');
        await stoodStill(page);
        // Whatever has the focus can be seen, the menu bar as well, which hides while the page moves down.
        await expect.poll(() => page.evaluate(() => { const box = document.activeElement!.getBoundingClientRect(); return box.top >= 0 && box.bottom <= innerHeight; })).toBe(true);
    }
    expect(await focused()).toBe(true);
    expect(Math.abs(await page.evaluate(() => scrollY) - before)).toBeLessThanOrEqual(1);
});

test('a screen reader finds every scene, also from the end of the story', async ({ page }) => {
    await page.setViewportSize(wide);
    await open(page, address);
    for (const share of [0, .5, .99]) {
        await scrollStory(page, share);
        await expect(page.locator('.fs-tour').getByRole('heading'), `at ${share}`).toHaveCount(sets.length);
    }
});

test('the walk to the empty room stays sharp on dense screens', async ({ browser }) => {
    const context = await browser.newContext({ viewport: wide, deviceScaleFactor: 2 }), page = await context.newPage();
    await open(page, address);
    await scrollStory(page, .14);
    const near = page.locator('[data-scene="1"] .fs-close img');
    await expect.poll(() => near.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    expect(await sharpness(near)).toBeGreaterThanOrEqual(.995);
    await context.close();
});

/* The little school: six windows that light up as the story passes, each a way to its scene. */

const stops = [['เปิดหน้า', '1'], ['ลงประกาศ', '2'], ['ตรวจสอบโรงเรียน', '3'], ['รับใบสมัคร', '4'], ['คะแนน', '5'], ['จ้างงาน', '6b']] as const;
const map = (page: Page) => page.getByRole('navigation', { name: 'ฉากในเรื่องนี้' });

for (const how of ['mouse', 'keyboard']) test(`the little school leads to every scene by ${how}`, async ({ page }) => {
    await page.setViewportSize(wide);
    await open(page, address);
    for (const [name, words] of [...stops].reverse()) {
        const link = map(page).getByRole('link', { name, exact: true });
        if (how === 'mouse') await link.click();
        else { await link.focus(); await page.keyboard.press('Enter'); }
        await expect.poll(() => wordsShown(page), name).toEqual([words]);
    }
});

test('the little school shows how far the story is', async ({ page }) => {
    await page.setViewportSize(wide);
    await open(page, address);
    const windows = map(page).getByRole('link'), now = page.locator('.fs-map-now span');
    // It invites to scroll, so it must be seen before the first scroll.
    await expect(map(page)).toBeInViewport({ ratio: 1 });
    for (const box of await windows.evaluateAll(els => els.map(el => el.getBoundingClientRect().toJSON()))) {
        expect(box.width).toBeGreaterThanOrEqual(36);
        expect(box.height).toBeGreaterThanOrEqual(44);
    }
    for (const [at, k] of [[.02, 0], [.5, 3], [.92, 5], [.98, 5]]) {
        await scrollStory(page, at);
        await expect.poll(() => page.locator('.fs-map i').evaluateAll(els => els.filter(el => getComputedStyle(el, '::after').opacity === '1').length), `windows at ${at}`).toBe(k + 1);
        expect(await now.evaluateAll(els => els.map(el => getComputedStyle(el).opacity === '1')), `name at ${at}`).toEqual(stops.map((_, i) => i === k));
        expect(await contrast(page, now.nth(k)), `name at ${at}`).toBeGreaterThanOrEqual(4.5);
    }
});

test('where the scenes follow each other there is no little school', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, address);
    await expect(map(page)).toHaveCount(0);
    await cta(page).first().focus();
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement!.closest('.fs-start') !== null)).toBe(true);
    await page.setViewportSize(wide);
    await expect(map(page)).toHaveCount(1);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(map(page)).toHaveCount(0);
});

/* Phones, tablets and low windows: the scenes follow each other, and each plays as it is reached. */

const small = [[390, 844], [360, 640], [820, 1180], [844, 390]] as const;

test('on a phone the opening holds for a moment to walk up to the empty room', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 }), page = await context.newPage();
    await open(page, address);
    await expect(page.locator(lit)).toHaveCount(1);
    const hold = page.locator('.fs-hold'), top = () => hold.evaluate(el => el.getBoundingClientRect().top), start = await top();
    const scrollBy = async (screens: number) => {
        await page.evaluate(y => window.scrollTo({ top: y, behavior: 'instant' }), start + screens * 844);
        await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
    };
    for (const screens of [.02, .3, .59]) {
        await scrollBy(screens);
        expect(Math.abs(await top()), `${screens}`).toBeLessThanOrEqual(1);
    }
    const near = page.locator('[data-scene="1"] .fs-close img');
    await expect.poll(() => near.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    // The model itself takes a second to appear.
    await expect.poll(() => opacityOf(near)).toBe(1);
    expect(await sharpness(near)).toBeGreaterThanOrEqual(.995);
    const room = (await page.locator('.fs-empty').boundingBox())!;
    expect(Math.abs((room.x + room.width / 2) / 390 - .5)).toBeLessThan(.08);
    expect(Math.abs((room.y + room.height / 2) / 844 - .45)).toBeLessThan(.08);
    await scrollBy(.9);
    expect(await top()).toBeLessThan(-200);
    await context.close();
});

for (const [width, height] of small) test(`every scene is there when it is read at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page, address);
    const total = page.locator('.fs-tally b:last-child'), morning = page.locator('.fs-cta-morning');
    await scrollTo(page, page.locator('[data-words="5"] h2'), .85);
    expect(await opacityOf(total), 'total before the layers').toBe(0);
    for (const words of sets.slice(1)) {
        const heading = page.locator(`[data-words="${words}"] h2`), rows = page.locator(`[data-words="${words}"] .fs-list > *`), at = `scene ${words}`;
        await scrollTo(page, heading, .35);
        expect(await opacityOf(heading), at).toBe(1);
        if (words === '6b') continue;
        const last = rows.last(), tall = (await last.boundingBox())!.height;
        await scrollTo(page, last, .8 - tall / 2 / height);
        for (const row of await rows.all()) expect(await opacityOf(row), `${at}: ${await row.textContent()}`).toBe(1);
        await scrollTo(page, last, .5);
        for (const now of await page.locator(`[data-words="${words}"] .fs-turn-to`).all()) expect(await opacityOf(now), at).toBe(1);
        if (words === '5') expect(await opacityOf(total), 'total').toBe(1);
        expect(await opacityOf(morning), at).toBe(0);
    }
    // On a tablet the story is over, and its button gone, before this heading is halfway up.
    await scrollTo(page, page.locator('[data-words="6b"] h2'), .72);
    expect(await opacityOf(morning)).toBe(1);
    expect(await contrast(page, morning)).toBeGreaterThanOrEqual(4.5);
});

for (const [width, height, light] of [[390, 844, '.is-hired .fs-last'], [820, 1180, '.fs-after']] as const) test(`the light goes on after the last decision at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page, address);
    const decided = page.locator('.fs-path > li');
    await scrollTo(page, decided.first(), .7);
    expect(await opacityOf(page.locator(light))).toBe(0);
    await scrollTo(page, decided.last(), .5);
    await expect.poll(() => opacityOf(page.locator(light))).toBe(1);
    // Still on the screen, so that it is seen.
    await expect(page.locator(light)).toBeInViewport();
});

test('the opening ends without a seam', async ({ page }) => {
    for (const [width, height] of small) {
        await page.setViewportSize({ width, height });
        await open(page, address);
        await expect(page.locator(lit)).toHaveCount(1);
        await page.evaluate(h => window.scrollTo({ top: h * 1.5, behavior: 'instant' }), height);
        // The model appears over a second; its shadow is what could be cut off here.
        await page.waitForTimeout(1200);
        const foot = Math.round(await page.locator('.fs-hold').evaluate(el => el.getBoundingClientRect().bottom));
        const strip = (await page.screenshot({ clip: { x: width * .2, y: foot - 2, width: width * .6, height: 4 } })).toString('base64');
        const step = await page.evaluate(async png => {
            const picture = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob()), pen = new OffscreenCanvas(picture.width, picture.height).getContext('2d')!;
            pen.drawImage(picture, 0, 0);
            const row = (y: number) => pen.getImageData(0, y, picture.width, 1).data, [above, below] = [row(0), row(3)];
            return Math.max(...above.map((v, i) => Math.abs(v - below[i])));
        }, strip);
        expect(step, `${width}x${height}`).toBeLessThanOrEqual(3);
    }
});

/* The end: the story's button leaves before the one of the closing section comes. */
for (const [width, height, motion] of [[1470, 760], [1100, 600], [1920, 1000], [820, 1180], [844, 390], [390, 844], [360, 640], [1470, 760, 'reduce'], [390, 844, 'reduce']] as const) test(`one button at a time where the story ends, at ${width}x${height}${motion ? ' with reduced motion' : ''}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: motion ?? 'no-preference' });
    await page.setViewportSize({ width, height });
    await open(page, address);
    await scrollStory(page, 1);
    const end = await page.evaluate(() => scrollY), [story, closing] = [cta(page).first(), cta(page).last()];
    expect(await opacityOf(story)).toBe(1);
    const both: number[] = [], none: number[] = [];
    for (let further = 0; further <= height; further += 20) {
        await scrollStory(page, 1, further);
        if (await page.evaluate(() => scrollY) < end + further - 1) break;
        const seen = await Promise.all([story, closing].map(async button => await opacityOf(button) > .02 && await button.evaluate(el => { const box = el.getBoundingClientRect(); return box.bottom > 0 && box.top < innerHeight; })));
        if (seen[0] && seen[1]) both.push(further);
        if (!seen[0] && !seen[1] && await closing.evaluate(el => el.getBoundingClientRect().top >= innerHeight)) none.push(further);
        // Gone for the eye is gone for the finger too.
        if (!seen[0]) expect(await isClickable(story)).toBe(false);
    }
    expect(both, 'both on the screen').toEqual([]);
    expect(none.length * 20, 'without any button').toBeLessThanOrEqual(120);
});

test('the story’s button comes back for a reader with a keyboard', async ({ page }) => {
    await page.setViewportSize(wide);
    await open(page, address);
    await scrollStory(page, 1, 260);
    expect(await opacityOf(cta(page).first())).toBe(0);
    await cta(page).last().focus();
    for (let presses = 0; presses < 8 && !await cta(page).first().evaluate(el => el === document.activeElement); presses++) {
        await page.keyboard.press('Shift+Tab');
        await expect.poll(() => opacityOf(page.locator(':focus'))).toBe(1);
    }
    await expect(cta(page).first()).toBeFocused();
});
