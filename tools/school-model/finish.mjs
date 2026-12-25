/** From raw renders to finished pictures: grain out, local contrast in, the light pass laid over the dusk pass. */
import { createRequire } from 'node:module';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
export const sharp = createRequire(new URL('../../package.json', import.meta.url))('sharp');

const raw = img => sharp(img).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
export const png = img => img.png({ compressionLevel: 1 }).toBuffer();
const rebuild = (data, { width, height }) => sharp(data, { raw: { width, height, channels: 4 } });

/** Takes the grain out and leaves the edges alone: a bilateral filter guided by a lightly smoothed copy. A median or a
 *  blur would take thin things, such as the balcony railings, with it. */
export const clean = (file, range = 11) => new Promise((done, fail) => {
  const worker = new Worker(new URL(import.meta.url), { workerData: { file, range } });
  worker.on('message', ({ data, info }) => done(png(rebuild(Buffer.from(data), info))));
  worker.on('error', fail);
});
async function bilateral({ file, range }) {
  const { data, info } = await raw(file), { width: W, height: H } = info, out = Buffer.from(data), reach = 3;
  const soft = await sharp(file).ensureAlpha().blur(.7).raw().toBuffer();
  const near = [];
  for (let y = -reach; y <= reach; y++) for (let x = -reach; x <= reach; x++)
    if (x * x + y * y <= reach * reach + 1) near.push([x, y, Math.exp(-(x * x + y * y) / (2 * 1.9 * 1.9))]);
  const alike = Float32Array.from({ length: 4096 }, (_, i) => Math.exp(-(i * 4) / (2 * range * range * 3)));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    if (data[i + 3] === 0) continue;
    let sum = 0, r = 0, g = 0, b = 0;
    for (const [dx, dy, k] of near) {
      const X = x + dx, Y = y + dy;
      if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
      const j = (Y * W + X) * 4;
      if (data[j + 3] < 128) continue;
      const dr = soft[j] - soft[i], dg = soft[j + 1] - soft[i + 1], db = soft[j + 2] - soft[i + 2], d = (dr * dr + dg * dg + db * db) >> 2;
      if (d > 4095) continue;
      const w = k * alike[d];
      sum += w; r += w * data[j]; g += w * data[j + 1]; b += w * data[j + 2];
    }
    if (sum > 0) { out[i] = r / sum; out[i + 1] = g / sum; out[i + 2] = b / sum; }
  }
  return { data: out, info: { width: W, height: H } };
}
if (!isMainThread && workerData?.file) parentPort.postMessage(await bilateral(workerData));

/** Deeper shadows and local contrast, so thin things stand out from what is behind them. */
export async function punch(img, { near = .55, far = .22, r = 5, R = 26, dark = .16, sat = 1.12 } = {}) {
  const { data, info } = await raw(img);
  const flat = await sharp(img).flatten({ background: '#19493a' }).removeAlpha().png({ compressionLevel: 1 }).toBuffer();
  const [small, large] = await Promise.all([r, R].map(s => sharp(flat).greyscale().blur(s).raw().toBuffer()));
  const channels = small.length / (info.width * info.height);
  for (let i = 0, n = info.width * info.height; i < n; i++) {
    const p = i * 4;
    if (!data[p + 3]) continue;
    const l = .2126 * data[p] + .7152 * data[p + 1] + .0722 * data[p + 2] || 1;
    let t = l + ((l - small[i * channels]) * near + (l - large[i * channels]) * far) * data[p + 3] / 255;
    const v = Math.max(0, Math.min(1, t / 255));
    t = 255 * (v - dark * v * (1 - v) * (1 - v) * 2);
    const k = Math.max(.35, Math.min(1.7, t / l));
    for (let c = 0; c < 3; c++) data[p + c] = Math.max(0, Math.min(255, t + (data[p + c] * k - t) * sat));
  }
  return png(rebuild(data, info));
}

/** A light pass on black as a layer of light: how bright it is becomes how opaque it is. */
export async function glow(img, strength = 1) {
  const { data, info } = await raw(img);
  for (let i = 0; i < data.length; i += 4) {
    const bright = Math.max(data[i], data[i + 1], data[i + 2]);
    if (bright < 9) { data[i] = data[i + 1] = data[i + 2] = data[i + 3] = 0; continue; }
    data[i + 3] = Math.round(bright * data[i + 3] / 255 * strength);
    for (let c = 0; c < 3; c++) data[i + c] = Math.round(data[i + c] * 255 / bright);
  }
  return png(rebuild(data, info));
}
export const over = (base, top) => png(sharp(base).composite([{ input: top, blend: 'atop' }]));

/** Cuts a polygon (points in pixels) out of a picture. */
export const cutOut = (img, width, height, points) => png(sharp(img).composite([{ blend: 'dest-out',
  input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><polygon points="${points.map(p => p.join()).join(' ')}"/></svg>`) }]));

/** Keeps a picture only where `light` reaches, with a soft edge. */
export async function where(img, light) {
  const reach = await sharp(light).extractChannel(3).blur(1.2).raw().toBuffer(), { data, info } = await raw(img);
  for (let i = 0; i < reach.length; i++) data[i * 4 + 3] = Math.min(data[i * 4 + 3], Math.max(0, Math.min(255, (reach[i] - 10) * 4)));
  return png(rebuild(data, info));
}
/** The box of everything that can be seen, `edge` pixels wider on every side. */
export async function bounds(img, edge = 0) {
  const { data, info: { width: W, height: H } } = await raw(img);
  let left = W, right = 0, top = H, bottom = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (data[(y * W + x) * 4 + 3] > 20) {
    if (x < left) left = x; if (x > right) right = x; if (y < top) top = y; if (y > bottom) bottom = y;
  }
  left = Math.max(0, left - edge); top = Math.max(0, top - edge);
  return { left, top, width: Math.min(W, right + edge + 1) - left, height: Math.min(H, bottom + edge + 1) - top };
}
