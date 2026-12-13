// Almost nothing on screen. Controls appear in a small bubble beside whatever is clicked.
import { set, reveal, fabrics, dots, icon, toolButtons, OPEN, thing, motifPic, paperCSS, backing, ways, wells, slide, MOTIF_GROUPS } from './parts.js';
import { MOTIFS, PAPERS, WAYS, own, paperBy } from '../motifs.js';
import { openMaker } from './maker.js';

export function mount(root, app) {
  root.innerHTML = `<div class="corner"><button class="pill" data-menu="add">${icon.plus}Add</button><button class="round" data-menu="house" title="House" aria-label="House">${icon.house}</button><button class="round" data-menu="decor" title="Decorate" aria-label="Decorate">${icon.flower}</button><button class="round" data-undo title="Undo" aria-label="Undo">${icon.undo}</button><button class="pill" data-walk>Step outside</button></div>
    <section class="pop" hidden></section><section class="bubble" hidden aria-label="Colours"></section><section class="brush" hidden aria-label="Brush"></section><section class="maker" hidden aria-label="Pattern maker"></section>`;
  const $ = s => root.querySelector(s), pop = $('.pop'), bubble = $('.bubble'), bar = $('.brush'), maker = $('.maker'); let menu = null, size = [0, 0], tab = 'motifs', way = 0;
  const sheet = (id, p, c) => `<div class="paper"><button data-paper="${id}" title="${p.name}" aria-label="${p.name}" style="${paperCSS(p, c)}"></button>${own.has(id) ? `<button class="pencil" data-edit="${id}">Edit</button>` : ''}</div>`;
  const views = {
    decor: () => `<div class="tabs" role="tablist"><button role="tab" data-tab="motifs" aria-selected="${tab === 'motifs'}">Motifs</button><button role="tab" data-tab="papers" aria-selected="${tab === 'papers'}">Wallpaper</button></div>
      ${tab === 'motifs' ? `${ways(WAYS[way].c, 'data-shade')}<div class="sheet" data-scroll="motifs">${Object.entries(MOTIF_GROUPS).map(([g, ks]) => `<h2>${g}</h2><div class="motifs">${ks.map(k => `<button data-motif="${k}" title="${MOTIFS[k].name}" aria-label="${MOTIFS[k].name}" style="background-color:${backing(WAYS[way].c)}"><img alt="" src="${motifPic(k, WAYS[way].c)}"></button>`).join('')}</div>`).join('')}</div>`
        : `<div class="sheet" data-scroll="papers"><div class="papers"><button class="new" data-make>${icon.plus}<span>Make your own</span></button>${[...own].reverse().map(([id, p]) => sheet(id, p, p.c)).join('')}${Object.entries(PAPERS).map(([id, p]) => sheet(id, p, p.c)).join('')}</div><button class="quiet" data-paper="">Take wallpaper down</button></div>`}`,
    add: () => `<div class="things">${Object.keys(app.catalogue).map(t => thing(app, t)).join('')}</div>`,
    house: () => `${OPEN.map(([k, n, i, s]) => `<button class="rowy" role="switch" data-open="${k}" aria-checked="${!!app.open[k]}"><em>${icon[i]}</em><span><strong>${n}</strong><small>${s}</small></span></button>`).join('')}
      <button class="rowy" data-walk><em>${icon.walk}</em><span><strong>Walk inside</strong><small>See it at doll height</small></span></button>
      <div class="chips">${['house', ...app.rooms.map(r => r.id)].map(k => `<button class="chip" data-go="${k}">${app.views[k].name}</button>`).join('')}</div><button class="quiet" data-reset>Start over</button>`,
  };
  const self = {
    shade: () => WAYS[way].c,
    insets: () => ({ left: 0, right: 0, top: 40, bottom: 24 }),
    render() {
      const w = app.walking; for (const b of root.querySelectorAll('[data-menu]')) { b.hidden = w && b.dataset.menu !== 'decor'; b.setAttribute('aria-expanded', menu === b.dataset.menu); }
      $('.corner [data-undo]').hidden = !app.canUndo || w; $('.corner [data-walk]').hidden = !w;
      pop.hidden = !menu; if (menu) { pop.dataset.kind = menu; set(pop, views[menu]()); }
      const b = app.brush; bar.hidden = !b || !maker.hidden;
      if (b) { const t = app.tuning(), p = b.paper && paperBy(b.paper); set(bar, `<div class="held" style="${b.k ? `background:${backing(t.c)} url(${motifPic(b.k, t.c)}) center/80% no-repeat` : p ? paperCSS(p, t.c, 28) : 'background:var(--fill)'}"></div><strong>${t.name}</strong>
        ${b.k ? slide('Size', 'size', t.size, .4, 12, .1) + slide('Turn', 'turn', t.turn, -180, 180, 5) + (t.border ? '' : slide('Spacing', 'gap', t.gap, .8, 4, .05)) : p ? slide('Size', 'size', t.size, 1.5, 12, .1) : ''}
        ${b.k || p ? ways(t.c) + wells(t.c) : ''}${b.k ? `<button class="round" data-flip title="Mirror" aria-label="Mirror">${icon.flip}</button>` : ''}<button class="pill" data-done>Done</button>`); }
      bubble.hidden = !app.selected || app.dragging || !!menu;
      if (!bubble.hidden) {
        const d = app.describe(), p = d.active; bubble.classList.toggle('stamp', !!d.stamp);
        if (d.stamp) set(bubble, `<div class="parts"><button aria-pressed="true">${d.name}</button>${d.count > 1 ? `<button class="all" role="switch" data-whole aria-checked="${d.whole}">All ${d.count}</button>` : ''}</div>
          ${slide('Size', 'size', d.size, .4, 12, .1)}${slide('Turn', 'turn', d.turn, -180, 180, 5)}${d.gap ? slide('Spacing', 'gap', d.gap, .8, 4, .05) : ''}${ways(d.c)}${wells(d.c)}
          <div class="end"><button class="round" data-flip title="Mirror" aria-label="Mirror">${icon.flip}</button><button class="round" data-tool="copy" title="Make a copy" aria-label="Make a copy">${icon.copy}</button><button class="round" data-tool="remove" title="Remove" aria-label="Remove">${icon.remove}</button>${d.gap ? '' : '<button class="quiet" data-spread>Repeat all over</button>'}</div>`);
        else set(bubble, `${d.item ? `<div class="parts" data-scroll="parts">${d.parts.map(q => `<button data-part="${q.key}" aria-pressed="${q === p}">${d.parts.length > 1 ? q.label : d.name}</button>`).join('')}</div>` : `<div class="parts"><button data-part="${p.key}" aria-pressed="true">${p.label}</button></div>`}
          ${fabrics(p)}${dots(p)}${d.paper ? `<div class="hung"><h2>${d.paper.name}</h2>${slide('Size', 'size', d.paper.size, 1.5, 12, .1)}${ways(d.paper.c)}${wells(d.paper.c)}<button class="quiet" data-bare>Take wallpaper down</button></div>` : ''}${d.item || p.changed ? `<div class="end">${d.item ? toolButtons : ''}${p.changed ? '<button class="quiet" data-original>Original</button>' : ''}</div>` : ''}`);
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
    dismiss() { if (!maker.hidden) { maker.hidden = true; self.render(); return true; } if (!menu) return false; menu = null; self.render(); return true; },
  };
  root.firstElementChild.addEventListener('click', e => { const m = e.target.closest('[data-menu]')?.dataset.menu; if (m) { menu = menu === m ? null : m; self.render(); } });
  pop.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.tab) { tab = d.tab; return self.render(); } if (d.shade) { way = +d.shade; return self.render(); }
    if ('make' in d || d.edit) { menu = null; openMaker(maker, app, d.edit, () => self.render()); return self.render(); }
    if (!d.open) { menu = null; self.render(); }
  });
  return self;
}
