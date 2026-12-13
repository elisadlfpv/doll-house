import * as THREE from 'three';
import { MOTIFS, WAYS, motifTexture, motifCanvas } from './motifs.js';

// Single motifs painted onto walls and furniture. A stamp is plain data, so it can be saved:
// h: item id (0 = the house), m: which mesh, p and n: position and direction in that mesh's group, k: motif,
// s: height in cm, r: turn, f: mirrored, c: four colours, g: the repeat it belongs to, gap: spacing of that repeat.
export const isStamp = s => !!s && typeof s === 'object' && 'k' in s && 'n' in s;
export const MOST = 1500;
const V = (a = [0, 0, 0]) => new THREE.Vector3(...a);
const widthOf = st => st.s * MOTIFS[st.k].w / MOTIFS[st.k].h;

// Right, up and out of the surface, before and after turning.
export function frame(n, r = 0) {
  const out = V(n).normalize(), up = Math.abs(out.y) > .8 ? V([0, 0, -1]) : V([0, 1, 0]);
  const right = up.clone().cross(out).normalize(); up.copy(out).cross(right);
  if (r) { right.applyAxisAngle(out, r); up.applyAxisAngle(out, r); }
  return { right, up, out };
}

const A = new THREE.Vector3(), Q = new THREE.Vector3(), N = new THREE.Vector3(), NM = new THREE.Matrix3();
// Cut the part of the meshes that lies under the stamp, and lay the picture on it.
function project(meshes, st) {
  const { right, up, out } = frame(st.n, st.r), o = V(st.p), w = widthOf(st), h = st.s, pos = [], nor = [], uv = [], depth = .5, reach = Math.hypot(w, h) / 2 + depth;
  for (const m of meshes) {
    const g = m.geometry, P = g.attributes.position, G = g.attributes.normal, ix = g.index, count = ix ? ix.count : P.count; m.updateMatrix(); NM.getNormalMatrix(m.matrix);
    if (!g.boundingSphere) g.computeBoundingSphere(); if (A.copy(g.boundingSphere.center).applyMatrix4(m.matrix).distanceTo(o) > g.boundingSphere.radius + reach) continue;
    for (let i = 0; i < count; i += 3) {
      let tri = []; for (let j = 0; j < 3; j++) {
        const v = ix ? ix.getX(i + j) : i + j; A.fromBufferAttribute(P, v).applyMatrix4(m.matrix); N.fromBufferAttribute(G, v).applyMatrix3(NM).normalize(); Q.subVectors(A, o);
        tri.push([Q.dot(right) / w, Q.dot(up) / h, Q.dot(out) / depth / 2, A.x, A.y, A.z, N.x, N.y, N.z]);
      }
      if (tri.every(v => v[6] * out.x + v[7] * out.y + v[8] * out.z < .3)) continue;
      for (let ax = 0; ax < 3 && tri.length; ax++) for (const s of [-1, 1]) { // trim to the stamp's box, one side at a time
        const next = []; for (let j = 0; j < tri.length; j++) { const a = tri[j], b = tri[(j + 1) % tri.length], da = .5 - s * a[ax], db = .5 - s * b[ax]; if (da >= 0) next.push(a); if (da >= 0 !== db >= 0) { const t = da / (da - db); next.push(a.map((x, q) => x + (b[q] - x) * t)); } }
        tri = next; if (tri.length < 3) { tri = []; break; }
      }
      for (let j = 1; j + 1 < tri.length; j++) for (const v of [tri[0], tri[j], tri[j + 1]]) { pos.push(v[3] + v[6] * .012, v[4] + v[7] * .012, v[5] + v[8] * .012); nor.push(v[6], v[7], v[8]); uv.push(st.f ? .5 - v[0] : v[0] + .5, v[1] + .5); }
    }
  }
  return { pos, nor, uv };
}

// Is there paint at this point of the picture? Lets clicks pass between the petals.
const masks = new Map();
function painted(k, u, v) {
  let m = masks.get(k); if (!m) { const c = motifCanvas(k, WAYS[0].c, 48); masks.set(k, m = { w: c.width, h: c.height, d: c.getContext('2d').getImageData(0, 0, c.width, c.height).data }); }
  for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { const px = Math.round(u * m.w) + x, py = Math.round((1 - v) * m.h) + y; if (px >= 0 && py >= 0 && px < m.w && py < m.h && m.d[(py * m.w + px) * 4 + 3] > 60) return true; }
  return false;
}

const materials = new Map();
function material(st, faint) {
  const key = st.k + st.c + !!faint; let m = materials.get(key);
  if (!m) { if (materials.size > 200) materials.clear(); m = new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: .7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, opacity: faint ? .6 : 1 }); materials.set(key, m); }
  m.map = motifTexture(st.k, st.c); return m;
}

export function createStamps(house, itemById) {
  let list = []; const cut = new WeakMap(), layers = new Map(), ray = new THREE.Raycaster();
  const meshOf = st => st.h ? itemById(st.h)?.children[st.m] : house.solids[st.m];
  const kin = mesh => mesh.parent.children.filter(m => m.isMesh && !m.userData.layer && m.userData.part === mesh.userData.part);
  const spanOf = st => Math.hypot(widthOf(st), st.s) / 2;

  function drawOn(parent) {
    for (const l of layers.get(parent) || []) { parent.remove(l); l.geometry.dispose(); } layers.delete(parent);
    const runs = []; // stamps with the same picture share a mesh, unless that would change what lies on top of what
    for (const st of list) {
      const mesh = meshOf(st); if (mesh?.parent !== parent) continue;
      let g = cut.get(st); if (!g) cut.set(st, g = project(kin(mesh), st)); if (!g.pos.length) continue;
      const key = st.k + st.c; let home = null;
      for (let i = runs.length - 1; i >= 0; i--) { if (runs[i].key === key) { home = runs[i]; break; } if (runs[i].stamps.some(o => Math.hypot(o.p[0] - st.p[0], o.p[1] - st.p[1], o.p[2] - st.p[2]) < spanOf(o) + spanOf(st))) break; }
      if (!home) runs.push(home = { key, stamps: [], ends: [], pos: [], nor: [], uv: [], mesh });
      for (const a of ['pos', 'nor', 'uv']) for (const v of g[a]) home[a].push(v); home.stamps.push(st); home.ends.push(home.pos.length / 9);
    }
    const made = runs.map((r, i) => {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(r.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(r.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(r.uv, 2));
      const l = new THREE.Mesh(g, material(r.stamps[0])); l.renderOrder = 1 + i * .001; l.receiveShadow = true; l.userData = { layer: true, house: !r.stamps[0].h, stamps: r.stamps, ends: r.ends }; parent.add(l); l.updateWorldMatrix(true, false); return l;
    });
    if (made.length) layers.set(parent, made);
  }
  const parentsOf = sts => new Set(sts.map(s => meshOf(s)?.parent).filter(Boolean));
  const redraw = (sts, before = []) => { sts.forEach(s => cut.delete(s)); new Set([...before, ...parentsOf(sts)]).forEach(drawOn); };

  // Boxy pieces have softened edges. A click on one should still paint the flat face beside it, so use that face's direction.
  function flat(g, normal) {
    const n = normal.clone(); if (g.userData.boxy === undefined) {
      const P = g.attributes.position, ix = g.index, c = ix ? ix.count : P.count, v = i => new THREE.Vector3().fromBufferAttribute(P, ix ? ix.getX(i) : i); let all = 0, square = 0;
      for (let i = 0; i < c; i += 3) { const a = v(i), x = v(i + 1).sub(a).cross(v(i + 2).sub(a)), l = x.length(); all += l; if (Math.max(Math.abs(x.x), Math.abs(x.y), Math.abs(x.z)) > l * .995) square += l; }
      g.userData.boxy = square > all * .6;
    }
    if (!g.userData.boxy) return n; const a = n.toArray(), i = a.map(Math.abs).indexOf(Math.max(...a.map(Math.abs))); return n.set(0, 0, 0).setComponent(i, Math.sign(a[i]));
  }
  // From a hit on a mesh to where a stamp would sit.
  function seat(hit, h) {
    const mesh = hit.object, parent = mesh.parent, n = flat(mesh.geometry, hit.face.normal).transformDirection(mesh.matrix), p = parent.worldToLocal(hit.point.clone());
    if (mesh.userData.part === 'roof' && n.y > .9) n.set(0, 1, 0); // follow the slope, not the tilt of a single board
    return { h, m: h ? parent.children.indexOf(mesh) : house.solids.indexOf(mesh), p: p.toArray(), n: n.toArray() };
  }
  // Does the surface carry on at this spot, with nothing standing proud of it?
  function bare(mesh, p, n, others) {
    const M = mesh.parent.matrixWorld, d = V(n).transformDirection(M), o = p.clone().applyMatrix4(M).addScaledVector(d, 1.3); ray.set(o, d.clone().negate()); ray.near = 0; ray.far = 1.8;
    const facing = h => h.face.normal.clone().transformDirection(h.object.matrixWorld).dot(d), alike = h => h.object.userData.part === mesh.userData.part && (h.object.parent === mesh.parent || mesh.userData.house);
    const hit = ray.intersectObjects(others, false).find(h => !alike(h) || facing(h) > .3); return hit && alike(hit) && facing(hit) > .8 ? hit.object : null; // the little steps between boards don't count
  }
  const everything = st => st.h ? itemById(st.h).children.filter(m => !m.userData.layer) : house.solids;
  const copyAt = (st, p, extra) => ({ ...st, c: [...st.c], n: [...st.n], p: p.toArray(), ...extra });

  // One copy at p, or one for each panel it straddles, so a pattern carries on across the front and still splits when it opens.
  function lay(st, mesh, p, all, extra) {
    const { right } = frame(st.n, extra.r ?? st.r), w = widthOf(st), mid = bare(mesh, p, st.n, all), by = new Map(mid && [[mid.parent, mid]]);
    if (!st.h) for (const s of [-.46, .46]) { const m = bare(mesh, p.clone().addScaledVector(right, s * w), st.n, all); if (m && !by.has(m.parent)) by.set(m.parent, m); }
    if (!mid && by.size < 2) return [];
    return [...by].map(([parent, m]) => {
      if (parent === mesh.parent) return copyAt(st, p, { m: m === mid ? all.indexOf(m) : st.m, ...extra });
      const q = parent.worldToLocal(p.clone().applyMatrix4(mesh.parent.matrixWorld)), n = V(st.n).transformDirection(mesh.parent.matrixWorld).transformDirection(parent.matrixWorld.clone().invert());
      return copyAt(st, q, { m: all.indexOf(m), n: n.toArray(), ...extra });
    });
  }
  // A straight row from the stamp to a point on (or beyond) the same surface.
  function row(st, to, gap, g) {
    const border = MOTIFS[st.k].border, mesh = meshOf(st), o = V(st.p), { right, up, out } = frame(st.n), d = to.clone().sub(o); d.addScaledVector(out, -d.dot(out));
    let a = Math.atan2(d.dot(up), d.dot(right)); const q = Math.round(a / (Math.PI / 2)) * Math.PI / 2; if (Math.abs(a - q) < .2) a = q; // nearly level or upright becomes exactly that
    const dir = right.clone().multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a)), w = widthOf(st), step = border ? w * .998 : (Math.abs(Math.cos(a)) * w + Math.abs(Math.sin(a)) * st.s) * gap;
    const turn = border ? (Math.abs(a) > Math.PI / 2 + .01 ? a - Math.PI : a) : st.r, n = Math.min(80, Math.floor(d.dot(dir) / step + .35)), all = everything(st), out2 = [];
    for (let i = 0; i <= n; i++) { const p = o.clone().addScaledVector(dir, i * step); const extra = { r: turn, g: n ? g : 0, gap: 0 }, l = n ? lay(st, mesh, p, all, extra) : []; out2.push(...(l.length || i ? l : [copyAt(st, p, extra)])); }
    return out2;
  }
  // Cover the whole surface, every other row shifted half a step.
  function cover(st, gap, g) {
    const border = MOTIFS[st.k].border, mesh = meshOf(st), o = V(st.p), { right, up } = frame(st.n, border ? st.r : 0), w = widthOf(st), dx = border ? w * .998 : w * gap, dy = st.s * gap * (border ? 1.25 : 1), all = everything(st), made = [];
    const box = new THREE.Box2(); const home = mesh.parent.matrixWorld.clone().invert(), same = st.h ? kin(mesh) : house.solids.filter(m => m.userData.part === mesh.userData.part);
    for (const m of same) { m.updateWorldMatrix(true, false); m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) { A.set(x, y, z).applyMatrix4(m.matrixWorld).applyMatrix4(home).sub(o); box.expandByPoint(new THREE.Vector2(A.dot(right), A.dot(up))); } }
    const X = border ? .3 : .42, Y = .42;
    for (let j = Math.ceil(box.min.y / dy); j <= box.max.y / dy; j++) for (let i = Math.ceil(box.min.x / dx) - 1; i <= box.max.x / dx; i++) {
      const off = !border && j & 1 ? .5 : 0, p = o.clone().addScaledVector(right, (i + off) * dx).addScaledVector(up, j * dy);
      if (!i && !j) { made.unshift(copyAt(st, o, { g, gap })); continue; }
      if (made.length >= 400 || !bare(mesh, p, st.n, all)) continue;
      if ([[-1, -1], [1, -1], [-1, 1], [1, 1]].every(([a, b]) => bare(mesh, p.clone().addScaledVector(right, a * w * X).addScaledVector(up, b * st.s * Y), st.n, all))) made.push(...lay(st, mesh, p, all, { g, gap }));
    }
    return made;
  }

  const ghost = new THREE.Mesh(new THREE.BufferGeometry()); ghost.visible = false; ghost.renderOrder = 4; ghost.raycast = () => {};
  return {
    get list() { return list; }, meshOf, redraw, seat, row, cover, widthOf,
    load(sts) { const before = [...layers.keys()]; list = sts; before.forEach(drawOn); parentsOf(list).forEach(drawOn); },
    put(sts) { sts = sts.slice(0, Math.max(0, MOST - list.length)); list.push(...sts); redraw(sts); return sts; },
    drop(sts) { const gone = new Set(sts), where = parentsOf(sts); list = list.filter(s => !gone.has(s)); where.forEach(drawOn); },
    forget(id) { list = list.filter(s => s.h !== id); },
    adopt(from, to) { this.put(list.filter(s => s.h === from).map(s => ({ ...s, h: to, c: [...s.c], g: s.g && s.g + '+' + to }))); },
    meshes: () => [...layers].flatMap(([p, l]) => p === house.root || l[0].userData.house ? l : []), // the ones on the house; those on furniture are found through the piece itself
    at(hit) { const { stamps, ends } = hit.object.userData, st = stamps[ends.findIndex(e => hit.faceIndex < e)]; return st && painted(st.k, hit.uv.x, hit.uv.y) ? st : null; },
    save: () => list.map(({ h, m, p, n, k, s, r, f, c, g, gap }) => ({ h, m, p: p.map(v => Math.round(v * 100) / 100), n: n.map(v => Math.round(v * 1000) / 1000), k, s: Math.round(s * 100) / 100, r: Math.round((r || 0) * 1000) / 1000, c, ...(f && { f }), ...(g && { g }), ...(gap && { gap }) })),
    place(st) { const mesh = meshOf(st); if (!mesh) return null; mesh.updateWorldMatrix(true, false); return { matrix: mesh.parent.matrixWorld, ...frame(st.n, st.r), o: V(st.p), w: widthOf(st), h: st.s }; },
    ghost(st) {
      ghost.geometry.dispose(); ghost.visible = false; ghost.removeFromParent(); if (!st) return; const mesh = meshOf(st), g = project(kin(mesh), st); if (!g.pos.length) return;
      ghost.geometry = new THREE.BufferGeometry(); for (const [a, b, n] of [['position', 'pos', 3], ['normal', 'nor', 3], ['uv', 'uv', 2]]) ghost.geometry.setAttribute(a, new THREE.Float32BufferAttribute(g[b], n));
      ghost.material = material(st, true); ghost.userData = { layer: true, ghost: true }; ghost.visible = true; mesh.parent.add(ghost);
    },
  };
}
