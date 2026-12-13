import * as THREE from 'three';
import { makeMaterial } from './materials.js';
import { rbox, roundRect, poly, slab, plan, ball, cyl, cushion } from './shapes.js';

const OAK = '#dba863', BEECH = '#e6c18a', PALE = '#ecd9b8';
const BLUE = '#0f6fd6', GREEN = '#0c8f45', PINK = '#f0719f', RED = '#d3121f', WHITE = '#f1efe9';
const wood = (color = OAK, label = 'Wood') => ({ label, color, kind: 'wood' });
const paint = (label, color) => ({ label, color, kind: 'paint' });
const fabric = (label, pattern, color = '#ffffff') => ({ label, color, pattern, kind: 'fabric' });
const TAPS = { hot: paint('Hot tap', RED), cold: paint('Cold tap', BLUE) };

const bed = (headW, deckW) => add => {
  const L = 14, head = roundRect(headW, 7.6, [.2, .2, 1, 1]), foot = roundRect(headW, 3.6, [.2, .2, .6, .6]);
  add('frame', slab(head, 1.1), 0, 0, -L / 2 + .55);
  add('frame', slab(foot, 1.1), 0, 0, L / 2 - .55);
  add('frame', rbox(deckW, 1, L - 2), 0, 1.5, 0);
  add('mattress', cushion(deckW - .1, 1.5, L - 2.3, 8), 0, 2.45, 0);
  add('pillow', cushion(deckW - .5, 1.5, 3.4, 4), 0, 3.55, -L / 2 + 2.9, .16);
  add('duvet', cushion(deckW + .7, 1, 8.3, 12), 0, 3.25, 1.75);
};

// A box open at the front: two sides, top, bottom and a back.
function carcass(add, w, h, d, { t = .6, y = 0, z = 0, part = 'frame', top = true } = {}) {
  for (const s of [-1, 1]) add(part, rbox(t, h, d), s * (w - t) / 2, y, z);
  add(part, rbox(w - 2 * t + .1, t, d), 0, y, z);
  if (top) add(part, rbox(w - 2 * t + .1, t, d), 0, y + h - t, z);
  add(part, rbox(w - 2 * t + .1, h - .1, .3, .05), 0, y + .05, z - d / 2 + .15);
}
const dRing = (w, d, hole) => { // flat at the back, round at the front
  const r = w / 2, s = new THREE.Shape();
  s.moveTo(-r, d / 2); s.lineTo(-r, -d / 2 + r); s.absarc(0, -d / 2 + r, r, Math.PI, Math.PI * 2); s.lineTo(r, d / 2); s.closePath();
  const h = new THREE.Path(); h.absellipse(0, -d / 2 + r, hole[0], hole[1], 0, Math.PI * 2, true); s.holes.push(h);
  return s;
};

// photo: where it came from. guess: what is estimated. small: can stand on other furniture.
export const CATALOGUE = {
  bedWide: { name: 'Wide bed', photo: '5854, 5859, 5888', parts: { frame: wood(), mattress: fabric('Mattress', 'plain', '#f6f4ef'), pillow: fabric('Pillow', 'bluefloral'), duvet: fabric('Duvet', 'plaid') }, build: bed(9.5, 8) },
  bedSingle: { name: 'Single bed', photo: '5855, 5858, 5888', parts: { frame: wood(), mattress: fabric('Mattress', 'plain', '#f6f4ef'), pillow: fabric('Pillow', 'floral'), duvet: fabric('Duvet', 'floral') }, build: bed(8.8, 6.8) },
  sofa: { name: 'Sofa', photo: '5860, 5861, 5887', parts: { frame: wood() }, build: seat(11) },
  armchair: { name: 'Armchair', photo: '5860', parts: { frame: wood() }, build: seat(6.7) },
  cushion: { name: 'Sofa cushion', photo: '5861', small: true, parts: { fabric: fabric('Fabric', 'check') }, build: add => add('fabric', cushion(8.9, 1.3, 4, 5)) },
  table: { name: 'Table', photo: '5874, 5875', guess: 'size', parts: { top: paint('Top', '#3426c4'), legs: wood(OAK, 'Legs') }, build(add) {
    add('top', plan(roundRect(10, 6.5, .6, 0, -3.25), .8, .12), 0, 3.6);
    for (const s of [-1, 1]) add('legs', rbox(1.3, 3.7, 4.4), s * 3.4, 0);
    add('legs', rbox(6, .8, 4), 0, 2.85);
  } },
  stool: { name: 'Stool', photo: '5879, 5880', parts: { top: paint('Top', '#0fa04e'), legs: wood('#c99668', 'Legs') }, build(add) {
    add('top', plan(roundRect(4.8, 4.8, .5, 0, -2.4), .9, .15), 0, 2.5);
    add('legs', slab(poly([[-1.7, 0], [-.65, 0], [-.65, 1.1], [.65, 1.1], [.65, 0], [1.7, 0], [1.7, 2.6], [-1.7, 2.6]]), 3.2), 0, 0);
  } },
  dresser: { name: 'Dresser', photo: '5864, 5886', parts: { frame: wood(), doors: paint('Doors', BLUE), knobs: wood('#d9ac7a', 'Knobs') }, build(add) {
    const w = 9.6, t = .6, side = poly([[-1.9, 0], [1.9, 0], [1.9, 7.2], [1.35, 8], [1.35, 15.4], [-1.9, 15.4]]);
    for (const s of [-1, 1]) add('frame', slab(side, t).rotateY(-Math.PI / 2), s * (w - t) / 2, 0, 0);
    add('frame', rbox(11.4, .7, 3.9, .25), 0, 15.3, .1);
    add('frame', rbox(w - 1, 15, .3, .05), 0, .2, -1.7);
    add('frame', rbox(w - 1.1, .6, 3.8), 0, 0, 0);
    add('frame', rbox(w - 1.1, .6, 3.8), 0, 5.9, 0);
    for (const y of [9, 12.1]) add('frame', rbox(w - 1.1, .5, 3), 0, y, -.2);
    for (const s of [-1, 1]) { add('doors', rbox(4.1, 5.1, .5, .06), s * 2.08, .7, 1.5); add('knobs', ball(.48), s * .62, 3.3, 2.05); }
  } },
  bedside: { name: 'Bedside table', photo: '5865', parts: { frame: wood(BEECH), drawer: paint('Drawer', BLUE), knob: wood('#d9ac7a', 'Knob') }, build(add) {
    add('frame', rbox(8.2, .7, 4.4, .25), 0, 5.5);
    for (const s of [-1, 1]) add('frame', rbox(.8, 5.6, 4), s * 3.4, 0);
    add('frame', rbox(6.2, .6, 3.8), 0, 2.1);
    add('frame', rbox(6.2, 3.4, .3, .05), 0, 2.2, -1.8);
    add('drawer', rbox(5.8, 2.5, .5, .06), 0, 2.85, 1.6); add('knob', ball(.65), 0, 4.1, 2.2);
  } },
  pinkCabinet: { name: 'Stepped cabinet', photo: '5866, 5886', parts: { frame: wood(PALE), doors: paint('Doors and rails', PINK), knobs: wood('#e0bf92', 'Knobs') }, build(add) {
    const up = (x, h) => add('frame', rbox(.8, h, 3.8, .35), x, 0);
    up(-5, 12); up(0, 12); up(5, 9.8);
    const bar = (part, x, y) => add(part, rbox(4.3, .6, 3.2, .28), x, y, .1);
    bar('doors', -2.5, 10.8); bar('frame', -2.5, 8.9); bar('frame', -2.5, 6.9); bar('frame', -2.5, 4.8); bar('frame', -2.5, .5);
    bar('doors', 2.5, 8.4); bar('frame', 2.5, 6.8); bar('frame', 2.5, .5);
    add('frame', rbox(4.3, 11, .3, .05), -2.5, .5, -1.6); add('frame', rbox(4.3, 8.4, .3, .05), 2.5, .5, -1.6);
    add('doors', rbox(4.1, 3.5, .5, .06), -2.5, 1.2, 1.3); add('knobs', ball(.42), -3.7, 2.9, 1.85);
    add('doors', rbox(4.1, 5.5, .5, .06), 2.5, 1.2, 1.3); add('knobs', ball(.42), 1.2, 4.1, 1.85);
  } },
  shelf: { name: 'Cubby shelf', photo: '5886 (background)', guess: 'size and back', parts: { frame: wood(BEECH) }, build(add) {
    carcass(add, 8, 9, 4); add('frame', rbox(.5, 8, 3.8), 0, .5);
    for (const y of [3.1, 5.8]) add('frame', rbox(7, .5, 3.8), 0, y);
  } },
  tvCabinet: { name: 'TV cabinet', photo: '5868', parts: { frame: wood(), door: paint('Door', GREEN), knob: wood('#e0bf92', 'Knob') }, build(add) {
    carcass(add, 6.3, 5.6, 4.4); add('door', rbox(5, 4.3, .5, .06), 0, .65, 1.85); add('knob', ball(.5), 0, 1.4, 2.4);
    carcass(add, 6.3, 4.8, 3.5, { y: 5.2, z: -.45 });
  } },
  tv: { name: 'Little TV', photo: '5868, 5886', small: true, parts: { frame: wood(BEECH), screen: paint('Screen', '#1b6fc0'), dials: paint('Dials', '#1d1d22') }, build(add) {
    add('frame', rbox(3.6, 3.5, 2.5, .15), 0, 0); add('screen', rbox(2.5, 2.7, .2, .05), .25, .45, 1.22);
    for (const y of [.5, .95]) add('dials', ball(.16), -1.35, y, 1.25);
  } },
  lamp: { name: 'Lamp', photo: '5872', small: true, guess: 'size', parts: { shade: paint('Shade', '#d9dd0a'), base: wood('#dcb98c', 'Base') }, build(add) {
    add('base', ball(1.1, .92), 0, 1);
    add('shade', new THREE.LatheGeometry([[0, 0], [1.6, 0], [1.85, .12], [1.9, .4], [1.25, 2.75], [1.12, 2.9], [0, 2.9]].map(p => new THREE.Vector2(...p)), 40), 0, 1.85);
  } },
  sinkUnit: { name: 'Kitchen sink', photo: '5869, 5878', parts: { frame: wood(), doors: paint('Doors', GREEN), knobs: wood('#e0bf92', 'Knobs'), ...TAPS }, build(add) {
    carcass(add, 11.2, 6.6, 5, { top: false });
    const top = roundRect(11.2, 5.2, .15, 0, -2.6); const h = new THREE.Path(); h.absellipse(0, 0, 2.4, 1.5, 0, Math.PI * 2, true); top.holes.push(h);
    add('frame', plan(top, .8), 0, 6.2); add('frame', rbox(6, .4, 4), 0, 4.7);
    for (const s of [-1, 1]) { add('doors', rbox(4.9, 5.3, .5, .06), s * 2.5, .75, 2.1); add('knobs', ball(.5), s * .75, 3.6, 2.65); }
    add('cold', ball(.48), -1.9, 7.35, -1.9); add('hot', ball(.48), 1.9, 7.35, -1.9);
  } },
  cooker: { name: 'Cooker and hood', photo: '5877, 5878', parts: { frame: wood(), door: paint('Oven door', RED), knob: wood('#e0bf92', 'Knob') }, build(add) {
    carcass(add, 6.4, 7, 5, { t: .7 }); add('door', rbox(5, 5.4, .5, .06), 0, .8, 2.1); add('knob', ball(.55), 1.7, 4, 2.7);
    add('frame', rbox(5.4, 7, .7), 0, 6.6, -2.1);
    add('frame', slab(poly([[-2.5, 0], [2.3, 0], [2.3, 1], [.3, 3.2], [-2.5, 3.2]]), 6.4).rotateY(-Math.PI / 2), 0, 12.6);
  } },
  fridge: { name: 'Fridge freezer', photo: '5870, 5878', parts: { frame: wood(PALE, 'Top and base'), doors: paint('Doors', PINK), handles: wood('#d9b27c', 'Handles') }, build(add) {
    add('frame', rbox(4.7, .8, 4.6), 0, 0); add('frame', rbox(4.7, .8, 4.6), 0, 10.2);
    add('doors', rbox(4.5, 5.4, 4.3, .1), 0, .75); add('doors', rbox(4.5, 4, 4.3, .1), 0, 6.25);
    add('frame', rbox(4.2, 9, 3.9, .05), 0, 1);
    add('handles', rbox(.5, 1.1, .6, .08), -1.45, 3.4, 2.3); add('handles', rbox(.5, 1.1, .6, .08), -1.45, 7.6, 2.3);
  } },
  whiteUnit: { name: 'White kitchen unit', photo: '5876', guess: 'use', parts: { frame: wood(OAK, 'Top and base'), door: paint('Door', WHITE), knob: wood('#c48f5c', 'Knob') }, build(add) {
    add('frame', rbox(5.8, .8, 5), 0, 0); add('frame', rbox(5.8, .8, 5), 0, 6.2); add('door', rbox(5.6, 5.5, 4.8, .1), 0, .75); add('knob', ball(.55), 1.9, 3.4, 2.75);
  } },
  bathtub: { name: 'Bathtub', photo: '5867, 5886', parts: { tub: wood(BEECH), ...TAPS }, build(add) {
    const s = roundRect(11.6, 6, .8, 0, -3); s.holes.push(roundRect(9.6, 3.9, 1.94, .4, -1.95, THREE.Path));
    add('tub', plan(s, 3.4, .12)); add('tub', rbox(10.6, .6, 5), 0, .05);
    add('cold', ball(.55), -5, 3.8, -2.2); add('hot', ball(.55), -5, 3.8, 2.2);
  } },
  basin: { name: 'Washbasin', photo: '5871', parts: { bowl: paint('Bowl', WHITE), stand: wood('#cf9257', 'Stand'), ...TAPS }, build(add) {
    add('stand', cyl(1.2, 1.2, 4.8), 0, 0, .2); add('stand', rbox(3.6, 4.8, 1), 0, 0, -1.4);
    add('bowl', plan(dRing(4.7, 4.2, [1.5, 1.35]), 2.7, .12), 0, 4.7); add('bowl', cyl(1.9, 1.9, .5), 0, 5.2, .3);
    add('hot', ball(.45), -1.3, 7.75, -1.5); add('cold', ball(.45), 1.3, 7.75, -1.5);
  } },
  toilet: { name: 'Toilet', photo: '5873', guess: 'size', parts: { frame: wood(BEECH) }, build(add) {
    add('frame', cyl(1.3, 1.3, 1.9), 0, 0, .2); add('frame', plan(dRing(4.8, 4.8, [1.35, 1.35]), 1.7, .12), 0, 1.7);
    add('frame', cyl(1.8, 1.8, .4), 0, 1.9, .1); add('frame', rbox(4.6, 5.4, 1), 0, 1.75, -2.3);
  } },
};

function seat(w) {
  return add => {
    const arm = roundRect(4.9, 4.3, [.15, .15, .8, .3], 0, 0);
    for (const s of [-1, 1]) add('frame', slab(arm, .9).rotateY(-Math.PI / 2), s * (w - .9) / 2, 0, 0);
    add('frame', rbox(w - 1.7, .9, 4.6), 0, .9, 0);
    add('frame', slab(roundRect(w - 1.2, 5.6, [.1, .1, .9, .9]), .7), 0, .9, -2, -.1);
  };
}

export function buildItem(type, look = {}) {
  const def = CATALOGUE[type], group = new THREE.Group(), mats = {};
  for (const [k, p] of Object.entries(def.parts)) mats[k] = makeMaterial({ ...p, ...look[k] });
  def.build((part, geo, x = 0, y = 0, z = 0, rx = 0) => {
    const m = new THREE.Mesh(geo, mats[part]);
    m.position.set(x, y, z); m.rotation.x = rx; m.castShadow = m.receiveShadow = true; m.userData.part = part;
    group.add(m); return m;
  });
  const box = new THREE.Box3().setFromObject(group);
  group.userData = { type, mats, small: !!def.small, hx: Math.max(box.max.x, -box.min.x), hz: Math.max(box.max.z, -box.min.z), h: box.max.y };
  return group;
}
