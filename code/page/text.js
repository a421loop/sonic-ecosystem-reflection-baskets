/* a piece's body is kept as plain blocks, never as HTML:
   { t: 'p' | 'h' | 'ul' | 'ol', r: [{ s: 'words', b: 1, i: 1, u: 'https://…' }] }  or  { t: 'img', a: 'asset id' }  or  a sound, see sound.js */
const TEXT = (() => {
  const BLOCK = /^(P|DIV|H[1-6]|LI|UL|OL|BLOCKQUOTE|SECTION|ARTICLE|HEADER|FOOTER|MAIN|TABLE|TBODY|THEAD|TR|TD|TH|PRE|FIGURE|FIGCAPTION|HR|DL|DT|DD)$/, SKIP = /^(SCRIPT|STYLE|TITLE|META|LINK|TEMPLATE|SVG|HEAD|NOSCRIPT)$/i;
  const safe = u => /^(https?:\/\/|mailto:)/i.test(u || '') ? u : '', okId = a => /^[\w-]{8,80}$/.test(a || '');

  function read(root, pasted){
    const out = []; let cur = null;
    const flush = () => { if (cur && cur.r.length) { const l = cur.r[cur.r.length - 1]; l.s = l.s.replace(pasted ? /\s+$/ : /\n$/, ''); if (!l.s) cur.r.pop(); if (cur.r.length || !pasted) out.push(cur); } cur = null; };
    const add = (s, f, t) => { if (!cur) { if (pasted && !s.trim()) return; cur = { t, r: [] }; } const l = cur.r[cur.r.length - 1];
      if (l && !l.b === !f.b && !l.i === !f.i && (l.u || '') === (f.u || '')) l.s += s; else { const o = { s }; if (f.b) o.b = 1; if (f.i) o.i = 1; if (f.u) o.u = f.u; cur.r.push(o); } };
    const walk = (n, f, t) => { for (const c of n.childNodes) {
      if (c.nodeType === 3) { const s = pasted ? c.data.replace(/[ \t\r\n]+/g, ' ') : c.data; if (s) add(s, f, t); continue; }
      if (c.nodeType !== 1 || SKIP.test(c.nodeName)) continue; const N = c.nodeName;
      if (c.classList.contains('snd')) { const b = !pasted && c._b && SOUND.read(c); if (b) { flush(); out.push(b); } continue; }
      if (N === 'BR') { add('\n', f, t); continue; }
      if (N === 'IMG') { const a = !pasted && c.dataset.a; if (okId(a)) { flush(); out.push({ t: 'img', a }); } continue; }
      const st = c.style || {}, w = st.fontWeight, g = { ...f }, head = /^H[1-6]$/.test(N);
      if (/^(B|STRONG)$/.test(N) || w === 'bold' || +w >= 600) g.b = 1; if (w === 'normal' || (w && +w < 600)) delete g.b;
      if (/^(I|EM|CITE)$/.test(N) || st.fontStyle === 'italic') g.i = 1; if (N === 'A' && safe(c.getAttribute('href'))) g.u = c.getAttribute('href');
      if (!BLOCK.test(N)) { walk(c, g, t); continue; }
      const T = head ? 'h' : N === 'LI' ? (c.parentNode.nodeName === 'OL' ? 'ol' : 'ul') : t; if (head) delete g.b;
      flush(); const n0 = out.length; walk(c, g, T); flush();
      if (!pasted && out.length === n0 && /^(P|DIV|H\d|LI)$/.test(N)) out.push({ t: T, r: [] }); } };
    walk(root, {}, 'p'); flush(); return out;
  }
  function draw(blocks){
    const F = document.createDocumentFragment(); let list = null;
    for (const b of blocks || []) {
      if (b.t === 'img') { list = null; if (!okId(b.a)) continue; F.append(SOUND.pic(b)); continue; }
      if (b.t === 'snd') { list = null; if (SOUND.clean(b)) F.append(SOUND.draw(b)); continue; }
      let el; if (b.t === 'ul' || b.t === 'ol') { if (!list || list.nodeName !== b.t.toUpperCase()) { list = document.createElement(b.t); F.append(list); } el = document.createElement('li'); list.append(el); } else { list = null; el = document.createElement(b.t === 'h' ? 'h2' : 'p'); F.append(el); }
      for (const r of b.r || []) { let at = el; if (safe(r.u)) { const a = document.createElement('a'); a.href = r.u; at.append(a); at = a; } if (r.b) { const x = document.createElement('b'); at.append(x); at = x; } if (r.i) { const x = document.createElement('i'); at.append(x); at = x; }
        String(r.s).split('\n').forEach((s, k) => { if (k) at.append(document.createElement('br')); if (s) at.append(s); }); }
      if (!el.textContent || /\n$/.test((b.r[b.r.length - 1] || {}).s || '')) el.append(document.createElement('br')); }
    return F;
  }
  const solid = b => b.t === 'img' || b.t === 'snd';   // not words
  const line = b => (b.r || []).map(r => r.s).join('');
  const plain = blocks => { let n = 0; return (blocks || []).filter(b => !solid(b)).map((b, i, a) => { n = b.t === 'ol' ? n + 1 : 0; const li = /l$/.test(b.t), nx = a[i + 1]; return (b.t === 'ul' ? '• ' : b.t === 'ol' ? n + '. ' : '') + line(b) + (li && nx && nx.t === b.t ? '\n' : '\n\n'); }).join('').trim(); };
  const md = (title, blocks) => { let n = 0; const mark = r => { const m = r.s.match(/^(\s*)([\s\S]*?)(\s*)$/), k = (r.b ? '**' : '') + (r.i ? '*' : ''); let s = m[2]; if (!s) return r.s; s = k + s + k.split('').reverse().join(''); return m[1] + (r.u ? '[' + s + '](' + r.u + ')' : s) + m[3]; };
    return (title ? '# ' + title + '\n\n' : '') + (blocks || []).filter(b => !solid(b)).map((b, i, a) => { n = b.t === 'ol' ? n + 1 : 0; const nx = a[i + 1]; return (b.t === 'h' ? '## ' : b.t === 'ul' ? '- ' : b.t === 'ol' ? n + '. ' : '') + (b.r || []).map(mark).join('').replace(/\n/g, '  \n') + (/l$/.test(b.t) && nx && nx.t === b.t ? '\n' : '\n\n'); }).join('').trim() + '\n'; };
  const words = s => (s.match(/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu) || []).length;
  // tags, by obsidian's rules: # then letters, numbers, - _ or / with no space, not only numbers, and nothing but a space before the #. case does not matter
  const TAG = /(^|\s)#([\p{L}\p{M}\p{N}\p{Extended_Pictographic}\u200d\ufe0f_\/-]+)/gu;
  const find = s => [...s.matchAll(TAG)].map(m => { const name = m[2].replace(/\/+$/, ''); return { at: m.index + m[1].length, name, len: name.length + 1 }; }).filter(t => t.name && t.name[0] !== '/' && /[^\d\/]/.test(t.name));
  const tags = blocks => { const m = new Map(); for (const b of blocks || []) if (!solid(b)) for (const t of find(line(b))) if (!m.has(t.name.toLowerCase())) m.set(t.name.toLowerCase(), t.name); return m; };
  return { solid, read, draw, plain, md, words, line, safe, find, tags };
})();
