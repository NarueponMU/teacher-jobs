import * as THREE from 'three/webgpu';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { PARTS } from './parts.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/* A Thai school as a craft model: open-fronted classrooms like a doll's house, tiled gable roof, front yard.
   x: along the building, y: up, z: towards the viewer. One unit is about a metre. */
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const range = (a, b) => a + (b - a) * rnd();

const palette = {
  wall: '#f1e8d6', wallShade: '#e2d5bd', slab: '#e9dcc2', trim: '#c4a367', cream: '#fff6e4',
  roofA: '#2c7a60', roofB: '#246a53', roofC: '#358a6d', ridge: '#c4a367',
  wood: '#b98650', woodDark: '#8a5f36', desk: '#d9a566', chair: '#5593de',
  board: '#1c4a3a', grass: '#6f9a52', grassB: '#7fa95c', path: '#ead9b8', court: '#d86f52', soil: '#8a6a46',
  coral: '#ee7a5c', gold: '#f4b942', teal: '#34ab92', olive: '#9ab23f', violet: '#9478dc', pink: '#e679b6', blue: '#5593de', sky: '#56b6d6',
  skin: '#e9b48c', hair: '#33251f', metal: '#cfd3cf', trunk: '#7c5836', leafA: '#4f9468', leafB: '#6aa85a', leafC: '#3b8068', plinth: '#c89a62',
};

export const BAY = 5, FLOOR = 3.4, DEPTH = 4.6, BALCONY = 1.5, BAYS = 5, FLOORS = 3, BASE = .5;
/** [bay, floor] of the room without a teacher. */
export const EMPTY = [4, 1];
const subjects = [
  ['thai', '#f0a58f', 'กขค'], ['english', '#b9a6e8', 'Aa Bb'], null, ['science', '#86d3c2', 'H₂O'], ['art', '#f0a9d0', '✿ ★'],
  ['social', '#cddb8b', 'แผนที่'], ['music', '#a9b2ee', '♪ ♫'], null, ['health', '#f2a5ae', '♥'], ['math', '#a9cbf2', '+ − × ÷'],
  ['early', '#f7d873', '1 2 3'], ['coding', '#8fd0e6', '</>'], null, ['career', '#e8bf8b', '✂'], ['guidance', '#a9d38f', '→'],
];

export function buildSchool({ pass = 'dusk', lit = 'none', parts = 'all', teacher = false, view = 'school', only, sample, turn } = {}) {
  seed = 7;
  const scene = new THREE.Scene();
  const groups = { body: new Map(), roof: new Map() };
  let into = 'body';
  const mats = new Map();
  const mat = (color, o = {}) => {
    const key = color + JSON.stringify(o);
    if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({ color, roughness: .82, metalness: 0, ...o }));
    return mats.get(key);
  };
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'ZYX');
  const add = (geo, material, [x, y, z], rot = [0, 0, 0], s = [1, 1, 1]) => {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
    g.applyMatrix4(m4.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(...rot)), new THREE.Vector3(...s)));
    const bucket = groups[into];
    if (!bucket.has(material)) bucket.set(material, []);
    bucket.get(material).push(g);
  };
  const boxes = new Map();
  const box = (w, h, d, material, pos, rot, r = .04) => {
    const key = [w, h, d, r].map(v => v.toFixed(3)).join();
    if (!boxes.has(key)) boxes.set(key, new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)));
    add(boxes.get(key), material, pos, rot);
  };
  const cyl = (r1, r2, h, material, pos, rot, seg = 24) => add(new THREE.CylinderGeometry(r1, r2, h, seg), material, pos, rot);
  const ball = (r, material, pos, s, seg = 20) => add(new THREE.SphereGeometry(r, seg, Math.ceil(seg * .7)), material, pos, [0, 0, 0], s);

  const wide = BAYS * BAY, left = -wide / 2, top = BASE + FLOORS * FLOOR;
  const M = Object.fromEntries(Object.entries(palette).map(([k, v]) => [k, mat(v)]));
  const metal = mat(palette.metal, { roughness: .35, metalness: .6 }), brass = mat(palette.trim, { roughness: .38, metalness: .55 });
  const isLit = (b, f) => lit === 'all' || (lit === 'rest' && !(b === EMPTY[0] && f === EMPTY[1])) || (lit === 'last' && b === EMPTY[0] && f === EMPTY[1]) || lit === `${b}-${f}`;

  /* --- the plinth and the yard --- */
  const rounded = (w, d, r) => { const s = new THREE.Shape(), x = -w / 2, y = -d / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d); s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; };
  const plate = (w, d, r, h, y, z, material, x = 0) => add(new THREE.ExtrudeGeometry(rounded(w, d, r), { depth: h, bevelEnabled: true, bevelSize: .1, bevelThickness: .1, bevelSegments: 4, curveSegments: 16 }), material, [x, y, z], [-Math.PI / 2, 0, 0]);
  const yardZ = 1.8;
  if (view === 'school') {
  plate(35, 21, 2.2, .9, -1.35, yardZ, mat('#7a5230', { roughness: .45 }));
  plate(34.2, 20.2, 1.9, .18, -.32, yardZ, M.grass);
  plate(wide + 2.6, DEPTH + BALCONY + 2, .5, .32, -.08, (BALCONY - DEPTH) / 2 + .3, M.path);
  // path from the gate to the hall
  for (let i = 0; i < 6; i++) for (let k = 0; k < 3; k++) box(1.06, .12, 1.12, rnd() > .5 ? M.path : M.slab, [-1.12 + k * 1.12, 0, 4.2 + i * 1.2], [0, range(-.02, .02), 0], .05);
  for (let i = 0; i < 620; i++) { const x = range(-16.4, 16.4), z = range(-7.6, 11.4); if ((Math.abs(x) < 14 && z < 2.9) || (Math.abs(x) < 2 && z > 2) || (x > 3.8 && z > 4 && z < 11)) continue; ball(range(.06, .16), i % 9 ? (i % 2 ? M.grassB : M.leafB) : i % 2 ? M.cream : M.gold, [x, -.02, z], [1, .55, 1], 8); }
  // court
  plate(10.6, 6.2, .3, .08, -.12, 7.6, M.court, 9.4);
  const line = (w, d, x, z) => box(w, .05, d, M.cream, [x, .09, z], undefined, .01);
  line(9.8, .09, 9.4, 4.9); line(9.8, .09, 9.4, 10.3); line(.09, 5.4, 4.5, 7.6); line(.09, 5.4, 14.3, 7.6); line(.09, 5.4, 9.4, 7.6);
  add(new THREE.TorusGeometry(1, .045, 8, 48), M.cream, [9.4, .1, 7.6], [Math.PI / 2, 0, 0]);
  for (const s of [-1, 1]) { const x = 9.4 + s * 4.9; for (const z of [6.7, 8.5]) cyl(.05, .05, 1.2, M.cream, [x, .7, z]); cyl(.05, .05, 1.85, M.cream, [x, 1.3, 7.6], [Math.PI / 2, 0, 0]); }
  // flagpole, bare in the evening
  cyl(1.05, 1.15, .22, M.cream, [-5, .1, 7.4], undefined, 48); cyl(.75, .8, .22, M.slab, [-5, .3, 7.4], undefined, 48);
  cyl(.06, .085, 8.4, metal, [-5, 4.5, 7.4]); ball(.16, brass, [-5, 8.75, 7.4]);

  }

  /* --- trees and hedges --- */
  const leaves = [M.leafA, M.leafB, M.leafC];
  const tree = (x, z, h, r, tint = 0) => {
    cyl(.13 * r, .22 * r, h, M.trunk, [x, h / 2, z]);
    ball(r * .78, M.leafC, [x, h + r * .5, z], [1, .74, 1]);
    for (let i = 0; i < 380; i++) {
      const u = range(-1, 1), t = range(0, Math.PI * 2), k = Math.sqrt(1 - u * u) * .92, rr = r * Math.cbrt(range(.55, 1));
      ball(r * range(.08, .16), leaves[(i + tint) % 3], [x + Math.cos(t) * k * rr, h + r * .5 + u * rr * .68, z + Math.sin(t) * k * rr], [1, .7, 1], 8);
    }
  };
  if (view === 'school') {
  tree(-14.6, 6.6, 2.6, 2.1); tree(-15.2, -3.5, 4.2, 2.3, 1); tree(15.2, -3.8, 4.4, 2.2, 2); tree(-10.6, -7, 7.6, 2.4); tree(9.8, -7.1, 7.2, 2.3, 1); tree(15.4, 2.2, 1.5, 1.05, 1);
  for (const [x, z, w] of [[-9.4, 11.2, 11], [9.4, 11.4, 11]]) for (let i = 0; i < w * 11; i++) ball(range(.14, .22), leaves[i % 3], [x - w / 2 + i / 11, range(.12, .5), z + range(-.24, .24)], [1, .85, 1], 10);
  for (const x of [-11.2, -8.8]) { box(1.9, .1, .5, M.desk, [x, .55, 6.4]); for (const s of [-.7, .7]) box(.12, .5, .42, M.cream, [x + s, .27, 6.4]); }
  // lamp posts at the gate
  for (const x of [-2.7, 2.7]) { cyl(.05, .07, 2.6, M.board, [x, 1.3, 11]); ball(.24, pass === 'light' && lit !== 'last' ? mat('#ffffff', { emissive: '#ffc56f', emissiveIntensity: 9 }) : mat('#d8cfb8'), [x, 2.75, 11]); cyl(.02, .2, .16, M.board, [x, 3, 11]); }

  }

  /* --- the building --- */
  const boardTexture = (text, plain, at) => {
    const c = document.createElement('canvas'); c.width = 768; c.height = 290;
    const g = c.getContext('2d'); g.fillStyle = palette.board; g.fillRect(0, 0, 768, 290);
    g.fillStyle = '#ffffff10'; for (let i = 0; i < 14; i++) { g.beginPath(); g.ellipse(rnd() * 768, rnd() * 336, 60 + rnd() * 130, 16 + rnd() * 30, rnd(), 0, 7); g.fill(); }
    if (!plain) { g.fillStyle = '#f6f1e2'; g.font = '700 158px NotoThai, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, at, 168); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  const doll = (x, y, z, color, turn, side) => {
    const pts = [[0, 0], [.3, 0], [.32, .06], [.27, .5], [.2, .86], [.1, 1.02], [0, 1.04]].map(p => new THREE.Vector2(...p));
    add(new THREE.LatheGeometry(pts, 28), mat(color), [x, y, z]);
    ball(.21, M.skin, [x, y + 1.24, z]); ball(.225, M.hair, [x, y + 1.29, z - .035], [1, .95, .98]);
    // the arm that points at the board
    add(new THREE.CapsuleGeometry(.062, .52, 6, 12), mat(color), [x + side * .34, y + .96, z - .05], [0, turn, side * -1.05]); ball(.075, M.skin, [x + side * .6, y + 1.11, z - .05]);
  };
  const furnish = (x, y, b, f, room, empty, bare) => {
      // blackboard
      if (!bare) {
      box(3.5, 1.42, .08, M.desk, [x - .5, y + 1.74, -DEPTH + .14]);
      add(new THREE.PlaneGeometry(3.28, 1.24), new THREE.MeshStandardMaterial({ map: boardTexture(room[2], empty && !teacher, b > 2 ? 500 : 330), roughness: .95 }), [x - .5, y + 1.74, -DEPTH + .19]);
      box(3.1, .06, .16, M.desk, [x - .5, y + 1.01, -DEPTH + .22]);
      }
      // desks, two rows of three
      for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) {
        const dx = x - 1.45 + c * 1.45, dz = -2.35 + r * 1.35;
        box(.86, .07, .5, M.desk, [dx, y + .7, dz]);
        for (const sx of [-.37, .37]) for (const sz of [-.19, .19]) box(.05, .68, .05, M.woodDark, [dx + sx, y + .35, dz + sz], undefined, .01);
        const chair = mat(room[1]);
        box(.46, .06, .42, chair, [dx, y + .44, dz + .52]); box(.46, .46, .06, chair, [dx, y + .76, dz + .74], [-.08, 0, 0]);
        for (const sx of [-.18, .18]) box(.045, .44, .36, M.woodDark, [dx + sx, y + .22, dz + .54], undefined, .01);
        if (!empty && rnd() > .45) box(.26, .05, .34, [M.coral, M.blue, M.gold, M.teal][Math.floor(rnd() * 4)], [dx + range(-.2, .2), y + .76, dz], [0, range(-.4, .4), 0], .01);
      }
      // teacher's desk, and the teacher
      box(1.05, .08, .56, M.wood, [x + 1.55, y + .8, -3.55]); box(.96, .74, .46, M.wood, [x + 1.55, y + .4, -3.55]);
      if (!empty || teacher) doll(x + 1.32 - (b % 2) * .1, y, -2.95 + .1, [palette.coral, palette.cream, palette.violet, palette.teal, palette.gold, palette.pink, palette.blue][(b + f * 3) % 7], 0, -1);
      // plant or shelf
      if ((b + f) % 2) { cyl(.17, .13, .3, M.coral, [x - 2.12, y + .15, 1]); for (let i = 0; i < 7; i++) ball(.14, leaves[i % 3], [x - 2.12 + range(-.15, .15), y + .45 + range(0, .3), 1 + range(-.12, .12)], undefined, 10); }
      else { box(.5, 1.05, .9, M.wood, [x - 2.12, y + .53, -3.7]); for (let i = 0; i < 6; i++) box(.3, .3, .09, [M.coral, M.blue, M.gold, M.teal, M.violet, M.pink][i], [x - 2.1, y + 1.2, -4.02 + i * .13], [0, 0, 0], .01); }
  };
  if (view === 'school') {
  for (let f = 0; f <= FLOORS; f++) {
    const y = BASE + f * FLOOR - .14;
    if (f === FLOORS) { box(wide + .3, .28, DEPTH + BALCONY + .1, M.slab, [0, y, (BALCONY - DEPTH) / 2]); continue; }
    box(wide + .5, .28, DEPTH + BALCONY + .2, M.slab, [0, y, (BALCONY - DEPTH) / 2]);
    box(wide + .56, .12, .1, M.trim, [0, y + .02, BALCONY + .12]);
  }
  for (let f = 0; f < FLOORS; f++) {
    const y = BASE + f * FLOOR;
    for (let b = 0; b <= BAYS; b++) {
      const x = left + b * BAY;
      box(.2, FLOOR - .28, DEPTH, M.wall, [x, y + FLOOR / 2 - .14, -DEPTH / 2]);
      box(.34, FLOOR - .28, .34, M.cream, [x, y + FLOOR / 2 - .14, BALCONY - .16], undefined, .05);
      box(.46, .16, .46, M.trim, [x, y + FLOOR - .36, BALCONY - .16]);
    }
    for (let b = 0; b < BAYS; b++) {
      const x = left + (b + .5) * BAY, room = subjects[f * BAYS + b], on = pass !== 'dusk' && isLit(b, f), hall = b === 2;
      box(BAY, FLOOR - .28, .18, room ? mat(room[1]) : M.wall, [x, y + FLOOR / 2 - .14, -DEPTH]);
      // railing
      if (!(hall && f === 0)) {
        box(BAY - .36, .12, .16, M.trim, [x, y + .92, BALCONY - .1]);
        box(BAY - .36, .08, .1, M.cream, [x, y + .12, BALCONY - .1]);
        for (let i = 0; i < 17; i++) box(.075, .76, .075, M.cream, [x - BAY / 2 + .42 + i * (BAY - .84) / 16, y + .5, BALCONY - .1], undefined, .02);
      }
      if (on) {
        const lamp = new THREE.RectAreaLight('#ffbe78', (hall ? 9 : 15) * (pass === 'dawn' ? .5 : 1), 2.6, 1.3);
        lamp.position.set(x, y + FLOOR - .42, -1.7); lamp.rotation.x = -Math.PI / 2; lamp.visibleToCameraRays = false; scene.add(lamp);
      }
      for (const s of hall ? [.9] : [1.72]) {
        cyl(.012, .012, .5, M.board, [x + s, y + FLOOR - .5, -.9]); cyl(.09, .26, .2, brass, [x + s, y + FLOOR - .8, -.9]);
        ball(.1, on ? mat('#ffffff', { emissive: '#ffcf8a', emissiveIntensity: 14 }) : mat('#cfc6b2'), [x + s, y + FLOOR - .91, -.9]);
      }
      if (hall) {
        // stairs to the next floor
        for (let i = 0; i < 10; i++) box(1.9, .16, .36, i % 2 ? M.desk : M.wood, [x, y + .1 + i * .3, -.6 - i * .36]);
        for (const s of [-1.02, 1.02]) box(.1, .12, 4.5, M.trim, [x + s, y + 2.15, -2.3], [.69, 0, 0]);
        if (f === 0) for (let i = 0; i < 3; i++) box(3.4 + i * .5, .17, .42, M.cream, [x, BASE - .1 - i * .16, BALCONY + .3 + i * .36]);
        continue;
      }
      const empty = b === EMPTY[0] && f === EMPTY[1];
      furnish(x, y, b, f, room, empty);
    }
  }

  }

  /* --- the roof --- */
  if (view === 'school') {
  into = 'roof';
  const eave = BALCONY + 1, back = -DEPTH - .9, ridgeZ = (eave + back) / 2, rise = 3.3, half = (eave - back) / 2, slope = Math.atan2(rise, half), run = Math.hypot(rise, half), span = wide + 2.4;
  const roofs = [M.roofA, M.roofB, M.roofC, M.roofA];
  const tileRows = (rows, cols, width, length, place) => {
    const tw = width / cols, tl = length / rows, tile = new RoundedBoxGeometry(tw * .95, .1, tl * 1.35, 1, .035);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) place(tile, roofs[Math.floor(rnd() * 4)], (c + .5) * tw - width / 2, (r + .5) * tl);
  };
  const gableH = 2.75, gableW = 3.7, gableZ = eave + .9;
  for (const side of [1, -1]) {
    tileRows(15, 58, span, run, (tile, material, along, down) => {
      const z = ridgeZ + side * down * Math.cos(slope), y = top + rise - down * Math.sin(slope) + .1;
      add(tile, material, [along, y + .04, z], [side * (slope - .07), 0, 0]);
    });
    box(span - .1, .1, run, M.woodDark, [0, top + rise / 2, ridgeZ + side * half / 2], [side * slope, 0, 0]);
  }
  for (let i = 0; i < 44; i++) cyl(.17, .19, span / 44 + .06, M.ridge, [-span / 2 + (i + .5) * span / 44, top + rise + .16, ridgeZ], [0, 0, Math.PI / 2], 14);
  const tri = (w, h) => { const s = new THREE.Shape(); s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(0, h); s.closePath(); return s; };
  for (const s of [-1, 1]) {
    add(new THREE.ExtrudeGeometry(tri(half - .25, rise - .25), { depth: .14, bevelEnabled: false }), M.wall, [s * (wide / 2 + .1) - .07, top, ridgeZ], [0, Math.PI / 2, 0]);
    for (const k of [1, -1]) box(.16, .34, run + .2, M.cream, [s * span / 2, top + rise / 2 + .08, ridgeZ + k * half / 2], [k * slope, 0, 0]);
    // finial
    add(new THREE.ConeGeometry(.13, 1.05, 16), brass, [s * span / 2, top + rise + .72, ridgeZ], [0, 0, s * -.24]);
  }
  box(span, .2, .14, M.cream, [0, top + .02, eave + .02]);
  // front gable over the hall
  const gs = Math.atan2(gableH, gableW), gr = Math.hypot(gableH, gableW), gd = gableZ - ridgeZ - .4;
  for (const side of [1, -1]) {
    tileRows(9, 14, gd, gr, (tile, material, along, down) => add(tile, material, [side * down * Math.cos(gs), top + gableH + .2 - down * Math.sin(gs), gableZ - gd / 2 + along], [.07, side * Math.PI / 2, side * -gs]));
    box(gr, .1, gd, M.woodDark, [side * gableW / 2, top + gableH / 2 + .02, gableZ - gd / 2], [0, 0, side * -gs]);
    box(gr + .25, .32, .16, M.cream, [side * gableW / 2, top + gableH / 2 + .12, gableZ + .04], [0, 0, side * -gs]);
  }
  add(new THREE.ExtrudeGeometry(tri(gableW - .02, gableH - .02), { depth: .14, bevelEnabled: false }), M.wall, [0, top, gableZ - .2]);
  cyl(.66, .66, .1, brass, [0, top + 1, gableZ - .02], [Math.PI / 2, 0, 0], 48); cyl(.55, .55, .1, M.board, [0, top + 1, gableZ + .02], [Math.PI / 2, 0, 0], 48);
  // the TeachMatch cap on the crest
  const cap = new THREE.Shape(); cap.moveTo(-.4, .06); cap.lineTo(0, .24); cap.lineTo(.4, .06); cap.lineTo(0, -.12); cap.closePath();
  const under = new THREE.Shape(); under.moveTo(-.22, -.06); under.lineTo(0, -.16); under.lineTo(.22, -.06); under.lineTo(.22, -.22); under.quadraticCurveTo(0, -.36, -.22, -.22); under.closePath();
  for (const shape of [cap, under]) add(new THREE.ExtrudeGeometry(shape, { depth: .05, bevelEnabled: false }), brass, [0, top + 1.02, gableZ + .06]);
  cyl(.15, .17, gd + .55, M.ridge, [0, top + gableH + .24, gableZ - gd / 2 - .275], [Math.PI / 2, 0, 0], 14);
  add(new THREE.ConeGeometry(.14, 1.2, 16), brass, [0, top + gableH + .95, gableZ + .02], [.22, 0, 0]);
  for (const s of [-1, 1]) cyl(.17, .19, FLOORS * FLOOR, M.cream, [s * 2.5, BASE + FLOORS * FLOOR / 2, gableZ - .45], undefined, 28);

  }
  if (view !== 'school') PARTS[view]({ THREE, scene, M, mat, metal, brass, box, cyl, ball, add, plate, leaves, rnd, range, doll, furnish, subjects, palette, RoundedBoxGeometry, teacher, pass, only, sample, turn });
  if (view === 'school' && pass === 'dawn') PARTS.morning({ THREE, scene, M, mat, metal, brass, box, cyl, ball, add, doll });

  for (const [name, bucket] of Object.entries(groups)) {
    if (parts !== 'all' && parts !== name) continue;
    for (const [material, list] of bucket) scene.add(new THREE.Mesh(mergeGeometries(list), material));
  }

  /* --- light --- */
  const w = 256, h = 128, data = new Float32Array(w * h * 4);
  if (pass === 'dusk') for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const v = 1 - j / h, up = Math.max(0, (v - .5) * 2), az = i / w * Math.PI * 2;
    const glow = Math.exp(-Math.pow((v - .5) * 7, 2)) * (.5 + .5 * Math.cos(az - 2.6)), k = (j * w + i) * 4;
    data[k] = .05 + .05 * up + glow * .6; data[k + 1] = .11 + .12 * up + glow * .32; data[k + 2] = .15 + .24 * up + glow * .2; data[k + 3] = 1;
    if (v < .48) { data[k] = .03; data[k + 1] = .07; data[k + 2] = .055; }
  }
  if (pass === 'dawn') for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const v = 1 - j / h, up = Math.max(0, (v - .5) * 2), az = i / w * Math.PI * 2, k = (j * w + i) * 4;
    const sun = Math.exp(-Math.pow((v - .56) * 5, 2)) * (.55 + .45 * Math.cos(az - 2.6));
    data[k] = .5 + .02 * up + sun * .9; data[k + 1] = .56 + .1 * up + sun * .5; data[k + 2] = .62 + .3 * up + sun * .2; data[k + 3] = 1;
    if (v < .48) { data[k] = .32; data[k + 1] = .3; data[k + 2] = .22; }
  }
  const env = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.FloatType);
  env.mapping = THREE.EquirectangularReflectionMapping; env.flipY = false; env.magFilter = env.minFilter = THREE.LinearFilter; env.needsUpdate = true;
  scene.environment = env; scene.background = null; scene.environmentIntensity = 1;
  if (pass === 'dawn') { const sun = new THREE.RectAreaLight('#ffd9a0', 26, 12, 9); sun.position.set(-34, 22, 30); sun.lookAt(0, 4, 0); sun.visibleToCameraRays = false; scene.add(sun); }
  else if (pass === 'dusk') {
    const key = new THREE.RectAreaLight('#9fc8ec', 3, 20, 14); key.position.set(-26, 30, 24); key.lookAt(0, 4, 0); scene.add(key);
    const rim = new THREE.RectAreaLight('#ffc488', 6.5, 26, 8); rim.position.set(22, 20, -30); rim.lookAt(0, 9, 0); scene.add(rim);
    for (const l of [key, rim]) l.visibleToCameraRays = false;
  } else if (view === 'school' && lit !== 'last') for (const x of [-2.7, 2.7]) { const p = new THREE.PointLight('#ffbf74', 14); p.position.set(x, 2.3, 11.4); scene.add(p); }
  return scene;
}

export function camera(aspect, { yaw = -.25, pitch = .15, dist = 78, fov = 20, target = [.2, 5.4, 1], at = null, crop = null } = {}) {
  const c = new THREE.PerspectiveCamera(fov, aspect, 1, 300), [x, y, z] = target;
  c.position.set(x + Math.sin(yaw) * Math.cos(pitch) * dist, y + Math.sin(pitch) * dist, z + Math.cos(yaw) * Math.cos(pitch) * dist);
  if (at) c.position.set(...at);
  c.lookAt(x, y, z); if (crop) c.setViewOffset(...crop); c.updateMatrixWorld(); return c;
}

/** Where each room's open front lands in the picture, in shares of its width and height: [bay, floor, corners]. */
export function openings(aspect, cam) {
  const c = camera(aspect, cam), at = (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(c); return [+((v.x + 1) / 2).toFixed(4), +((1 - v.y) / 2).toFixed(4)]; }, out = [];
  for (let f = 0; f < FLOORS; f++) for (let b = 0; b < BAYS; b++) {
    const x = (b - BAYS / 2) * BAY, y = BASE + f * FLOOR;
    out.push([b, f, [at(x, y - .1, BALCONY), at(x + BAY, y - .1, BALCONY), at(x + BAY, y + FLOOR - .1, BALCONY), at(x, y + FLOOR - .1, BALCONY)]]);
  }
  return out;
}

/** Any point of the model in shares of the picture, for the labels. */
export function project(points, aspect, cam) { const c = camera(aspect, cam); return points.map(p => { const v = new THREE.Vector3(...p).project(c); return [+((v.x + 1) / 2).toFixed(4), +((1 - v.y) / 2).toFixed(4)]; }); }
