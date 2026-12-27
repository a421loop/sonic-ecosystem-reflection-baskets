/* metadata: a yellow patch under the writing with up to three things in it. the ones left empty are not shown and not kept
   { t: 'meta', context, media, feeling, o: ['feeling', 'context'] }
   the names to choose from always come in the same order. what is written stays in the order it was chosen (o, only kept when it is a different one) */
const META = (() => {
  const mk = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; };
  const PARTS = [['context', 'body/context'], ['media', 'lingerings'], ['feeling', 'feeling']];
  let O = { page: () => 'julie', canWrite: () => false, changed(){}, hold(){} };
  const order = b => [...new Set([...(Array.isArray(b.o) ? b.o : []), ...PARTS.map(p => p[0])])].filter(k => PARTS.some(p => p[0] === k) && b[k]), called = k => PARTS.find(p => p[0] === k)[1];
  const clean = b => { const o = { t: 'meta' }; for (const [k] of PARTS) if (b && typeof b[k] === 'string' && b[k].trim()) o[k] = b[k].trim().slice(0, 2000); if (Object.keys(o).length < 2) return null; const l = order({ ...o, o: b.o }); if (l.join() !== order(o).join()) o.o = l; return Object.assign(o, SOUND.cleanAt(b)); };
  const lines = b => order(b).map(k => [called(k), b[k]]);

  function draw(b0){
    const v = { t: 'meta', ...SOUND.cleanAt(b0), ...clean(b0) }, e = mk('div', 'meta'), cv = mk('canvas'), inn = mk('div'), can = O.canWrite(), open = new Set(order(v)); let more = !open.size;
    e.contentEditable = 'false'; e._b = v; e.append(cv, inn); SOUND.label(e, v); let was = '';
    e._paint = () => { const w = e.offsetWidth, h = e.offsetHeight, name = PAINT.combo(O.page()).bg === PAINT.combo('wildest yolk').bg ? 'cloth' : 'wildest yolk', k = [w, h, name].join(); if (w < 40 || k === was) return; was = k; e.style.color = PAINT.scrap(cv, w, h, name, 'meta', false, .12).text; e._label.dress(name); }; new ResizeObserver(e._paint).observe(e);
    const btn = (t, f) => { const x = mk('button', 'nm', t); x.type = 'button'; x.onclick = z => { z.stopPropagation(); f(); }; return x; };
    const go = focus => { inn.replaceChildren(); v.o = [...open]; for (const k of open) { const name = called(k), l = mk('div', 'ln'), w = mk('div', 'w', v[k] || ''); l.append(mk('b', '', name), w); inn.append(l); if (!can) continue;
        w.contentEditable = 'plaintext-only'; if (w.contentEditable !== 'plaintext-only') w.contentEditable = 'true'; w.spellcheck = false; w.dataset.h = 'write here'; w.setAttribute('role', 'textbox'); w.setAttribute('aria-label', name);
        w.oninput = () => { const s = w.innerText.replace(/\n$/, ''); if (!s.trim()) w.textContent = ''; v[k] = s; O.changed(); };
        w.onkeydown = x => { if (x.isComposing) return; if ((x.ctrlKey || x.metaKey) && x.key.toLowerCase() === 'a') { x.preventDefault(); getSelection().selectAllChildren(w); /* otherwise it takes the whole page */ } else if (x.key === 'Enter' && !x.shiftKey) { x.preventDefault(); w.blur(); tidy(true); } else if (x.key === 'Escape') { w.blur(); tidy(); } };
        w.onpaste = x => { x.preventDefault(); document.execCommand('insertText', false, x.clipboardData.getData('text/plain')); };
        if (focus === k) requestAnimationFrame(() => { w.focus({ preventScroll: true }); const s = getSelection(); s.selectAllChildren(w); s.collapseToEnd(); }); }
      const left = PARTS.filter(([k]) => !open.has(k)); if (!can || !left.length) return; const m = mk('div', 'more'); if (more) for (const [k, name] of left) m.append(btn(name, () => { open.add(k); more = false; go(k); })); else { const p = btn('+', () => { more = true; go(); }); p.setAttribute('aria-label', 'add more'); m.append(p); } inn.append(m); };
    // the ones with nothing in them go away, and so does a patch with nothing in it
    const tidy = next => { for (const k of [...open]) if (!(v[k] || '').trim()) { open.delete(k); delete v[k]; } if (!open.size && !next) { e.remove(); O.changed(); return; } more = !!next || !open.size; go(); };
    e._more = () => { more = true; go(); }; go(); if (!can) return e;
    // typing in here is not typing on the page
    for (const k of ['input', 'beforeinput', 'keydown', 'keyup', 'paste', 'click', 'drop']) e.addEventListener(k, x => x.stopPropagation());
    O.hold(e, e);
    const away = x => { if (!e.isConnected) { if (e._was) document.removeEventListener('pointerdown', away); return; } e._was = true; if (e.contains(x.target) || x.target.closest('.card, .ib') || !open.size && !more) return; if (more || [...open].some(k => !(v[k] || '').trim())) tidy(); }; document.addEventListener('pointerdown', away);
    return e; }
  return { clean, lines, draw, set: o => { O = { ...O, ...o }; }, repaint: () => document.querySelectorAll('.meta').forEach(e => e._paint && e._paint()) };
})();
