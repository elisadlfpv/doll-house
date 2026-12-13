// Version 1: one bar at the bottom. It searches furniture at rest and turns into the colour controls for whatever is clicked.
import { set, reveal, fabrics, dots, icon, toolButtons, OPEN, thing } from './parts.js';

export const backdrop = '#efedea';
export function mount(root, app) {
  root.innerHTML = `<div class="dock">
    <section class="sheet" hidden></section>
    <div class="line rest"><label class="find">${icon.search}<input type="text" placeholder="Add furniture" aria-label="Add furniture" autocomplete="off" spellcheck="false"></label>
      <button class="round" data-undo title="Undo" aria-label="Undo">${icon.undo}</button><button class="round" data-menu="house" title="House" aria-label="House">${icon.house}</button><button class="round" data-house="front" title="Colours" aria-label="Colours">${icon.ring}</button></div>
    <div class="line now" hidden></div>
  </div>`;
  const $ = s => root.querySelector(s), sheet = $('.sheet'), rest = $('.rest'), now = $('.now'), input = $('input[type=text]');
  let menu = null, seen = null;
  const all = Object.keys(app.catalogue), found = () => { const q = input.value.trim().toLowerCase(); return all.filter(t => app.catalogue[t].name.toLowerCase().includes(q)); };
  const views = {
    add() { const f = found(); return `<h2>Furniture</h2>${f.length ? `<div class="things" data-scroll="things">${f.map(t => thing(app, t)).join('')}</div>` : `<p class="none">Nothing called “${input.value.trim().replace(/[<&]/g, '')}” in the set.</p>`}`; },
    house: () => `<h2>Open</h2><div class="chips">${OPEN.map(([k, n, i]) => `<button class="chip" data-open="${k}" aria-pressed="${!!app.open[k]}">${icon[i]}${n}</button>`).join('')}</div>
      <h2>Go to</h2><div class="chips wrap">${Object.entries(app.views).map(([k, v]) => `<button class="chip" data-go="${k}">${v.name}</button>`).join('')}<button class="chip" data-walk>${icon.walk}Walk inside</button></div>
      <div class="foot"><button class="quiet" data-reset>Start over</button></div>`,
    colour(d) { const p = d.active; return `${d.parts.length > 1 ? `<div class="chips fade" data-scroll="parts">${d.parts.map(q => `<button class="chip" data-part="${q.key}" aria-pressed="${q === p}"><i style="${q.css}"></i>${q.label}</button>`).join('')}</div>` : ''}${fabrics(p)}${dots(p)}`; },
  };
  const self = {
    insets: () => ({ left: 0, right: 0, top: 30, bottom: 110 }),
    render() {
      if (app.selected !== seen) { seen = app.selected; if (seen) { menu = null; input.value = ''; } }
      const d = app.selected && app.describe(), show = app.dragging ? null : menu || (d ? 'colour' : null);
      sheet.hidden = !show; if (show) { set(sheet, views[show](d || app.describe())); sheet.dataset.kind = show; if (show === 'colour') reveal(sheet); }
      const live = !!d || app.walking; rest.hidden = live; now.hidden = !live;
      if (live) set(now, d ? `<strong>${d.name}</strong><span class="space"></span>${d.active.changed ? '<button class="quiet original" data-original>Original</button>' : ''}${d.item ? toolButtons : ''}<button class="round" data-close title="Done" aria-label="Done">${icon.close}</button>`
        : `<strong>Walking</strong><span class="space"></span><button class="pill" data-walk>Step outside</button>`);
      $('[data-undo]').hidden = !app.canUndo; $('[data-menu]').setAttribute('aria-expanded', menu === 'house');
    },
    tint(d) { const i = sheet.querySelector(`[data-part="${d.active.key}"] i`); if (i) i.style.cssText = d.active.css; },
    dismiss() { if (!menu) return false; menu = null; input.value = ''; input.blur(); self.render(); return true; },
  };
  for (const ev of ['focus', 'click']) input.addEventListener(ev, () => { if (menu !== 'add') { menu = 'add'; self.render(); } });
  input.addEventListener('input', () => { menu = 'add'; self.render(); });
  input.addEventListener('keydown', e => { if (e.key === 'Escape') self.dismiss(); if (e.key === 'Enter') sheet.querySelector('[data-add]')?.click(); });
  root.querySelector('.dock').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.menu) { menu = menu === 'house' ? null : 'house'; self.render(); } else if (b.dataset.go || 'walk' in b.dataset || 'reset' in b.dataset) { menu = null; self.render(); } });
  return self;
}
