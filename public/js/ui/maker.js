// The pattern maker: arrange motifs on a square that repeats in every direction, then hang it as wallpaper.
import { MOTIFS, WAYS, own, patternCanvas } from '../motifs.js';
import { set, icon, motifPic, backing, ways, wells, slide, MOTIF_GROUPS } from './parts.js';

const TILE = 150; // one repeat on screen, in pixels; the board shows two by two
const wrap = i => { while (i.x < 0) { i.x++; i.y += i.lift; } while (i.x >= 1) { i.x--; i.y -= i.lift; } i.y -= Math.floor(i.y); };

export function openMaker(el, app, id, closed) {
  const old = own.get(id); // a new one starts with a small flower, so there is something to play with straight away
  const p = old ? structuredClone(old) : { name: 'My pattern', size: 4, drop: true, c: [...WAYS[0].c], items: [{ m: 'rosette', x: .5, y: .5, s: .4, r: 0, f: 0 }] };
  let pick = old ? null : 0, drag = null; const item = () => p.items[pick];
  el.hidden = false; el._html = null;
  el.innerHTML = `<header><strong>${old ? 'Change your pattern' : 'Make your own pattern'}</strong><button class="round" data-mk="close" title="Close" aria-label="Close">${icon.left ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6.500 6.500 11 11M17.500 6.500l-11 11"/></svg>' : ''}</button></header>
    <div class="board"><div class="mark" hidden></div></div><div class="strip">${Object.values(MOTIF_GROUPS).flat().map(k => `<button data-mk="add" data-k="${k}" title="${MOTIFS[k].name}" aria-label="Add ${MOTIFS[k].name}"><img alt="" src="${motifPic(k, p.c)}"></button>`).join('')}</div><div class="knobs"></div>
    <footer><button class="chip" data-mk="drop">Stagger rows</button><span></span>${old ? '<button class="quiet" data-mk="delete">Delete</button>' : ''}<button class="pill go" data-mk="save">Save and hang</button></footer>`;
  const $ = s => el.querySelector(s), board = $('.board'), mark = $('.mark'), knobs = $('.knobs');

  function draw() {
    const c = patternCanvas(p, p.c, TILE * 2); board.style.background = `${backing(p.c)} url(${c.toDataURL()}) 0 0/${TILE * (p.drop ? 2 : 1)}px ${TILE}px`;
    const i = item(); mark.hidden = !i; if (i) { const m = MOTIFS[i.m], k = i.s * TILE / 100; mark.style.cssText = `width:${m.w * k + 8}px;height:${m.h * k + 8}px;left:${i.x * TILE}px;top:${i.y * TILE}px;rotate:${i.r}rad`; }
  }
  function render() {
    draw(); const i = item(); $('[data-mk=drop]').setAttribute('aria-pressed', p.drop); $('[data-mk=save]').disabled = !p.items.length;
    set(knobs, i ? `<div class="line"><strong>${MOTIFS[i.m].name}</strong><span></span><button class="round" data-mk="flip" title="Mirror" aria-label="Mirror">${icon.flip}</button><button class="round" data-mk="copy" title="Make a copy" aria-label="Make a copy">${icon.copy}</button><button class="round" data-mk="remove" title="Remove" aria-label="Remove">${icon.remove}</button></div>
        ${slide('Size', 'size', i.s, .06, 1.2, .01, 'data-mi')}${slide('Turn', 'turn', Math.round(i.r * 180 / Math.PI), -180, 180, 5, 'data-mi')}${ways(i.c || p.c, 'data-mw')}${wells(i.c || p.c, 'data-mi')}`
      : `<p>${p.items.length ? 'Click a motif to change just that one. These colours change them all.' : 'Pick a motif above to begin.'}</p>${ways(p.c, 'data-mw')}${wells(p.c, 'data-mi')}`);
  }
  // Where on the repeat is this? Looks through the copies too, so any of them can be picked up.
  const spot = e => { const b = board.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * 2, (e.clientY - b.top) / b.height * 2]; };
  function under([x, y]) {
    for (let n = p.items.length - 1; n >= 0; n--) { const i = p.items[n], m = MOTIFS[i.m]; for (let col = -1; col <= 2; col++) for (let row = -2; row <= 2; row++) {
      const dx = x - i.x - col, dy = y - i.y - row - (p.drop && col & 1 ? .5 : 0), c = Math.cos(-i.r), s = Math.sin(-i.r), pad = .03;
      if (Math.abs(dx * c - dy * s) < m.w / 200 * i.s + pad && Math.abs(dx * s + dy * c) < m.h / 200 * i.s + pad) return { n, dx, dy };
    } } return null;
  }
  board.onpointerdown = e => { const s = spot(e), hit = under(s); pick = hit ? hit.n : null; if (hit) { const i = item(); drag = { x: s[0] - i.x, y: s[1] - i.y }; board.setPointerCapture(e.pointerId); } render(); e.preventDefault(); };
  board.onpointermove = e => { if (!drag) return; const [x, y] = spot(e), i = item(); i.x = x - drag.x; i.y = y - drag.y; draw(); };
  board.onpointerup = board.onpointercancel = () => { if (!drag) return; drag = null; const i = item(); i.lift = p.drop ? .5 : 0; wrap(i); delete i.lift; render(); };

  const close = () => { el.hidden = true; closed(); };
  const strip = () => el.querySelectorAll('.strip button').forEach(b => { b.firstChild.src = motifPic(b.dataset.k, p.c); b.style.backgroundColor = backing(p.c); });
  const tint = f => { const i = item(); if (i) i.c = f([...(i.c || p.c)]); else { p.c = f([...p.c]); p.items.forEach(q => delete q.c); strip(); } };
  el.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const a = b.dataset.mk, i = item(); e.stopPropagation();
    if (b.dataset.mw) tint(() => [...WAYS[b.dataset.mw].c]);
    else if (a === 'add') { // in the emptiest spot
      const free = []; for (let x = 0; x < 1; x += .125) for (let y = 0; y < 1; y += .125) free.push([Math.min(9, ...p.items.flatMap(q => [-1, 0, 1].flatMap(c => [-1, 0, 1].map(r => Math.hypot(q.x + c - x, q.y + r + (p.drop && c ? .5 : 0) - y) - q.s * .4)))), x, y]);
      const [, x, y] = free.sort((q, r) => r[0] - q[0])[0] || [0, .5, .5], m = MOTIFS[b.dataset.k]; p.items.push({ m: b.dataset.k, x, y, s: m.border ? 100 / m.w * 1.0005 : Math.max(.14, Math.min(.4, m.s / 10)), r: 0, f: 0 }); pick = p.items.length - 1;
    } else if (a === 'copy') { p.items.push({ ...structuredClone(i), x: (i.x + .2) % 1, y: (i.y + .12) % 1 }); pick = p.items.length - 1; }
    else if (a === 'flip') i.f = i.f ? 0 : 1; else if (a === 'remove') { p.items.splice(pick, 1); pick = null; } else if (a === 'drop') p.drop = !p.drop;
    else if (a === 'close') return close(); else if (a === 'delete') { app.dropPattern(id); return close(); } else if (a === 'save') { close(); return app.savePattern(p, old ? id : undefined); }
    render();
  };
  el.oninput = e => { const k = e.target.dataset.mi; if (!k) return; e.stopPropagation(); const i = item(), v = e.target.value; if (k === 'size') i.s = +v; else if (k === 'turn') i.r = v * Math.PI / 180; else tint(c => { c[+k[1]] = v; return c; }); draw(); };
  el.onchange = e => { if (e.target.dataset.mi) { e.stopPropagation(); render(); } };
  strip(); render();
}
