/* a piece's body is kept as plain blocks, never as HTML:
   { t: 'p' | 'h' | 'ul' | 'ol' | 'q' | 'code', n: how big a heading is (1 or 3, otherwise 2) or how deep a list line is, x: 0 | 1 for a box to tick, or  { t: 'hr' },
     r: [{ s: 'words', b: 1, i: 1, d: struck through, c: code, u: 'https://…', k: tied to a sound, a picture or a video, see ties.js }] }  or  { t: 'img', a: 'asset id', on: [{ x, y, s: 'words on top of it' }] }  or  a sound, a video or something from a link (web), see sound.js  or  metadata, see meta.js */
const TEXT = (() => {
  const BLOCK = /^(P|DIV|H[1-6]|LI|UL|OL|BLOCKQUOTE|SECTION|ARTICLE|HEADER|FOOTER|MAIN|TABLE|TBODY|THEAD|TR|TD|TH|PRE|FIGURE|FIGCAPTION|HR|DL|DT|DD)$/, SKIP = /^(SCRIPT|STYLE|TITLE|META|LINK|TEMPLATE|SVG|HEAD|NOSCRIPT)$/i;
  const safe = u => /^(https?:\/\/|mailto:)/i.test(u || '') ? u : '', okId = a => /^[\w-]{8,80}$/.test(a || '');

  // tied words. a is what they are tied to, in the color c. from f to t seconds is a part of a sound, without them it is the whole thing: a picture, a video or a sound
  const tint = k => typeof k.c === 'string' && COLORS.some(x => x[0] === k.c) && { c: k.c };
  // where a thread was pulled to, up to 16 places: how far along the straight line between its two ends, and how far beside it. both are parts of the length of that line, so the shape stays when an end moves
  const bends = s => String(s || '').split('/').slice(0, 16).map(x => x.split(':').map(Number)).filter(x => x.length === 2 && x.every(n => Number.isFinite(n) && Math.abs(n) < 100)), joinBends = l => l.map(p => p.map(n => Math.round(n * 1e4) / 1e4).join(':')).join('/');
  // the other ends of threads, see threads.js. f is a moment of a sound, b its bends
  const ends = s => String(s || '').split(';').slice(0, 40).map(x => { const [a, f, z] = x.split(','), b = joinBends(bends(z)); return { a, ...(b && { b }), ...(f && +f >= 0 && +f < 864e2 && { f: +f }) }; }).filter(x => okId(x.a)), joinEnds = l => l.map(x => x.a + (x.f == null && !x.b ? '' : ',' + (x.f ?? '')) + (x.b ? ',' + x.b : '')).join(';');
  const tie = k => { const o = tied(k), b = o && joinBends(bends(k.b)), m = k && joinEnds(ends(k.m)); return o || m || (k && okId(k.i)) ? { ...o, ...(b && { b }), ...(okId(k.i) && { i: k.i }), ...(m && { m }) } : null; };
  const tied = k => k && okId(k.a) && k.f == null && k.t == null ? { a: k.a, ...tint(k) } : k && okId(k.a) && +k.t > +k.f && +k.f >= 0 && +k.t < 864e2 ? { a: k.a, f: +k.f, t: +k.t, ...tint(k) } : null, sameTie = (a, b) => a === b || (!!a && !!b && a.a === b.a && a.f === b.f && ['t', 'c', 'i', 'm', 'b'].every(n => a[n] === b[n]));

  const item = (c, pasted) => { let n = +c.dataset.n || 0, x = c.dataset.x; if (pasted) { for (let e = c.parentNode.parentNode; e; e = e.parentNode) if (/^[UO]L$/.test(e.nodeName)) n++; const k = c.querySelector('input[type=checkbox]'); if (k) x = k.hasAttribute('checked') ? 1 : 0; }
    return { t: c.parentNode.nodeName === 'OL' ? 'ol' : 'ul', ...(n > 0 && { n: Math.min(5, n) }), ...(x != null && { x: +x ? 1 : 0 }) }; };
  // the numbers of a numbered list, counted for each depth
  const count = () => { const at = []; let was = ''; return b => { if (!b || !/^[uo]l$/.test(b.t)) { at.length = 0; was = ''; return 0; } const n = b.n || 0; if (at.length > n + 1) at.length = n + 1; if (was !== b.t && !n) at.length = 0; if (!n) was = b.t; return at[n] = (at[n] || 0) + 1; }; };
  const number = root => { for (const l of root.querySelectorAll('ol')) { const c = count(); for (const e of l.children) if (e.nodeName === 'LI') { const v = c({ t: 'ol', n: +e.dataset.n || 0 }); if (e.value !== v) e.value = v; } } };
  function read(root, pasted){
    const out = []; let cur = null;
    const flush = () => { if (cur && cur.r.length) { const l = cur.r[cur.r.length - 1]; l.s = l.s.replace(pasted ? /\s+$/ : /\n$/, ''); if (!l.s) cur.r.pop(); if (cur.r.length || !pasted) out.push(cur); } cur = null; };
    const add = (s, f, t) => { if (t.t === 'code') f = {}; if (!cur) { if (pasted && !s.trim()) return; cur = { ...t, r: [] }; } const l = cur.r[cur.r.length - 1];
      if (l && !l.b === !f.b && !l.i === !f.i && !l.d === !f.d && !l.c === !f.c && (l.u || '') === (f.u || '') && sameTie(l.k, f.k)) l.s += s; else { const o = { s }; if (f.b) o.b = 1; if (f.i) o.i = 1; if (f.d) o.d = 1; if (f.c) o.c = 1; if (f.u) o.u = f.u; if (f.k) o.k = f.k; cur.r.push(o); } };
    const walk = (n, f, t) => { for (const c of n.childNodes) {
      if (c.nodeType === 3) { const s = pasted && t.t !== 'code' ? c.data.replace(/[ \t\r\n]+/g, ' ') : c.data; if (s) add(s, f, t); continue; }
      if (c.nodeType !== 1 || SKIP.test(c.nodeName)) continue; const N = c.nodeName;
      if (c.classList.contains('snd')) { const b = !pasted && c._b && SOUND.read(c); if (b) { flush(); out.push(b); } continue; }
      if (c.classList.contains('meta')) { const b = !pasted && c._b && META.clean(c._b); if (b) { flush(); out.push(b); } continue; }
      if (c._b && c._b.t === 'web') { const b = !pasted && SOUND.cleanWeb(c._b); if (b) { flush(); out.push(b); } continue; }
      if (c.classList.contains('vid')) { const b = !pasted && c._b && SOUND.cleanVid(c._b); if (b) { flush(); out.push(b); } continue; }
      if (c.classList.contains('pic') && c._b) { if (!pasted) { flush(); out.push(SOUND.cleanPic(c._b)); } continue; }
      if (N === 'HR') { flush(); out.push({ t: 'hr' }); continue; }
      if (N === 'BR') { add('\n', f, t); continue; }
      if (N === 'IMG') { const a = !pasted && c.dataset.a; if (okId(a)) { flush(); out.push({ t: 'img', a }); } continue; }
      const st = c.style || {}, w = st.fontWeight, g = { ...f }, head = /^H[1-6]$/.test(N);
      if (/^(B|STRONG)$/.test(N) || w === 'bold' || +w >= 600) g.b = 1; if (w === 'normal' || (w && +w < 600)) delete g.b;
      if (/^(I|EM|CITE)$/.test(N) || st.fontStyle === 'italic') g.i = 1; if (/^(S|STRIKE|DEL)$/.test(N) || /line-through/.test(st.textDecoration || '')) g.d = 1; if (/^(CODE|KBD|SAMP|TT)$/.test(N)) g.c = 1; if (N === 'U' && c.classList.contains('tie')) { const k = tie(c.dataset); if (k) g.k = k; } if (N === 'A' && safe(c.getAttribute('href'))) g.u = c.getAttribute('href');
      if (!BLOCK.test(N)) { walk(c, g, t); continue; }
      const T = head ? { t: 'h', ...(N === 'H1' ? { n: 1 } : N !== 'H2' && { n: 3 }) } : N === 'LI' ? item(c, pasted) : N === 'BLOCKQUOTE' ? { t: 'q' } : N === 'PRE' ? { t: 'code' } : t; if (head) delete g.b;
      flush(); const n0 = out.length; walk(c, g, T); flush();
      if (!pasted && out.length === n0 && /^(P|DIV|H\d|LI|BLOCKQUOTE|PRE)$/.test(N)) out.push({ ...T, r: [] }); } };
    walk(root, {}, { t: 'p' }); flush(); return out;
  }
  function draw(blocks){
    const F = document.createDocumentFragment(); let list = null;
    for (const b of blocks || []) {
      if (b.t === 'img') { list = null; if (!okId(b.a)) continue; F.append(SOUND.pic(b)); continue; }
      if (b.t === 'snd') { list = null; if (SOUND.clean(b)) F.append(SOUND.draw(b)); continue; }
      if (b.t === 'vid') { list = null; if (SOUND.cleanVid(b)) F.append(SOUND.vid(b)); continue; }
      if (b.t === 'web') { list = null; if (SOUND.cleanWeb(b)) F.append(SOUND.web(b)); continue; }
      if (b.t === 'meta') { list = null; F.append(META.draw(b)); continue; }
      if (b.t === 'hr') { list = null; F.append(document.createElement('hr')); continue; }
      let el; if (b.t === 'ul' || b.t === 'ol') { if (!list || list.nodeName !== b.t.toUpperCase()) { list = document.createElement(b.t); F.append(list); } el = document.createElement('li'); if (b.n) el.dataset.n = b.n; if (b.x != null) el.dataset.x = b.x; list.append(el); } else { list = null; el = document.createElement(b.t === 'h' ? 'h' + (b.n || 2) : b.t === 'q' ? 'blockquote' : b.t === 'code' ? 'pre' : 'p'); F.append(el); }
      for (const r of b.r || []) { let at = el; const k = tie(r.k); if (k) { const x = document.createElement('u'); x.className = 'tie'; Object.assign(x.dataset, k); at.append(x); at = x; } if (safe(r.u)) { const a = document.createElement('a'); a.href = r.u; at.append(a); at = a; } if (r.b) { const x = document.createElement('b'); at.append(x); at = x; } for (const k of ['i', 'd', 'c']) if (r[k]) { const x = document.createElement({ i: 'i', d: 's', c: 'code' }[k]); at.append(x); at = x; }
        String(r.s).split('\n').forEach((s, k) => { if (k) at.append(document.createElement('br')); if (s) at.append(s); }); }
      if (!el.textContent || /\n$/.test((b.r[b.r.length - 1] || {}).s || '')) el.append(document.createElement('br')); }
    number(F); return F;
  }
  const solid = b => b.t === 'img' || b.t === 'snd' || b.t === 'vid' || b.t === 'web' || b.t === 'hr' || b.t === 'meta';   // not words
  const onTop = blocks => (blocks || []).flatMap(b => b.t === 'meta' ? META.lines(b).map(x => x[1]) : [b.t !== 'snd' && b.n, ...(b.on || []).map(o => o.s)].filter(Boolean)).join(' ');   // the words on pictures and videos, and in the metadata
  const line = b => (b.r || []).map(r => r.s).join('');
  const plain = blocks => { const c = count(); return (blocks || []).filter(b => !solid(b)).map((b, i, a) => { const n = c(b); const li = /^[uo]l$/.test(b.t), nx = a[i + 1]; return '  '.repeat(li && b.n || 0) + (b.x != null ? (b.x ? '[x] ' : '[ ] ') : b.t === 'ul' ? '• ' : b.t === 'ol' ? n + '. ' : '') + line(b) + (li && nx && /^[uo]l$/.test(nx.t) ? '\n' : '\n\n'); }).join('').trim(); };
  const md = (title, blocks) => { const c = count(), mark = r => { const m = r.s.match(/^(\s*)([\s\S]*?)(\s*)$/), k = (r.b ? '**' : '') + (r.i ? '*' : '') + (r.d ? '~~' : '') + (r.c ? '`' : ''); let s = m[2]; if (!s) return r.s; s = k + s + k.split('').reverse().join(''); return m[1] + (r.u ? '[' + s + '](' + r.u + ')' : s) + m[3]; };
    return (title ? '# ' + title + '\n\n' : '') + (blocks || []).filter(b => !solid(b) || b.t === 'hr' || b.t === 'meta' || b.t === 'web').map((b, i, a) => { const n = c(b), nx = a[i + 1], li = /^[uo]l$/.test(b.t); if (b.t === 'hr') return '---\n\n'; if (b.t === 'web') return (b.k === 'img' ? '![](' + b.u + ')' : b.u) + '\n\n'; if (b.t === 'meta') return 'metadata:\n\n' + META.lines(b).map(([n, s]) => '- ' + n + ': ' + s.replace(/\n/g, '  \n  ')).join('\n') + '\n\n'; if (b.t === 'code') return '```\n' + line(b) + '\n```\n\n';
      return (li ? '   '.repeat(b.n || 0) : '') + (b.t === 'h' ? '#'.repeat(b.n || 2) + ' ' : b.t === 'q' ? '> ' : b.t === 'ul' ? '- ' : b.t === 'ol' ? n + '. ' : '') + (b.x != null ? (b.x ? '[x] ' : '[ ] ') : '') + (b.r || []).map(mark).join('').replace(/\n/g, b.t === 'q' ? '  \n> ' : '  \n') + (li && nx && /^[uo]l$/.test(nx.t) ? '\n' : b.t === 'q' && nx && nx.t === 'q' ? '\n>\n' : '\n\n'); }).join('').trim() + '\n'; };
  const words = s => (s.match(/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu) || []).length;
  // tags, by obsidian's rules: # then letters, numbers, - _ or / with no space, not only numbers, and nothing but a space before the #. case does not matter
  const TAG = /(^|\s)#([\p{L}\p{M}\p{N}\p{Extended_Pictographic}\u200d\ufe0f_\/-]+)/gu;
  const find = s => [...s.matchAll(TAG)].map(m => { const name = m[2].replace(/\/+$/, ''); return { at: m.index + m[1].length, name, len: name.length + 1 }; }).filter(t => t.name && t.name[0] !== '/' && /[^\d\/]/.test(t.name));
  const tags = blocks => { const m = new Map(); for (const b of blocks || []) if (!solid(b) && b.t !== 'code') for (const t of find(line(b))) if (!m.has(t.name.toLowerCase())) m.set(t.name.toLowerCase(), t.name); return m; };
  /* markdown to blocks */
  const isMd = s => /^ {0,3}(#{1,6} |[-*+] |\d{1,3}[.)] |> ?\S|```|([-*_])\2\2\s*$)/m.test(s) || /\*\*\S[^\n]*\*\*|~~\S[^\n]*~~|`[^`\n]+`|\[[^\]\n]+\]\([^)\s]+\)|(^|\s)([*_])[^\s*_]([^\n*_]*[^\s*_])?\2(?![\w*])/m.test(s);
  const INLINE = /\\([\\`*_{}\[\]()#+\-.!~>|])|`([^`]+)`|!?\[([^\]]*)\]\(\s*<?([^\s)>]+)>?(?:\s+"[^"]*")?\s*\)|\*\*\*(\S(?:.*?\S)?)\*\*\*|\*\*(\S(?:.*?\S)?)\*\*(?!\*)|__(\S(?:.*?\S)?)__|~~(\S(?:.*?\S)?)~~|\*([^\s*](?:.*?[^\s*])?)\*|_([^\s_](?:.*?[^\s_])?)_|<?(https?:\/\/[^\s<>]*[^\s<>.,;:!?)"'])>?/;
  const url = u => safe(u) || (/^[\w-]+(\.[\w-]+)+([\/?#]\S*)?$/.test(u) ? 'https://' + u : '');
  function inline(s, f = {}){ const out = [], put = (s, g) => { if (!s) return; const l = out[out.length - 1], o = { s, ...g }; if (l && JSON.stringify({ ...l, s: '' }) === JSON.stringify({ ...o, s: '' })) l.s += s; else out.push(o); };
    while (s) { const m = s.match(INLINE); if (!m) { put(s, f); break; } const before = out.length || m.index ? (s[m.index - 1] || (out[out.length - 1] || {}).s?.slice(-1) || '') : '', word = (m[7] || m[10]) && (/\w/.test(before) || /\w/.test(s[m.index + m[0].length] || '')); put(s.slice(0, m.index), f); if (word) { put(m[0][0], f); s = s.slice(m.index + 1); continue; }
      const deep = (t, g) => inline(t, { ...f, ...g }).forEach(({ s, ...g }) => put(s, g)); if (m[1]) put(m[1], f); else if (m[2]) put(m[2], { ...f, c: 1 }); else if (m[4]) { const u = url(m[4]); if (u) deep(m[3] || m[4], { u }); else put(m[0], f); } else if (m[5]) deep(m[5], { b: 1, i: 1 }); else if (m[6] || m[7]) deep(m[6] || m[7], { b: 1 }); else if (m[8]) deep(m[8], { d: 1 }); else if (m[9] || m[10]) deep(m[9] || m[10], { i: 1 }); else put(m[11], { ...f, u: m[11] });
      s = s.slice(m.index + m[0].length); } return out; }
  function fromMd(text){ const out = [], L = text.replace(/\r/g, '').replace(/\t/g, '    ').split('\n'); let deep = -1;
    for (let i = 0; i < L.length; i++) { const s = L[i]; let m; if (!s.trim()) continue;
      if (m = s.match(/^ {0,3}(```+|~~~+)/)) { const c = []; while (++i < L.length && !L[i].trim().startsWith(m[1])) c.push(L[i]); out.push({ t: 'code', r: c.length ? [{ s: c.join('\n') }] : [] }); deep = -1; continue; }
      if (window.WEB && (m = s.match(/^\s*!\[[^\]]*\]\(\s*<?(https:\/\/[^\s)>]+)>?(?:\s+"[^"]*")?\s*\)\s*$/))) { out.push({ t: 'web', k: 'img', u: m[1], s: m[1] }); deep = -1; continue; }
      if (/^ {0,3}([-*_])( *\1){2,}\s*$/.test(s)) { out.push({ t: 'hr' }); deep = -1; continue; }
      if (m = s.match(/^( *)([-*+]|\d{1,3}[.)])\s+(?:\[([ xX])\]\s+)?(.*)$/)) { const n = Math.min(5, deep + 1, m[1].length >> 1); deep = n; out.push({ t: /\d/.test(m[2]) ? 'ol' : 'ul', ...(n && { n }), ...(m[3] && { x: m[3] === ' ' ? 0 : 1 }), r: inline(m[4]) }); continue; } deep = -1;
      if (m = s.match(/^ {0,3}(#{1,6})\s+(.*?)\s*#*\s*$/)) { const n = Math.min(3, m[1].length); out.push({ t: 'h', ...(n !== 2 && { n }), r: inline(m[2]) }); continue; }
      if (m = s.match(/^ {0,3}>\s?(.*)$/)) { if (m[1].trim()) out.push({ t: 'q', r: inline(m[1].trim()) }); continue; }
      out.push({ t: 'p', r: inline(s.trim()) }); } return out; }
  return { isMd, fromMd, url, number, tie, ends, joinEnds, bends, joinBends, solid, onTop, read, draw, plain, md, words, line, safe, find, tags };
})();
