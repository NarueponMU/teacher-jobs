/** npm run render                  every picture of /for-schools, from the model to src/assets/for-schools
 *  npm run render -- --only room    renders that shot again (several: room,gate), then finishes everything
 *  npm run render -- --finish       no rendering: finishes and compresses what is already in .out */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { featured, sampleJob } from '../../src/lib/for-schools-sample.ts';
import { bounds, clean, cutOut, glow, over, png, punch, sharp, where } from './finish.mjs';
import { CLOSE, LAST, LAST_PHONE, ROOM_MARKS, TRAY, shots } from './shots.mjs';

const here = path.dirname(fileURLToPath(import.meta.url)), site = path.resolve(here, '../..');
const out = path.join(here, '.out'), assets = path.join(site, 'src/assets/for-schools');
const args = process.argv.slice(2), only = args.includes('--only') ? args[args.indexOf('--only') + 1].split(',') : null;
const file = name => path.join(out, `${name}.png`);
mkdirSync(out, { recursive: true }); mkdirSync(assets, { recursive: true });

const skills = JSON.parse(featured.profile.skills);
const sample = {
  weights: featured.criteria.map(c => c.weight), points: featured.criteria.map(c => c.points),
  words: {
    school: sampleJob.school_name, name: featured.name, job: `สมัคร${sampleJob.title}`, experience: featured.note,
    province: featured.profile.province, skills: `${skills.slice(0, 2).join(', ')} และอีก ${skills.length - 2}`,
  },
};
const list = shots(sample);

/* --- render --- */
if (!args.includes('--finish')) {
  const { chromium } = createRequire(path.join(site, 'package.json'))('@playwright/test');
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
    page.on('pageerror', error => console.error('page:', error.message));
    // Playwright answers the page's requests from this folder, so no web server is needed.
    await page.route('http://localhost/**', route => {
      const name = new URL(route.request().url()).pathname;
      return name === '/favicon.ico' ? route.fulfill({ status: 204 }) : route.fulfill({ path: name === '/font.woff2' ? path.join(site, 'public/fonts/noto-sans-thai.woff2') : path.join(here, name) });
    });
    await page.goto('http://localhost/page.html');
    await page.waitForFunction('window.ready', null, { timeout: 30000 });
    for (const [name, shot] of Object.entries(list)) {
      if (only && !only.includes(name)) continue;
      const started = Date.now(), url = await page.evaluate(s => window.shoot(s), shot);
      writeFileSync(file(name), Buffer.from(url.split(',')[1], 'base64'));
      console.log('rendered', name, `${((Date.now() - started) / 1000).toFixed(1)} s`);
    }
    const at = (name, points) => page.evaluate(([p, ratio, cam]) => window.project(p, ratio, cam), [points, list[name].w / list[name].h, list[name].cam]);
    const { edges, leaf, rooms } = await page.evaluate(([weights, ratio]) => ({ edges: window.layerEdges(weights), leaf: window.LEAF, rooms: window.openings(ratio) }), [sample.weights, list.dusk.w / list.dusk.h]);
    const gate = async name => ({ opening: await at(name, leaf.opening), slide: await at(name, [[0, 0, leaf.z], [leaf.travel, 0, leaf.z]]) });
    writeFileSync(path.join(out, 'places.json'), JSON.stringify({
      rooms, room: await at('room', Object.values(ROOM_MARKS)), layers: await at('layers', edges),
      gate: await gate('gate'), 'gate-phone': await gate('gate-phone'), tray: await at('inside', [TRAY]), 'tray-phone': await at('inside-phone', [TRAY]),
    }));
  } finally { await browser.close(); }
}

/* --- finish --- */
const missing = Object.keys(list).filter(name => !existsSync(file(name)));
if (missing.length) throw new Error(`Not rendered yet: ${missing.join(', ')}`);
const places = JSON.parse(readFileSync(path.join(out, 'places.json'), 'utf8'));
const crisp = { sigma: .8, m1: 0, m2: 1.6 }, crisp2 = { sigma: .8, m1: 0, m2: 1.4 };
const EMPTY = [4, 1], round = n => +n.toFixed(5), box = (x, y, w, h) => ({ x: round(x), y: round(y), w: round(w), h: round(h) });
/** Finished pictures by name: [picture, width in pixels]. */
const pictures = {}, scene = { words: sample.words };

// Scene 1: the school at dusk, with every lamp but one, and the last room.
const { w: W, h: H } = list.dusk;
{
  const [dusk, light, nearDusk, nearLight, last] = await Promise.all([['dusk', 8], ['light', 13], ['closedusk', 8], ['closelight', 13], ['last', 10]]
    .map(async ([name, range]) => name.includes('dusk') ? clean(file(name), range) : glow(await clean(file(name), range))));
  // The neighbours' light must not reach into the room without a teacher.
  const dark = places.rooms.find(([bay, floor]) => bay === EMPTY[0] && floor === EMPTY[1])[2];
  const [cx, cy, cw, ch] = CLOSE.crop, [lx, ly, lw, lh] = LAST.crop;
  const [rest, nearRest] = await Promise.all([
    cutOut(light, W, H, dark.map(([x, y]) => [x * W, y * H])),
    cutOut(nearLight, cw, ch, dark.map(([x, y]) => [x * CLOSE.of[0] - cx, y * CLOSE.of[1] - cy])),
  ]);
  const plain = await over(dusk, rest), region = { left: lx, top: ly, width: lw, height: lh };
  const [duskDone, litDone, closeDone, lastDone] = await Promise.all([
    punch(dusk, { dark: 0, sat: 1.06 }), punch(plain, { near: .46 }),
    over(nearDusk, nearRest).then(img => punch(img, { near: .46, r: 7, R: 38 })),
    png(sharp(plain).extract(region)).then(img => over(img, last)).then(img => punch(img, { near: .46 })).then(img => where(img, last)),
  ]);
  const model = await bounds(duskDone, 8), ratio = model.width / model.height;
  const share = ([x, y, w, h], k) => box((x * k - model.left) / model.width, (y * k - model.top) / model.height, w * k / model.width, h * k / model.height);
  const at = ([x, y]) => [round((x * W - model.left) / model.width), round((y * H - model.top) / model.height)];
  const lastBox = share(LAST.crop, 1), [px, py, pw, ph] = LAST_PHONE, lastPhone = box(lastBox.x + px * lastBox.w, lastBox.y + py * lastBox.h, pw * lastBox.w, ph * lastBox.h);
  const phoneCrop = box(.29, 0, .59, 1), closePhone = box(.573, .28, .28, .4), close = share(CLOSE.crop, W / CLOSE.of[0]);
  scene.model = {
    ratio: round(ratio), rooms: places.rooms.map(([bay, floor, corners]) => ({ bay, floor, corners: corners.map(at) })),
    dark: at([0, 1].map(axis => dark.reduce((sum, corner) => sum + corner[axis], 0) / 4)), last: lastBox, lastPhone, close, closePhone, phoneCrop,
  };
  const scaled = (img, width) => png(sharp(img).extract(model).resize({ width }).sharpen(crisp));
  const crop = async (img, width) => { const whole = await scaled(img, width), { height } = await sharp(whole).metadata(); return png(sharp(whole).extract({ left: Math.round(width * phoneCrop.x), top: 0, width: Math.round(width * phoneCrop.w), height })); };
  const lastCrisp = await png(sharp(lastDone).resize({ width: 1200 }).sharpen(crisp)), lastHeight = 1200 * lh / lw;
  const closeCrisp = await png(sharp(closeDone).sharpen(crisp)), part = (from, of, size) => Math.round((from - of) * size);
  Object.assign(pictures, {
    dusk: [await scaled(duskDone, 1500), 1500], lit: [await scaled(litDone, 2800), 2800], last: [lastCrisp, 1200], close: [closeCrisp, cw],
    'dusk-phone': [await crop(duskDone, 2180), 760], 'lit-phone': [await crop(litDone, 2180), 1286], 'last-phone': [await png(sharp(lastCrisp).extract({ left: Math.round(1200 * px), top: Math.round(lastHeight * py), width: Math.round(1200 * pw), height: Math.round(lastHeight * ph) })), Math.round(1100 * pw)],
    'close-phone': [await png(sharp(closeCrisp).extract({ left: part(closePhone.x, close.x, cw / close.w), top: part(closePhone.y, close.y, ch / close.h), width: part(closePhone.w, 0, cw / close.w), height: part(closePhone.h, 0, ch / close.h) })), 1157],
  });
}

// Scenes 2 to 6.
const finish = async (name, { grain = 11, dark = .12, r = 8 } = {}) => png(sharp(await punch(await clean(file(name), grain), { near: .4, far: .2, r, R: 34, dark, sat: 1.18 })).sharpen(crisp2));
const [room, gate, gatePhone, inside, insidePhone, layers, dawn, ...planes] = await Promise.all([finish('room'), finish('gate'), finish('gate-phone'), finish('inside'), finish('inside-phone'), finish('layers', { dark: 0 }), finish('dawn', { grain: 13, r: 5 }), ...[1, 2, 3].map(k => finish(`plane-${k}`, { dark: 0 }))]);
{
  const [base, light] = await Promise.all([clean(file('roomteacher'), 9), clean(file('roomlight'), 10).then(img => glow(img, .85))]);
  const roomlit = await png(sharp(await punch(await over(base, light), { near: .4, r: 8, R: 34, sat: 1.15 })).sharpen(crisp2));
  const trimmed = async img => { const area = await bounds(img, 6), { width, height } = await sharp(img).metadata(); return { area, share: box(area.left / width, area.top / height, area.width / width, area.height / height), img: await png(sharp(img).extract(area)), scale: k => Math.round(area.width * k / width) }; };
  const size = name => ({ ratio: round(list[name].w / list[name].h) });
  // The gate: post, wall and sign stay; the leaf slides away behind the post and the seal comes down on it.
  const gateScene = async (suffix, width) => {
    const [leaf, seal] = await Promise.all(['leaf', 'seal'].map(async name => trimmed(await finish(name + suffix)))), { opening, slide: [from, to] } = places[`gate${suffix}`];
    pictures[`leaf${suffix}`] = [leaf.img, leaf.scale(width)]; pictures[`seal${suffix}`] = [seal.img, Math.round(seal.scale(width) * 1.4)];
    return { ...size(`gate${suffix}`), seal: seal.share, leaf: leaf.share, opening: opening.map(p => p.map(round)), slide: [round(to[0] - from[0]), round(to[1] - from[1])] };
  };
  scene.room = { ...size('room'), ...Object.fromEntries(Object.keys(ROOM_MARKS).map((name, i) => [name, places.room[i]])) };
  scene.gate = { ...await gateScene('', 1900), phone: await gateScene('-phone', 1170) };
  scene.inside = { ...size('inside'), tray: places.tray[0], phone: { ...size('inside-phone'), tray: places['tray-phone'][0] } };
  Object.assign(pictures, { room: [room, 1500], roomlit: [roomlit, 1500], gate: [gate, 1900], inside: [inside, 2940], 'room-phone': [room, 1100], 'gate-phone': [gatePhone, 1170], 'inside-phone': [insidePhone, 1170], 'layers-phone': [layers, 800] });
  planes.forEach((plane, i) => { pictures[`plane-${i + 1}`] = [plane, 400]; pictures[`plane-${i + 1}-phone`] = [plane, 260]; });
  const sheet = await trimmed(await finish('sheet', { dark: 0 })), stack = await Promise.all(sample.weights.map(async (_, i) => trimmed(await finish(`layer-${i + 1}`, { dark: 0 }))));
  pictures.sheet = [sheet.img, sheet.scale(1300)];
  stack.forEach((layer, i) => { pictures[`layer-${i + 1}`] = [layer.img, layer.scale(1300)]; });
  scene.score = { ...size('layers'), sheet: sheet.share, layers: stack.map((layer, i) => ({ box: layer.share, edge: places.layers[i], weight: sample.weights[i], points: sample.points[i] })) };
  // Morning: the same crop of the school as at dusk on phones.
  const area = await bounds(dawn, 8), whole = await png(sharp(dawn).extract(area));
  scene.dawn = { ratio: round(area.width / area.height) };
  pictures.dawn = [whole, 2000];
  pictures['dawn-phone'] = [await png(sharp(whole).extract({ left: Math.round(area.width * .29), top: 0, width: Math.round(area.width * .59), height: area.height })), 1121];
}

/* --- compress and write --- */
for (const name of readdirSync(assets)) if (/\.(avif|webp)$/.test(name)) rmSync(path.join(assets, name));
const queue = Object.entries(pictures), sizes = {};
await Promise.all([1, 2, 3].map(async () => {
  for (let job = queue.shift(); job; job = queue.shift()) {
    const [name, [img, width]] = job, first = /^(dusk|lit)(-|$)/.test(name), opening = first || /^(last|close)(-|$)/.test(name);
    const small = await png(sharp(img).resize({ width, withoutEnlargement: true }));
    const { size } = await sharp(small).avif({ quality: first ? 58 : 52, effort: 9 }).toFile(path.join(assets, `${name}.avif`));
    await sharp(small).webp({ quality: opening ? 82 : 78, alphaQuality: 90, effort: 5, smartSubsample: true }).toFile(path.join(assets, `${name}.webp`));
    sizes[name] = size / 1024;
  }
}));
writeFileSync(path.join(assets, 'scene.json'), `${JSON.stringify(scene, null, 1).replace(/\[\s+([-\d.]+),\s+([-\d.]+)\s+\]/g, '[$1, $2]')}\n`);

const names = Object.keys(pictures).sort(), id = name => name.replace(/-(\w)/g, (_, c) => c.toUpperCase());
const main = [...new Set(names.map(name => name.replace(/-phone$/, '')))];
writeFileSync(path.join(assets, 'index.ts'), `// Written by tools/school-model (npm run render). Do not edit.
import type { StaticImageData } from 'next/image';
${names.flatMap(name => ['avif', 'webp'].map(type => `import ${id(name)}${type === 'avif' ? 'Avif' : 'Webp'} from './${name}.${type}';`)).join('\n')}

export type Shot = { avif: StaticImageData; webp: StaticImageData };
export type Picture = Shot & { phone?: Shot };
export const pictures = {
${main.map(name => { const own = names.includes(name) ? name : `${name}-phone`, shot = n => `avif: ${id(n)}Avif, webp: ${id(n)}Webp`; return `    '${name}': { ${shot(own)}${own === name && names.includes(`${name}-phone`) ? `, phone: { ${shot(`${name}-phone`)} }` : ''} },`; }).join('\n')}
} satisfies Record<string, Picture>;
export type PictureName = keyof typeof pictures;
`);
const total = phone => Object.entries(sizes).filter(([name]) => name.endsWith('-phone') === phone).reduce((sum, [, kb]) => sum + kb, 0).toFixed(0);
console.log(Object.entries(sizes).sort().map(([name, kb]) => `${name} ${kb.toFixed(1)}`).join('\n'));
console.log(`wide ${total(false)} KB, phone ${total(true)} KB (AVIF)`);
