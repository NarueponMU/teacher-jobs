# /for-schools 3D Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** แทนหน้า `/for-schools` ทั้งหน้าด้วยเรื่องหกฉากของห้องเรียนที่ยังไม่มีครู เล่าด้วยภาพโมเดล 3 มิติที่เรนเดอร์ไว้แล้ว

**Architecture:** `tools/school-model/` เรนเดอร์ภาพบนเครื่องเราและเขียนภาพกับ `scene.json` ลง `src/assets/for-schools/` หน้าเว็บเป็น server component ที่วางหกฉากเรียงต่อกันแบบเสร็จแล้วเป็นพื้นฐาน จากนั้น CSS ตามการเลื่อนเพิ่มเวทีค้างบนจอกว้างและการเล่นทีละฉากบนมือถือ มี JavaScript ฝั่งผู้ใช้แค่ตัวเดียวคือ `LightsOn`

**Tech Stack:** Next.js 16.5 (webpack), React 19.2, CSS ใน `globals.css`, `node:test`, Playwright; เฉพาะเครื่องมือ: three 0.188, three-gpu-pathtracer 0.0.31, three-mesh-bvh 0.10

**Spec:** `docs/superpowers/specs/2026-12-25-for-schools-3d-design.md` ภาพร่างที่ผู้ใช้ดูแล้วอยู่ที่ `.preview/for-schools-3d/frames/` (d1–d6b จอกว้าง, p1–p6 มือถือ) และฉากเปิดที่อนุมัติแล้วอยู่ที่ `open/` ข้างกัน ทั้งสองอยู่ในโฟลเดอร์งานหลักบนเครื่องผู้ใช้เท่านั้น git ไม่เก็บ

## Global Constraints

- ไม่เพิ่มแพ็กเกจใน `package.json` ของเว็บ เครื่องมือไม่รันใน CI และไม่รันตอน build
- เคลื่อนเฉพาะ `transform`, `translate`, `scale`, `opacity` ห้ามเคลื่อน `filter` ยกเว้น `content-visibility` ซึ่งใช้คุมการโหลดภาพ ไม่ใช่การเคลื่อนไหว
- CSS พื้นฐานคือสถานะที่เสร็จแล้ว ทุกสถานะ "ก่อนเล่น" อยู่ใน `@supports (animation-timeline: view())` และ `prefers-reduced-motion: no-preference`
- เวทีค้างเฉพาะ `(min-width: 1100px) and (min-height: 600px)` มือถือแนวนอนคือสูง < 560 px ภาพชุดมือถือใช้ที่ `(max-width: 480px)`
- น้ำหนัก AVIF: ฉาก 1 ≤ 450 KB จอกว้าง, ≤ 250 KB มือถือ; ทั้งหน้า ≤ 900 / ≤ 450 KB คุณภาพ 58 สำหรับ `dusk` และ `lit`, 52 สำหรับภาพอื่น, effort 9 ถ้าเกิน ให้ตัดขอบโปร่งหรือรวมชิ้น ห้ามลดคุณภาพหรือขนาดภาพโดยไม่ถามผู้ใช้
- ซูมฉาก 1 ไม่เกิน 2.2 เท่าบนจอกว้าง และ 1.9 เท่าบนมือถือ
- ทุกตัวเลขและข้อความตัวอย่างมาจาก `src/lib/for-schools-sample.ts` และ `src/messages/th.ts` ไม่พิมพ์เอง
- ปุ่ม "ลงทะเบียนโรงเรียน" ไปที่ `/register?role=SCHOOL` หัวข้อทุกฉากอยู่ต่ำกว่า 96 px ข้อความคอนทราสต์ ≥ 4.5:1 เป้ากดสูง ≥ 44 px
- คง `@keyframes home-stamp` เพราะหน้าแรกใช้ร่วม
- ทำใน branch `for-schools-3d-model` ห้ามทำบน `main` ทุกขั้น Commit, push และเปิด PR ทำเมื่อผู้ใช้อนุญาตแล้วเท่านั้น

## Review Focus

- ภาพโหลดไม่ได้ (เน็ตหลุดหรือถูกบล็อก): ข้อความและปุ่มครบทุกฉาก ไม่มีฉากไหนค้าง (Task 3)
- กดย้อนกลับหรือโหลดหน้าใหม่ตอนอยู่กลางเรื่อง: เห็นฉากนั้นพร้อมภาพ ไม่ใช่เวทีว่าง (Task 4)
- ครูหรือโรงเรียนที่เข้าสู่ระบบแล้วเปิดบนมือถือ: แถบปุ่มอยู่เหนือเมนูล่าง กดได้ทั้งคู่ (Task 2)
- กด Tab ไปที่ปุ่มตอนอยู่กลางเรื่อง: หน้าไม่กระโดดกลับไปต้นเรื่อง (Task 4)
- JavaScript ปิดหรือโหลดไม่สำเร็จ: โมเดลฉาก 1 ยังขึ้น ไม่ค้างรอสัญญาณ (Task 3)

## ข้อเท็จจริงที่ลองแล้วก่อนเขียนแผน (2026-12-25)

- `loading="lazy"` อย่างเดียวบนเวทีค้างโหลดภาพทั้งหกฉากทันที เพราะทุกฉากซ้อนอยู่ในจอ เมื่อให้ `content-visibility` ของกล่องภาพเป็น `hidden → visible → hidden` ตามการเลื่อน Chrome ขอภาพทีละฉากก่อนถึง
- Tab ไปที่ปุ่มใน sticky ไม่ทำให้หน้าเลื่อน
- `page.route('http://localhost/**')` ของ Playwright เสิร์ฟหน้าเรนเดอร์ได้โดยไม่ต้องเปิด HTTP server และยังใช้ WebGPU ได้
- ตัวโหลดภาพของ Next อ่านขนาดไฟล์ `.avif` ได้ กฎ `no-img-element` ยอมให้ใช้ `<img>` ใน `<picture>`
- แยก 7 ชั้นคะแนน: จอกว้าง 58 → 102 KB, มือถือ 33 → 63 KB มือถือจึงใช้ภาพชิ้นเดียว

## วิธีรัน e2e บนเครื่องนี้

Chromium ของ Playwright ไม่ได้ติดตั้งไว้ จึงใช้ Chrome ของเครื่อง:

1. เปิดเซิร์ฟเวอร์: `SQLITE_PATH=.data/e2e.sqlite PRIVATE_DOCUMENT_DIR=.data/e2e-documents npm run demo`
2. ทำ config ชั่วคราวนอก repo: ค่าเดียวกับ `playwright.config.ts` แต่ `testDir` เป็น path เต็ม, `use.channel: 'chrome'` และไม่มี `webServer`
3. `npx playwright test -c <config ชั่วคราว> for-schools` คำว่า "รัน" ใน Task 2–6 หมายถึงคำสั่งนี้

## ผังไฟล์

| ไฟล์ | หน้าที่ |
|---|---|
| `tools/school-model/school.js`, `parts.js` | โมเดล: ตึก ห้อง ประตู ตรา ชั้นคะแนน เครื่องบิน เช้า |
| `tools/school-model/shots.mjs` | รายการภาพ: มุมกล้อง แสง ขนาด จำนวนรอบ |
| `tools/school-model/finish.mjs` | ลบจุดรบกวนแบบรักษาขอบ เพิ่มแสงเงา รวมแสงห้อง |
| `tools/school-model/render.mjs` | คำสั่งเดียว: เรนเดอร์ → แต่ง → บีบ → เขียนผล |
| `src/assets/for-schools/*` | AVIF, WebP, `scene.json`, `index.ts` (เครื่องมือเขียนให้ทั้งหมด) |
| `src/lib/for-schools-scene.ts` | ชนิดข้อมูลและตัวอ่าน `scene.json` |
| `src/components/for-schools-scenes.tsx` | `ScenePicture`, `SchoolModel`, หกฉาก, `SchoolMap` |
| `src/components/for-schools-light.tsx` | `LightsOn` ('use client') |
| `src/components/for-schools-view.tsx` | ประกอบเรื่อง ปุ่ม และส่วนท้าย |
| `tests/e2e/for-schools-tools.ts` | ตัวช่วยของเทสต์หน้านี้ |

---

### Task 1: ภาพและข้อมูลฉาก

**Files:**
- Create: `tools/school-model/{package.json,README.md,school.js,parts.js,page.html,shots.mjs,finish.mjs,render.mjs}`, `src/lib/for-schools-scene.ts`, `src/assets/for-schools/*`
- Modify: `eslint.config.mjs` (เพิ่ม `'tools/**'` ใน `globalIgnores`), `.gitignore` (เพิ่ม `tools/school-model/.out/`)
- Test: `tests/for-schools-sample.test.ts` (เพิ่ม), `tests/for-schools-pictures.test.ts` (ใหม่)

**Interfaces:**
- Consumes: `sampleJob`, `featured` จาก `src/lib/for-schools-sample.ts`
- Produces:

```ts
// src/lib/for-schools-scene.ts : ตำแหน่งทั้งหมดเป็นสัดส่วน 0–1 ของกรอบภาพ
export type Point = [x: number, y: number];
export type Box = { x: number; y: number; w: number; h: number };
export type SceneData = {
    model: { ratio: number; rooms: { bay: number; floor: number; corners: Point[] }[]; dark: Point; last: Box; close: Box; closePhone: Box; phoneCrop: Box };
    room: { ratio: number; board: Point; chair: Point; pinboard: Point; desks: Point };
    gate: Gate & { phone: Gate };
    inside: { ratio: number; tray: Point; phone: { ratio: number; tray: Point } };
    score: { ratio: number; sheet: Box; layers: { box: Box; edge: Point; weight: number; points: number }[] };
    words: { school: string; name: string; job: string; experience: string; province: string; skills: string };
};
export type Gate = { ratio: number; seal: Box; leaf: Box; slide: Point };
export const scene: SceneData;
// src/assets/for-schools/index.ts
export type Shot = { avif: StaticImageData; webp: StaticImageData };
export type Picture = Shot & { phone?: Shot };
export const pictures: Record<PictureName, Picture>;
```

`layers` มีเฉพาะชุดมือถือ จึงใช้ไฟล์มือถือเป็นไฟล์หลัก `roomlit`, `sheet` และ `layer-*` มีเฉพาะจอกว้าง

ชื่อภาพและความกว้าง (px) ไฟล์ที่ลงท้าย `-phone` คือชุดมือถือ ที่เหลือคือชุดจอกว้าง:

| ชุด | ภาพ |
|---|---|
| จอกว้าง | `dusk` 1500, `lit` 2800, `last` 1200, `close` 1950, `room` 1500, `roomlit` 1500, `gate` 1900, `leaf`, `seal` 320, `inside` 2940, `sheet` และ `layer-1`…`layer-7` (ผืนภาพเดิมกว้าง 1300 แล้วตัดขอบโปร่ง), `dawn` 2000, `plane-1`…`plane-3` 400 |
| มือถือ | `dusk-phone` 760, `lit-phone` 1286 (ตัด 29%–88% ของโมเดลกว้าง 2180), `last-phone` 1100, `close-phone` 1157 x 898 (ตัด x 57.3%–85.3%, y 28%–68% ของโมเดล), `room-phone` 1100, `gate-phone` 1170, `leaf-phone`, `seal-phone` 200, `inside-phone` 1170, `layers-phone` 800 (ชิ้นเดียว), `dawn-phone` 1121, `plane-1-phone`…`plane-3-phone` 260 |

- [ ] **Step 1: เขียนเทสต์ข้อมูลใน `tests/for-schools-sample.test.ts`**

```ts
const scene = JSON.parse(readFileSync('src/assets/for-schools/scene.json', 'utf8')) as SceneData;
test('the rendered score layers have the real weights and points', () => {
    assert.deepEqual(scene.score.layers.map(l => [l.weight, l.points]), featured.criteria.map(c => [c.weight, c.points]));
});
test('the words painted into the pictures are the sample’s own', () => {
    const skills = JSON.parse(featured.profile.skills) as string[];
    assert.deepEqual(scene.words, {
        school: sampleJob.school_name, name: featured.name, job: `สมัคร${sampleJob.title}`, experience: featured.note,
        province: featured.profile.province, skills: `${skills.slice(0, 2).join(', ')} และอีก ${skills.length - 2}`,
    });
});
```

- [ ] **Step 2: เขียนเทสต์น้ำหนักใน `tests/for-schools-pictures.test.ts`** ใช้ `readdirSync`/`statSync` กับ `src/assets/for-schools`

```ts
const kb = (names: string[]) => names.reduce((sum, name) => sum + statSync(path.join(dir, name)).size, 0) / 1024;
const avif = readdirSync(dir).filter(name => name.endsWith('.avif'));
const phone = avif.filter(name => name.endsWith('-phone.avif')), wide = avif.filter(name => !phone.includes(name));
const opening = (names: string[]) => names.filter(name => /^(dusk|lit|last|close)(-phone)?\.avif$/.test(name));
test('the pictures stay within the agreed weight', () => {
    assert.equal(opening(wide).length, 4); assert.equal(opening(phone).length, 4);
    assert.ok(kb(opening(wide)) <= 450); assert.ok(kb(wide) <= 900);
    assert.ok(kb(opening(phone)) <= 250); assert.ok(kb(phone) <= 450);
});
test('every picture has a fallback for browsers without AVIF', () => {
    for (const name of avif) assert.ok(existsSync(path.join(dir, name.replace('.avif', '.webp'))), name);
});
```

- [ ] **Step 3: รันให้เห็นว่าตก** `npm test` คาดว่า FAIL ด้วย `ENOENT ... scene.json`
- [ ] **Step 4: ย้ายโมเดลจาก `.preview/for-schools-3d/`** `school.js` → `school.js`, `extra.js` → `parts.js`, `render.html` → `page.html`, `clean/punch/comp/build2.mjs` → `finish.mjs` พร้อมสิ่งที่เปลี่ยน:
  - `parts.js` รับ `{ weights, points, words }` จากข้างนอก เลิกฝัง `WEIGHTS` และข้อความใบสมัคร มุมมอง `layers` รับ `only: number | 'sheet' | undefined` เพื่อเรนเดอร์ทีละชั้น
  - มุมมอง `gate` ไม่มีตราและไม่มีบานประตู ช่องประตูโปร่ง เพิ่มมุมมอง `leaf` เป็นประตูรั้วบานเดียวที่เลื่อนไปทางขวาหลังกำแพง `slide` คือระยะเลื่อนจนพ้นช่อง
  - ฟอนต์อ่านจาก `public/fonts/noto-sans-thai.woff2` ส่วน `sharp` และ `@playwright/test` อ่านจาก `node_modules` ของเว็บ
  - เสิร์ฟหน้าเรนเดอร์ด้วย `page.route('http://localhost/**')` ไม่เปิด HTTP server เพราะโค้ดที่อ่านไฟล์ตาม URL จะทำให้ CodeQL บล็อก PR
- [ ] **Step 5: เขียน `render.mjs`** `npm run render [-- --only <ชื่อภาพ>]` อ่านข้อมูลจาก `../../src/lib/for-schools-sample.ts` ตรง ๆ เก็บ PNG ดิบใน `.out/` แล้วเขียน AVIF, WebP (คุณภาพ 82 สำหรับฉาก 1, 78 สำหรับภาพอื่น), `scene.json` และ `index.ts` `package.json` ของเครื่องมือมีเฉพาะ three, three-gpu-pathtracer, three-mesh-bvh
- [ ] **Step 6: เรนเดอร์** `cd tools/school-model && npm install && npm run render` แล้วเปิดดูทุกภาพเทียบกับ `frames/` และ `open/` ห้อง ม.2/1 ตอนติดไฟต้องเข้มเท่าห้องข้าง ๆ เส้นราวระเบียงต้องคม
- [ ] **Step 7: รันให้ผ่าน** `npm test && npm run lint && npm run typecheck` คาดว่า PASS
- [ ] **Step 8: Commit** `Render the school model's pictures for /for-schools`

### Task 2: หน้าแบบเรียงต่อกัน ครบทุกฉาก

หลังงานนี้หน้าใช้ได้จริงทุกจอโดยยังไม่มีการเคลื่อนไหว

**Files:**
- Create: `src/components/for-schools-scenes.tsx`, `tests/e2e/for-schools-tools.ts`
- Modify: `src/components/for-schools-view.tsx`, `src/app/globals.css` (แทนบล็อก `.fs-*` ทั้งหมด), `tests/e2e/open.ts` (รับ `login(page, who)` กับ `Who` ที่ย้ายมาจาก `menu.spec.ts`), `tests/e2e/menu.spec.ts` (import แทน)
- Test: `tests/e2e/for-schools.spec.ts` (เขียนใหม่ทั้งไฟล์)

**Interfaces:**
- Consumes: `pictures`, `PictureName`, `scene` จาก Task 1
- Produces:
  - `ScenePicture({ name, alt?: string, className?: string, first?: boolean })` เป็น `<picture>` เรียง source: AVIF มือถือ, WebP มือถือ (`media="(max-width: 480px)"`), AVIF; `<img>` ใช้ WebP พร้อม `width`/`height` จริง ภาพมี `first` ใช้ `loading="eager" fetchPriority="high"` ภาพอื่น `lazy`/`low` ค่าเริ่มของ `alt` คือ `''`
  - `SchoolModel({ hired?: boolean })` โมเดลฉาก 1; `hired` แสดงไฟห้อง ม.2/1 พร้อมครู ใช้ซ้ำในฉาก 6 บนมือถือ
  - โครง: `.fs-tour > .fs-stage > section.fs-scene[data-scene="1"…"6"]` แล้วตามด้วย `.fs-bar > .fs-cta` เป็นลูกตัวสุดท้ายของ `.fs-stage`
  - ข้อความทุกชุดอยู่ใน `.fs-words[data-words="1"|"2"|"3"|"4"|"5"|"6a"|"6b"]` ภาพของฉากอยู่ใน `.fs-picture`
  - ตัวช่วยเทสต์: `cta(page)`, `scrollStory(page, share)`, `opacityOf(page, selector)` (คูณ opacity ของบรรพบุรุษทุกชั้น), `wordsShown(page): Promise<string[]>` (ชุดที่มีข้อความ opacity > .02 ในจอ), `isClickable(locator)` (`elementFromPoint` กลางปุ่มเป็นของปุ่ม), `contrast(page, locator)`

`contrast` ซ่อนตัวหนังสือด้วย `color: transparent`, ถ่ายภาพกรอบของมัน, ถอดภาพใน `OffscreenCanvas` ของหน้า แล้วคืนอัตราส่วน WCAG กับพิกเซลที่แย่เป็นลำดับ 5% จึงวัดกับภาพจริงข้างหลังได้

ข้อความของแต่ละชุด (คัดจากเอกสารแบบและภาพร่าง):

| ชุด | หัวข้อ | คำอธิบาย | รายการ |
|---|---|---|---|
| 1 | h1 ห้องนี้ยังไม่มีครู | ลงประกาศ คัดกรองใบสมัคร และนัดสัมภาษณ์ได้ในที่เดียว จนห้องนี้มีคนมาเปิดไฟ | ป้าย "ห้อง ม.2/1 วิชาคณิตศาสตร์ รอครูอยู่" |
| 2 | บอกเราว่าห้องนี้ต้องการครูแบบไหน | กรอกสิ่งที่ห้องนี้ต้องการ เพิ่มคำถามเฉพาะตำแหน่งได้ แล้วเก็บเป็นร่างไว้ก่อน | `<dl>` ตำแหน่ง, คุณวุฒิและประสบการณ์, ทักษะ, ระดับชั้น, เงินเดือน (`salary()`); สถานะ `jobLabels.DRAFT` |
| 3 | ตรวจสอบโรงเรียนก่อน ประกาศจึงน่าเชื่อถือ | ครูเห็นเฉพาะโรงเรียนที่ผ่านการยืนยัน ระหว่างรอผล เตรียมโปรไฟล์และร่างประกาศไว้ได้เลย | โรงเรียน `PENDING → VERIFIED`; ประกาศ `DRAFT → PUBLISHED` ค่าเดิมเป็น `aria-hidden` |
| 4 | ทุกใบสมัครอยู่ที่เดียว | เรียงตามคะแนน แล้วเปิดดูทีละคน | `sampleApplicants` ชื่อ หมายเหตุ จังหวัด คะแนน; กานต์ธิดา ส. เป็นสีทอง |
| 5 | รู้ว่าได้คะแนนเพราะอะไร และยังขาดอะไร | ไม่ใช้เพศ อายุ ศาสนา หรือรูปลักษณ์ และไม่ปฏิเสธใครอัตโนมัติจากคะแนน | `.fs-tally` + `.sr-only` "78 จาก 100 คะแนน"; `.fs-criteria li[data-points]` 7 ข้อพร้อมเหตุผล |
| 6a | ทีมของคุณตัดสินใจทุกขั้น | เลื่อนสถานะเมื่อพร้อม ครูเห็นความคืบหน้า ส่วนบันทึกภายในเห็นเฉพาะทีม | `<ol>` ห้าสถานะจาก `applicationLabels` |
| 6b | ห้องนี้มีครูแล้ว | เช้าวันแรกของครูคนใหม่ เริ่มจากประกาศหนึ่งใบของคุณ | ไม่มี |

- [ ] **Step 1: เขียนตัวช่วยและเทสต์ชุดแรก**

```ts
const firstScreens = [[1470, 702], [1280, 720], [390, 844], [360, 640], [844, 390]] as const;
test('registering is one click away on every first screen', async ({ page }) => {
    for (const [width, height] of firstScreens) {
        await page.setViewportSize({ width, height });
        await open(page, '/for-schools');
        const button = cta(page).first(), at = `${width}x${height}`;
        await expect(button, at).toBeInViewport({ ratio: 1 });
        await expect(button).toHaveAttribute('href', '/register?role=SCHOOL');
        expect(await isClickable(button), at).toBe(true);
        await expect(page.getByRole('heading', { level: 1 }), at).toBeInViewport({ ratio: 1 });
    }
});
test('the button stays in reach through every stacked scene, above the bottom menu', async ({ page }) => {
    await login(page, 'teacher');
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, '/for-schools');
    for (const words of ['1', '2', '3', '4', '5', '6a', '6b']) {
        await page.locator(`[data-words="${words}"] :is(h1, h2)`).evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
        expect(await isClickable(cta(page).first()), words).toBe(true);
        expect(await isClickable(page.locator('.dock a').first()), words).toBe(true);
    }
});
test('the samples are labelled and the score adds up', async ({ page }) => {
    await open(page, '/for-schools');
    await expect(page.getByText('ข้อมูลตัวอย่าง')).toHaveCount(5);
    const points = await page.locator('.fs-criteria [data-points]').evaluateAll(els => els.map(el => Number((el as HTMLElement).dataset.points)));
    expect(points).toHaveLength(7);
    await expect(page.locator('[data-words="5"] .sr-only')).toHaveText(`${points.reduce((a, b) => a + b, 0)} จาก 100 คะแนน`);
});
```

  เพิ่มอีกสามเทสต์: (ก) `reducedMotion: 'reduce'` ที่ 1470x760 และ 390x844 ทุก `.fs-words *` และ `.fs-picture` ที่ไม่อยู่ใน `[aria-hidden=true]` มี `opacityOf` เท่ากับ 1 และหัวข้อเจ็ดชุดเรียงจากบนลงล่าง (ข) `scrollWidth - innerWidth <= 0` ที่ 320x568, 360x640, 390x844, 768x1024, 820x1180, 844x390, 1024x768, 1440x500 (ค) `contrast` ของหัวข้อ h2 คำอธิบาย และทุกรายการ ≥ 4.5 ที่ 390x844 และ 1024x768
- [ ] **Step 2: รันให้เห็นว่าตก** คาดว่า FAIL เพราะไม่มี `[data-words]`
- [ ] **Step 3: เขียน `for-schools-scenes.tsx` และประกอบใน `for-schools-view.tsx`** คงส่วน `.fs-start` เดิมทุกคำ ฉาก 6a บนมือถือใช้ `SchoolModel hired` จอที่กว้างกว่าใช้ `roomlit` อีกตัวเป็น `display: none` จึงไม่โหลด `alt` ของภาพหลักหนึ่งภาพต่อฉากบอกสิ่งที่เห็น ภาพซ้อนอื่น `alt=""`
- [ ] **Step 4: เขียน CSS แบบเรียงต่อกัน** ทุกจอ: หัวข้อ → ภาพ → รายการ (`.fs-words { display: contents }`) ฉาก 4 ภาพเต็มความกว้างจอ พื้นเขียวไล่เป็นฟ้าเช้าในแถบว่างก่อน 6b แล้วต่อกับ `.fs-start` ไม่มีรอยตัด แถบปุ่ม `position: sticky; bottom: calc(var(--fs-dock, 0px) + 10px + env(safe-area-inset-bottom))` โดย `--fs-dock: 74px` เมื่อ `html:has(.dock)` ที่ ≤ 850 px มือถือแนวนอนวางหัวข้อซ้าย โมเดลขวา
- [ ] **Step 5: รันให้ผ่าน** ทั้ง `for-schools.spec.ts` และ `menu.spec.ts` คาดว่า PASS แล้วถ่ายภาพทุกฉากที่ 390 และ 820 เทียบกับ `frames/p1`–`p6`
- [ ] **Step 6: Commit** `Tell /for-schools as six scenes of a school with an empty classroom`

### Task 3: ฉากเปิดมีชีวิต

**Files:**
- Create: `src/components/for-schools-light.tsx`
- Modify: `src/components/for-schools-scenes.tsx`, `src/app/globals.css`
- Test: `tests/e2e/for-schools.spec.ts`

**Interfaces:**
- Consumes: `SchoolModel`, `scene.model`
- Produces: `LightsOn(): null` ตั้ง `data-lit` บน `.fs-stage` เมื่อ `dusk` กับ `lit` ถอดภาพเสร็จหรือครบ 6000 ms และตั้ง `--px`, `--py` (−1…1) ตามเมาส์เมื่อ `(hover: hover) and (prefers-reduced-motion: no-preference)`; CSS `--fs-play: paused` บน `.fs-stage`, `running` เมื่อมี `data-lit`

- [ ] **Step 1: เขียนเทสต์**

```ts
const media = /\/_next\/static\/media\/.*\.(avif|webp)/;
test('a slow connection shows the headline and the button first', async ({ page }) => {
    await page.route(media, async route => { await new Promise(r => setTimeout(r, 4000)); await route.continue(); });
    await page.goto('/for-schools', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2500);
    expect(await page.locator('.fs-stage[data-lit]').count()).toBe(0);
    for (const selector of ['.fs-scene h1', '.fs-cta']) expect(await opacityOf(page, selector), selector).toBe(1);
    await expect(page.locator('.fs-stage[data-lit]')).toHaveCount(1);
});
test('without pictures every scene still reads and the button works', async ({ page }) => {
    await page.route(media, route => route.abort());
    await page.setViewportSize({ width: 390, height: 844 });
    await open(page, '/for-schools');
    await expect(page.locator('.fs-stage[data-lit]')).toHaveCount(1);
    for (const heading of await page.locator('.fs-words :is(h1, h2)').all()) { await heading.scrollIntoViewIfNeeded(); await expect(heading).toBeInViewport(); }
    expect(await isClickable(cta(page).first())).toBe(true);
});
test('without JavaScript the school is there', async ({ browser }) => {
    const page = await (await browser.newContext({ javaScriptEnabled: false })).newPage();
    await page.goto('/for-schools');
    await expect.poll(() => opacityOf(page, '.fs-model')).toBe(1);
});
test('the button turns on the light in the empty room', async ({ page }) => {
    await page.setViewportSize({ width: 1470, height: 760 });
    await open(page, '/for-schools');
    await expect.poll(() => opacityOf(page, '[data-scene="1"] .fs-last'), { timeout: 8000 }).toBe(0);
    await cta(page).first().focus();
    await expect.poll(() => opacityOf(page, '[data-scene="1"] .fs-last')).toBe(1);
});
```

  และเทสต์ความคม: สร้าง context ที่ 1470x760 `deviceScaleFactor: 2` และ 390x844 `deviceScaleFactor: 3` ตรวจ `lit`, `last`, `close` ว่า `naturalWidth * 1.005 >= getBoundingClientRect().width * devicePixelRatio` (ไม่รวม `dusk` ซึ่งเห็นเต็มแค่ก่อนไฟติดและเป็นขนาดที่เลือกไว้)
- [ ] **Step 2: รันให้เห็นว่าตก** คาดว่า FAIL ที่ `data-lit`
- [ ] **Step 3: เขียน `LightsOn` และไฟทีละห้อง** จังหวะตาม `.preview/for-schools-3d/open/index.html`: ไฟห้องแรกที่ .75 s ห่างกัน .105 s ครบใน 2.5 s แล้วห้อง ม.2/1 กะพริบและดับ สิ่งที่ต่างจากตัวอย่าง:
  - กล่องไฟแต่ละดวงใหญ่เท่ากรอบของห้องนั้น แล้วเลื่อนภาพ `lit` ข้างใน ไม่ใช่ชั้นเท่าทั้งโมเดล เพื่อไม่ให้มือถือเก็บภาพเต็ม 16 ชุดในหน่วยความจำ
  - หยุดด้วย `animation-play-state: var(--fs-play)` เฉพาะแอนิเมชันที่เดินตามเวลา
  - `<noscript><style>` ตั้ง `--fs-play: running`
  - `last` และ `close` เป็น `content-visibility: hidden` จนมี `data-lit` จึงไม่แย่งเน็ตกับสองภาพแรก
- [ ] **Step 4: รันให้ผ่าน** แล้วดูภาพที่ 0.5, 1.5, 3 และ 4 วินาทีเทียบกับ `frames/d1` และ `p1`
- [ ] **Step 5: Commit** `Light the school room by room when the page opens`

### Task 4: เวทีค้างบนจอกว้าง

**Files:**
- Modify: `src/app/globals.css`, `src/components/for-schools-scenes.tsx`
- Test: `tests/e2e/for-schools.spec.ts`

**Interfaces:**
- Consumes: โครง `.fs-scene`, `.fs-words`, `.fs-picture`, `scene`
- Produces: `.fs-tour { height: 700svh; view-timeline: --fs-story block }` ทุกช่วงเขียนเป็น `contain X%`; ตัวแปร `--in`, `--out` ต่อฉาก

ช่วงของเรื่อง (% ของระยะที่เวทีค้าง) ข้อความชุดเก่าจบที่จุดเดียวกับที่ชุดใหม่เริ่ม:

| ชุด | ข้อความเข้า | ข้อความออก | สิ่งที่เล่นระหว่างนั้น |
|---|---|---|---|
| 1 | ตอนโหลด | 7–10 | กล้องเข้าหาห้องมืด 4–14 (ซูม 2.2), ภาพ `close` ขึ้น 6–9 |
| 2 | 14–16 | 28–30 | ห้องเลื่อนออกจากตึก 14–18; ป้ายห้าอันเริ่ม 17.5 ห่างกัน 1.5 |
| 3 | 30–32 | 40–42 | ตรา 33–34.5; โรงเรียนยืนยันแล้ว 34.5; ประกาศเปิดรับ 36; ประตูเลื่อน 36–39; กล้องผ่านประตู 39.5–42 |
| 4 | 42–44 | 53–55 | เครื่องบินสี่ลำเริ่ม 43.5 ห่างกัน 1.7 ลำละ 1.9 ถึงแล้วแถวขึ้น; แถวทอง 51 |
| 5 | 55–57 | 76–78 | ชั้นที่ k (0–6) เริ่ม 58 + 1.85k นาน 1.6 พร้อมเลขรวม; นิ่ง 70.7–76 |
| 6a | 78–80 | 88–90 | ชั้นรวมกลับ 76–79; ห้าสถานะเริ่ม 80.5 ห่างกัน 1.3; ครูและไฟ 85.7–87 |
| 6b | 94–96 | ไม่ออก | ห้องกลับเข้าตึก 88–91; ฟ้าสาง 90–93; ปุ่มเปลี่ยนเป็นเขียวที่ 91.5 |

ตำแหน่งเริ่มจากภาพร่าง (% ของเวที 1470x760): ห้อง x 32.7 y 4 กว้าง 63.3; ประตู x 32 y 20 กว้าง 66.7 มี `dusk` ข้างหลัง opacity .3; มุมหลังโต๊ะเต็มจอ; ชั้นคะแนน x 33.2 y 1 กว้าง 42.7 ป้ายเริ่ม x 76.5; เช้า x 30 y 5.5 กว้าง 67.3; ข้อความเริ่ม x 7.8 กว้าง ~26

- [ ] **Step 1: เขียนเทสต์** (ทุกเทสต์ที่ 1470x760)

```ts
test('two sets of words are never on the screen together', async ({ page }) => {
    for (let at = 0; at <= 100; at += 2) {
        await scrollStory(page, at / 100);
        const shown = await wordsShown(page);
        expect(shown.length, `${at}%: ${shown}`).toBeLessThanOrEqual(1);
        expect(await isClickable(cta(page).first()), `button at ${at}%`).toBe(true);
        for (const top of await page.locator('.fs-words :is(h1, h2)').evaluateAll(els => els.filter(el => el.checkVisibility({ opacityProperty: true })).map(el => el.getBoundingClientRect().top)))
            expect(top, `heading at ${at}%`).toBeGreaterThanOrEqual(at < 14 ? 74 : 96);
    }
});
test('each set of words has its turn', async ({ page }) => {
    for (const [at, words] of [[.02, '1'], [.26, '2'], [.39, '3'], [.52, '4'], [.73, '5'], [.87, '6a'], [.98, '6b']] as const) {
        await scrollStory(page, at);
        await expect.poll(() => wordsShown(page), `${at}`).toEqual([words]);
    }
});
test('the total holds still long enough to read', async ({ page }) => {
    for (const at of [.71, .735, .76]) { await scrollStory(page, at); await expect.poll(() => opacityOf(page, '.fs-tally b:last-child')).toBe(1); }
    await scrollStory(page, .585); await expect.poll(() => opacityOf(page, '.fs-tally b:last-child')).toBe(0);
});
test('a scene’s pictures wait until the story is near', async ({ page }) => {
    const asked: string[] = []; page.on('request', r => { const name = r.url().match(/media\/([a-z0-9-]+)\.[^/]*avif/)?.[1]; if (name) asked.push(name); });
    await open(page, '/for-schools'); await expect.poll(() => asked.includes('close')).toBe(true);
    expect([...new Set(asked)].sort()).toEqual(['close', 'dusk', 'last', 'lit']);
    await scrollStory(page, .45); await expect.poll(() => asked.includes('layer-1')).toBe(true);
    expect(asked).not.toContain('dawn');
});
test('coming back to the middle of the story shows that scene', async ({ page }) => {
    await scrollStory(page, .73); await page.reload(); await arrived(page);
    await expect.poll(() => wordsShown(page)).toEqual(['5']);
    await expect.poll(() => page.locator('.fs-layer img').first().evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
});
test('focusing the button does not move the story', async ({ page }) => {
    await scrollStory(page, .5); const before = await page.evaluate(() => scrollY);
    await cta(page).first().focus(); expect(await page.evaluate(() => scrollY)).toBe(before);
});
```

  แต่ละเทสต์เริ่มด้วย `setViewportSize` และ `open` เพิ่ม: เวที `position: sticky` ที่ 1470x760 และ 1100x600 แต่ไม่ที่ 1099x760, 1470x599 และโหมดลดการเคลื่อนไหว; `contrast` ≥ 4.5 ของข้อความที่เห็นทุกชุดในตำแหน่งของเทสต์ที่สอง และของปุ่มที่ .90, .915, .93; ความคมของ `close` ที่ .14 ความหนาแน่น 2
- [ ] **Step 2: รันให้เห็นว่าตก** คาดว่า FAIL ที่ `position: sticky`
- [ ] **Step 3: เขียนเวทีค้าง** ฉากซ้อนกัน `pointer-events: none` ยกเว้นปุ่ม กล่องภาพทุกฉากยกเว้นฉาก 1 ใช้ `@keyframes fs-near { from, to { content-visibility: hidden } 1%, 99% { content-visibility: visible } }` ในช่วง `contain calc(var(--in) - 14%)` ถึง `contain calc(var(--out) + 1%)` เวทีเริ่มใต้แถบเมนู 74 px จึงวางปุ่มและโมเดลฉาก 1 ในพื้นที่ `100svh - 74px` สีปุ่มและสถานะที่เปลี่ยนใช้ป้ายซ้อน `aria-hidden` สลับ opacity แบบ `step-end` ไม่เคลื่อนสี
- [ ] **Step 4: วางป้ายและเส้นโยงฉาก 2 และ 5** จาก `scene.room` และ `scene.score.layers[].edge` ผ่าน `--x`, `--y`
- [ ] **Step 5: รันให้ผ่าน** แล้วถ่ายภาพทุก 4% เทียบกับ `frames/d1`–`d6b` ที่ 1470x702, 1280x720 และ 1920x1000 ภาพกลางการเปลี่ยนฉากต้องไม่มีภาพสองฉากทับกันจนอ่านไม่ออก
- [ ] **Step 6: Commit** `Pin the story on wide screens and let the scroll play it`

### Task 5: ผังโรงเรียน

**Files:**
- Modify: `src/components/for-schools-scenes.tsx`, `src/components/for-schools-view.tsx`, `src/app/globals.css`
- Test: `tests/e2e/for-schools.spec.ts`

**Interfaces:**
- Consumes: `--fs-story` จาก Task 4
- Produces: `SchoolMap()` เป็น `<nav aria-label="ฉากในเรื่องนี้">` ลิงก์หกอันไป `#fs-open`, `#fs-post`, `#fs-check`, `#fs-inbox`, `#fs-score`, `#fs-hire` จุดยึดเป็น `<span class="fs-anchor">` ลูกตรงของ `.fs-tour` ที่ `top: calc(var(--at) * 600svh + var(--below-bar))` ค่า `--at`: 0, .26, .39, .52, .73, .97

- [ ] **Step 1: เขียนเทสต์**

```ts
const stops = [['เปิดหน้า', '1'], ['ลงประกาศ', '2'], ['ตรวจสอบโรงเรียน', '3'], ['รับใบสมัคร', '4'], ['คะแนน', '5'], ['จ้างงาน', '6b']] as const;
test('the little school leads to every scene, by mouse and by keyboard', async ({ page }) => {
    await page.setViewportSize({ width: 1470, height: 760 }); await open(page, '/for-schools');
    const map = page.getByRole('navigation', { name: 'ฉากในเรื่องนี้' });
    for (const press of [false, true]) for (const [name, words] of [...stops].reverse()) {
        const link = map.getByRole('link', { name, exact: true });
        if (press) { await link.focus(); await page.keyboard.press('Enter'); } else await link.click();
        await expect.poll(() => wordsShown(page), name).toEqual([words]);
    }
});
```

  เพิ่ม: ที่ 390x844 และโหมดลดการเคลื่อนไหว ผังไม่แสดงและ Tab จากปุ่มไม่หยุดที่ลิงก์ของผัง; ทุกลิงก์กว้าง ≥ 36 สูง ≥ 44 px; `contrast` ของชื่อฉาก ≥ 4.5 ที่ .02, .5, .92 และ .98
- [ ] **Step 2: รันให้เห็นว่าตก** คาดว่า FAIL เพราะไม่มี navigation ชื่อ "ฉากในเรื่องนี้"
- [ ] **Step 3: เขียนผัง** บนแผ่นพื้นสีเขียวเข้มของตัวเอง จึงอ่านออกทั้งตอนค่ำและตอนเช้า หน้าต่างบานที่ k ติดไฟเมื่อถึง `--in` ของฉาก ชื่อฉาก "ตอนนี้: …" เป็น `aria-hidden` เพราะลิงก์มีชื่ออยู่แล้ว
- [ ] **Step 4: รันให้ผ่าน**
- [ ] **Step 5: Commit** `Add a little school that shows and changes the scene`

### Task 6: มือถือเล่นตามการเลื่อน

**Files:**
- Modify: `src/app/globals.css`, `src/components/for-schools-scenes.tsx`
- Test: `tests/e2e/for-schools.spec.ts`

**Interfaces:**
- Consumes: โครง Task 2, `scene.model.closePhone`
- Produces: `.fs-scene { view-timeline: --fs-scene block }` เฉพาะแบบเรียงต่อกัน ฉาก 1 สูง 160svh มี `.fs-hold` เป็น sticky

- [ ] **Step 1: เขียนเทสต์** ที่ 390x844: (ก) `.fs-hold` ค้าง (`top` ≤ 1) ระหว่างเลื่อน 0–60svh แล้วปล่อย (ข) ที่ปลายการซูม ความหนาแน่น 3 ภาพ `close-phone` ไม่ถูกยืด ตามสูตร Task 3 (ค) เมื่อหัวข้อของแต่ละชุดอยู่ที่ 35% ของจอ `opacityOf` ของหัวข้อเป็น 1 และเมื่อท้ายรายการอยู่ที่ 80% ของจอ ทุกแถวเป็น 1 (ง) เลขรวมเป็น 78 เมื่อเกณฑ์ข้อสุดท้ายอยู่กลางจอ (จ) ปุ่มเป็นสีเขียวเมื่อหัวข้อ 6b อยู่กลางจอ และ `contrast` ≥ 4.5 (ฉ) เทสต์ปุ่มเหนือเมนูล่างของ Task 2 ยังผ่าน
- [ ] **Step 2: รันให้เห็นว่าตก** คาดว่า FAIL ที่ `.fs-hold`
- [ ] **Step 3: เขียนการเล่นทีละฉาก** ข้อความขึ้นก่อนภาพเข้าเต็มจอ ซูมฉาก 1 เป็น 1.9 เท่าที่จุด `scene.model.dark` ฉาก 5 ที่ ≤ 480 px ใช้ `layers` ชิ้นเดียว เผยจากบนลงล่างด้วยกล่อง `overflow: clip` ที่เลื่อนลงและเลื่อนภาพข้างในสวนกัน แท็บเล็ตใช้ 7 ชั้นแยกเหมือนจอกว้าง ฉาก 6a ไฟห้อง ม.2/1 ใน `SchoolModel hired` ติดหลังสถานะสุดท้าย ปุ่มเปลี่ยนสีด้วย `--fs-story` ช่วง `contain calc(100% - 45svh)`
- [ ] **Step 4: รันให้ผ่าน** แล้วถ่ายภาพทุกครึ่งจอที่ 390x844, 360x640, 820x1180 และ 844x390
- [ ] **Step 5: Commit** `Play each scene on phones as it is reached`

### Task 7: ตรวจทั้งหน้าและเอกสาร

**Files:**
- Modify: `docs/design-system.md` (แทนย่อหน้า `/for-schools`), `docs/superpowers/specs/2026-12-22-for-schools-scroll-design.md` (บรรทัดสถานะ: ถูกแทนที่), `docs/superpowers/specs/2026-12-25-for-schools-3d-design.md` (สถานะและตัวเลขที่วัดจริง)

- [ ] **Step 1: ตรวจครบ** `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, แล้ว e2e ทั้งชุดกับ `node scripts/demo.mjs start` คาดว่า PASS ทั้งหมด รัน `npm test` ซ้ำด้วย `/usr/local/bin/node` (22.19)
- [ ] **Step 2: ดูด้วยตา** ภาพทุกฉากบนจอกว้าง มือถือ และโหมดลดการเคลื่อนไหว เทียบ `frames/` วัดความลื่นใน Chrome ที่จำลองมือถือช้า 4 เท่า ถ้าไฟทีละห้องทำให้เฟรมเกิน 50 ms ให้ลดเป็นภาพ `lit` ขึ้นภาพเดียวบนมือถือ
- [ ] **Step 3: เปิดใน Safari บนเครื่องนี้** หน้าต้องอ่านครบ ไม่มีฉากว่าง (Safari และ Firefox ไม่อยู่ใน CI ถ้าเปิดไม่ได้ให้บอกผู้ใช้ว่ายังไม่ได้ตรวจ)
- [ ] **Step 4: ปรับเอกสารสามไฟล์แล้ว Commit** `Describe the new /for-schools in the design notes`
- [ ] **Step 5: ขออนุญาตผู้ใช้เพื่อ push และเปิด PR** ผู้ใช้ลองลิงก์ตัวอย่างของ Vercel บนมือถือจริงก่อน merge
