import * as THREE from 'three';
import { makeMaterial, boxUV } from './materials.js';
import { rbox, roundRect, poly, slab, ball } from './shapes.js';

// Measured from the photos: 46 wide, 26 deep, 56 to the chimney tops. Other proportions are read off the front and side views.
const W = 46, D = 26, EAVE = 37.5, TOP = 48, T = 1;
const IN = W / 2 - T;              // inside face of the side walls
const SPLIT = 4.6;                 // where the two front panels meet, and where the dividing wall stands
const LOW = 8.9, HIGH = 27.8;      // window centres on each floor
const F0 = 1.2, F1 = 19.4, F2 = EAVE; // floor levels
const PITCH = Math.atan2(TOP - EAVE, D / 2 - 3);

const wood = (label, color = '#d9a766') => ({ label, color, kind: 'wood' });
const paint = (label, color) => ({ label, color, kind: 'paint' });
export const HOUSE_PARTS = {
  front: paint('Front', '#b98ac0'), sides: paint('Sides and back', '#eb9fc9'), roof: paint('Roof', '#1c5ea3'), chimneys: paint('Chimneys', '#1d62bd'),
  frames: paint('Window frames and porch', '#f4efe2'), door: paint('Front door', '#c9102b'), panelInside: paint('Inside of front', '#e9cf35'),
  gl: paint('Downstairs left walls', '#e9cf35'), gr: paint('Downstairs right walls', '#e9cf35'),
  fl: paint('Upstairs left walls', '#e9cf35'), fr: paint('Upstairs right walls', '#e9cf35'), attic: paint('Attic walls', '#e9cf35'),
  floor0: wood('Downstairs floor'), floor1: wood('Upstairs floor'), floor2: wood('Attic floor'), trim: wood('Base and trim', '#c18a4c'),
  grass: { label: 'Grass', color: '#86983a', kind: 'grass' },
};

export const ROOMS = [
  { id: 'gl', name: 'Downstairs left', x0: -IN, x1: SPLIT - .5, y: F0, top: F1 - 1 },
  { id: 'gr', name: 'Downstairs right', x0: SPLIT + .5, x1: IN, y: F0, top: F1 - 1 },
  { id: 'fl', name: 'Upstairs left', x0: -IN, x1: SPLIT - .5, y: F1, top: F2 - 1 },
  { id: 'fr', name: 'Upstairs right', x0: SPLIT + .5, x1: IN, y: F1, top: F2 - 1 },
  { id: 'attic', name: 'Attic', x0: -IN, x1: IN, y: F2, top: TOP },
].map(r => ({ z0: -D / 2 + T + .1, z1: D / 2 - 1.5, ...r }));
export const FOOT = { x: W / 2, z: D / 2 };
export const GARDEN = { x: 88, z: 58 };

const hole = (w, h, x, y, r = 0) => roundRect(w, h, r, x, y, THREE.Path);
const winHole = (x, cy) => hole(6.3, 11.3, x, cy - 5.65);

function windowFrame() {
  const h = 6.5, s = poly([[-4.4, -h], [4.4, -h], [4.4, -h + .8], [3.8, -h + 1.1], [3.8, h - 1.1], [4.4, h - .8], [4.4, h], [-4.4, h], [-4.4, h - .8], [-3.8, h - 1.1], [-3.8, -h + 1.1], [-4.4, -h + .8]]);
  for (const x of [-1.6, 1.6]) for (const y of [-5.35, -1.55, 2.25]) s.holes.push(hole(2.45, 3.1, x, y, .55));
  return slab(s, .7, .1);
}

export function buildHouse(colors = {}) {
  const root = new THREE.Group(), mats = {};
  for (const [k, p] of Object.entries(HOUSE_PARTS)) mats[k] = makeMaterial({ ...p, color: colors[k] || p.color });
  const solids = [];
  const put = (parent, part, geo, x = 0, y = 0, z = 0, tag) => {
    const m = new THREE.Mesh(geo, mats[part]);
    m.position.set(x, y, z); m.castShadow = m.receiveShadow = true;
    m.userData = { house: true, part, tag }; parent.add(m); solids.push(m); return m;
  };
  const box = (parent, part, w, h, d, x, y, z, r = .08, tag) => put(parent, part, rbox(w, h, d, r), x, y, z, tag);
  // flat skin facing +z, so each room can have its own wall colour
  const skin = (part, shape, x, y, z, ry = 0) => { const m = put(root, part, slab(shape, .12, 0), x, y, z); m.rotation.y = ry; m.castShadow = false; return m; };

  // what the pointer and the walker touch outside; the meadow itself is drawn by meadow.js
  put(root, 'grass', new THREE.PlaneGeometry(1200, 1200).rotateX(-Math.PI / 2)).visible = false;

  // base and floors
  box(root, 'trim', W, .5, D, 0, 0, 0); box(root, 'floor0', W - .1, .75, D - .1, 0, F0 - .75, 0);
  box(root, 'floor1', IN * 2, T, D - 2.3, 0, F1 - T, -.35); box(root, 'floor2', IN * 2, T, D - T, 0, F2 - T, T / 2);

  // gable ends, with two windows each
  const gable = (o = 0, y0 = F0) => {
    const b = D / 2 - o; return [[-b, y0], [b, y0], [b, EAVE], [3, TOP - o], [-3, TOP - o], [-b, EAVE]];
  };
  for (const s of [-1, 1]) {
    const shape = poly(gable()); shape.holes.push(winHole(0, LOW), winHole(0, HIGH));
    put(root, 'sides', slab(shape, T, .08).rotateY(-Math.PI / 2), s * (W / 2 - T / 2), 0, 0);
    for (const y of [LOW, HIGH]) put(root, 'frames', windowFrame().rotateY(s * Math.PI / 2), s * (W / 2 + .3), y, 0);
    const n = 3.1; // chimney: a flat board with a wider cap
    put(root, 'chimneys', slab(poly([[-2.5, 0], [2.5, 0], [2.5, 5.1], [3.5, 6.3], [3.5, 8], [-3.5, 8], [-3.5, 6.3], [-2.5, 5.1]]), 1.3, .1).rotateY(Math.PI / 2), s * (W / 2 - .55), TOP, 0);
  }
  put(root, 'sides', rbox(IN * 2, EAVE - F0, T, .05), 0, F0, -D / 2 + T / 2);

  // dividing wall with an arched doorway towards the front of each floor
  const wz0 = -D / 2 + T, wz1 = D / 2 - 1.6;
  const arch = (y) => { const p = new THREE.Path(), r = 2.3, cz = 4.6, h = 8.6; p.moveTo(cz - r, y + .02); p.lineTo(cz - r, y + h); p.absarc(cz, y + h, r, Math.PI, 0, true); p.lineTo(cz + r, y + .02); p.closePath(); return p; };
  const divider = (y0, y1) => { const s = poly([[wz0, y0], [wz1, y0], [wz1, y1], [wz0, y1]]); s.holes.push(arch(y0)); return s; };
  const sideSkin = (y0, y1, cy) => { const s = poly([[wz0, y0], [D / 2 - 1.2, y0], [D / 2 - 1.2, y1], [wz0, y1]]); s.holes.push(winHole(0, cy)); return s; };
  for (const [l, r, y0, y1, cy] of [['gl', 'gr', F0, F1 - T, LOW], ['fl', 'fr', F1, F2 - T, HIGH]]) {
    put(root, l, slab(divider(y0, y1), .5, 0).rotateY(-Math.PI / 2), SPLIT - .25, 0, 0);
    put(root, r, slab(divider(y0, y1), .5, 0).rotateY(-Math.PI / 2), SPLIT + .25, 0, 0);
    for (const [k, s] of [[l, -1], [r, 1]]) { const m = put(root, k, slab(sideSkin(y0, y1, cy), .12, 0).rotateY(-Math.PI / 2), s * (IN - .06), 0, 0); m.castShadow = false; }
    const lw = SPLIT - .5 + IN, rw = IN - SPLIT - .5;
    skin(l, poly([[0, y0], [lw, y0], [lw, y1], [0, y1]]), -IN, 0, wz0 + .06);
    skin(r, poly([[0, y0], [rw, y0], [rw, y1], [0, y1]]), SPLIT + .5, 0, wz0 + .06);
  }
  // attic gable skins
  for (const s of [-1, 1]) { const m = put(root, 'attic', slab(poly([[-D / 2 + .6, F2], [D / 2 - .6, F2], [3, TOP - 1], [-3, TOP - 1]]), .12, 0).rotateY(-Math.PI / 2), s * (IN - .06), 0, 0); m.castShadow = false; }

  // roof: the back slope is fixed, the front slope lifts off
  const slope = (inner) => {
    const g = new THREE.Group(), L = Math.hypot(TOP - EAVE, D / 2 - 3) + 1.2, n = 10, w = IN * 2 - .1;
    for (let i = 0; i < n; i++) { const m = put(g, 'roof', rbox(w, .55, L / n + .25, .12), 0, -.12, (i + .5) * L / n, 'roof'); m.rotation.x = .17; }
    put(g, 'roof', rbox(w, .45, L - .2, .05), 0, -.5, L / 2, 'roof');
    const u = put(g, inner, rbox(w, .1, L - 1.4, .02), 0, -.6, L / 2 - .3, 'roof'); u.castShadow = false;
    g.rotation.x = PITCH; return g;
  };
  const back = new THREE.Group(); back.rotation.y = Math.PI; const bs = slope('attic'); bs.position.set(0, TOP - .6, 3); back.add(bs); root.add(back);
  back.traverse(o => { if (o.isMesh) o.userData.tag = undefined; });
  put(root, 'roof', rbox(IN * 2 - .05, 1.1, 6.3, .3), 0, TOP - 1, 0); put(root, 'attic', rbox(IN * 2 - .1, .1, 5.6, .02), 0, TOP - 1.1, 0).castShadow = false;
  const roof = slope('trim'); roof.position.set(0, TOP - .6, 3); root.add(roof);
  const roofHome = { p: roof.position.clone() };
  const roofAway = { p: new THREE.Vector3(0, 15.6, -D / 2 - 1.2) };

  // front panels, hinged at the outer edges
  const H = EAVE - T - .15, panelZ = D / 2;
  const panel = (tag, hx, x0, x1, cut) => {
    const g = new THREE.Group(); g.position.set(hx, 0, panelZ); root.add(g);
    const outline = () => { const s = poly([[x0 - hx, F0 + .1], [x1 - hx, F0 + .1], [x1 - hx, H], [x0 - hx, H]]); cut(s, hx); return s; };
    put(g, 'front', slab(outline(), .85, .05), 0, 0, -.43, tag);
    put(g, 'panelInside', slab(outline(), .12, 0), 0, 0, -.91, tag);
    return g;
  };
  const wins = [[-12.8, LOW], [-12.8, HIGH], [-1.2, HIGH]], DX = -1.2;
  const left = panel('left', -IN + .05, -IN + .05, SPLIT - .06, (s, hx) => { wins.forEach(([x, y]) => s.holes.push(winHole(x - hx, y))); s.holes.push(hole(5.2, 11.6, DX - hx, 1.7)); });
  const right = panel('right', IN - .05, SPLIT + .06, IN - .05, (s, hx) => { for (const y of [LOW, HIGH]) s.holes.push(winHole(12.6 - hx, y)); });
  const lx = IN - .05, rx = -(IN - .05);
  for (const [x, y] of wins) put(left, 'frames', windowFrame(), x + lx, y, .3, 'left');
  for (const y of [LOW, HIGH]) put(right, 'frames', windowFrame(), 12.6 + rx, y, .3, 'right');
  put(left, 'front', rbox(2.4, H - F0 - .1, .4, .1), 1.5, F0 + .1, .15, 'left'); put(right, 'front', rbox(2.4, H - F0 - .1, .4, .1), -1.5, F0 + .1, .15, 'right');

  // porch
  const P = DX + lx;
  for (const s of [-1, 1]) { box(left, 'frames', 1.7, 12.6, 1.1, P + s * 3.4, F0 + .1, .5, .1, 'left'); box(left, 'frames', 2.1, 1.6, 1.4, P + s * 3.4, F0 + .1, .6, .1, 'left'); }
  put(left, 'frames', slab(poly([[-4.6, 13.2], [4.6, 13.2], [4.6, 14.6], [0, 18.9], [-4.6, 14.6]]), 1, .1), P, 0, .5, 'left');
  for (const s of [-1, 1]) put(left, 'frames', slab(poly([[s * 5.1, 13.9], [s * 5.1, 14.9], [0, 19.6], [0, 18.3]]), 1.7, .1), P, 0, .75, 'left');

  // the red door slides sideways on two wooden rails
  for (const y of [1.45, 13.6]) box(left, 'trim', 12.6, .7, .9, P - 3.1, y, -1.4, .08, 'left');
  const door = new THREE.Group(); left.add(door);
  put(door, 'door', rbox(5.9, 11.9, .45, .06), P, 1.9, -1.3, 'door');
  put(door, 'trim', ball(.42), P + 1.9, 7.6, -.85, 'door');

  const state = { left: 0, right: 0, door: 0, roof: 0 };
  function pose(k, t) {
    state[k] = t; const e = t * t * (3 - 2 * t);
    if (k === 'left') left.rotation.y = -e * 2.25;
    if (k === 'right') right.rotation.y = e * 2.25;
    if (k === 'door') door.position.x = -e * 6.1;
    if (k === 'roof') {
      roof.position.lerpVectors(roofHome.p, roofAway.p, e); roof.position.y += Math.sin(e * Math.PI) * 30; roof.position.z += Math.sin(e * Math.PI) * -6;
      roof.rotation.set(PITCH + (1.28 - PITCH) * e, Math.PI * e, 0, 'YXZ');
    }
  }
  // what the pointer or the walker can bump into right now (skips whatever has been opened)
  const active = () => solids.filter(m => { const t = m.userData.tag; return !(t && state[t] > .5) && !(t === 'door' && state.left > .5); });
  return { root, mats, solids, pose, state, active };
}
