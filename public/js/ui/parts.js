import { PATTERNS } from '../materials.js';
import { WAYS, MOTIFS, motifCanvas, patternCanvas } from '../motifs.js';

export const hexOf = m => '#' + m.color.getHexString();

// The colour wheel covers everything else.
export const PALETTE = { '#b98ac0': 'Lilac', '#eb9fc9': 'Pink', '#f0719f': 'Bright pink', '#c9102b': 'Red', '#e2683c': 'Orange', '#e9cf35': 'Yellow', '#8dbb8a': 'Sage', '#0c8f45': 'Green',
  '#8ec3e0': 'Sky', '#0f6fd6': 'Blue', '#3426c4': 'Violet', '#ffffff': 'White', '#f4efe2': 'Cream', '#dba863': 'Oak', '#2b2833': 'Charcoal' };

const I = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
export const icon = {
  plus: I('<path d="M12 5v14M5 12h14"/>'),
  house: I('<path d="M4.500 10.500 12 4l7.500 6.500V20h-15z"/><path d="M10 20v-5.500h4V20"/>'),
  front: I('<path d="M8 5h8v14H8z"/><path d="M8 5 3.500 7.500v14L8 19M16 5l4.500 2.500v14L16 19"/>'),
  door: I('<path d="M7 20V4h10v16M4 20h16"/><path d="M14 12v.5"/>'),
  roof: I('<path d="m3.500 13 8.500-7 8.500 7"/><path d="M6.500 17h11"/>'),
  walk: I('<circle cx="12" cy="5" r="2"/><path d="m9 21 2-6-2-2.500.5-4 3-.5 2 3 3 1M13 15l2.500 6M9.500 8.500 7 12"/>'),
  undo: I('<path d="M8.500 5 4.500 9l4 4"/><path d="M5 9h9.500a5 5 0 0 1 0 10H11"/>'),
  reset: I('<path d="M5 5v5h5"/><path d="M5.500 10A7.500 7.500 0 1 1 4.600 14"/>'),
  left: I('<path d="M5 5v5h5"/><path d="M5.500 10A7.500 7.500 0 1 1 4.600 14"/>'),
  right: I('<path d="M19 5v5h-5"/><path d="M18.500 10A7.500 7.500 0 1 0 19.400 14"/>'),
  copy: I('<rect x="8.500" y="8.500" width="11" height="11" rx="2.500"/><path d="M15.500 8.500V7A2.500 2.500 0 0 0 13 4.500H7A2.500 2.500 0 0 0 4.500 7v6A2.500 2.500 0 0 0 7 15.500h1.500"/>'),
  flip: I('<path d="M12 4v16"/><path d="M8.500 7.500v9L3.500 16.500zM15.500 7.500v9l5 0z"/>'),
  flower: I('<circle cx="12" cy="12" r="2.300"/><path d="M12 9.700c-3-3-2.300-6.200 0-6.200s3 3.200 0 6.200M14.200 11.300c1.900-3.800 5.200-4 5.900-1.800s-2.100 3.900-5.900 1.800M13.400 13.900c4.200.600 5.400 3.700 3.500 5s-4.200-.800-3.500-5M10.600 13.900c.700 4.200-1.600 6.300-3.500 5s-.700-4.400 3.500-5M9.800 11.300c-3.800 2.100-6.600.400-5.900-1.800s4-2 5.900 1.800"/>'),
  remove: I('<path d="M5 7.500h14M10 7.500V4.500h4v3M7 7.500l.8 12h8.400l.8-12"/>'),
  ring: `<svg viewBox="0 0 24 24" class="ring" aria-hidden="true">${['#e9b23f', '#a5693a', '#8c2f4a', '#b98ac0', '#3426c4', '#0f6fd6', '#7cc3c0', '#8dbb8a'].map((c, i) => `<circle cx="${12 + 8 * Math.sin(i * Math.PI / 4)}" cy="${12 - 8 * Math.cos(i * Math.PI / 4)}" r="1.900" fill="${c}"/>`).join('')}</svg>`,
};

// Replace a region's markup only when it changed, keeping scroll position and keyboard focus.
export function set(el, html) {
  if (el._html === html) return; el._html = html;
  const a = document.activeElement, n = a && el.contains(a) && [...a.attributes].find(x => x.name.startsWith('data-'));
  const key = n && `[${n.name}="${CSS.escape(n.value)}"]`, scroll = [...el.querySelectorAll('[data-scroll]')].map(s => [s.dataset.scroll, s.scrollTop, s.scrollLeft]);
  el.innerHTML = html;
  for (const [k, t, l] of scroll) { const s = el.querySelector(`[data-scroll="${k}"]`); if (s) { s.scrollTop = t; s.scrollLeft = l; } }
  if (key) el.querySelector(key)?.focus({ preventScroll: true });
}
// Bring the active chip into view inside its own scroller.
export function reveal(el, behavior = 'auto') {
  const on = el.querySelector('[data-part][aria-pressed=true]'), box = on?.closest('[data-scroll]'); if (!box) return;
  const a = on.getBoundingClientRect(), b = box.getBoundingClientRect();
  if (a.left < b.left + 24 || a.right > b.right - 40) box.scrollTo({ left: box.scrollLeft + a.left - b.left - 24, behavior });
  if (a.top < b.top || a.bottom > b.bottom) box.scrollTop += a.top - b.top - 24;
}

export const fabrics = p => p.kind !== 'fabric' ? '' : `<div class="fabrics">${Object.entries(PATTERNS).map(([k, t]) =>
  `<button data-pattern="${k}" title="${t.label}" aria-label="${t.label}" aria-pressed="${k === p.pattern}" style="${t.src ? `background-image:url(${t.src})` : ''}"></button>`).join('')}</div>`;
export const dots = p => `<div class="dots" role="group" aria-label="${p.label} colour">${Object.entries(PALETTE).map(([c, n]) =>
  `<button data-color="${c}" title="${n}" aria-label="${n}" aria-pressed="${c === p.hex}" style="--c:${c}"></button>`).join('')}
  <label class="custom" title="Any colour">${icon.ring}<input type="color" value="${p.hex}" aria-label="Any colour"></label></div>`;
export const toolButtons = `<button class="round" data-tool="left" title="Turn left" aria-label="Turn left">${icon.left}</button><button class="round" data-tool="right" title="Turn right" aria-label="Turn right">${icon.right}</button><button class="round" data-tool="copy" title="Make a copy" aria-label="Make a copy">${icon.copy}</button><button class="round" data-tool="remove" title="Put away" aria-label="Put away">${icon.remove}</button>`;
export const OPEN = [['panels', 'Front', 'front', 'Swing the two panels'], ['door', 'Door', 'door', 'Slide it along its rail'], ['roof', 'Roof', 'roof', 'Lift off the front slope']];
export const thing = (app, type) => `<button class="thing" data-add="${type}"><img alt="" src="${app.thumbs[type]}"><span>${app.catalogue[type].name}</span></button>`;

// ---------- pictures and controls for decorating ----------
const seen = new Map(), picture = (key, make) => { if (!seen.has(key)) { if (seen.size > 400) seen.clear(); seen.set(key, make().toDataURL()); } return seen.get(key); };
export const motifPic = (k, c) => picture(k + c, () => motifCanvas(k, c, 112));
export const paperPic = (p, c) => picture(JSON.stringify([p.items, p.drop, c]), () => patternCanvas(p, c, 96));
const lum = h => { const n = parseInt(h.slice(1), 16); return ((n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11) / 255; };
export const backing = c => lum(c[0]) > .8 ? '#5f7f8f' : '#f6ecda'; // pale paint needs something darker behind it
export const paperCSS = (p, c, px = 46) => `background:${backing(c)} url(${paperPic(p, c)}) 0 0/${px * (p.drop ? 2 : 1)}px ${px}px`;
export const ways = (c, attr = 'data-way') => `<div class="ways" role="group" aria-label="Colours">${WAYS.map((w, i) => `<button ${attr}="${i}" title="${w.name}" aria-label="${w.name}" aria-pressed="${w.c.join() === c.join()}">${w.c.map(h => `<b style="background:${h}"></b>`).join('')}</button>`).join('')}</div>`;
export const wells = (c, attr = 'data-tune') => `<div class="wells">${c.map((h, i) => `<label style="--c:${h}" title="Colour ${i + 1}"><input type="color" value="${h}" ${attr}="c${i}" aria-label="Colour ${i + 1}"></label>`).join('')}</div>`;
export const slide = (name, key, v, min, max, step, attr = 'data-tune') => `<label class="slide"><span>${name}</span><input type="range" ${attr}="${key}" min="${min}" max="${max}" step="${step}" value="${v}"></label>`;
export const MOTIF_GROUPS = Object.entries(MOTIFS).reduce((g, [k, m]) => { (g[m.group] ||= []).push(k); return g; }, {});
