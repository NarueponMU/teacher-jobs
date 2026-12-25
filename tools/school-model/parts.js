/* The parts the later scenes need, built with the school's own kit. Weights, points and words come from the
   website's sample data (render.mjs passes them in as `sample`), never from here. */
export const PER = .055, GAP = .5, SLAB = [7, 4.6];
/** Bottom of each layer of the opened application, the first criterion on top. */
export const layerY = (weights, gap = GAP) => { let y = 0; return [...weights].reverse().map(w => { const at = y; y += w * PER + gap; return at; }).reverse(); };
/** Where the middle of each layer's right front corner is, for the lines to the labels. */
export const layerEdges = weights => layerY(weights).map((y, i) => [SLAB[0] / 2, y + weights[i] * PER / 2, SLAB[1] / 2]);
/** The sliding gate: how far it travels, and the opening it is seen through from a camera on the left. */
export const LEAF = { travel: 6.9, z: -.45, opening: [[-3.3, 3.2, .6], [3.3, 3.2, -.45], [3.3, .55, -.45], [3.15, .55, -.45], [3.15, 0, -.45], [-3.15, 0, .75], [-3.15, .55, .75], [-3.3, .55, .6]] };
const text = (THREE, words, w, h, size, ink, ground) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.fillStyle = ground; g.fillRect(0, 0, w, h); g.fillStyle = ink; g.font = `700 ${size}px NotoThai, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(words, w / 2, h * .56);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
const shieldShape = (THREE, k) => { const s = new THREE.Shape(); s.moveTo(0, .62 * k); s.quadraticCurveTo(.3 * k, .44 * k, .52 * k, .42 * k); s.lineTo(.52 * k, 0); s.quadraticCurveTo(.46 * k, -.46 * k, 0, -.66 * k); s.quadraticCurveTo(-.46 * k, -.46 * k, -.52 * k, 0); s.lineTo(-.52 * k, .42 * k); s.quadraticCurveTo(-.3 * k, .44 * k, 0, .62 * k); return s; };
const seal = ({ THREE, M, brass, cyl, add, box }, [x, y, z], r = 1.25) => {
  for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; cyl(.16 * r, .16 * r, .2, brass, [x + Math.cos(a) * r, y + Math.sin(a) * r, z], [Math.PI / 2, 0, 0], 16); }
  cyl(r, r, .24, brass, [x, y, z], [Math.PI / 2, 0, 0], 64); cyl(r * .84, r * .84, .1, M.board, [x, y, z + .12], [Math.PI / 2, 0, 0], 64);
  add(new THREE.TorusGeometry(r * .84, .035, 10, 72), brass, [x, y, z + .17]);
  add(new THREE.ExtrudeGeometry(shieldShape(THREE, r * .86), { depth: .1, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 3, curveSegments: 20 }), brass, [x, y, z + .15]);
  box(.16 * r, .36 * r, .08, M.board, [x - .15 * r, y - .1 * r, z + .3], [0, 0, .78]); box(.16 * r, .66 * r, .08, M.board, [x + .12 * r, y + .02 * r, z + .3], [0, 0, -.66]);
};
const dart = ({ THREE, add, M }, [x, y, z], rot, k = 1) => {
  const tri = pts => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(pts.flatMap(() => [0, 0]), 2)); g.computeVertexNormals(); return g; };
  const n = [0, 0, 1.5], paper = M.paper;
  for (const s of [-1, 1]) { add(tri([n, [s * .92, .2, -1.1], [s * .1, .1, -1.1]]), paper, [x, y, z], rot, [k, k, k]); add(tri([n, [s * .1, .1, -1.1], [0, -.46, -1]]), paper, [x, y, z], rot, [k, k, k]); }
};
const deskLamp = ({ THREE, scene, M, mat, cyl, ball, brass, add }, [x, y, z], power = 60) => {
  cyl(.15, .17, .05, brass, [x, y + .03, z]); cyl(.02, .02, .5, brass, [x, y + .28, z]); add(new THREE.CylinderGeometry(.09, .23, .2, 32, 1, true), mat('#2c7a60', { side: THREE.DoubleSide, roughness: .5 }), [x, y + .58, z]);
  ball(.075, mat('#ffffff', { emissive: '#ffcf8a', emissiveIntensity: 10 }), [x, y + .52, z]);
  const l = new THREE.RectAreaLight('#ffb76a', power, .34, .34); l.position.set(x, y + .47, z); l.rotation.x = -Math.PI / 2; l.visibleToCameraRays = false; scene.add(l);
  const g = new THREE.PointLight('#ffb76a', power * .045); g.position.set(x - .15, y + .75, z + .25); scene.add(g);
};
const moon = ({ THREE, scene }, from, to, power, size = 5) => { const l = new THREE.RectAreaLight('#a9cdff', power, size, size); l.position.set(...from); l.lookAt(...to); l.visibleToCameraRays = false; scene.add(l); };
export const PARTS = {
  // the same classroom from the teacher's side of the desk, looking out at the evening the planes come from
  inside(o) {
    const { scene, THREE, M, box, cyl, ball, furnish, subjects, mat, leaves, range } = o, W = 5.6, H = 3.1;
    box(W + .4, .3, 11, mat('#d8b98a'), [0, -.13, -3.4]); box(W + .4, .2, 11, M.slab, [0, H + .1, -3.4]); for (let i = 0; i < 5; i++) box(W, .16, .16, M.trim, [0, H - .06, -4 + i * 1.35]);
    for (const s of [-1, 1]) { box(.22, H, 9, mat(subjects[9][1]), [s * W / 2, H / 2, -4.5]); box(.34, H, .34, M.cream, [s * (W / 2 - .02), H / 2, 1.8], undefined, .05); box(.46, .16, .46, M.trim, [s * (W / 2 - .02), H - .2, 1.8]); }
    furnish(0, .02, 4, 1, subjects[9], true, true);
    for (let i = 0; i < 19; i++) box(.075, .76, .075, M.cream, [-W / 2 + .25 + i * (W - .5) / 18, .5, 1.85], undefined, .02); box(W, .12, .16, M.trim, [0, .92, 1.85]); box(W, .08, .1, M.cream, [0, .12, 1.85]);
    box(.06, 1.2, 2.1, M.wood, [2.66, 1.85, -1.5]); [['coral', 0, 0], ['gold', .62, .1], ['teal', 1.24, -.05], ['cream', .2, -.5], ['violet', .92, -.46]].forEach(([c, z, y]) => box(.03, .38, .44, M[c], [2.61, 2.08 + y, -2.2 + z], [Math.sin(z * 9) * .08, 0, 0], .01));
    // the in-tray, ready for the first application
    box(.62, .04, .46, M.woodDark, [1.28, .87, -3.5]); for (const [x, w, z, d] of [[.98, .03, -3.5, .46], [1.58, .03, -3.5, .46], [1.28, .62, -3.27, .03]]) box(w, .1, d, M.woodDark, [x, .92, z], undefined, .01); for (let i = 0; i < 3; i++) box(.5, .012, .36, M.cream, [1.28 + i * .012, .9 + i * .014, -3.5], [0, .05 * i, 0], .004);
    deskLamp(o, [1.95, .84, -3.42], 20);
    for (const [x, z, r] of [[-5.2, 9, 2.6], [5.4, 12, 3], [-1.2, 17, 2.6]]) for (let i = 0; i < 300; i++) { const u = range(-1, 1), t = range(0, 6.283), k = Math.sqrt(1 - u * u); ball(r * range(.1, .18), leaves[i % 3], [x + Math.cos(t) * k * r, -1 + u * r * .7, z + Math.sin(t) * k * r], [1, .7, 1], 8); }
    moon(o, [-7, 7.5, 13], [.4, .4, -1.6], 26);
  },
  // the classroom without a teacher, pulled out of the building like a drawer
  room(o) {
    const { scene, THREE, M, box, cyl, ball, furnish, subjects, mat, brass, teacher, pass, doll } = o, room = subjects[9], W = 5.6, H = 3.1;
    box(W + .5, .5, 7.2, M.slab, [0, -.25, -1.35], undefined, .1); box(W + .56, .14, .12, M.trim, [0, -.12, 2.24]); box(W, .04, 6.2, mat('#d8b98a'), [0, .02, -1.55]);
    box(W + .2, H, .22, mat(room[1]), [0, H / 2, -4.75]); box(.22, H, 5, M.wall, [W / 2, H / 2, -2.35]); box(.22, H, 5, M.wall, [-W / 2, H / 2, -2.35]);
    for (const s of [-1, 1]) box(.34, .14, 5.2, M.trim, [s * W / 2, H + .04, -2.35]); box(W + .5, .14, .34, M.trim, [0, H + .04, -4.75]);
    furnish(0, .04, 4, 1, room, true);
    // the teacher's chair, still empty
    if (!teacher) { box(.5, .07, .46, M.gold, [1.0, .52, -3.05]); box(.5, .62, .07, M.gold, [1.0, .9, -3.3], [-.08, 0, 0]); cyl(.04, .04, .5, brass, [1.0, .26, -3.05]); cyl(.26, .28, .05, brass, [1.0, .06, -3.05]); }
    deskLamp(o, [2.0, .86, -3.4], 46); if (pass === 'dusk') moon(o, [-9, 9, 11], [.6, .5, -2.4], 17);
    // clock and pin board on the side wall
    cyl(.3, .3, .06, M.cream, [2.2, 2.62, -4.6], [Math.PI / 2, 0, 0], 40); box(.03, .2, .02, M.board, [2.2, 2.7, -4.56]); box(.15, .03, .02, M.board, [2.14, 2.62, -4.56]);
    box(.06, 1.1, 2, M.wood, [2.66, 1.9, -1.9]); [['coral', 0, 0], ['gold', .6, .1], ['teal', 1.2, -.05], ['cream', .2, -.48], ['violet', .9, -.44]].forEach(([c, z, y]) => box(.03, .36, .42, M[c], [2.61, 2.1 + y, -2.55 + z], [range0(z), 0, 0], .01));
    for (let i = 0; i < 15; i++) box(.05, .62, .05, M.cream, [-W / 2 + .3 + i * (W - .6) / 14, .36, 2.1], undefined, .02); box(W, .1, .14, M.trim, [0, .7, 2.1]);
    if (pass !== 'dusk') { const l = new THREE.RectAreaLight('#ffbe78', 13, 4.4, 3.2); l.position.set(0, 4.6, -1.7); l.rotation.x = -Math.PI / 2; l.visibleToCameraRays = false; scene.add(l); }
  },
  gate(o) {
    const { THREE, M, mat, box, cyl, ball, plate, add, leaves, range, brass, rnd, sample } = o;
    plate(23, 8.4, 1.4, .8, -1, 0, mat('#7a5230', { roughness: .45 })); plate(22.3, 7.8, 1.2, .16, -.2, 0, M.grass); plate(6, 7.9, .1, .06, -.03, 0, M.path);
    for (const s of [-1, 1]) {
      box(1.5, .5, 1.5, M.slab, [s * 3.9, .3, 0]); box(1.2, 5.2, 1.2, M.cream, [s * 3.9, 2.8, 0]); box(1.5, .24, 1.5, M.trim, [s * 3.9, 5.3, 0]);
      box(5.4, .9, .5, M.cream, [s * 7.4, .5, 0]); box(5.5, .14, .62, M.trim, [s * 7.4, 1, 0]); for (let i = 0; i < 13; i++) cyl(.055, .055, 1.5, M.board, [s * (5 + i * .4), 1.75, 0]); box(5.2, .1, .14, M.trim, [s * 7.4, 2.45, 0]);
      box(.8, 2.9, .8, M.cream, [s * 10.2, 1.45, 0]); box(1, .16, 1, M.trim, [s * 10.2, 2.95, 0]); ball(.3, brass, [s * 10.2, 3.3, 0]);
      for (let i = 0; i < 130; i++) ball(range(.16, .28), leaves[i % 3], [s * range(5.2, 10.4), range(.12, .62), range(.9, 1.6)], [1, .85, 1], 10);
    }
    box(9.8, 1.7, .5, M.cream, [0, 6.2, 0], undefined, .1); box(9.4, 1.36, .56, M.board, [0, 6.2, 0], undefined, .06);
    add(new THREE.PlaneGeometry(8.6, 1.2), new THREE.MeshStandardMaterial({ map: text(THREE, sample.words.school, 1720, 240, 150, '#f0d9a4', '#1c4a3a'), roughness: .9 }), [0, 6.2, .3]);
    const roofs = [M.roofA, M.roofB, M.roofC];
    for (const side of [1, -1]) { box(10.7, .1, 1.35, M.woodDark, [0, 7.42, side * .55], [side * .62, 0, 0]); for (let r = 0; r < 4; r++) for (let c = 0; c < 24; c++) box(.42, .09, .42, roofs[Math.floor(rnd() * 3)], [-5.1 + c * .444, 7.86 - r * .2, side * (.18 + r * .29)], [side * .55, 0, 0], .03); }
    cyl(.13, .13, 10.8, M.ridge, [0, 7.98, 0], [0, 0, Math.PI / 2], 14); for (const s of [-1, 1]) add(new THREE.ConeGeometry(.11, .9, 16), brass, [s * 5.4, 8.35, 0], [0, 0, s * -.24]);
  },
  // one leaf that slides away behind the right-hand wall, drawn where it stands when the gate is shut
  leaf({ M, mat, box, cyl, brass }) {
    const paint = mat('#3f9c7c'), y0 = .16, h = 2.45, z = LEAF.z;
    for (const y of [y0, y0 + .95, y0 + h]) box(6.8, .13, .13, paint, [0, y, z]);
    for (let i = 0; i < 25; i++) box(.085, h, .085, paint, [-3.36 + i * .28, y0 + h / 2, z], undefined, .02);
    for (let i = 0; i < 25; i++) cyl(.0, .07, .24, brass, [-3.36 + i * .28, y0 + h + .18, z], undefined, 12);
    box(1.5, .62, .16, M.cream, [0, y0 + 1.62, z + .02], undefined, .05); box(1.3, .42, .18, M.trim, [0, y0 + 1.62, z + .02], undefined, .04);
  },
  // the seal where it is pressed on the gate post
  seal(o) { seal(o, [3.9, 3.35, .8]); },
  // the application taken apart: each layer as thick as its weight, filled as far as the points earned.
  // `only` draws a single layer (its number) or the sheet on top, in the same place as in the whole picture
  layers(o) {
    const { M, mat, box, THREE, add, only, sample: { weights, points, words } } = o, ys = layerY(weights), [W, D] = SLAB, frame = mat('#e9cf98', { emissive: '#e0a850', emissiveIntensity: .55, roughness: .4 });
    const tones = ['#a9cbf2', '#86d3c2', '#f2a5ae', '#f7d873', '#a9d38f', '#b9a6e8', '#f0a58f'];
    weights.forEach((w, i) => {
      if (only !== undefined && only !== i) return;
      const h = w * PER, y = ys[i], part = points[i] / w;
      if (part > 0) box(W * part - .02, h, D, mat(tones[i]), [-W / 2 + W * part / 2, y + h / 2, 0], undefined, Math.min(.07, h / 3));
      if (part < 1) {
        const x0 = -W / 2 + W * part + (part ? .06 : 0), x1 = W / 2, t = .055, cx = (x0 + x1) / 2, wx = x1 - x0;
        for (const yy of [y + t / 2, y + h - t / 2]) { for (const z of [-D / 2, D / 2]) box(wx, t, t, frame, [cx, yy, z], undefined, .01); for (const x of [x0, x1]) box(t, t, D, frame, [x, yy, 0], undefined, .01); }
        for (const x of [x0, x1]) for (const z of [-D / 2, D / 2]) box(t, h, t, frame, [x, y + h / 2, z], undefined, .01);
      }
    });
    if (only !== undefined && only !== 'sheet') return;
    // the application itself, lifted off the stack and turned to the reader
    const top = ys[0] + weights[0] * PER, c = document.createElement('canvas'); c.width = 1620; c.height = 1050; const g = c.getContext('2d'), write = (words, x, y, size, weight, ink) => { g.fillStyle = ink; g.font = `${weight} ${size}px NotoThai, sans-serif`; g.fillText(words, x, y); };
    g.fillStyle = '#fffaf0'; g.fillRect(0, 0, 1620, 1050); g.fillStyle = '#19493a'; g.fillRect(0, 0, 1620, 34);
    g.beginPath(); g.arc(230, 250, 128, 0, 7); g.fill(); g.fillStyle = '#e0c58f'; g.beginPath(); g.arc(230, 214, 50, 0, 7); g.fill(); g.beginPath(); g.ellipse(230, 340, 88, 62, 0, Math.PI, 0); g.fill();
    write(words.name, 420, 250, 132, 750, '#14261f'); write(words.job, 420, 350, 76, 500, '#4d6359');
    [['ประสบการณ์', words.experience], ['จังหวัด', words.province], ['ทักษะ', words.skills]].forEach(([k, v], i) => { const y = 560 + i * 150; g.fillStyle = '#d9d3c4'; g.fillRect(100, y - 92, 1420, 4); write(k, 100, y, 68, 500, '#5b6f66'); write(v, 500, y, i === 2 ? 52 : 66, 700, '#14261f'); });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const turn = [-.42, -.34, 0], n = new THREE.Vector3(0, 0, 1).applyEuler(new THREE.Euler(...turn, 'ZYX')), at = k => [.1 + n.x * k, top + 1.95 + n.y * k, n.z * k];
    box(5.7, 3.7, .05, M.cream, at(0), turn, .02); add(new THREE.PlaneGeometry(5.66, 3.66), new THREE.MeshStandardMaterial({ map: t, roughness: .9 }), at(.03), turn);
  },
  plane(o) { o.M.paper = o.mat('#fffdf6', { side: o.THREE.DoubleSide, roughness: .7 }); dart(o, [0, 0, 0], o.turn, 1); },
  // morning: the flag is up and the children come in
  morning({ THREE, M, mat, add, ball, scene }) {
    const c = document.createElement('canvas'); c.width = 90; c.height = 60; const g = c.getContext('2d');
    [['#a51931', 0, 10], ['#f4f5f8', 10, 10], ['#2d2a4a', 20, 20], ['#f4f5f8', 40, 10], ['#a51931', 50, 10]].forEach(([f, y, h]) => { g.fillStyle = f; g.fillRect(0, y, 90, h); });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const geo = new THREE.PlaneGeometry(2.7, 1.8, 36, 4), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) + 1.35) * 2.4) * .13 * (p.getX(i) + 1.35) / 1.4); geo.computeVertexNormals();
    add(geo, new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: .8 }), [-3.6, 7.7, 7.4]);
    const kid = (x, z, turn, bag) => {
      const pts = [[0, 0], [.22, 0], [.24, .05], [.21, .4]].map(v => new THREE.Vector2(...v)), shirt = [[.2, .38], [.16, .68], [.08, .8], [0, .82]].map(v => new THREE.Vector2(...v));
      add(new THREE.LatheGeometry(pts, 24), mat('#2f3f66'), [x, .1, z]); add(new THREE.LatheGeometry(shirt, 24), M.cream, [x, .1, z]); ball(.18, M.skin, [x, 1.08, z]); ball(.195, M.hair, [x + Math.sin(turn) * -.03, 1.12, z + Math.cos(turn) * .03], [1, .95, 1]);
      ball(.17, mat(bag), [x, .62, z + .2], [1, 1.15, .7]);
    };
    [[-.7, 9.4, '#ee7a5c'], [.5, 8.3, '#5593de'], [-.2, 6.6, '#f4b942'], [1, 10.8, '#34ab92'], [-3, 9.2, '#9478dc'], [-7.2, 7.4, '#ee7a5c'], [-6.6, 8.4, '#5593de'], [6.6, 8.2, '#f4b942'], [11.8, 7.2, '#34ab92']].forEach(([x, z, bag], i) => kid(x, z, i, bag));
  },
};
const range0 = z => Math.sin(z * 9) * .08;
