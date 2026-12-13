import * as THREE from 'three';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';
import { boxUV } from './materials.js';

// All sizes in centimetres. Every helper places the piece by the middle of its base.
export const rbox = (w, h, d, r = .12) =>
  boxUV(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)).translate(0, h / 2, 0));

export function roundRect(w, h, r, x = 0, y = 0, Type = THREE.Shape) {
  const s = new Type(), [a, b, c, d] = Array.isArray(r) ? r : [r, r, r, r]; // bl br tr tl
  const l = x - w / 2, R = x + w / 2, t = y + h;
  s.moveTo(l + a, y); s.lineTo(R - b, y); if (b) s.absarc(R - b, y + b, b, -Math.PI / 2, 0);
  s.lineTo(R, t - c); if (c) s.absarc(R - c, t - c, c, 0, Math.PI / 2);
  s.lineTo(l + d, t); if (d) s.absarc(l + d, t - d, d, Math.PI / 2, Math.PI);
  s.lineTo(l, y + a); if (a) s.absarc(l + a, y + a, a, Math.PI, Math.PI * 1.5);
  return s;
}
export function poly(pts, Type = THREE.Shape) { const s = new Type(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); return s; }

// Extrude an upright shape, centred front to back.
export function slab(shape, t, bevel = .1) {
  const b = Math.min(bevel, t / 2.5);
  const g = new THREE.ExtrudeGeometry(shape, { depth: t - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: 14 });
  return boxUV(g.translate(0, 0, -(t - 2 * b) / 2));
}
// Extrude a floor plan upwards (shape y becomes depth, +y = back).
export function plan(shape, h, bevel = .1) {
  const b = Math.min(bevel, h / 2.5);
  const g = new THREE.ExtrudeGeometry(shape, { depth: h - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: 18 });
  return boxUV(g.rotateX(-Math.PI / 2).translate(0, b, 0));
}
export const ball = (r, squash = 1) => new THREE.SphereGeometry(r, 20, 14).scale(1, squash, 1);
export const cyl = (r1, r2, h) => boxUV(new THREE.CylinderGeometry(r1, r2, h, 32).translate(0, h / 2, 0));

// Stuffed fabric: flat box whose faces puff up in the middle and pinch at the seams.
export function cushion(w, h, d, p = 4, wobble = .06) {
  const g = new THREE.BoxGeometry(w, 1, d, 26, 1, 26), a = g.attributes.position;
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i), z = a.getZ(i), s = a.getY(i) > 0 ? 1 : -1;
    const u = Math.abs(2 * x / w), v = Math.abs(2 * z / d);
    const f = Math.pow(Math.max(0, (1 - u ** p) * (1 - v ** p)), .4);
    const n = wobble * Math.sin(x * 1.9 + z * 1.1) * Math.cos(z * 1.6 - x * .7) * f;
    a.setY(i, h / 2 + s * (.05 + (h / 2 - .05) * f) + (s > 0 ? n : 0));
    const pinch = 1 - .03 * (1 - Math.max(u, v)) * 0; a.setX(i, x * pinch);
  }
  boxUV(g, false); g.computeVertexNormals();
  return g;
}
