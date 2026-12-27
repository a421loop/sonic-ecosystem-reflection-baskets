/* markdown while you write: the marks go away and you see what they mean.
   # ## ###   - * +   1.   - [ ]   >   ---   ```   **bold**   *italic*   ~~struck~~   `code`   [words](address) */
const MD = ({ body, title, off, block, caret, letters, tidy, changed, mk }) => {
  const run = (c, v) => document.execCommand(c, false, v), turn = tag => run('formatBlock', tag);
  // the line the caret is in, and what is written before it
  const here = () => { const s = getSelection(), el = block(); if (!el || !s.isCollapsed) return null; const r = document.createRange(); r.selectNodeContents(el); r.setEnd(s.anchorNode, s.anchorOffset); const d = mk('div'); d.append(r.cloneContents()); return { el, r, t: letters(d).text, all: letters(el).text.replace(/\n$/, '') }; };
  const pickOut = (el, a, b) => { const L = letters(el), r = document.createRange(), s = getSelection(); r.setStart(...L.at(a)); r.setEnd(...L.at(b, true)); s.removeAllRanges(); s.addRange(r); };
  const wipe = a => { if (!a.t) return; const s = getSelection(); s.removeAllRanges(); s.addRange(a.r); run('delete'); };
  const done = () => { TEXT.number(body); tidy(); changed(); };
  const list = (kind, x) => { let b = block(); if (b && b.nodeName !== 'LI') { if (b.nodeName !== 'P') turn('p'); run(kind); tidy(); b = block(); } if (b && x != null) b.dataset.x = x; };
  const rule = el => { const h = mk('hr'), p = mk('p'); p.append(mk('br')); el.replaceWith(h, p); caret(p); done(); };

  body.addEventListener('beforeinput', e => { if (off() || e.inputType !== 'insertText' || e.isComposing) return; const a = here(); if (!a) return; const N = a.el.nodeName;
    if (e.data === '-' && N === 'P' && /^(--|\u2014)$/.test(a.all) && a.t === a.all) { e.preventDefault(); rule(a.el); return; }
    if (e.data !== ' ' || N === 'PRE') return; let m; const go = f => { e.preventDefault(); wipe(a); f(); done(); };
    if (m = a.t.match(/^\[([ xX]?)\]$/)) return go(() => list('insertUnorderedList', /x/i.test(m[1]) ? 1 : 0)); if (N === 'LI') return;
    if (m = a.t.match(/^#{1,6}$/)) go(() => turn('h' + Math.min(3, m[0].length))); else if (/^[-*+]$/.test(a.t)) go(() => list('insertUnorderedList')); else if (/^\d{1,3}[.)]$/.test(a.t)) go(() => list('insertOrderedList')); else if (a.t === '>') go(() => turn('blockquote')); });

  // inside a line, when the last mark is written
  const IN = [[/(^|[^\\*])\*\*\*([^\s*](?:[^*\n]*[^\s*])?)\*\*\*$/, 3, ['bold', 'italic']], [/(^|[^\\*])\*\*([^\s*](?:[^*\n]*[^\s*])?)\*\*$/, 2, ['bold']], [/(^|[^\\\w_])__([^\s_](?:[^_\n]*[^\s_])?)__$/, 2, ['bold']], [/(^|[^\\*\w])\*([^\s*](?:[^*\n]*[^\s*])?)\*$/, 1, ['italic']], [/(^|[^\\\w_/])_([^\s_](?:[^_\n]*[^\s_])?)_$/, 1, ['italic']], [/(^|[^\\~])~~([^\s~](?:[^~\n]*[^\s~])?)~~$/, 2, ['strikeThrough']], [/(^|[^\\`])`([^`\n]+)`$/, 1, ['code']]];
  let busy = false;
  body.addEventListener('input', e => { TEXT.number(body); if (busy || off() || e.isComposing || !/^insert(Text|CompositionText)$/.test(e.inputType) || !/[*_~`) ]$/.test(e.data || '')) return; const a = here(); if (!a || a.el.nodeName === 'PRE' || getSelection().anchorNode.parentNode.closest('code')) return; const end = a.t.length; if (e.data !== '`' && (a.t.replace(/\\`/g, '').match(/`/g) || []).length % 2) return; /* code that is not finished yet */ let m; busy = true;
    try {
      if (e.data.endsWith(' ')) { if ((m = a.t.match(/(^|[\s(])(https?:\/\/[^\s<>]*[^\s<>.,;:!?)"'])([.,;:!?)"']*) $/)) && !a.r.cloneContents().querySelector('a:last-child')) { const at = m.index + m[1].length; pickOut(a.el, at, at + m[2].length); run('createLink', m[2]); caretAt(end); changed(); } return; }
      if (m = a.t.match(/(^|[^\\!])\[([^\[\]\n]+)\]\(([^\s()]+)\)$/)) { const u = TEXT.url(m[3]); if (u) { strip(m, 1, m[3].length + 3); run('createLink', u); after(); } return; }
      for (const [re, n, how] of IN) if (m = a.t.match(re)) { strip(m, n, n); if (how[0] === 'code') { const c = mk('code', '', getSelection().toString()); run('insertHTML', c.outerHTML + '\u200b'); run('delete'); /* at the end of a line chrome keeps the code only if something follows it */ changed(); return; } for (const h of how) if (h !== 'bold' || !/^H/.test(block().nodeName)) run(h); after(how); return; }
    } finally { busy = false; } });
  const caretAt = i => { const L = letters(block()); getSelection().collapse(...L.at(i, true)); };
  // takes the marks away and leaves the words between them selected
  function strip(m, a, z){ const from = m.index + m[1].length, to = m.index + m[0].length, el = block(); pickOut(el, to - z, to); run('delete'); pickOut(block(), from, from + a); run('delete'); pickOut(block(), from, to - a - z); }
  function after(how = []){ const s = getSelection(); s.collapseToEnd(); for (const h of how) if ((h !== 'bold' || !/^H/.test(block().nodeName)) && document.queryCommandState(h)) run(h); changed(); }

  body.addEventListener('keydown', e => { if (off() || e.isComposing || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return; const a = here(); if (!a) return; const el = a.el, N = el.nodeName, li = N === 'LI', last = a.t === a.all;
    if (e.key === 'Tab') { if (N === 'PRE') { e.preventDefault(); run('insertText', '  '); return; } if (!li) return; e.preventDefault(); const p = el.previousElementSibling, n = +el.dataset.n || 0, to = e.shiftKey ? Math.max(0, n - 1) : p ? Math.min(5, (+p.dataset.n || 0) + 1, n + 1) : 0; if (to) el.dataset.n = to; else delete el.dataset.n; done(); return; }
    if (e.key === 'Backspace' && !a.t && !e.shiftKey) { if (/^(H[1-3]|BLOCKQUOTE|PRE)$/.test(N)) { e.preventDefault(); turn('p'); done(); } else if (li) { e.preventDefault(); if (+el.dataset.n > 1) el.dataset.n--; else if (el.dataset.n) delete el.dataset.n; else if (el.dataset.x) delete el.dataset.x; else { run(el.parentNode.nodeName === 'OL' ? 'insertOrderedList' : 'insertUnorderedList'); fix(); } done(); } return; }
    if (e.key !== 'Enter' || e.shiftKey) return;
    if (N === 'P' && last && /^(---|\*\*\*|___)$/.test(a.all)) { e.preventDefault(); rule(el); return; }
    if (N === 'P' && last && /^```[\w+#-]*$/.test(a.all)) { e.preventDefault(); wipe(a); turn('pre'); done(); return; }
    if (N === 'PRE') { e.preventDefault(); if (/\n$/.test(a.t) && last || /\n$/.test(a.t) && !a.all.slice(a.t.length).trim()) { while (el.lastChild && (el.lastChild.nodeName === 'BR' || !el.lastChild.data)) el.lastChild.remove(); if (!el.firstChild) el.append(mk('br')); const p = mk('p'); p.append(mk('br')); el.after(p); caret(p); done(); } else run('insertLineBreak'); return; }
    if (N === 'BLOCKQUOTE' && !a.all) { e.preventDefault(); turn('p'); done(); return; }
    if (li && !a.all && el.dataset.n) { e.preventDefault(); if (+el.dataset.n > 1) el.dataset.n--; else delete el.dataset.n; done(); return; }
    if (li && el.dataset.x) setTimeout(() => { const b = block(); if (b && b !== el && b.nodeName === 'LI' && b.dataset.x === '1') { b.dataset.x = 0; changed(); } }); });
  // a line taken out of a list is a paragraph again
  const fix = () => { const s = getSelection(), n = s.anchorNode, o = s.anchorOffset; if (n && (n === body || n.parentNode === body) && !block()) { turn('p'); if (!block() && n.parentNode === body) { const p = mk('p'); n.before(p); p.append(n); s.collapse(n, o); } } };

  // a box to tick
  body.addEventListener('click', e => { const l = e.target.closest('li[data-x]'); if (!l || off() || e.clientX >= l.getBoundingClientRect().left) return; l.dataset.x = l.dataset.x === '1' ? 0 : 1; changed(); });
  title.addEventListener('input', () => { const v = title.value.replace(/^#{1,6}\s+/, ''); if (v !== title.value) { title.value = v; title.dispatchEvent(new Event('input', { bubbles: true })); } });
};
