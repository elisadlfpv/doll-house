// Version 3: almost nothing on screen. Controls appear in a small bubble beside whatever is clicked.
import { set, reveal, fabrics, dots, icon, toolButtons, OPEN, thing } from './parts.js';

export const backdrop = '#efedea';
export function mount(root, app) {
  root.innerHTML = `<div class="corner"><button class="pill" data-menu="add">${icon.plus}Add</button><button class="round" data-menu="house" title="House" aria-label="House">${icon.house}</button><button class="round" data-undo title="Undo" aria-label="Undo">${icon.undo}</button><button class="pill" data-walk>Step outside</button></div>
    <section class="pop" hidden></section><section class="bubble" hidden aria-label="Colours"></section>`;
  const $ = s => root.querySelector(s), pop = $('.pop'), bubble = $('.bubble'); let menu = null, size = [0, 0];
  const views = {
    add: () => `<div class="things">${Object.keys(app.catalogue).map(t => thing(app, t)).join('')}</div>`,
    house: () => `${OPEN.map(([k, n, i, s]) => `<button class="rowy" role="switch" data-open="${k}" aria-checked="${!!app.open[k]}"><em>${icon[i]}</em><span><strong>${n}</strong><small>${s}</small></span></button>`).join('')}
      <button class="rowy" data-walk><em>${icon.walk}</em><span><strong>Walk inside</strong><small>See it at doll height</small></span></button>
      <div class="chips">${['house', ...app.rooms.map(r => r.id)].map(k => `<button class="chip" data-go="${k}">${app.views[k].name}</button>`).join('')}</div><button class="quiet" data-reset>Start over</button>`,
  };
  const self = {
    insets: () => ({ left: 0, right: 0, top: 40, bottom: 24 }),
    render() {
      const w = app.walking; for (const b of root.querySelectorAll('[data-menu]')) { b.hidden = w; b.setAttribute('aria-expanded', menu === b.dataset.menu); }
      $('.corner [data-undo]').hidden = !app.canUndo || w; $('.corner [data-walk]').hidden = !w;
      pop.hidden = !menu; if (menu) { pop.dataset.kind = menu; set(pop, views[menu]()); }
      bubble.hidden = !app.selected || app.dragging || !!menu;
      if (!bubble.hidden) {
        const d = app.describe(), p = d.active;
        set(bubble, `${d.item ? `<div class="parts" data-scroll="parts">${d.parts.map(q => `<button data-part="${q.key}" aria-pressed="${q === p}">${d.parts.length > 1 ? q.label : d.name}</button>`).join('')}</div>` : `<div class="parts"><button data-part="${p.key}" aria-pressed="true">${p.label}</button></div>`}
          ${fabrics(p)}${dots(p)}${d.item || p.changed ? `<div class="end">${d.item ? toolButtons : ''}${p.changed ? '<button class="quiet" data-original>Original</button>' : ''}</div>` : ''}`);
        reveal(bubble); size = [bubble.offsetWidth, bubble.offsetHeight];
      }
      self.place();
    },
    place() {
      if (bubble.hidden) return; const a = app.anchorPoint(); bubble.style.visibility = a ? '' : 'hidden'; if (!a) return;
      const [w, h] = size, lim = (v, lo, hi) => Math.min(hi, Math.max(lo, v)), above = a.top - h - 18;
      const y = above > 14 ? above : a.bottom + 22 + h < innerHeight ? a.bottom + 22 : lim(above, 14, innerHeight - h - 14);
      bubble.style.transform = `translate(${Math.round(lim(a.x - w / 2, 14, innerWidth - w - 14))}px, ${Math.round(y)}px)`;
    },
    dismiss() { if (!menu) return false; menu = null; self.render(); return true; },
  };
  root.firstElementChild.addEventListener('click', e => { const m = e.target.closest('[data-menu]')?.dataset.menu; if (m) { menu = menu === m ? null : m; self.render(); } });
  pop.addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.dataset.open) { menu = null; self.render(); } });
  return self;
}
