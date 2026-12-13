import * as THREE from 'three';

// The meadow around the dollhouse: short grass close by, longer grass further out, a trodden path with ferns,
// dark trees on both sides of a valley, and a rocky mountain at the end of it. 1 unit = 1 cm near the house;
// the landscape beyond is squeezed in so that it still sits behind a 56 cm house.

// same random numbers every time, so the meadow always looks the same
let seed = 7; const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const between = (a, b) => a + (b - a) * rnd();
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, z) {
  const i = Math.floor(x), j = Math.floor(z), u = smooth(0, 1, x - i), v = smooth(0, 1, z - j);
  return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v);
}
const fbm = (x, z, n = 4) => { let s = 0, a = .5; for (let i = 0; i < n; i++) { s += a * noise(x, z); x = x * 2.03 + 17; z = z * 2.03 + 9; a *= .5; } return s; };

// ---------- the lie of the land ----------
const pathX = z => 70 + 15 * Math.log(1 + Math.exp((20 - z) / 30)) + 9 * Math.sin(z / 60) + smooth(-450, -1100, z) * -260; // leads away from the right of the house
const PATH = 10;
const groundY = (x, z) => { const r = Math.hypot(x, z); return smooth(130, 420, r) * (fbm(x / 170, z / 170, 2) - .38) * 26; };
// 0 on the mown patch around the house, 1 in the long grass
const wild = (x, z) => smooth(.85, 2.2, Math.hypot(x / 60, (z - 12) / 46) + .7 * (fbm(x / 34 + 8, z / 34, 2) - .4));
function hillY(x, z) {
  const side = Math.abs(x + 120 * Math.sin(z / 1500)), n = fbm(x / 900 + 5, z / 900, 5);
  let y = smooth(560, 2500, side) * (700 + 1100 * n) * (x < 0 ? .95 : 1.1) * (1 - .45 * smooth(-1800, -4800, z));
  y = Math.max(y, smooth(1500, 4200, z) * 900 * n); // low hills behind the viewer
  const ridge = 1 - Math.abs((z + 5600 + .25 * x) / 1500), along = Math.exp(-(((x + 900) / 1900) ** 2)); // the rocky mountain
  if (ridge > 0) y = Math.max(y, ridge ** 1.1 * along * (760 + 900 * fbm(x / 520, z / 520, 6)));
  return y;
}

// ---------- shared by everything that sways ----------
const uniforms = { uTime: { value: 0 }, uPress: { value: null } };
const WIND = `uniform float uTime;
  vec2 wind(vec2 p, float k) { float a = sin(dot(p, vec2(.045, .031)) - uTime * 1.5), b = sin(dot(p, vec2(-.11, .16)) - uTime * 2.7 + k * 6.3);
    return vec2(.8, .35) * (.16 + .2 * a + .09 * b); }`;
let patches = 0;
const patch = (mat, vertexHead, vertex, fragmentHead = '', fragment = '', upright = false) => {
  const key = 'meadow' + patches++; mat.customProgramCacheKey = () => key;
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + vertexHead);
    if (vertex) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', vertex);
    if (upright) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0., 1., 0.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + fragmentHead).replace('#include <color_fragment>', '#include <color_fragment>\n' + fragment)
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); // both sides of a leaf are lit alike
  };
  return mat;
};
const geometry = (pos, col, nor, idx) => {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor || pos.map((_, i) => +(i % 3 === 1)), 3)); if (idx) g.setIndex(idx); return g;
};
const instances = (geo, mat, list) => {
  const m = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D(), c = new THREE.Color();
  list.forEach(({ x, y, z, s, sy = s, r = rnd() * 6.3, tint = 1 }, i) => { o.position.set(x, y, z); o.rotation.set(0, r, 0); o.scale.set(s, sy, s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, Array.isArray(tint) ? c.setRGB(...tint) : c.setScalar(tint)); });
  m.frustumCulled = false; return m;
};

// ---------- grass ----------
function tuft() { // 7 tapering blades, 1 high; x and z are offsets in tuft widths
  const pos = [], side = [], idx = [];
  for (let b = 0; b < 7; b++) {
    const a = b / 7 * 6.28 + rnd(), d = between(.1, .62), cx = Math.cos(a) * d, cz = Math.sin(a) * d, h = between(.55, 1), lean = between(.1, .42), w = between(.05, .085), n = pos.length / 3;
    const px = -Math.sin(a) * w, pz = Math.cos(a) * w;
    for (const [t, k] of [[0, 1], [.55, .8]]) for (const s of [-1, 1]) { const l = lean * t * t; pos.push(cx + Math.cos(a) * l + px * k * s, t * h, cz + Math.sin(a) * l + pz * k * s); side.push(b / 7); }
    pos.push(cx + Math.cos(a) * lean, h, cz + Math.sin(a) * lean); side.push(b / 7);
    idx.push(n, n + 1, n + 2, n + 1, n + 3, n + 2, n + 2, n + 3, n + 4);
  }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => +(i % 3 === 1)), 3)); g.setAttribute('aBlade', new THREE.Float32BufferAttribute(side, 1)); g.setIndex(idx); return g;
}
function grass(tint, count) {
  const at = new Float32Array(count * 4), size = new Float32Array(count * 4); let n = 0;
  while (n < count) {
    // half close to the house, the rest thinning out towards the trees
    const u = rnd(), a = rnd() * 6.2832, r = u < .4 ? Math.sqrt(rnd()) * 72 : 60 + 640 * rnd() ** 2.1;
    const x = Math.cos(a) * r * (u < .4 ? 1.15 : 1), z = Math.sin(a) * r + (u < .4 ? 12 : 0);
    const w = wild(x, z), p = 1 - smooth(PATH * .45, PATH * 1.25, Math.abs(x - pathX(z))), far = smooth(90, 600, r);
    if (p > .5 && rnd() < p * .6) continue;
    const patchy = fbm(x / 38 + 3, z / 38, 3);
    const h = mix(mix(1.1, 9 + 6 * patchy, w), 1, p) * between(.75, 1.2) * (1 + far * .5);
    at.set([x, groundY(x, z) - .05, z, rnd() * 6.2832], n * 4);
    size.set([mix(1.9, 3.1, w) * (1 + far * 4.5), h, rnd(), Math.min(1, Math.max(0, (patchy - .28) * 1.9) * (.3 + .7 * w) + p * .7)], n * 4); n++;
  }
  const g = tuft(); g.setAttribute('iAt', new THREE.InstancedBufferAttribute(at, 4)); g.setAttribute('iSize', new THREE.InstancedBufferAttribute(size, 4)); g.instanceCount = count;
  const mat = patch(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), `attribute vec4 iAt, iSize; attribute float aBlade; uniform sampler2D uPress; varying float vT; varying vec2 vKind; ${WIND}`,
    `vec2 q = iAt.xz / 256. + .5; float room = all(lessThan(abs(q - .5), vec2(.5))) ? texture2D(uPress, vec2(q.x, 1. - q.y)).r : 1.;
     float c = cos(iAt.w), s = sin(iAt.w), H = iSize.y * room; vec2 o = mat2(c, s, -s, c) * position.xz * iSize.x;
     o += wind(iAt.xz, iSize.z) * position.y * position.y * H * .75; vT = position.y; vKind = vec2(fract(iSize.z + aBlade), iSize.w);
     vec3 transformed = room < .04 ? vec3(0., -50., 0.) : vec3(iAt.x + o.x, iAt.y + position.y * H, iAt.z + o.y);`,
    'varying float vT; varying vec2 vKind;',
    `float dry = smoothstep(.25, .95, vKind.x * .6 + vKind.y * .75) * .85; vec3 straw = mix(diffuseColor.rgb * 1.5, vec3(.6, .5, .24), .78);
     diffuseColor.rgb = mix(diffuseColor.rgb * mix(vec3(.78, .95, .7), vec3(1.3, 1.03, 1.05), vKind.x), straw, dry * (.35 + .65 * vT)) * mix(.48, 1.2, vT);`, true);
  mat.color = tint; // the very same colour object as the ground, so recolouring the grass changes both
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.receiveShadow = true; return m;
}

// straw-coloured seed heads and small yellow flowers standing above the long grass
function stalks() {
  const geo = (head, top) => {
    const pos = [], col = [], add = (pts, c) => { for (const p of pts) { pos.push(...p); col.push(...c); } };
    for (const [x, z] of [[.014, 0], [0, .014]]) add([[-x, 0, -z], [x, 0, z], [0, 1, 0]], [.34, .36, .1]);
    if (head === 'seed') for (let i = 0; i < 20; i++) { const y = .72 + i * .0135, a = i * 2.4, r = .024 * (1 - i / 28); add([[0, y - .006, 0], [Math.cos(a) * r, y + .032, Math.sin(a) * r], [0, y + .03, 0]], top); }
    else for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, b = a + .5, q = .05; add([[0, 1, 0], [Math.cos(a) * q, 1.02, Math.sin(a) * q], [Math.cos(b) * q, 1.02, Math.sin(b) * q]], top); }
    return geometry(pos, col);
  };
  const mat = patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), WIND, `vec3 transformed = position; transformed.xz += wind(instanceMatrix[3].xz, .5) * position.y * position.y * .45;`, '', '', true);
  const spots = (n, far, hi, lo, tint) => { const out = []; while (out.length < n) { const a = rnd() * 6.283, r = 50 + far * rnd() ** 1.5, x = Math.cos(a) * r, z = Math.sin(a) * r; if (wild(x, z) < .75 || (z > 40 && Math.abs(x) < 78) || Math.abs(x - pathX(z)) < PATH + 1) continue; const s = between(lo, hi) * (1 + r / 900); out.push({ x, y: groundY(x, z), z, s: s * .8, sy: s, tint: tint() }); } return out; };
  return [instances(geo('seed', [.6, .47, .24]), mat, spots(2600, 330, 23, 15, () => between(.65, 1.1))), instances(geo('flower', [.95, .62, .02]), mat, spots(420, 300, 18, 12, () => between(.9, 1.1)))];
}

// bright ferns along the right of the path
function ferns() {
  const pos = [], col = [], nor = [];
  for (let f = 0; f < 9; f++) {
    const a = f / 9 * 6.283 + rnd() * .5, ca = Math.cos(a), sa = Math.sin(a), L = between(.8, 1.1), n = 13;
    const rib = t => [t * L, Math.sin(t * 2.3) * .62 * L]; // out, up
    for (let i = 1; i < n; i++) for (const s of [-1, 1]) {
      const t = i / n, [o, y] = rib(t), [o2, y2] = rib(t + .075), w = .3 * L * Math.sin(Math.min(1, t * 1.25 + .12) * Math.PI) ** .7, [o3, y3] = rib(t + .1);
      for (const [u, v, h] of [[o, 0, y], [o2, 0, y2], [o3, s * w, y3 - w * .25]]) { pos.push(ca * u - sa * v, h, sa * u + ca * v); const k = .55 + .6 * t; col.push(.2 * k + .05, .44 * k, .035); nor.push(0, 1, 0); }
    }
  }
  const mat = patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), WIND, `vec3 transformed = position; transformed.xz += wind(instanceMatrix[3].xz, .3) * position.y * .16;`);
  const list = []; while (list.length < 260) { const z = between(-420, 190), off = PATH + 9 + 130 * rnd() ** 1.6, x = pathX(z) + off; if (x < 101) continue; const s = between(10, 19) * (1 + Math.max(0, -z) / 500); list.push({ x, y: groundY(x, z), z, s, tint: between(.75, 1.15) }); }
  return instances(geometry(pos, col, nor), mat, list);
}

// ---------- trees: a trunk with limbs, and thousands of small leaves on layered pads ----------
function tree(leaves, kind) {
  const pos = [], col = [], nor = [], c = new THREE.Color(), v = new THREE.Vector3(), n = new THREE.Vector3(), t1 = new THREE.Vector3(), t2 = new THREE.Vector3();
  const limb = (a, b, ra, rb) => { for (let i = 0; i < 5; i++) { const p = i / 5 * 6.283, q = (i + 1) / 5 * 6.283, P = (o, r, w) => [o[0] + Math.cos(w) * r, o[1], o[2] + Math.sin(w) * r]; for (const [k, w] of [[P(a, ra, p), p], [P(b, rb, p), p], [P(a, ra, q), q], [P(a, ra, q), q], [P(b, rb, p), p], [P(b, rb, q), q]]) { pos.push(...k); nor.push(Math.cos(w), .2, Math.sin(w)); col.push(.09, .07, .05); } } };
  const pads = [], bush = kind === 'bush';
  if (!bush) limb([0, -.03, 0], [.02, .8, 0], .022, .008);
  const N = bush ? 9 : 34;
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1), y = bush ? between(.2, .62) : mix(.08, .95, t), a = i * 2.4 + rnd() * .8, reach = bush ? between(.05, .34) : (.36 * Math.sin(Math.min(1, (1 - t) * 1.05 + .12) * Math.PI * .62)) * between(.5, 1.15);
    const p = [Math.cos(a) * reach, y, Math.sin(a) * reach], r = bush ? between(.17, .27) : between(.1, .17) * (1.15 - .45 * t);
    if (!bush) limb([.01, y - .1, 0], [p[0] * .85, y - .01, p[2] * .85], .007, .002);
    pads.push({ p, r, s: between(.8, 1.2) });
  }
  const total = pads.reduce((s, p) => s + p.r ** 2, 0);
  for (const { p, r, s } of pads) for (let i = leaves * r * r / total; i > 0; i--) {
    n.set(between(-1, 1), between(-.75, 1), between(-1, 1)).normalize(); const d = between(.72, 1.06);
    v.set(p[0] + n.x * r * d, p[1] + n.y * r * (bush ? .75 : .46) * d, p[2] + n.z * r * d);
    const size = between(.009, .019) * (bush ? 1.5 : 1); t1.set(rnd() - .5, rnd() - .5, rnd() - .5).normalize().multiplyScalar(size); t2.set(rnd() - .5, rnd() - .5, rnd() - .5).normalize().multiplyScalar(size);
    const light = (.42 + .58 * smooth(-.6, .9, n.y)) * mix(.62, 1.12, v.y) * s * between(.75, 1.25);
    if (bush) c.setRGB(.15 * light, .19 * light, .06 * light); else c.setRGB(.105 * light, .2 * light, .035 * light);
    n.y += .35; n.normalize();
    for (const q of [[0, 0], [1, 0], [0, 1]]) { pos.push(v.x + t1.x * q[0] + t2.x * q[1], v.y + t1.y * q[0] + t2.y * q[1], v.z + t1.z * q[0] + t2.z * q[1]); nor.push(n.x, n.y, n.z); col.push(c.r, c.g, c.b); }
  }
  return geometry(pos, col, nor);
}
function forest(detail) {
  const mat = patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), WIND, `vec3 transformed = position; transformed.xz += wind(instanceMatrix[3].xz * .06, position.x) * position.y * position.y * .018;`);
  const kinds = [tree(7000 * detail, 'tree'), tree(6000 * detail, 'tree'), tree(2200 * detail, 'bush')], lists = [[], [], []];
  const put = (k, x, z, s, tint) => lists[k].push({ x, y: groundY(x, z) - s * .02, z, s, sy: s * between(.9, 1.15), tint });
  for (const [side, edge] of [[-1, 400], [1, 450]]) for (let i = 0; i < 30; i++) { // the two dark walls of the valley
    const z = mix(260, -1250, (i + rnd()) / 30), x = side * (edge + 50 * Math.sin(z / 160) + 260 * rnd() ** 1.4 + Math.max(0, -z - 200) * .16); const k = between(.75, 1.15);
    put(i % 2, x, z, between(330, 520), side > 0 ? [k * 1.45, k * 1.3, k] : [k * .9, k * .9, k]);
  }
  for (let i = 0; i < 60; i++) { const x = mix(-760, 760, (i + rnd()) / 60), k = between(.8, 1.25); put(i % 2, x, -1250 - 260 * rnd(), between(85, 165), [k * 1.1, k, k * 1.1]); } // tree line across the valley
  for (let i = 0; i < 46; i++) { const a = mix(.1, Math.PI - .1, (i + rnd()) / 46), r = between(760, 1000), k = between(.8, 1.2); put(i % 2, Math.cos(a) * r, Math.sin(a) * r, between(200, 400), [k * 1.15, k, k]); } // and behind the viewer
  for (let i = 0; i < 46; i++) { const x = between(-360, 420), z = between(-1180, -640), k = between(.85, 1.35); put(2, x, z, between(50, 130), [k * 1.1, k, k]); } // scrub
  for (let i = 0; i < 24; i++) { const s = rnd() < .5 ? -1 : 1, k = between(.9, 1.4); put(2, s * between(350, 430), between(-900, 250), between(60, 120), [k, k * 1.1, k]); }
  return kinds.map((g, i) => instances(g, mat, lists[i]));
}

// ---------- ground and mountains ----------
function ground(mat) {
  const g = new THREE.PlaneGeometry(2600, 2600, 260, 260).rotateX(-Math.PI / 2), p = g.attributes.position, col = [];
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), z = p.getZ(i); x = Math.sign(x) * (Math.abs(x) / 1300) ** 2.2 * 1300; z = Math.sign(z) * (Math.abs(z) / 1300) ** 2.2 * 1300; // finer towards the house
    p.setXYZ(i, x, groundY(x, z), z);
    const path = 1 - smooth(PATH * .5, PATH * 1.2, Math.abs(x - pathX(z))), dry = smooth(.3, .7, fbm(x / 60, z / 60, 3)), shade = 1 - .72 * smooth(330, 470, Math.abs(x)), far = smooth(120, 600, Math.hypot(x, z));
    const b = mix(.62, 1.05, far) * shade;
    col.push(mix((1 + dry * .5) * b, 1.35, path), mix((1 + dry * .12) * b, .78, path), mix((1 + dry * 1.2) * b, 2.2, path));
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  mat.vertexColors = true; mat.roughness = 1;
  patch(mat, 'varying vec2 vGround;', '#include <begin_vertex>\nvGround = position.xz;', `varying vec2 vGround; float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + 1.), f.x), f.y); }`,
    `float fine = exp(-length(fwidth(vGround)) * 1.5); diffuseColor.rgb *= 1. + fine * (vn(vGround * vec2(3.1, 2.3)) * .7 + vn(vGround * 6.7) * .5 - .6);`);
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m;
}
function hills() {
  const g = new THREE.PlaneGeometry(13000, 14000, 230, 230).rotateX(-Math.PI / 2), p = g.attributes.position, col = [];
  for (let i = 0; i < p.count; i++) p.setY(i, hillY(p.getX(i), p.getZ(i)) - 14);
  g.computeVertexNormals(); const n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = .75 + .5 * noise(x / 240, z / 240), rock = smooth(-3700, -4600, z) * smooth(560, 900, y + 320 * (fbm(x / 260, z / 260, 4) - .5) + 160 * (1 - n.getY(i)));
    const haze = smooth(1500, 7500, Math.hypot(x, z)) * .5, mixin = [.2, .33, .5];
    const green = [.075 * k, .135 * k, .035 * k], grey = [.36 * k, .34 * k, .33 * k]; for (let j = 0; j < 3; j++) col.push(mix(mix(green[j], grey[j], rock), mixin[j], haze));
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const mat = patch(new THREE.MeshLambertMaterial({ vertexColors: true }), 'varying vec3 vHill;', '#include <begin_vertex>\nvHill = position;', `varying vec3 vHill; float h31(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float vh(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h31(i), h31(i + vec2(1, 0)), f.x), mix(h31(i + vec2(0, 1)), h31(i + 1.), f.x), f.y); }`,
    `vec2 hp = vHill.xz + vHill.y * vec2(.6, .8); diffuseColor.rgb *= .55 + .55 * vh(hp / 26.) + .4 * vh(hp / 11.);`); // reads as tree tops
  return new THREE.Mesh(g, mat);
}

function sky() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(11000, 48, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 vDir;
      float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
      float f(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * n(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.7; a *= .5; } return s; }
      void main() {
        vec3 d = normalize(vDir); float y = max(0., d.y);
        vec3 c = mix(vec3(.5, .7, .92), vec3(.17, .4, .84), smoothstep(0., .3, y)); c = mix(c, vec3(.055, .2, .62), smoothstep(.22, .85, y));
        vec2 p = d.xz / (y + .22); p = mat2(.94, .34, -.34, .94) * p; p += .5 * vec2(f(p * 1.3), f(p * 1.3 + 9.));
        float w = smoothstep(.5, .86, f(p * vec2(1.1, 6.))) * smoothstep(.36, .66, f(p * .9 + 4.)); // long thin streaks
        c = mix(c, vec3(.93, .96, 1.), w * .75 * smoothstep(0., .1, d.y));
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }` }));
  m.renderOrder = -1; m.frustumCulled = false; return m;
}

// ---------- where the grass is pressed flat: under the house and under anything standing outside ----------
function pressMap(foot) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; uniforms.uPress.value = t;
  let last = null;
  return items => {
    const out = items.filter(i => i.position.y < .5 && (Math.abs(i.position.x) > foot.x || Math.abs(i.position.z) > foot.z));
    const key = out.map(i => [i.position.x.toFixed(1), i.position.z.toFixed(1), i.rotation.y.toFixed(2), i.userData.hx].join()).join(';'); if (key === last) return; last = key;
    x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#fff'; x.fillRect(0, 0, 512, 512);
    const rect = (px, pz, r, hx, hz, grow, fill) => { x.setTransform(2, 0, 0, 2, 256, 256); x.translate(px, pz); x.rotate(-r); x.fillStyle = fill; x.beginPath(); x.roundRect(-hx - grow, -hz - grow, 2 * (hx + grow), 2 * (hz + grow), Math.max(.5, grow)); x.fill(); };
    for (const i of out) for (let g = 5; g > .5; g--) rect(i.position.x, i.position.z, i.rotation.y, i.userData.hx, i.userData.hz, g, 'rgba(0,0,0,.2)'); // a soft nest around each piece
    for (const i of out) rect(i.position.x, i.position.z, i.rotation.y, i.userData.hx, i.userData.hz, 0, '#000');
    rect(0, 0, 0, foot.x, foot.z, .2, '#000'); t.needsUpdate = true;
  };
}

export function buildMeadow(groundMaterial, foot) {
  const root = new THREE.Group(), light = matchMedia('(pointer: coarse)').matches; // phones and tablets get a lighter version
  const blades = grass(groundMaterial.color, light ? 22000 : 46000);
  root.add(sky(), hills(), ground(groundMaterial), blades, ...stalks(), ferns(), ...forest(light ? .5 : 1));
  return {
    root, press: pressMap(foot),
    sway(t) { uniforms.uTime.value = t; },
    thin() { blades.geometry.instanceCount = Math.round(blades.geometry.instanceCount * .6); }, // for slower computers
  };
}
