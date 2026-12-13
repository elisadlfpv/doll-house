import * as THREE from 'three';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { loadTextures, PATTERNS, setPattern } from './materials.js';
import { CATALOGUE, buildItem } from './furniture.js';
import { SWATCHES, hexOf, chipCSS } from './ui/parts.js';
import * as uiCurrent from './ui/current.js';
import * as uiBar from './ui/bar.js';
import * as uiSidebar from './ui/sidebar.js';
import * as uiBubble from './ui/bubble.js';
import { buildMeadow } from './meadow.js';
import { buildHouse, HOUSE_PARTS, ROOMS, FOOT, GARDEN } from './house.js';

const $ = s => document.querySelector(s);
const canvas = $('#scene'), root = $('#ui'), hintEl = $('#hint');
const SAVE = 'dollhouse-v1';
const clamp = (v, a, b) => a > b ? (a + b) / 2 : Math.min(b, Math.max(a, v));

// ---------- scene ----------
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: false }); }
catch (e) { $('#loading').textContent = 'This browser could not start 3D graphics. Try Chrome or Safari.'; throw e; }
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;

const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#a9c6e6', 900, 16000);
const camera = new THREE.PerspectiveCamera(32, 1, .4, 14000);
const lights = target => {
  target.add(new THREE.HemisphereLight('#ffffff', '#ecd8c0', 2.5));
  const sun = new THREE.DirectionalLight('#fff3e0', 2.2); sun.position.set(-48, 92, 88); sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, { left: -75, right: 75, top: 75, bottom: -75, near: 10, far: 260 });
  sun.shadow.bias = -.0004; sun.shadow.normalBias = .06; sun.shadow.radius = 3; target.add(sun);
  const fill = new THREE.DirectionalLight('#e6ecff', .55); fill.position.set(60, 30, 70); target.add(fill);
  const back = new THREE.DirectionalLight('#ffffff', .5); back.position.set(10, 50, -80); target.add(back);
};
lights(scene);
const controls = new OrbitControls(camera, canvas);
Object.assign(controls, { enableDamping: true, dampingFactor: .09, minDistance: 9, maxDistance: 230, maxPolarAngle: Math.PI * .497, zoomToCursor: true, screenSpacePanning: true });

let dirty = true; const touch = (shadows = true) => { dirty = true; if (shadows) renderer.shadowMap.needsUpdate = true; };
controls.addEventListener('change', () => { dirty = true; });

// ---------- state ----------
let house, meadow, items = [], nextId = 1, selected = null, activePart = null; // selected: 'house' or an item
const open = { left: 0, right: 0, door: 0, roof: 0 };
const history = []; let current = '';

const look = it => Object.fromEntries(Object.entries(it.userData.mats).map(([k, m]) => [k, { color: '#' + m.color.getHexString(), ...(CATALOGUE[it.userData.type].parts[k].kind === 'fabric' && { pattern: m.userData.pattern }) }]));
const r2 = v => Math.round(v * 100) / 100;
const snapshot = () => JSON.stringify({
  items: items.map(i => ({ id: i.userData.id, type: i.userData.type, p: i.position.toArray().map(r2), r: r2(i.rotation.y), host: i.userData.host || 0, look: look(i) })),
  house: Object.fromEntries(Object.entries(house.mats).map(([k, m]) => [k, '#' + m.color.getHexString()])), open: { ...open },
});
function commit() {
  const s = snapshot(); if (s === current) return;
  if (current) { history.push(current); if (history.length > 80) history.shift(); }
  current = s; ui?.render(); try { localStorage.setItem(SAVE, s); } catch { /* private window: just don't save */ }
}
function restore(s) {
  select(null); items.forEach(dispose); items = [];
  for (const d of s.items) if (CATALOGUE[d.type]) { const it = add(d.type, d.look, d.id); it.position.fromArray(d.p); it.rotation.y = d.r; it.userData.host = d.host; }
  for (const [k, c] of Object.entries(s.house)) house.mats[k]?.color.set(c);
  Object.assign(open, s.open); syncOpen(); touch();
}
function undo() { if (!history.length) return; current = history.pop(); try { localStorage.setItem(SAVE, current); } catch { } restore(JSON.parse(current)); ui.render(); }

const dispose = it => { scene.remove(it); it.traverse(o => o.geometry?.dispose()); Object.values(it.userData.mats).forEach(m => m.dispose()); };
function add(type, lk, id) {
  const it = buildItem(type, lk); it.userData.id = id || nextId; nextId = Math.max(nextId, it.userData.id) + 1;
  items.push(it); scene.add(it); return it;
}

// A furnished start, so the first look shows every piece in place. Rooms are a guess.
const START = [
  ['fridge', -18.9, F(0), -9.4, 0], ['cooker', -12.9, F(0), -9.2, 0], ['sinkUnit', -3.7, F(0), -9.2, 0], ['whiteUnit', -18.9, F(0), 5.6, 90],
  ['table', -7, F(0), 1.6, 0], ['stool', -7, F(0), 8.4, 0],
  ['dresser', 16, F(0), -9.8, 0], ['tvCabinet', 7.6, F(0), -4.4, 90], ['tv', 7.2, 7, -4.4, 90], ['sofa', 18.6, F(0), 3.4, -90], ['cushion', 18.4, 3, 3.4, -90],
  ['bedWide', -16.8, F(1), -4.8, 0], ['pinkCabinet', -2.2, F(1), -9.8, 0], ['bedside', -19.4, F(1), 7, 90], ['lamp', -19.4, F(1) + 6.2, 7, 0],
  ['bathtub', 13.6, F(1), -8.6, 0], ['basin', 19.1, F(1), 1.5, -90], ['toilet', 8.6, F(1), -2, 90],
  ['bedSingle', -12, F(2), 1.5, 0], ['shelf', 6, F(2), .8, 0], ['armchair', 41, 0, 24, -30],
];
function F(n) { return [1.2, 19.4, 37.5][n]; }
function starter() {
  for (const [t, x, y, z, r] of START) { const it = add(t); it.position.set(x, y, z); it.rotation.y = r * Math.PI / 180; }
  const of = t => items.find(i => i.userData.type === t);
  scene.updateMatrixWorld(true);
  for (const t of ['tv', 'lamp', 'cushion']) settle(of(t), of(t).position.clone().setY(of(t).position.y + 1));
  Object.assign(open, { left: 1, right: 1, door: 0, roof: 1 });
}

// ---------- placing ----------
const ray = new THREE.Raycaster(), V = new THREE.Vector3(), DOWN = new THREE.Vector3(0, -1, 0), nd = new THREE.Vector2();
const meshesOf = list => list.flatMap(i => i.children);
const itemOf = m => m.parent;
const ndc = (x, y) => nd.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1);
const extents = it => { const c = Math.abs(Math.cos(it.rotation.y)), s = Math.abs(Math.sin(it.rotation.y)), { hx, hz } = it.userData; return [c * hx + s * hz, s * hx + c * hz]; };
const riders = it => items.filter(i => i.userData.host === it.userData.id).flatMap(i => [i, ...riders(i)]);

function roomAt(p) {
  if (Math.abs(p.x) > FOOT.x - .9 || p.z < -FOOT.z + .9 || p.z > FOOT.z - .3) return null;
  return ROOMS.find(r => p.y >= r.y - .6 && p.y < r.top + 1 && p.x >= r.x0 - .6 && p.x <= r.x1 + .6) || null;
}
// Put a piece as near as possible to p, keeping it inside the room (or outside the walls) it lands in.
function settle(it, p) {
  const [ex, ez] = extents(it), room = roomAt(p), u = it.userData; let y;
  if (room) {
    let { z0, z1 } = room;
    if (room.id === 'attic') { const m = 3 + Math.max(0, 9.4 - u.h) * .95; z0 = Math.max(z0, -m); if (!open.roof) z1 = Math.min(z1, m); else if (u.h > 9.4) z0 = 3.2; }
    p.x = clamp(p.x, room.x0 + ex + .15, room.x1 - ex - .15); p.z = clamp(p.z, z0 + ez, z1 - ez + .3); y = room.y;
  } else {
    p.x = clamp(p.x, -GARDEN.x + ex, GARDEN.x - ex); p.z = clamp(p.z, -GARDEN.z + ez, GARDEN.z - ez);
    const gx = FOOT.x + ex + .3 - Math.abs(p.x), gz = FOOT.z + ez + .9 - Math.abs(p.z);
    if (gx > 0 && gz > 0) { if (gx < gz) p.x += Math.sign(p.x || 1) * gx; else p.z += Math.sign(p.z || 1) * gz; }
    y = 0;
  }
  u.host = 0;
  if (u.small) {
    ray.set(V.set(p.x, Math.max(p.y, y) + .4, p.z), DOWN); ray.near = 0; ray.far = 60;
    const own = new Set([it, ...riders(it)]);
    const hit = ray.intersectObjects(meshesOf(items.filter(i => !own.has(i))), false).find(h => h.face && h.point.y >= y);
    if (hit) { y = hit.point.y - (u.type === 'cushion' ? .1 : 0); u.host = itemOf(hit.object).userData.id; }
  }
  it.position.set(p.x, y, p.z);
}
function moveTo(it, p) {
  const before = it.position.clone(), group = riders(it); settle(it, p);
  group.forEach(r => r.position.add(V.subVectors(it.position, before)));
  touch(); placeRing();
}
function turn(it, angle) {
  const group = riders(it), c = it.position.clone(), d = angle;
  it.rotation.y += d; const hosts = it.userData.host;
  group.forEach(r => { r.position.sub(c).applyAxisAngle(V.set(0, 1, 0), d).add(c); r.rotation.y += d; });
  const p = it.position.clone(); p.y += it.userData.small ? .6 : .2; moveTo(it, p); if (!it.userData.host) it.userData.host = it.userData.small ? it.userData.host : hosts && 0;
}
function dragPoint(it, x, y) {
  ray.near = 0; ray.far = Infinity; ray.setFromCamera(ndc(x, y), camera);
  const own = new Set([it, ...riders(it)]);
  const targets = house.active().concat(it.userData.small ? meshesOf(items.filter(i => !own.has(i))) : []);
  const hit = ray.intersectObjects(targets, false)[0]; if (!hit) return null;
  const n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld), [ex, ez] = extents(it);
  const p = hit.point.clone();
  if (Math.abs(n.y) < .7) { p.x += n.x * (ex + .1); p.z += n.z * (ez + .1); } else p.y += n.y * .05;
  // aiming at the edge of a floor or of the dividing wall means 'in this room', not 'out on the grass'
  const part = hit.object.userData.part, level = { floor1: ROOMS[2].y, floor2: ROOMS[4].y }[part];
  if (level && Math.abs(n.y) < .7) { p.y = level + .1; p.z = hit.point.z - 2; }
  else if (ROOMS.some(r => r.id === part)) p.z = Math.min(p.z, FOOT.z - 1);
  return p;
}
function freeSpot(it, room) {
  const [ex, ez] = extents(it), b = room ? { ...room } : { x0: -44, x1: 44, z0: FOOT.z + 3, z1: 46, y: 0 };
  const others = items.filter(i => i !== it && Math.abs(i.position.y - b.y) < 8);
  const clear = (x, z) => others.every(o => { const [a, c] = extents(o); return Math.abs(o.position.x - x) > a + ex + .2 || Math.abs(o.position.z - z) > c + ez + .2; });
  let best = null, cx = (b.x0 + b.x1) / 2, cz = room ? (b.z0 + b.z1) / 2 : 27;
  for (let x = b.x0 + ex; x <= b.x1 - ex; x += 1) for (let z = b.z0 + ez; z <= b.z1 - ez; z += 1) if (clear(x, z)) { const d = Math.hypot(x - cx, z - cz); if (!best || d < best.d) best = { x, z, d }; }
  return best ? new THREE.Vector3(best.x, b.y + .1, best.z) : room ? freeSpot(it, null) : new THREE.Vector3(0, .1, 30);
}

// ---------- selection ring and floating buttons ----------
const ring = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({ color: '#1c5ea3', depthTest: false, transparent: true, opacity: .9 }));
ring.renderOrder = 5; ring.visible = false; scene.add(ring);
function placeRing() {
  const it = selected && selected !== 'house' ? selected : null; ring.visible = !!it; if (!it) return;
  const { hx, hz, h } = it.userData; ring.scale.set(hx * 2 + .5, h + .3, hz * 2 + .5); ring.position.copy(it.position); ring.position.y += h / 2 + .05; ring.rotation.y = it.rotation.y; dirty = true;
}

// ---------- selection and colour ----------
const partsOf = s => s === 'house' ? HOUSE_PARTS : CATALOGUE[s.userData.type].parts;
const matsOf = s => s === 'house' ? house.mats : s.userData.mats;
let anchor = null; // where on the house the last click landed
function select(s, part) {
  selected = s; activePart = s ? (part && partsOf(s)[part] ? part : Object.keys(partsOf(s))[0]) : null;
  if (s && s !== 'house' && !part) for (const [k, p] of Object.entries(partsOf(s))) if (p.kind === 'fabric') { activePart = k; break; }
  placeRing(); ui?.render(); dirty = true;
}
// Everything a version of the UI needs to know about what is selected ('house' when nothing is).
function describe() {
  const s = selected || 'house', parts = partsOf(s), mats = matsOf(s), def = s !== 'house' && CATALOGUE[s.userData.type];
  if (!parts[activePart]) activePart = Object.keys(parts)[0];
  const list = Object.entries(parts).map(([k, p]) => ({ key: k, label: p.label, kind: p.kind, hex: hexOf(mats[k]), css: chipCSS(mats[k]), pattern: mats[k].userData.pattern,
    changed: hexOf(mats[k]) !== p.color || (p.kind === 'fabric' && mats[k].userData.pattern !== p.pattern) }));
  return { item: !!def, name: def ? def.name : 'House', guess: def?.guess, parts: list, active: list.find(p => p.key === activePart), angle: def ? Math.round(((s.rotation.y * 180 / Math.PI) % 360 + 360) % 360) : 0 };
}
// Screen position of the selected thing: { x, top, bottom } in CSS pixels, or null when it is behind the camera.
function anchorPoint() {
  if (!selected) return null; const it = selected !== 'house' ? selected : null;
  const at = y => { if (it) V.copy(it.position).y += y; else V.copy(anchor || V.set(0, 24, 13)); V.project(camera); return [(V.x + 1) / 2 * innerWidth, (1 - V.y) / 2 * innerHeight, V.z]; };
  const a = at(it ? it.userData.h + .6 : 0), b = at(0); return a[2] > 1 ? null : { x: a[0], top: a[1], bottom: b[1] };
}
function paintPart(c) { matsOf(selected || 'house')[activePart].color.set(c); dirty = true; }
function colourPart(b) {
  const s = selected || 'house', m = matsOf(s)[activePart], p = partsOf(s)[activePart], d = b.dataset;
  if (d.part) activePart = d.part;
  else if (d.color) paintPart(d.color);
  else if (d.pattern) { setPattern(m, d.pattern); if (d.pattern !== 'plain') m.color.set('#ffffff'); }
  else { m.color.set(p.color); if (p.kind === 'fabric') setPattern(m, p.pattern); }
  dirty = true; commit(); ui.render();
}

// ---------- opening things ----------
const OPENERS = { panels: ['left', 'right'], door: ['door'], roof: ['roof'] };
function syncOpen() { animate = true; dirty = true; ui?.render(); }
function setOpen(keys, v) { keys.forEach(k => { open[k] = +v; }); syncOpen(); commit(); }
let animate = true;

// ---------- camera: flying and walking ----------
let fly = null, walking = null; const EYE = 7.5;
const VIEWS = { house: { name: 'Whole house', t: [0, 23, 0], d: [-.05, .07, 1], r: 66 }, back: { name: 'Back', t: [0, 24, 0], d: [-.3, .12, -1], r: 50 }, side: { name: 'Side', t: [0, 24, 0], d: [1, .1, .12], r: 46 } };
for (const r of ROOMS) VIEWS[r.id] = { name: r.name, room: r, t: [(r.x0 + r.x1) / 2, r.y + (r.id === 'attic' ? 4 : 7), -2], d: [0, .16, 1], r: r.id === 'attic' ? 24 : (r.x1 - r.x0) / 2 + 2 };
let focusRoom = null, lastView = 'house';
function goTo(k, instant) {
  const v = VIEWS[k]; lastView = k; focusRoom = v.room || null;
  if (v.room && !walking) setOpen(v.room.id === 'attic' ? ['roof'] : ['left', 'right'], 1);
  if (walking) { if (v.room) return startWalk(v.room); stopWalk(); }
  const i = ui.insets(), wide = Math.max(.35, (innerWidth - i.left - i.right) / innerWidth), tall = Math.max(.3, (innerHeight - i.top - i.bottom) / innerHeight), f = Math.tan(camera.fov * Math.PI / 360);
  const halfW = v.r * .62, halfH = v.room ? 10 : 33;
  const dist = Math.max(halfW * (v.room ? 1.25 : 1) / (f * camera.aspect * wide), halfH / (f * tall)) + (v.room ? 12 : 13);
  const t = new THREE.Vector3(...v.t), p = new THREE.Vector3(...v.d).normalize().multiplyScalar(Math.min(dist, 225)).add(t);
  if (instant) { camera.position.copy(p); controls.target.copy(t); controls.update(); dirty = true; return; }
  fly = { t: 0, p0: camera.position.clone(), p1: p, t0: controls.target.clone(), t1: t };
}

function startWalk(room = focusRoom || ROOMS[0]) {
  if (!walking) select(null);
  walking = { yaw: Math.PI, pitch: -.05, saved: walking?.saved || { p: camera.position.clone(), t: controls.target.clone() } };
  fly = null; controls.enabled = false; camera.fov = 68; camera.near = .15; camera.updateProjectionMatrix();
  camera.position.set((room.x0 + room.x1) / 2, room.y + EYE, room.id === 'attic' ? 1 : 8.5); walking.yaw = 0;
  ui.render(); hint('Drag to look around. Use the arrow keys or W A S D to walk.', 6000); dirty = true; canvas.focus();
}
function stopWalk() {
  if (!walking) return; const s = walking.saved; walking = null; controls.enabled = true; camera.fov = 32; camera.near = .4; camera.updateProjectionMatrix();
  camera.up.set(0, 1, 0); camera.position.copy(s.p); controls.target.copy(s.t); controls.update();
  ui.render(); dirty = true;
}

const keys = new Set(); const DIR = new THREE.Vector3(), SIDE = new THREE.Vector3(), STEP = new THREE.Vector3();
const blocked = (from, dir, dist) => { ray.set(from, dir); ray.near = 0; ray.far = dist; return ray.intersectObjects(house.active(), false).length > 0; };
function travel(dt) {
  const f = (keys.has('w') || keys.has('arrowup')) - (keys.has('s') || keys.has('arrowdown')), s = (keys.has('d') || keys.has('arrowright')) - (keys.has('a') || keys.has('arrowleft'));
  if (walking) {
    camera.rotation.set(walking.pitch, walking.yaw, 0, 'YXZ');
    if (f || s) {
      DIR.set(-Math.sin(walking.yaw), 0, -Math.cos(walking.yaw)); SIDE.set(-DIR.z, 0, DIR.x);
      STEP.set(0, 0, 0).addScaledVector(DIR, f).addScaledVector(SIDE, s).normalize().multiplyScalar(16 * dt);
      for (const ax of ['x', 'z']) { // one axis at a time, so you slide along walls
        const d = STEP[ax]; if (!d) continue; const dir = new THREE.Vector3(); dir[ax] = Math.sign(d); const low = camera.position.clone(); low.y -= 4;
        if (!blocked(camera.position, dir, Math.abs(d) + 1.1) && !blocked(low, dir, Math.abs(d) + 1.1)) camera.position[ax] = clamp(camera.position[ax] + d, ax === 'x' ? -GARDEN.x + 3 : -GARDEN.z + 3, ax === 'x' ? GARDEN.x - 3 : GARDEN.z - 3);
      }
      dirty = true;
    }
    ray.set(camera.position, DOWN); ray.near = 0; ray.far = 100; const g = ray.intersectObjects(house.active(), false)[0];
    if (g) { const want = g.point.y + EYE, dy = want - camera.position.y; if (Math.abs(dy) > .02) { camera.position.y += dy * Math.min(1, dt * 9); dirty = true; } }
  } else if (f || s) {
    camera.getWorldDirection(DIR); DIR.y = 0; DIR.normalize(); SIDE.set(-DIR.z, 0, DIR.x);
    const k = Math.max(8, camera.position.distanceTo(controls.target) * .5) * dt; STEP.set(0, 0, 0).addScaledVector(DIR, f * k).addScaledVector(SIDE, s * k);
    const t = controls.target.clone().add(STEP); if (Math.abs(t.x) < 90 && Math.abs(t.z) < 70) { controls.target.copy(t); camera.position.add(STEP); dirty = true; }
  }
}

// ---------- pointer ----------
let drag = null, looking = null, press = null;
function pickAt(x, y) {
  ray.near = 0; ray.far = Infinity; ray.setFromCamera(ndc(x, y), camera);
  return ray.intersectObjects(house.solids.concat(meshesOf(items)), false)[0] || null;
}
function beginDrag(it, x, y, fresh) {
  V.copy(it.position).y += .2; V.project(camera);
  drag = { it, dx: fresh ? 0 : (V.x + 1) / 2 * innerWidth - x, dy: fresh ? 0 : (1 - V.y) / 2 * innerHeight - y, x, y, moved: !!fresh, fresh };
  controls.enabled = false;
}
canvas.addEventListener('pointerdown', e => {
  if (e.button !== 0) return; canvas.focus(); fly = null; ui.dismiss?.();
  const hit = pickAt(e.clientX, e.clientY), it = hit && !hit.object.userData.house ? itemOf(hit.object) : null;
  press = { x: e.clientX, y: e.clientY, hit, it };
  if (walking) looking = { x: e.clientX, y: e.clientY };
  else if (it) { select(it, hit.object.userData.part); beginDrag(it, e.clientX, e.clientY); }
}, { capture: true });
addEventListener('pointermove', e => {
  if (drag) {
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 4) return;
    if (!drag.moved) { drag.moved = true; ui.render(); } canvas.classList.add('busy');
    const p = dragPoint(drag.it, e.clientX + drag.dx, e.clientY + drag.dy); if (p) moveTo(drag.it, p);
  } else if (looking) {
    walking.yaw += (e.clientX - looking.x) * .0042; walking.pitch = clamp(walking.pitch + (e.clientY - looking.y) * .0035, -1.2, 1.2); looking = { x: e.clientX, y: e.clientY }; dirty = true;
  } else if (trayPress) trayMove(e);
  else if (e.target === canvas && !e.buttons && e.pointerType === 'mouse') { const h = pickAt(e.clientX, e.clientY); canvas.classList.toggle('over', !!h && !h.object.userData.house && !walking); }
});
function endPointer(e) {
  trayPress = null; canvas.classList.remove('busy');
  const still = press && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 4;
  if (drag) { const back = drag.fresh && document.elementFromPoint(e.clientX, e.clientY)?.closest('#ui'); if (back) remove(drag.it); drag = null; controls.enabled = !walking; commit(); ui.render(); dirty = true; }
  else if (still && press.hit) { anchor = press.hit.point.clone(); if (press.it) select(press.it, press.hit.object.userData.part); else select('house', press.hit.object.userData.part); }
  else if (still) select(null);
  looking = null; press = null;
}
addEventListener('pointerup', endPointer); addEventListener('pointercancel', endPointer);
canvas.addEventListener('dblclick', e => { const t = pickAt(e.clientX, e.clientY)?.object.userData.tag; if (t) setOpen([t], !open[t]); });

// ---------- adding furniture: press and drag a picture into the scene, or just click it ----------
let trayPress = null, suppressClick = false;
root.addEventListener('pointerdown', e => { const b = e.target.closest('[data-add]'); if (b && e.button === 0) trayPress = { type: b.dataset.add, x: e.clientX, y: e.clientY }; });
root.addEventListener('dragstart', e => e.preventDefault());
function trayMove(e) {
  if (Math.hypot(trayPress.x - e.clientX, trayPress.y - e.clientY) < 12 || walking) return;
  const it = add(trayPress.type); trayPress = null; suppressClick = true; setTimeout(() => { suppressClick = false; }, 400);
  ui.dismiss?.(); const p = dragPoint(it, e.clientX, e.clientY); if (p) settle(it, p); beginDrag(it, e.clientX, e.clientY, true); select(it); touch();
}
function addItem(type) {
  if (suppressClick) return; const it = add(type), room = walking ? roomAt(camera.position) : focusRoom;
  settle(it, freeSpot(it, room)); if (!walking) select(it); touch(); commit();
  const p = it.position.clone(); p.y += .2; hint(`${CATALOGUE[type].name} added ${roomAt(p) ? roomAt(p).name.toLowerCase() : 'in front of the house'}.`);
}
function remove(it) { items.filter(i => i.userData.host === it.userData.id).forEach(i => { i.userData.host = 0; const p = i.position.clone(); const g = items.indexOf(it); if (g >= 0) items.splice(g, 1); settle(i, p); }); items = items.filter(i => i !== it); dispose(it); if (selected === it) select(null); touch(); }
function duplicate(it) { const n = add(it.userData.type, look(it)); n.rotation.y = it.rotation.y; const p = it.position.clone(); p.y += .2; settle(n, freeSpot(n, roomAt(p))); select(n); touch(); commit(); }
const act = { left: it => turn(it, Math.PI / 4), right: it => turn(it, -Math.PI / 4), copy: duplicate, remove };

// One set of actions for every version: markup only has to carry the right data attribute.
root.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.add) addItem(d.add);
  else if (d.open) { const k = OPENERS[d.open]; setOpen(k, !k.every(i => open[i])); }
  else if (d.go) goTo(d.go);
  else if ('walk' in d) walking ? stopWalk() : startWalk();
  else if ('undo' in d) undo();
  else if ('reset' in d) reset();
  else if ('house' in d) { anchor = null; select('house', d.house); }
  else if ('close' in d) select(null);
  else if (d.tool && selected && selected !== 'house') { act[d.tool](selected); commit(); ui.render(); }
  else if (d.part || d.color || d.pattern || 'original' in d) colourPart(b);
});
root.addEventListener('input', e => {
  if (e.target.type === 'color') { paintPart(e.target.value); ui.tint?.(describe()); }
  if ('turn' in e.target.dataset) turn(selected, e.target.value * Math.PI / 180 - selected.rotation.y);
});
root.addEventListener('change', e => {
  if ('view' in e.target.dataset) { goTo(e.target.value); e.target.value = ''; canvas.focus(); }
  else if (e.target.type === 'color' || 'turn' in e.target.dataset) { commit(); ui.render(); }
});

// ---------- keys and buttons ----------
addEventListener('keydown', e => {
  if (e.target.matches?.('input, select')) return; const k = e.key.toLowerCase();
  if ((e.metaKey || e.ctrlKey) && k === 'z') { e.preventDefault(); return undo(); } if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) { keys.add(k); e.preventDefault(); }
  const it = selected && selected !== 'house' ? selected : null;
  if (it && (k === 'q' || k === 'e')) { turn(it, (k === 'q' ? 1 : -1) * Math.PI / 12); commit(); ui.render(); }
  if (it && (k === 'delete' || k === 'backspace')) { e.preventDefault(); remove(it); commit(); }
  if (k === 'escape') { if (ui.dismiss?.()) return; if (selected) select(null); else if (walking) stopWalk(); }
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => keys.clear());
function reset() {
  stopWalk(); select(null); items.forEach(dispose); items = []; for (const [k, p] of Object.entries(HOUSE_PARTS)) house.mats[k].color.set(p.color);
  starter(); syncOpen(); touch(); commit(); goTo('house'); hint('Back to the start. Undo brings your version back.');
}
let hintTimer; function hint(t, ms = 3200) { hintEl.textContent = t; hintEl.classList.add('on'); clearTimeout(hintTimer); hintTimer = setTimeout(() => hintEl.classList.remove('on'), ms); }

// ---------- start ----------
const thumbs = {};
function thumbnails() {
  const s = new THREE.Scene(); lights(s); const cam = new THREE.PerspectiveCamera(24, 72 / 64, 1, 200);
  renderer.setPixelRatio(1); renderer.setSize(216, 192, false); renderer.setClearColor('#000000', 0);
  for (const [type, d] of Object.entries(CATALOGUE)) {
    const it = buildItem(type); s.add(it); const { hx, hz, h } = it.userData, r = Math.hypot(hx, hz, h / 2);
    cam.position.set(.55, .5, 1).normalize().multiplyScalar(r * 5.1).add(V.set(0, h / 2, 0)); cam.lookAt(0, h / 2, 0); renderer.shadowMap.needsUpdate = true; renderer.render(s, cam);
    thumbs[type] = canvas.toDataURL();
    s.remove(it); it.traverse(o => o.geometry?.dispose());
  }
}
function resize() { renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; frameView(); dirty = true; }
// Centre the scene in the space the current version leaves free.
function frameView() { const i = ui.insets(); camera.setViewOffset(innerWidth, innerHeight, (i.right - i.left) / 2, (i.bottom - i.top) / 2, innerWidth, innerHeight); camera.updateProjectionMatrix(); }

// ---------- the four versions (temporary: drop the picker and the unused modules once one is chosen) ----------
const VERSIONS = { current: uiCurrent, bar: uiBar, sidebar: uiSidebar, bubble: uiBubble }, PICK = 'dollhouse-ui';
let ui = null;
const app = {
  catalogue: CATALOGUE, patterns: PATTERNS, views: VIEWS, rooms: ROOMS, thumbs, describe, anchorPoint,
  get selected() { return selected; }, get open() { return { panels: open.left && open.right, door: open.door, roof: open.roof }; }, get walking() { return !!walking; },
  get canUndo() { return history.length > 0; }, get dragging() { return !!drag?.moved; },
};
function useVersion(name) {
  const first = !ui; root.className = 'ui-' + name; root.replaceChildren(); document.documentElement.dataset.ui = name;
  const mod = VERSIONS[name]; ui = mod.mount(root, app); $('#picker').value = name; try { localStorage.setItem(PICK, name); } catch { }
  document.documentElement.style.setProperty('--backdrop', mod.backdrop);
  ui.render(); if (!first) { resize(); if (!walking) goTo(lastView, true); }
}
$('#picker').addEventListener('change', e => { useVersion(e.target.value); canvas.focus(); });
addEventListener('resize', resize);

// The grass moves about 30 times a second, unless the visitor prefers less motion or the computer is struggling.
let blown = 0, slow = 0, still = false;
function breeze(now, dt) {
  if (calm || still || now - blown < 30) return;
  slow = dt > .045 && document.hasFocus() ? slow + 1 : Math.max(0, slow - 1); blown = now;
  if (slow > 60) { slow = 0; meadow.thin(); if (++breeze.cuts > 1) still = true; }
  meadow.sway(now / 1000); dirty = true;
}
breeze.cuts = 0;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (animate) { animate = false; for (const k of Object.keys(open)) { const c = house.state[k], t = open[k]; if (c !== t) { const n = calm ? t : c < t ? Math.min(t, c + dt / .9) : Math.max(t, c - dt / .9); house.pose(k, n); if (n !== t) animate = true; touch(); } } }
  if (fly) { fly.t = calm ? 1 : Math.min(1, fly.t + dt / .9); const e = 1 - (1 - fly.t) ** 3; camera.position.lerpVectors(fly.p0, fly.p1, e); controls.target.lerpVectors(fly.t0, fly.t1, e); if (fly.t === 1) fly = null; dirty = true; }
  travel(dt); if (!walking) { controls.update(); if (camera.position.y < 2.5) camera.position.y = 2.5; }
  breeze(now, dt);
  if (dirty) { dirty = false; meadow.press(items); renderer.render(scene, camera); ui.place?.(); }
}

try {
  await loadTextures(); house = buildHouse(); meadow = buildMeadow(house.mats.grass, FOOT); scene.add(house.root, meadow.root); thumbnails();
  let pick = new URLSearchParams(location.search).get('ui'); try { pick ||= localStorage.getItem(PICK); } catch { }
  useVersion(VERSIONS[pick] ? pick : 'bar'); resize();
  let saved = null; try { saved = JSON.parse(localStorage.getItem(SAVE)); } catch { }
  if (saved?.items) restore(saved); else { starter(); syncOpen(); }
  for (const k of Object.keys(open)) house.pose(k, open[k]);
  goTo('house', true); commit(); touch(); requestAnimationFrame(frame); $('#loading').classList.add('done');
  window.dollhouse = { renderer, scene, camera, controls, house, get items() { return items; }, goTo, open, app, useVersion };
} catch (e) { $('#loading').textContent = 'Something went wrong while loading: ' + e.message; throw e; }
