# School model

The pictures of `/for-schools` are renders of one 3D school. This folder holds the model and the script that renders it. The website never loads any of it: it ships only the finished pictures in `src/assets/for-schools/`.

```bash
cd tools/school-model
npm install
npm run render
```

It needs the Google Chrome installed on your computer (WebGPU) and the website's own `npm install`. No web server and no account are needed. Everything used here is free and MIT licensed: three, three-mesh-bvh and three-gpu-pathtracer.

| Command | What it does |
| --- | --- |
| `npm run render` | renders every picture, then finishes and compresses them |
| `npm run render -- --only gate,leaf` | renders those shots again, then finishes everything |
| `npm run render -- --finish` | finishes and compresses the renders already in `.out/` |

## Files

- `school.js` builds the school, `parts.js` the other scenes (room, gate, score layers, paper planes).
- `page.html` is the page Chrome renders in.
- `shots.mjs` lists every render: size, samples, exposure and camera.
- `finish.mjs` removes noise and sets contrast and sharpness.
- `render.mjs` runs it all and writes to `src/assets/for-schools/`:
  - `*.avif` and `*.webp`, with a `-phone` crop where phones get their own,
  - `scene.json`, where things are in the pictures (typed in `src/lib/for-schools-scene.ts`),
  - `index.ts`, the pictures by name.

`.out/` holds the raw renders and is not committed.

## When something changes

The gate's sign, the application and the score layers are drawn from `src/lib/for-schools-sample.ts`. After changing the sample data, run `npm run render -- --only gate,gate-phone,sheet,layers,layer-1,layer-2,layer-3,layer-4,layer-5,layer-6,layer-7`. `npm test` fails until the pictures match the data.

`npm test` also fails when the pictures get too heavy: scene 1 may weigh 450 KB (250 KB on phones), all scenes together 900 KB (450 KB on phones), counted in AVIF.
