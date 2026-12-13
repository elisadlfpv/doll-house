import { set, reveal, fabrics, icon, SWATCHES } from './parts.js';

export const backdrop = '#e9e2dc';
export function mount(root, app) {
  root.innerHTML = `
  <header class="bar">
    <div class="group" role="group" aria-label="Open the house"><button data-open="panels">Front</button><button data-open="door">Door</button><button data-open="roof">Roof</button></div>
    <div class="group" role="group" aria-label="View"><select data-view aria-label="Go to"><option value="" hidden>Go to</option>${Object.entries(app.views).map(([k, v]) => `<option value="${k}">${v.name}</option>`).join('')}</select><button data-walk></button></div>
    <div class="group"><button data-undo>Undo</button><button data-reset>Start over</button></div>
  </header>
  <aside id="panel" aria-label="Colours"></aside>
  <div id="tools" hidden role="toolbar" aria-label="Selected furniture">${['left,Turn left', 'right,Turn right', 'copy,Make a copy', 'remove,Put away'].map(t => { const [k, n] = t.split(','); return `<button data-tool="${k}" title="${n}" aria-label="${n}">${icon[k]}</button>`; }).join('')}</div>
  <nav id="tray" aria-label="Furniture">${Object.entries(app.catalogue).map(([k, d]) => `<button data-add="${k}" title="From photo ${d.photo}"><img alt="" src="${app.thumbs[k]}">${d.name}</button>`).join('')}</nav>`;
  const $ = s => root.querySelector(s), panel = $('#panel'), tools = $('#tools');
  return {
    insets: () => ({ left: 0, right: innerWidth > 760 ? 290 : 0, top: 50, bottom: 140 }),
    render() {
      root.classList.toggle('walking', app.walking);
      for (const b of root.querySelectorAll('[data-open]')) b.setAttribute('aria-pressed', !!app.open[b.dataset.open]);
      $('[data-walk]').setAttribute('aria-pressed', app.walking); $('[data-walk]').textContent = app.walking ? 'Step outside' : 'Walk inside'; $('[data-undo]').disabled = !app.canUndo;
      const d = app.describe(), p = d.active;
      set(panel, `<h1>${d.name}</h1>
        <p class="note">${d.item ? (d.guess ? `From your photos. The ${d.guess} ${d.guess.includes(' and ') ? 'are guesses' : 'is a guess'}.` : 'From your photos.') : 'Click any wall, floor or piece to colour it.'}</p>
        <div class="parts" data-scroll="parts">${d.parts.map(q => `<button class="part" data-part="${q.key}" aria-pressed="${q === p}"><i style="${q.css}"></i>${q.label}</button>`).join('')}</div>
        <div class="pick"><h2>${p.label}</h2>${fabrics(p)}
          <div class="swatches">${SWATCHES.map(c => `<button data-color="${c}" aria-label="Colour ${c}" aria-pressed="${c === p.hex}" style="background:${c}"></button>`).join('')}</div>
          <div class="row"><label>Any colour <input type="color" value="${p.hex}"></label><button class="link" data-original>Original</button></div>
          ${d.item ? `<div class="row"><label>Turn <input type="range" data-turn min="0" max="345" step="15" value="${d.angle}"></label></div>` : ''}
        </div>`);
      reveal(panel); this.place();
    },
    tint(d) { panel.querySelector(`[data-part="${d.active.key}"] i`).style.cssText = d.active.css; },
    place() {
      const a = app.describe().item && !app.dragging ? app.anchorPoint() : null; tools.hidden = !a; if (!a) return;
      const w = tools.offsetWidth, lim = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
      tools.style.transform = `translate(${Math.round(lim(a.x - w / 2, 8, innerWidth - w - 8))}px, ${Math.round(lim(a.top - 54, 62, innerHeight - 190))}px)`;
    },
  };
}
