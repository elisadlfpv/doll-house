import * as THREE from 'three';

// Fabrics are cropped straight from the photographs. w/h = size of the crop in cm.
export const PATTERNS = {
  plain:      { label: 'Plain' },
  floral:     { label: 'Bright floral', src: 'textures/floral.jpg', w: 6, h: 8.6 },
  bluefloral: { label: 'Blue floral', src: 'textures/bluefloral.jpg', w: 7, h: 11.2 },
  plaid:      { label: 'Plaid', src: 'textures/plaid.jpg', w: 9, h: 14 },
  check:      { label: 'Rainbow check', src: 'textures/check.jpg', w: 9.6, h: 3.1 },
};

const loadImage = src => new Promise((ok, no) => {
  const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('Could not load ' + src)); i.src = src;
});

const tex = {};
// UVs everywhere are in units of 10 cm, so a texture only needs its real size to repeat at the right scale.
function finish(t, w, h) {
  t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;
  t.repeat.set(10 / w, 10 / h);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// The wood photo becomes a pale, colourless grain so that any paint or stain colour can be multiplied over it.
function grain(img) {
  const w = img.width, h = img.height;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(img, 0, 0);
  const d = x.getImageData(0, 0, w, h);
  const s = document.createElement('canvas'); s.width = 10; s.height = 6;
  s.getContext('2d').drawImage(img, 0, 0, 10, 6);
  x.imageSmoothingQuality = 'high'; x.drawImage(s, 0, 0, w, h);
  const b = x.getImageData(0, 0, w, h).data, p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    const l = p[i] * .3 + p[i + 1] * .59 + p[i + 2] * .11;
    const m = b[i] * .3 + b[i + 1] * .59 + b[i + 2] * .11;
    const v = Math.max(0, Math.min(255, 244 * (1 + (l / m - 1) * .36)));
    p[i] = p[i + 1] = p[i + 2] = v;
  }
  x.putImageData(d, 0, 0);
  return c;
}

export async function loadTextures() {
  const jobs = Object.entries(PATTERNS).filter(([, p]) => p.src).map(async ([k, p]) => {
    tex[k] = finish(new THREE.Texture(await loadImage(p.src)), p.w, p.h); tex[k].needsUpdate = true;
  });
  jobs.push((async () => {
    const g = grain(await loadImage('textures/wood.jpg'));
    tex.wood = finish(new THREE.CanvasTexture(g), 13, 8);
    tex.table = finish(new THREE.CanvasTexture(g), 30, 22);
  })());
  await Promise.all(jobs);
}

// kind: wood (grain shows), paint (smooth), fabric (can take a pattern)
export function makeMaterial(def) {
  const m = new THREE.MeshStandardMaterial({ color: def.color, roughness: def.kind === 'paint' ? .55 : def.kind === 'fabric' ? .95 : .7, metalness: 0 });
  if (def.kind === 'wood') m.map = tex.wood;
  if (def.kind === 'table') m.map = tex.table;
  if (def.kind === 'fabric') setPattern(m, def.pattern || 'plain');
  return m;
}
export function setPattern(m, key) {
  m.map = tex[key] || null;
  m.userData.pattern = tex[key] ? key : 'plain';
  m.needsUpdate = true;
}

// Project UVs along each face's main axis. grain=true runs u along the longest side.
const P = new THREE.Vector3(), N = new THREE.Vector3();
export function boxUV(geo, alongGrain = true) {
  if (!geo.attributes.normal) geo.computeVertexNormals();
  geo.computeBoundingBox();
  const size = geo.boundingBox.getSize(new THREE.Vector3()).toArray();
  const p = geo.attributes.position, n = geo.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    P.fromBufferAttribute(p, i); N.fromBufferAttribute(n, i);
    const a = [Math.abs(N.x), Math.abs(N.y), Math.abs(N.z)], k = a.indexOf(Math.max(...a));
    let [u, v] = k === 0 ? [2, 1] : k === 1 ? [0, 2] : [0, 1];
    if (alongGrain && size[v] > size[u]) [u, v] = [v, u];
    const q = P.toArray();
    uv[i * 2] = q[u] / 10; uv[i * 2 + 1] = (alongGrain ? q[v] : v === 2 ? -q[v] : q[v]) / 10;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}
