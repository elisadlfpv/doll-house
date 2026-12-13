import * as THREE from 'three';

// Painted motifs, drawn here in code. Each lives in a box w by h units, centred on 0,0 with y down, and uses four
// colours: a and b for the flower, c for centres and details, d for leaves. s = its usual height on the house, in cm.

const TAU = Math.PI * 2;
export const WAYS = [
  { name: 'Garden', c: ['#c9402f', '#e98fa6', '#e8b23a', '#3f7046'] },
  { name: 'Sea', c: ['#3f67ad', '#9dc0e6', '#e9c65b', '#2d5566'] },
  { name: 'Blush', c: ['#d9788f', '#f4ccd2', '#b8485f', '#86a07c'] },
  { name: 'Harvest', c: ['#d8712f', '#f0bd72', '#7c3b2a', '#7d7a34'] },
  { name: 'Evening', c: ['#6b4a8c', '#c6a5d8', '#efcf7a', '#27524d'] },
  { name: 'Milk', c: ['#fffaf0', '#f3e6d0', '#e5c98f', '#fffaf0'] },
];

// ---------- brush strokes ----------
const at = (x, f, dx, dy, r = 0, s = 1) => { x.save(); x.translate(dx, dy); x.rotate(r); x.scale(s, s); f(); x.restore(); };
const dot = (x, c, px, py, r) => { x.fillStyle = c; x.beginPath(); x.ellipse(px, py, r, r * .95, .4, 0, TAU); x.fill(); };
const round = (x, n, f, from = -Math.PI / 2) => { for (let i = 0; i < n; i++) { x.save(); x.rotate(from + i / n * TAU); f(i); x.restore(); } };
// a drop pointing along +x: narrow at 0, fullest at k of its length
const drop = (x, c, len, wid, k = .65, from = 0) => { x.fillStyle = c; x.beginPath(); x.moveTo(from, 0); x.bezierCurveTo(from + len * k * .5, -wid * .5, from + len * k, -wid * .72, from + len * .95, -wid * .22); x.quadraticCurveTo(from + len * 1.02, 0, from + len * .95, wid * .22); x.bezierCurveTo(from + len * k, wid * .72, from + len * k * .5, wid * .5, from, 0); x.fill(); };
const leaf = (x, c, len, wid, rib) => { x.fillStyle = c; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(len * .38, -wid, len, -wid * .08); x.quadraticCurveTo(len * .5, wid * .8, 0, 0); x.fill(); if (rib) { x.strokeStyle = rib; x.globalAlpha = .45; x.lineWidth = wid * .11; x.beginPath(); x.moveTo(len * .12, 0); x.quadraticCurveTo(len * .5, -wid * .08, len * .82, -wid * .05); x.stroke(); x.globalAlpha = 1; } };
const line = (x, c, w, f) => { x.strokeStyle = c; x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; x.beginPath(); f(x); x.stroke(); };
const heart = (x, c, s) => { x.fillStyle = c; x.beginPath(); x.moveTo(0, s * .9); x.bezierCurveTo(-s * 1.25, s * .05, -s * .95, -s * .95, -s * .38, -s * .8); x.quadraticCurveTo(-s * .08, -s * .72, 0, -s * .38); x.quadraticCurveTo(s * .1, -s * .74, s * .42, -s * .8); x.bezierCurveTo(s, -s * .9, s * 1.2, s * .08, 0, s * .9); x.fill(); };
const light = c => '#' + new THREE.Color(c).lerp(new THREE.Color('#fffaf0'), .45).getHexString(), dark = c => '#' + new THREE.Color(c).lerp(new THREE.Color('#1c1a24'), .3).getHexString();
// points along a curve, for hanging leaves on a stem
const along = (p, n, f) => { const B = (t, i) => (1 - t) ** 3 * p[0][i] + 3 * (1 - t) ** 2 * t * p[1][i] + 3 * (1 - t) * t * t * p[2][i] + t ** 3 * p[3][i]; for (let i = 0; i < n; i++) { const t = (i + .5) / n; f(B(t, 0), B(t, 1), Math.atan2(B(t + .01, 1) - B(t - .01, 1), B(t + .01, 0) - B(t - .01, 0)), i, t); } };
const stem = (x, c, w, p) => line(x, c, w, () => { x.moveTo(...p[0]); x.bezierCurveTo(...p[1], ...p[2], ...p[3]); });

const tulipHead = (x, [a, b, c], s = 1) => at(x, () => { at(x, () => drop(x, b, 33, 25, .5), 0, 0, -Math.PI / 2); for (const k of [-1, 1]) { x.save(); x.scale(k, 1); x.fillStyle = a; x.beginPath(); x.moveTo(0, 2); x.bezierCurveTo(-21, 1, -22, -18, -19, -36); x.quadraticCurveTo(-5, -23, 0, 2); x.fill(); x.restore(); } for (const [px, py] of [[0, -38], [-8, -42], [8, -42]]) dot(x, c, px, py, 1.9); }, 0, 0, 0, s);
const roseHead = (x, [a, b, c], s = 1) => at(x, () => { round(x, 6, () => { x.fillStyle = a; x.beginPath(); x.ellipse(22, 0, 15, 12.5, 0, 0, TAU); x.fill(); }); round(x, 6, () => { drop(x, b, 17, 8, .7, 10); }); dot(x, c, 0, 0, 9.5); round(x, 7, () => dot(x, dark(c), 5.6, 0, 1.3)); }, 0, 0, 0, s);

// ---------- the set ----------
const M = (group, name, w, h, s, draw, border) => ({ group, name, w, h, s, draw, border });
export const MOTIFS = {
  daisy: M('Flowers', 'Daisy', 100, 100, 3, (x, [a, b, c]) => { round(x, 13, i => drop(x, i % 2 ? a : b, 34, 11, .75, 11)); dot(x, c, 0, 0, 11); round(x, 8, () => dot(x, dark(c), 7, 0, 1.5)); }),
  rosette: M('Flowers', 'Rosette', 92, 92, 3, (x, k) => roseHead(x, k, 1.2)),
  starflower: M('Flowers', 'Starflower', 100, 100, 3.4, (x, [a, b, c, d]) => { round(x, 8, i => i % 2 ? drop(x, d, 34, 9, .5, 8) : drop(x, a, 43, 17, .45, 5)); round(x, 4, () => drop(x, b, 22, 6, .5, 12)); dot(x, c, 0, 0, 8); round(x, 8, () => dot(x, c, 45, 0, 1.8), -Math.PI / 2 + Math.PI / 8); }),
  tulip: M('Flowers', 'Tulip', 70, 120, 4.2, (x, k) => { const d = k[3]; stem(x, d, 3.2, [[0, -8], [2, 16], [-3, 34], [0, 56]]); for (const s of [-1, 1]) at(x, () => leaf(x, d, 42, 15, light(d)), 0, 44, s < 0 ? -2.25 : -.9); tulipHead(x, k, 1); }),
  fringe: M('Flowers', 'Fringed pink', 80, 120, 4.2, (x, [a, b, c, d]) => {
    stem(x, d, 3, [[0, -6], [-4, 18], [5, 36], [0, 56]]); at(x, () => leaf(x, d, 30, 10, light(d)), 1, 34, -.55); at(x, () => leaf(x, d, 30, 10, light(d)), -1, 22, -2.6);
    for (let i = -3; i <= 3; i++) at(x, () => { drop(x, i % 2 ? b : a, 44 - Math.abs(i) * 2.5, 18, .85); for (const q of [-.1, .1]) at(x, () => dot(x, i % 2 ? a : b, 38 - Math.abs(i) * 2.5, 0, 1.9), 0, 0, q); }, 0, -6, -Math.PI / 2 + i * .34);
    x.fillStyle = d; x.beginPath(); x.moveTo(-9, -15); x.quadraticCurveTo(-8, 1, 0, 1); x.quadraticCurveTo(8, 1, 9, -15); x.quadraticCurveTo(0, -8, -9, -15); x.fill(); dot(x, c, 0, -6, 2); }),
  bells: M('Flowers', 'Bluebells', 90, 120, 4.6, (x, [a, b, c, d]) => {
    stem(x, d, 3, [[-20, 57], [-26, 0], [-10, -60], [34, -42]]); at(x, () => leaf(x, d, 50, 12, light(d)), -20, 55, -1.05);
    for (const [px, py, s] of [[34, -42, .8], [10, -42, .95], [-11, -22, 1.05]]) at(x, () => { line(x, d, 2, () => { x.moveTo(0, 0); x.quadraticCurveTo(5, 3, 4, 9); }); x.fillStyle = a; x.beginPath(); x.moveTo(4, 7); x.bezierCurveTo(15, 9, 13, 22, 19, 31); x.lineTo(11, 27); x.lineTo(4, 33); x.lineTo(-3, 27); x.lineTo(-11, 31); x.bezierCurveTo(-5, 22, -7, 9, 4, 7); x.fill(); line(x, b, 2, () => { x.moveTo(4, 13); x.lineTo(4, 24); }); dot(x, c, 4, 35, 2.2); }, px, py, 0, s); }),
  posy: M('Flowers', 'Posy', 120, 120, 6, (x, k) => { const [a, b, c, d] = k;
    for (const s of [-1, 1]) { x.save(); x.scale(s, 1); stem(x, d, 2.6, [[0, 50], [6, 20], [22, 10], [35, -10]]); stem(x, d, 2.2, [[0, 44], [20, 44], [38, 34], [46, 18]]); at(x, () => tulipHead(x, [b, a, c], .62), 35, -10, .55); at(x, () => leaf(x, d, 24, 9, light(d)), 14, 20, -.2); at(x, () => leaf(x, d, 22, 8, light(d)), 22, 40, .7); dot(x, c, 47, 15, 4); dot(x, a, 53, 25, 3); dot(x, c, 38, 24, 2.6); line(x, d, 2.4, () => { x.moveTo(0, 50); x.bezierCurveTo(10, 62, 26, 54, 18, 48); }); x.restore(); }
    stem(x, d, 3, [[0, 52], [0, 30], [0, 10], [0, -10]]); at(x, () => roseHead(x, k, .82), 0, -20); }),
  seedhead: M('Flowers', 'Seed head', 70, 120, 3.8, (x, [a, b, c, d]) => { stem(x, d, 2.6, [[0, -14], [5, 14], [-5, 34], [1, 57]]); at(x, () => { round(x, 15, i => { line(x, i % 2 ? a : b, 1.7, () => { x.moveTo(5, 0); x.lineTo(25, 0); }); dot(x, i % 2 ? a : c, 29, 0, 2.8); }); dot(x, a, 0, 0, 6); }, 0, -24); at(x, () => leaf(x, d, 26, 8), 0, 34, -.7); at(x, () => leaf(x, d, 26, 8), -1, 44, -2.5); }),

  sprig: M('Leaves', 'Sprig', 64, 120, 4, (x, [a, , c, d]) => { const p = [[0, 57], [-9, 25], [9, -10], [0, -46]]; stem(x, d, 2.6, p); along(p, 7, (px, py, r, i) => { for (const s of [-1, 1]) at(x, () => leaf(x, d, 25 - i * 1.6, 8.5, light(d)), px, py, r + s * .95); }); at(x, () => leaf(x, d, 15, 7), 0, -44, -Math.PI / 2); }),
  berries: M('Leaves', 'Berry branch', 116, 126, 4.8, (x, [a, b, c, d]) => { const p = [[-36, 50], [-34, 4], [0, -26], [40, -38]]; stem(x, d, 2.6, p); along(p, 5, (px, py, r, i) => { at(x, () => leaf(x, d, 27, 10, light(d)), px, py, r + .9); at(x, () => { line(x, d, 1.8, () => { x.moveTo(0, 0); x.quadraticCurveTo(11, -2, 17, 3); }); dot(x, i % 2 ? b : a, 20, 4, 5.2); dot(x, light(i % 2 ? b : a), 18.4, 2.2, 1.4); }, px, py, r - 1); }); dot(x, a, 43, -39, 5.2); }),
  curl: M('Leaves', 'Curling vine', 120, 80, 3.6, (x, [a, , c, d]) => { line(x, d, 3, () => { x.moveTo(-56, 24); x.bezierCurveTo(-30, -30, 8, -34, 26, -6); x.bezierCurveTo(38, 16, 12, 30, 5, 14); x.bezierCurveTo(1, 4, 12, 0, 16, 7); }); for (const [px, py, r, l] of [[-44, 4, -1.9, 22], [-32, -10, .5, 22], [-14, -20, -1.6, 22], [4, -19, -.5, 24], [24, -8, -.15, 28]]) at(x, () => leaf(x, d, l, 8.5, light(d)), px, py, r); dot(x, a, 38, 18, 4); dot(x, c, 48, 10, 3); dot(x, a, -20, 14, 3); }),
  pair: M('Leaves', 'Leaf pair', 90, 60, 2.2, (x, [a, , , d]) => { for (const s of [-1, 1]) { x.save(); x.scale(s, 1); at(x, () => leaf(x, d, 43, 17, light(d)), 1, 18, -.62); x.restore(); } dot(x, a, 0, 15, 5); }),
  fern: M('Leaves', 'Fern', 70, 120, 4, (x, [, , , d]) => { stem(x, d, 2.4, [[0, 57], [0, 20], [4, -20], [0, -50]]); for (let i = 0; i < 12; i++) { const t = i / 11, y = 40 - t * 86, l = 30 * Math.sin((1 - t) * 2.3 + .35) + 3; for (const s of [-1, 1]) at(x, () => drop(x, d, l, 7, .6), 1.5 * Math.sin(t * 3), y, s < 0 ? -2.65 : -.5); } }),

  bird: M('Creatures', 'Bird', 120, 100, 4, (x, [a, b, c, d]) => {
    for (const [r, l, q] of [[2.62, 44, a], [2.86, 48, b], [3.1, 44, a]]) at(x, () => drop(x, q, l, 13, .8), -12, 8, r);
    x.fillStyle = a; x.beginPath(); x.moveTo(-18, 2); x.bezierCurveTo(-8, 34, 32, 32, 38, 2); x.bezierCurveTo(43, -10, 45, -32, 28, -33); x.bezierCurveTo(8, -33, 14, -8, -18, 2); x.fill();
    x.fillStyle = b; x.beginPath(); x.moveTo(8, 23); x.bezierCurveTo(24, 24, 36, 12, 36, -6); x.bezierCurveTo(26, 4, 12, 8, 8, 23); x.fill();
    at(x, () => { drop(x, d, 34, 22, .4); for (let i = 0; i < 3; i++) dot(x, c, 11 + i * 7, 0, 2); }, 17, -2, 2.75);
    x.fillStyle = c; x.beginPath(); x.moveTo(39, -25); x.lineTo(53, -19); x.lineTo(40, -16); x.fill(); dot(x, '#fffaf0', 31, -22, 4); dot(x, '#1c1a24', 32, -22, 2.1);
    for (const px of [6, 16]) line(x, c, 2, () => { x.moveTo(px, 25); x.lineTo(px + 1, 40); x.lineTo(px + 7, 42); }); line(x, d, 1.8, () => { x.moveTo(24, -33); x.quadraticCurveTo(22, -42, 15, -44); }); dot(x, c, 14, -44, 2.6); }),
  butterfly: M('Creatures', 'Butterfly', 100, 84, 2.8, (x, [a, b, c]) => { for (const s of [-1, 1]) { x.save(); x.scale(s, 1); at(x, () => { drop(x, a, 46, 34, .78); drop(x, b, 30, 15, .75, 9); dot(x, c, 35, 0, 3.4); }, 2, 0, -.62); at(x, () => { drop(x, b, 33, 25, .75); dot(x, a, 22, 0, 5); }, 2, 3, .78); line(x, '#2b2833', 1.6, () => { x.moveTo(1, -14); x.quadraticCurveTo(6, -30, 14, -32); }); dot(x, '#2b2833', 14, -32, 2); x.restore(); } x.fillStyle = '#2b2833'; x.beginPath(); x.ellipse(0, 3, 3.6, 18, 0, 0, TAU); x.fill(); }),
  hen: M('Creatures', 'Hen', 100, 100, 3.8, (x, [a, b, c, d]) => { for (const r of [-2.5, -2.2, -1.9]) at(x, () => drop(x, r === -2.2 ? d : b, 36, 15, .8), -14, 6, r); x.fillStyle = a; x.beginPath(); x.moveTo(-28, -2); x.bezierCurveTo(-30, 34, 24, 38, 28, 2); x.bezierCurveTo(30, -14, 30, -30, 20, -32); x.bezierCurveTo(6, -32, 10, -2, -28, -2); x.fill(); at(x, () => { drop(x, b, 30, 20, .4); round(x, 1, () => 0); for (let i = 0; i < 3; i++) dot(x, c, 9 + i * 6, 0, 1.9); }, 10, 8, 2.9); for (const [px, py] of [[13, -35], [20, -38], [26, -34]]) dot(x, c, px, py, 4.5); x.fillStyle = c; x.beginPath(); x.moveTo(28, -24); x.lineTo(39, -19); x.lineTo(28, -16); x.fill(); dot(x, '#1c1a24', 22, -22, 2.1); for (const px of [-5, 7]) line(x, c, 2.4, () => { x.moveTo(px, 27); x.lineTo(px, 43); x.moveTo(px - 4, 44); x.lineTo(px + 6, 44); }); }),

  dot: M('Shapes', 'Dot', 40, 40, .7, (x, [a]) => dot(x, a, 0, 0, 17)),
  ring: M('Shapes', 'Ringed dot', 60, 60, 1.4, (x, [a, b, c]) => { dot(x, a, 0, 0, 26); dot(x, b, 0, 0, 17); dot(x, c, 0, 0, 8); }),
  heart: M('Shapes', 'Heart', 80, 80, 2, (x, [a, b, c]) => { heart(x, a, 36); at(x, () => heart(x, b, 20), 0, -2); for (const [px, py] of [[0, -3], [0, 5], [-7, -8], [7, -8]]) dot(x, c, px, py, 2); }),
  petal: M('Shapes', 'Petal', 44, 100, 2.2, (x, [a, b, c]) => at(x, () => { drop(x, a, 90, 34, .7); drop(x, b, 56, 19, .7, 24); drop(x, c, 26, 8, .7, 44); }, 0, 46, -Math.PI / 2)),
  star: M('Shapes', 'Star', 90, 90, 2, (x, [a, b, c]) => { round(x, 8, i => { x.fillStyle = i % 2 ? b : a; x.beginPath(); const l = i % 2 ? 28 : 43; x.moveTo(0, -7); x.quadraticCurveTo(l * .4, -2.5, l, 0); x.quadraticCurveTo(l * .4, 2.5, 0, 7); x.fill(); }); dot(x, c, 0, 0, 6.5); }),
  sun: M('Shapes', 'Dotted sun', 110, 110, 4, (x, [a, b, c]) => { round(x, 16, i => { const n = i % 2 ? 4 : 6; for (let j = 0; j < n; j++) dot(x, j % 2 ? b : a, 20 + j * 6, 0, 3.1 - j * .34); }); dot(x, c, 0, 0, 13); dot(x, a, 0, 0, 7.5); }),
  moon: M('Shapes', 'Crescent', 60, 80, 2, (x, [a, , c]) => { x.fillStyle = a; x.beginPath(); x.arc(4, 0, 32, 1.05, -1.05, false); x.arc(20, 0, 28.5, -1.45 - .62, 1.45 + .62, true); x.fill(); for (const t of [-.75, -.25, .25, .75]) dot(x, c, 4 - Math.cos(t) * 26, Math.sin(t) * 26, 2.1); }),
  fan: M('Shapes', 'Brush fan', 110, 70, 2.4, (x, [a, b]) => { for (let i = -4; i <= 4; i++) at(x, () => drop(x, i % 2 ? b : a, 40 - Math.abs(i), 9.5, .8, 15), 0, 28, -Math.PI / 2 + i * .34); }),
  diamond: M('Shapes', 'Diamond', 70, 90, 2, (x, [a, b, c]) => { for (const [k, r] of [[a, 1], [b, .62], [c, .25]]) { x.fillStyle = k; x.beginPath(); x.moveTo(0, -42 * r); x.quadraticCurveTo(14 * r, -13 * r, 31 * r, 0); x.quadraticCurveTo(14 * r, 13 * r, 0, 42 * r); x.quadraticCurveTo(-14 * r, 13 * r, -31 * r, 0); x.quadraticCurveTo(-14 * r, -13 * r, 0, -42 * r); x.fill(); } }),

  // Borders join edge to edge, so a row of them reads as one continuous band.
  scallop: M('Borders', 'Scallops', 80, 50, 1.6, (x, [a, b, c]) => { x.fillStyle = a; x.fillRect(-41, -25, 82, 8); x.beginPath(); x.ellipse(0, -18, 40, 33, 0, 0, Math.PI); x.fill(); x.fillStyle = b; x.beginPath(); x.ellipse(0, -17, 28, 21, 0, 0, Math.PI); x.fill(); for (let i = 0; i < 7; i++) { const t = (i + .5) / 7 * Math.PI; dot(x, c, Math.cos(t) * 34, -17 + Math.sin(t) * 27, 2.3); } at(x, () => drop(x, a, 14, 8, .7), 0, -14, Math.PI / 2); }, true),
  garland: M('Borders', 'Leafy garland', 120, 50, 1.8, (x, [a, , c, d]) => { const y = t => Math.sin(t * TAU) * 11; line(x, d, 2.6, () => { for (let i = -2; i <= 62; i++) x.lineTo(-60 + i * 2, y(i / 60)); }); for (let i = 0; i < 12; i++) { const t = (i + .5) / 12, s = i % 2 ? 1 : -1, r = Math.atan2(y(t + .01) - y(t - .01), 2.4); at(x, () => leaf(x, d, 15, 6.5 * -s), -60 + t * 120, y(t), r + s * .85); } for (const t of [.25, .75]) dot(x, t < .5 ? a : c, -60 + t * 120, -y(t) * .75, 4.6); }, true),
  flowerline: M('Borders', 'Flower chain', 120, 46, 1.8, (x, [a, b, c, d]) => { line(x, d, 2.2, () => { x.moveTo(-62, 0); x.lineTo(62, 0); }); at(x, () => roseHead(x, [a, b, c], .5), -30, 0); for (const s of [0, Math.PI]) { at(x, () => leaf(x, d, 17, 8), 30 + (s ? -7 : 7), 0, s); } at(x, () => dot(x, b, 0, 0, 6.5), 30, 0); dot(x, c, 30, 0, 3); }, true),
  wave: M('Borders', 'Wave', 100, 44, 1.4, (x, [a, b, c]) => { const w = (k, l, o) => line(x, k, l, () => { for (let i = -2; i <= 52; i++) x.lineTo(-50 + i * 2, o * Math.sin(i / 50 * TAU) * 12); }); w(b, 3, -1); w(a, 6.5, 1); dot(x, c, -25, 0, 3.6); dot(x, c, 25, 0, 3.6); }, true),
  dashes: M('Borders', 'Brush marks', 90, 36, 1.1, (x, [a, b, c]) => { for (let i = 0; i < 6; i++) { const px = -37.5 + i * 15; if (i % 3 === 2) dot(x, c, px, 0, 4.2); else at(x, () => drop(x, i % 3 ? b : a, 28, 10, .55, -14), px, 0, -Math.PI / 2 + .18); } }, true),
  checks: M('Borders', 'Checks', 60, 30, 1, (x, [a, b]) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? b : a; x.fillRect(-30.5 + i * 15, -15 + j * 15, 15.7, 15); } }, true),
  teeth: M('Borders', 'Little peaks', 80, 40, 1.3, (x, [a, b, c]) => { for (const px of [-20, 20]) { x.fillStyle = a; x.beginPath(); x.moveTo(px - 20.5, 18); x.quadraticCurveTo(px - 6, 4, px, -17); x.quadraticCurveTo(px + 6, 4, px + 20.5, 18); x.fill(); at(x, () => drop(x, b, 20, 9, .4), px, 15, -Math.PI / 2); } for (const px of [-40, 0, 40]) dot(x, c, px, -9, 3.6); }, true),
};

// ---------- canvases and textures ----------
function paint(x, id, colours, size, flip) { // size: pixels per 100 units
  const m = MOTIFS[id]; x.save(); x.scale(size / 100 * (flip ? -1 : 1), size / 100); m.draw(x, colours); x.restore();
}
// A dry-brush grain over everything already painted.
let grainTile; function grain(x, w, h) {
  if (!grainTile) {
    grainTile = document.createElement('canvas'); grainTile.width = grainTile.height = 256; const g = grainTile.getContext('2d'); let s = 5; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 900; i++) { g.strokeStyle = r() < .5 ? `rgba(255,250,240,${.05 + r() * .12})` : `rgba(30,20,40,${.02 + r() * .06})`; g.lineWidth = .6 + r() * 2.2; const px = r() * 256, py = r() * 256, l = 10 + r() * 34; for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) { g.beginPath(); g.moveTo(px + ox, py + oy); g.quadraticCurveTo(px + ox + l * .5, py + oy + r() * 0 - 3, px + ox + l, py + oy - l * .35); g.stroke(); } }
  }
  x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = x.createPattern(grainTile, 'repeat'); x.fillRect(0, 0, w, h); x.restore();
}
export function motifCanvas(id, colours, px = 256) {
  const m = MOTIFS[id], k = px / Math.max(m.w, m.h), c = document.createElement('canvas'); c.width = Math.round(m.w * k); c.height = Math.round(m.h * k);
  const x = c.getContext('2d'); x.translate(c.width / 2, c.height / 2); paint(x, id, colours, k * 100); grain(x, c.width, c.height); return c;
}
// Draw one repeat of a pattern. With `drop`, every other column sits half a step lower, so the tile is two columns wide.
export function patternCanvas(p, colours, px = 384) {
  const c = document.createElement('canvas'); c.width = px * (p.drop ? 2 : 1); c.height = px; const x = c.getContext('2d');
  for (const i of p.items) for (let col = -1; col <= (p.drop ? 2 : 1); col++) for (let row = -2; row <= 2; row++) {
    x.save(); x.translate((i.x + col) * px, (i.y + row + (p.drop && col & 1 ? .5 : 0)) * px); x.rotate(i.r || 0); paint(x, i.m, i.c || colours, i.s * px, i.f); x.restore();
  }
  grain(x, c.width, c.height); return c;
}
// Canvas to texture, spreading the paint's colour into the see-through pixels so edges don't go dark from afar.
function texture(c, wrap) {
  const w = c.width, h = c.height, spread = document.createElement('canvas'); spread.width = w; spread.height = h; const s = spread.getContext('2d', { willReadFrequently: true }); s.drawImage(c, 0, 0); s.globalCompositeOperation = 'destination-over';
  for (let k = 2; k < Math.max(w, h); k *= 2) { const t = document.createElement('canvas'); t.width = Math.max(1, w / k); t.height = Math.max(1, h / k); t.getContext('2d').drawImage(spread, 0, 0, t.width, t.height); s.drawImage(t, 0, 0, w, h); }
  const a = c.getContext('2d').getImageData(0, 0, w, h).data, b = s.getImageData(0, 0, w, h).data, out = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) { const p = (y * w + i) * 4, q = ((h - 1 - y) * w + i) * 4; out[q] = b[p]; out[q + 1] = b[p + 1]; out[q + 2] = b[p + 2]; out[q + 3] = a[p + 3]; }
  const t = new THREE.DataTexture(out, w, h); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8;
  t.wrapS = t.wrapT = wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.needsUpdate = true; return t;
}
const cache = new Map();
const cached = (key, make) => { let v = cache.get(key); if (!v) { if (cache.size > 160) { const [k, old] = cache.entries().next().value; cache.delete(k); old.dispose(); } v = make(); } cache.delete(key); cache.set(key, v); return v; }; // a disposed texture is simply uploaded again if something still shows it
export const motifTexture = (id, colours) => cached(id + colours, () => texture(motifCanvas(id, colours), false));
export const patternTexture = (p, colours) => cached(JSON.stringify([p.items, p.drop, colours]), () => texture(patternCanvas(p, colours), true));

// ---------- ready-made wallpapers, written the same way as the ones people make themselves ----------
// x, y, s: position and size as a share of the tile. size: tile in cm. c: which set of colours it starts with.
const P = (name, size, way, drop, items) => ({ name, size, c: WAYS[way].c, drop, items: items.map(([m, x, y, s, r = 0, f = 0]) => ({ m, x, y, s, r, f })) });
export const PAPERS = {
  tulips: P('Little tulips', 3.2, 0, true, [['tulip', .5, .5, .6], ['dot', 0, .5, .12], ['dot', 1, .5, .12]]),
  daisies: P('Daisy field', 4, 2, true, [['daisy', .5, .5, .56], ['pair', .5, .98, .34], ['dot', .12, .25, .12], ['dot', .88, .25, .12]]),
  hedgerow: P('Hedgerow', 5, 0, true, [['berries', .4, .46, .66], ['sprig', .9, .76, .46, .5], ['rosette', .82, .2, .32]]),
  trellis: P('Trellis', 4.4, 3, false, [...[.12, .28, .72, .88].flatMap(t => [['pair', t, t, .2, .785], ['pair', t, 1 - t, .2, -.785]]), ['rosette', .5, .5, .44], ['ring', 0, 0, .36]]),
  ribbons: P('Garland stripe', 3.4, 2, false, [['garland', .25, .5, .8335, Math.PI / 2], ['flowerline', .75, .5, .8335, Math.PI / 2]]),
  aviary: P('Aviary', 6, 1, true, [['bird', .48, .32, .56], ['curl', .52, .77, .46], ['heart', .03, .08, .19], ['star', .97, .6, .22]]),
  stars: P('Night stars', 3.6, 1, true, [['star', .5, .5, .5], ['dot', .16, .16, .14], ['dot', .84, .16, .14], ['moon', 0, .62, .32]]),
  bells: P('Bluebell wood', 4.6, 1, true, [['bells', .46, .5, .7], ['fern', .93, .98, .46, .25]]),
  posies: P('Posies', 5.2, 4, true, [['posy', .5, .5, .7], ['petal', 0, .31, .22], ['petal', 0, .69, .22, Math.PI], ['ring', 0, .5, .2]]),
};
// Patterns people made. They are looked up by id just like the ready-made ones.
export const own = new Map();
export const paperBy = id => PAPERS[id] || own.get(id);
