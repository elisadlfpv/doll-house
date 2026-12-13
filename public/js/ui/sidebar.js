// Version 2: a quiet white sidebar for the house and furniture, plus a small card while something is selected.
import { set, reveal, fabrics, dots, icon, toolButtons, OPEN, thing } from './parts.js';

export const backdrop = '#f6f5f4';
export function mount(root, app) {
  root.innerHTML = `<aside class="side"><div class="side-in" data-region></div><footer></footer></aside><section class="card" hidden aria-label="Colours"></section>`;
  const $ = s => root.querySelector(s), side = $('.side-in'), foot = $('footer'), card = $('.card'); let at = 'house';
  root.querySelector('.side').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.go) at = b.dataset.go; if ('reset' in b.dataset) at = 'house'; self.render(); });
  const self = {
    insets: () => ({ left: 236, right: 0, top: 24, bottom: 24 }),
    render() {
      set(side, `<button class="title" data-house="front">${icon.house}Dollhouse</button>
        <h2>Open</h2><ul>${OPEN.map(([k, n, i]) => `<li><button class="item" role="switch" data-open="${k}" aria-checked="${!!app.open[k]}">${icon[i]}${n}<b></b></button></li>`).join('')}</ul>
        <h2>Rooms</h2><ul>${[['house', 'Whole house'], ...app.rooms.map(r => [r.id, r.name])].map(([k, n]) => `<li><button class="item plain" data-go="${k}" aria-current="${!app.walking && at === k}">${n}</button></li>`).join('')}
          <li><button class="item plain" data-walk aria-current="${app.walking}">${app.walking ? 'Step outside' : 'Walk inside'}</button></li></ul>
        <h2>Furniture</h2><div class="things">${Object.keys(app.catalogue).map(t => thing(app, t)).join('')}</div>`);
      set(foot, `<button class="quiet" data-undo ${app.canUndo ? '' : 'disabled'}>Undo</button><button class="quiet" data-reset>Start over</button>`);
      card.hidden = !app.selected || app.dragging; if (card.hidden) return;
      const d = app.describe(), p = d.active;
      set(card, `<div class="head"><strong>${d.name}</strong><button class="round" data-close title="Done" aria-label="Done">${icon.close}</button></div>
        ${d.parts.length > 1 ? `<div class="list" data-scroll="parts">${d.parts.map(q => `<button class="item" data-part="${q.key}" aria-pressed="${q === p}"><i style="${q.css}"></i>${q.label}</button>`).join('')}</div>` : ''}
        ${fabrics(p)}${dots(p)}<div class="end">${d.item ? toolButtons : ''}${p.changed ? '<button class="quiet" data-original>Original</button>' : ''}</div>`);
      reveal(card);
    },
    tint(d) { const i = card.querySelector(`[data-part="${d.active.key}"] i`); if (i) i.style.cssText = d.active.css; },
  };
  return self;
}
