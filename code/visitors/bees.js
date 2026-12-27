/* visitors on the website: everyone comes in as a little bee, leaves flowers by double tapping, and sews on comments, as many as they like.
   where it is all kept is up to window.BEES_STORE (play.js: playhtml). app.js calls BEES.at() whenever the page shows something else.
   a thing: { p: piece id, k: 'flower' or 'note', w: which flower, or the words, n: name, c: the color pair of whoever left it, by: who, x, y: from the start of the text, t: when;
   a flower also has r: how far it is turned, in degrees, and a g_… for everyone who grew it: { n: name, c: how many times, t: when } } */
window.BEES = window.BEES_STORE && (() => {
  const $ = s => document.querySelector(s), mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const but = (text, fn, cls = 'tx') => { const b = mk('button', cls, text); b.type = 'button'; b.onclick = fn; return b; };
  // everyone gets one of the color pairs, by chance, when they come in: the patch with their name on it, their bee and their comments are all in it. only pairs that stand out on the olive and from each other
  const apart = (a, b) => [1, 3, 5].reduce((n, i) => n + Math.abs(parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16)), 0), bgOf = n => PAINT.combo(n).bg.toLowerCase();
  const GROUND = PAINT.SOIL, PAIRS = COLORS.filter(c => apart(c[1], GROUND) > 90 && apart(c[2], GROUND) > 90 && apart(c[1], c[2]) > 150).map(c => c[0]), isPair = c => COLORS.some(x => x[0] === c), pair = (c, by) => isPair(c) ? c : PAIRS[hash(by) % PAIRS.length];
  const NAME = 24, WORDS = 240, MOST = 2000, owner = !(window.WEB && WEB.site && WEB.site.reading), scroll = $('#scroll'), body = $('#body'), title = $('#title'), field = $('#field'), quilt = $('#quilt');
  const hash = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mem = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
  const mem2 = { get: k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} } };   // forgotten when the tab closes
  const day = t => new Date(t).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false });

  let me = null, store = null, piece = null, things = new Map(), hold = null, ptr = null;
  try { const m = JSON.parse(mem.get('wb_bee')); if (m && m.n && isPair(m.c)) me = { n: String(m.n).slice(0, NAME), c: m.c }; else { const p = JSON.parse(mem2.get('wb_in')); if (p && isPair(p.c)) me = { n: '', c: p.c }; } } catch (e) {}   // no name: passing through, for as long as the tab is open
  const signed = n => n || 'a passerby';

  /* ---------- the bees ---------- */
  const base = new Image(); base.src = 'art/bee.png'; const ready = base.decode().catch(() => {}), tints = {};
  // the bee in someone's colors: the body like their cloth, the stripes and a line around it like their stitches, so it can be seen on their own comments too
  const beeSrc = c => tints[c] = tints[c] || ready.then(() => { try { const k = mk('canvas'), W = k.width = base.naturalWidth, H = k.height = base.naturalHeight, g = k.getContext('2d'); g.drawImage(base, 0, 0); const d = g.getImageData(0, 0, W, H), a = d.data, C = PAINT.combo(c), rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), body = rgb(C.bg), line = rgb(C.raw), at = new Uint8Array(W * H);
      for (let i = 0; i < a.length; i += 4) { if (a[i + 3] < 60) continue; const y = a[i] > 150 && a[i + 1] > 110 && a[i + 2] < 120, dark = a[i] < 150 && a[i + 1] < 110 && a[i + 2] < 120; if (!y && !dark) continue; at[i / 4] = 1; const v = y ? body : line; a[i] = v[0]; a[i + 1] = v[1]; a[i + 2] = v[2]; }
      const R = Math.max(1, Math.round(W / 100)); for (let y = R; y < H - R; y++) for (let x = R; x < W - R; x++) { const m = y * W + x; if (at[m] || a[m * 4 + 3] > 120) continue; let near = false; for (let dy = -R; dy <= R && !near; dy++) for (let dx = -R; dx <= R; dx++) if (dx * dx + dy * dy <= R * R && at[m + dy * W + dx]) { near = true; break; } if (near) { a[m * 4] = line[0]; a[m * 4 + 1] = line[1]; a[m * 4 + 2] = line[2]; a[m * 4 + 3] = 255; } }
      g.putImageData(d, 0, 0); return k.toDataURL(); } catch (e) { return 'art/bee.png'; } });
  const beeImg = c => { const i = new Image(); i.alt = ''; i.draggable = false; beeSrc(c).then(s => { i.src = s; }); return i; };
  const air = mk('div'); air.id = 'air'; air.setAttribute('aria-hidden', 'true'); document.body.append(air);
  const flyer = (n, c) => { const e = mk('div', 'fly'); e.append(beeImg(c)); if (n) { const b = mk('b', '', n); e.append(b); PAINT.lined(b, '', 'name', true); } return e; };
  let mine = null; const fine = matchMedia('(hover: hover) and (pointer: fine)');
  function wake(){ if (owner || !me || mine) return; mine = flyer(me.n, me.c); mine.classList.add('me'); mine.hidden = true; air.append(mine); document.documentElement.classList.toggle('flying', fine.matches); }
  // where a point on the screen is on the piece or on the quilt, and back, so everyone's bees meet over the same words
  const spot = () => piece ? { r: scroll.getBoundingClientRect(), l: body.getBoundingClientRect().left } : { r: quilt.getBoundingClientRect() };
  const toPage = (x, y) => { const s = spot(); return piece ? [Math.round(x - s.l), Math.round(y - s.r.top + scroll.scrollTop)] : [+((x - s.r.left) / (s.r.width || 1)).toFixed(4), +((y - s.r.top) / (s.r.height || 1)).toFixed(4)]; };
  const toScreen = (x, y) => { const s = spot(); return piece ? [x + s.l, y + s.r.top - scroll.scrollTop] : [s.r.left + x * s.r.width, s.r.top + y * s.r.height]; };
  const others = new Map(); let list = [];
  let alone = false;   // the owner is in a piece nobody else can be in, so nobody is shown over it
  function bees(){ const at = piece ? piece.id : alone ? '' : 'quilt', want = new Set(); for (const b of list) { if (!b || b.at !== at || !Number.isFinite(b.x) || !Number.isFinite(b.y) || typeof b.n !== 'string' || want.size >= 40) continue; want.add(b.id); const c = pair(b.c, b.id), n = b.n.slice(0, NAME), k = n + c; let e = others.get(b.id);
      if (!e || e._k !== k) { e?.remove(); e = flyer(n, c); e._k = k; others.set(b.id, e); air.append(e); }
      const [x, y] = toScreen(b.x, b.y), sx = clamp(x, 30, innerWidth - 30); if (e._x != null && Math.abs(sx - e._x) > 3) e.classList.toggle('left', sx < e._x); e._x = sx; e.style.transform = `translate(${sx}px, ${y}px)`; e.hidden = y < 60 || y > innerHeight - 10; }
    for (const [id, e] of others) if (!want.has(id)) { e.remove(); others.delete(id); } }
  let sent = 0, late = 0; function tell(){ clearTimeout(late); if (!store || !me || owner) return; const wait = 90 - (Date.now() - sent); if (wait > 0) { late = setTimeout(tell, wait); return; } sent = Date.now(); const [x, y] = ptr ? toPage(...ptr) : [null, null]; store.here(ptr ? { n: me.n, c: me.c, at: piece ? piece.id : 'quilt', x, y } : null); }
  function move(e){ ptr = [e.clientX, e.clientY]; if (mine) { mine.hidden = false; mine.classList.toggle('glide', e.pointerType !== 'mouse'); mine.style.transform = `translate(${ptr[0]}px, ${ptr[1]}px)`; } if (hold) carry(); tell(); }
  addEventListener('pointermove', move, { passive: true, capture: true }); addEventListener('pointerdown', move, { passive: true, capture: true });
  document.documentElement.addEventListener('pointerleave', () => { if (!fine.matches) return; ptr = null; if (mine) mine.hidden = true; tell(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { ptr = null; if (mine) mine.hidden = true; } tell(); });
  for (const s of [scroll, field]) s.addEventListener('scroll', () => { bees(); tell(); }, { passive: true });

  /* ---------- a scrap of cloth with stitches around it ---------- */
  // a comment is in the colors of whoever wrote it. on a piece of nearly the same color the two swap places
  const cloth = c => apart(bgOf(c), bgOf(piece ? piece.c : '')) > 90 ? PAINT.combo(c) : PAINT.flip(c);
  const scrap = PAINT.scrap;

  /* ---------- what people left on this piece ---------- */
  const layer = mk('div'); layer.id = 'things'; scroll.append(layer); const els = new Map();
  const real = ([id, v]) => { if (!v || typeof v !== 'object' || typeof v.p !== 'string' || typeof v.w !== 'string' || !Number.isFinite(v.x) || !Number.isFinite(v.y) || !Number.isFinite(v.t)) return null; const o = { id, p: v.p, k: v.k, w: v.w.slice(0, WORDS), n: String(v.n || '').slice(0, NAME).trim(), c: pair(v.c, v.by || v.n), by: String(v.by || ''), x: v.x, y: v.y, t: v.t }; if (v.k === 'flower') { o.r = Number.isFinite(v.r) ? v.r % 3600 : 0;
      o.g = Object.entries(v).filter(([k, g]) => k.startsWith('g_') && g && typeof g === 'object' && Number.isFinite(g.t)).slice(0, 200).map(([, g]) => ({ n: String(g.n || '').slice(0, NAME).trim(), c: clamp(Math.round(+g.c) || 1, 1, 99), t: g.t })).sort((a, b) => a.t - b.t);
      let n = 0; o.g = o.g.filter(g => n < GROWN && (n += g.c)); o.s = SMALL + .125 * (o.up = Math.min(GROWN, n)); }   // it stops after three, even when people tap at the same moment
    return v.k === 'flower' ? FLOWERS.names.includes(v.w) && o : v.k === 'note' && o.w.trim() ? o : null; };
  const room = (e, x, y) => { const k = e.classList.contains('flower') ? e._w / FW : 0; return [x + 14 * k, y + 10 * k, x + e._w - 14 * k, y + e._h - 10 * k]; };   // the room a thing takes. a flower's corners are empty
  const GROWN = 3, SMALL = .375, FW = 73, FH = 70, wide = () => Math.min(177, scroll.clientWidth - 40), tilt = (id, n) => (hash(id + 'r') % 100 / 50 - 1) * n;
  function make(o, tag = 'button'){ const e = mk(tag, 'thing ' + o.k), c = mk('canvas'); if (tag === 'button') { e.type = 'button'; e.setAttribute('aria-label', o.k === 'flower' ? FLOWERS.label(o.w) + ', planted by ' + signed(o.n) : 'comment from ' + signed(o.n) + ': ' + o.w); } if (o.k === 'note') e.append(c);
    if (o.k === 'flower') { const f = mk('img'); f.src = FLOWERS.src(o.w); f.alt = ''; f.draggable = false; e._w = FW; e._h = FH; e.append(f); } else { const n = mk('span', 'who'); n.append(beeImg(o.c), mk('b', '', signed(o.n))); e.append(mk('span', 'says', o.w), n); }
    e.addEventListener('animationend', () => e.classList.remove('new')); if (o.k === 'note') e.style.rotate = tilt(o.id, 1.6) + 'deg'; return e; }
  function sew(e, o){ const w = wide(); if (o.k !== 'note' || e._w === w) return; e._w = w; e.style.width = w + 'px'; e.style.height = 'auto'; e._h = e.offsetHeight; const name = cloth(o.c); e.style.color = name.text; const c = e.firstChild, W = w / .75, H = e._h / .75; scrap(c, W, H, name, o.id); c.style.cssText = `left:-7.5px;top:-7.5px;width:${(W + 20) * .75}px;height:${(H + 20) * .75}px`; }   // the cloth and its stitches at three quarters size
  // nothing may cover the writing: a thing that would is moved to the nearest free place
  function taken(){ const s = scroll.getBoundingClientRect(), out = [], put = r => { if (r.width > 1 && r.height > 1) out.push([r.left - s.left - 5, r.top - s.top + scroll.scrollTop - 1, r.right - s.left + 5, r.bottom - s.top + scroll.scrollTop + 1]); };
    if (title.value.trim()) put(title.getBoundingClientRect()); { const r = document.createRange(); r.selectNodeContents($('#dates')); for (const x of r.getClientRects()) put(x); } const w = document.createTreeWalker(body, NodeFilter.SHOW_TEXT); for (let n; (n = w.nextNode());) { if (!n.data.trim()) continue; const r = document.createRange(); r.selectNodeContents(n); for (const x of r.getClientRects()) put(x); } body.querySelectorAll('.pic, .snd').forEach(i => put(i.getBoundingClientRect())); return out; }
  // the comment button and the messages lie over the page, so nothing is put down under them. on a wide screen the whole strip above the button stays empty, so nothing scrolls behind it either
  const strip = () => !owner && scroll.clientWidth > 760 ? 122 : 0;
  function under(all){ const s = scroll.getBoundingClientRect(), t = innerWidth > 760 ? 104 : 150, top = innerHeight - (all ? t : 100) - s.top + scroll.scrollTop; return [all ? -1e4 : scroll.clientWidth - 160, top, 1e5, innerHeight - s.top + scroll.scrollTop]; }
  function free(x, y, w, h, full){ const W = scroll.clientWidth - strip(), hits = (a, b) => full.some(r => a < r[2] && a + w > r[0] && b < r[3] && b + h > r[1]), M = 20, X = Math.max(M, W - w - M); x = clamp(x, M, X);   // clear of the wavy border
    y = Math.max(6, y); if (!hits(x, y)) return [x, y];
    let best = null, d = 1e9; const end = Math.max(...full.map(r => r[3])) + 4, xs = [x]; for (let i = M; i < X; i += 14) xs.push(i); xs.push(X); const ys = [y, end]; for (const r of full) ys.push(r[3] + 1, r[1] - h - 1); ys.sort((a, b) => Math.abs(a - y) - Math.abs(b - y));
    for (const b of ys) if (b >= 6 && Math.abs(b - y) < d) for (const a of xs) { const e = Math.hypot(a - x, b - y); if (e < d && !hits(a, b)) { d = e; best = [a, b]; } } for (let b = 6; b < end; b += 18) if (Math.abs(b - y) < d) for (const a of xs) { const e = Math.hypot(a - x, b - y); if (e < d && !hits(a, b)) { d = e; best = [a, b]; } } return best || [x, end]; }
  // like the stamp on playhtml's own page: drag it sideways and it spins, for everyone
  function spins(e, id){ let at = null, from = 0, due = 0;
    const turn = d => { e._r += d; e.style.rotate = e._r + 'deg'; const v = things.get(id); if (!v || !store) return; things.set(id, { ...v, r: Math.round(e._r) }); if (!due) due = setTimeout(() => { due = 0; if (things.has(id)) store.turn(id, Math.round(e._r)); }, 120); };
    e.addEventListener('pointerdown', x => { if (hold || !store || x.button) return; at = from = x.clientX; e._spin = false; e.setPointerCapture(x.pointerId); });
    e.addEventListener('pointermove', x => { if (at == null) return; if (!e._spin && Math.abs(x.clientX - from) < 5) return; e._spin = true; turn((x.clientX - at) * 2); at = x.clientX; });
    const end = () => { if (at == null) return; at = null; setTimeout(() => { e._spin = false; }); }; e.addEventListener('pointerup', end); e.addEventListener('pointercancel', end);
    e.addEventListener('click', x => { if (e._spin) { x.stopImmediatePropagation(); x.preventDefault(); } }, true);
    e.addEventListener('keydown', x => { const d = { ArrowLeft: -15, ArrowRight: 15 }[x.key]; if (d && !hold) { x.preventDefault(); turn(d); } else if (x.key === 'ArrowUp' && !hold) { x.preventDefault(); if (!x.repeat) named(() => water(id))(); } }); }
  // double tapping a flower that is already there makes it bigger, three times at most, and keeps who did it
  function water(id){ const v = things.get(id), e = els.get(id); if (!v || !store || owner) return; if (real([id, v]).up >= GROWN) { tellMe('fully grown', 3000); return; } const k = 'g_' + hash(store.me + ' ' + me.n).toString(36), was = v[k], g = { n: me.n, c: Math.min(99, ((was && +was.c) || 0) + 1), t: (was && +was.t) || Date.now() }; things.set(id, { ...v, [k]: g }); store.grow(id, k, g); if (e) { e.classList.remove('grew'); void e.offsetWidth; e.classList.add('grew'); clearTimeout(e._grew); e._grew = setTimeout(() => e.classList.remove('grew'), 600); } draw(); if (!hint.hidden) tellMe(''); }
  let left0 = 0; const colLeft = () => body.getBoundingClientRect().left - scroll.getBoundingClientRect().left;
  function draw(){ if (!piece) { layer.replaceChildren(); els.clear(); return; } const all = [...things].map(real).filter(o => o && o.p === piece.id).sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1)).slice(-MOST), want = new Set(all.map(o => o.id));
    for (const [id, e] of els) if (!want.has(id)) { e.remove(); els.delete(id); } const full = taken(); let low = 0; left0 = colLeft();
    all.forEach((o, i) => { let e = els.get(o.id); const key = o.k + o.w + o.n + o.c; if (e && e._key !== key) { e.remove(); e = null; } if (!e) { e = make(o); e._key = key; const now = () => real([o.id, things.get(o.id)]) || o; e.onclick = o.k === 'note' ? () => about(o, e) : x => { clearTimeout(aboutSoon); if (x.detail === 0) about(now(), e); else if (!two) aboutSoon = setTimeout(() => { if (e.isConnected) about(now(), e); }, 380); }; e._id = o.id; if (o.k === 'flower') spins(e, o.id); els.set(o.id, e); } if (o.k === 'flower' && !e._spin) { e._r = o.r; e.style.rotate = o.r + 'deg'; } if (layer.children[i] !== e) layer.insertBefore(e, layer.children[i] || null);   // only moved when it has to be: putting it in again would play its growing again
      sew(e, o); if (o.k === 'flower') { e._w = Math.round(FW * o.s); e._h = Math.round(FH * o.s); e.style.width = e._w + 'px'; e.style.height = e._h + 'px'; }   // it grows up from its stem
      const up = o.k === 'flower' ? o.s - 1 : 0, [x, y] = free(o.x + left0 - FW * up / 2, o.y - FH * up, e._w, e._h, full); e.style.left = x + 'px'; e.style.top = y + 'px'; full.push(room(e, x, y)); low = Math.max(low, y + e._h); }); layer.style.setProperty('--low', low + (owner ? 40 : 150) + 'px');   // there is always room to scroll the lowest thing clear of the button
    corner(); }
  let dq = 0; const again = () => { cancelAnimationFrame(dq); dq = requestAnimationFrame(draw); }; new ResizeObserver(() => { again(); bees(); }).observe(body); body.addEventListener('load', again, true); addEventListener('resize', () => { document.documentElement.classList.toggle('flying', !!mine && fine.matches); again(); });

  /* ---------- the corner, and the steps ---------- */
  const corner0 = mk('div'); corner0.id = 'corner'; document.body.append(corner0); const hint = mk('div'); hint.id = 'hint'; hint.setAttribute('role', 'status'); hint.hidden = true; document.body.append(hint); let hh = 0;
  function tellMe(t, ms, act, fn){ clearTimeout(hh); hint.hidden = !t; hint.replaceChildren(); if (!t) return; hint.append(mk('span', '', t)); if (act) hint.append(but(act, fn, '')); onCloth(hint, piece ? piece.c : '', 'hint'); if (ms) hh = setTimeout(() => { hint.hidden = true; }, ms); }
  const patch = (text, w, name, fn) => { const b = but('', fn, 'patch'), c = mk('canvas'); b.append(c, mk('span', '', text)); b.style.width = w + 'px'; b.style.color = scrap(c, w, 50, name, text).text; return b; };
  const onCloth = (e, page, seed) => PAINT.lined(e, page, seed);
  const named = fn => () => me ? fn() : door(fn);
  const howTo = () => setTimeout(() => { if (owner || !store || !piece || hold || pop || !hint.hidden || $('#door') || mem2.get('wb_flower')) return; mem2.set('wb_flower', '1'); tellMe('double tap to leave a flower', 7000); }, 900);   // said once
  let ck = null; function corner(){ const can = !owner && store && piece && !hold && !pop, k = can ? piece.id + piece.c + (me ? me.c : '') : ''; if (k === ck) return; ck = k; corner0.replaceChildren(); if (!can) return; corner0.append(patch('comment', 130, cloth(me ? me.c : 'olive night'), named(noteCard))); howTo(); }
  let pop = null; function shut(){ if (!pop) return; const b = pop._from; pop.remove(); pop = null; corner(); if (b) corner0.querySelector('button')?.focus({ preventScroll: true }); }
  function show(e, label, from){ shut(); pop = e; e.classList.add('pop'); e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', label); e._from = from; document.body.append(e); corner(); }
  addEventListener('keydown', e => { if (e.key === 'Escape') { if (hold) drop(); shut(); } });
  document.addEventListener('pointerdown', e => { if (pop && !pop.contains(e.target) && !pop.classList.contains('keep')) shut(); });

  // double tap anywhere on a piece and a flower grows there. it is worked out here because phones don't all send dblclick
  let tap = null, from = null, two = false, aboutSoon = 0;
  document.addEventListener('pointerdown', e => { if (e.isPrimary) { two = false; from = [e.clientX, e.clientY]; } }, true);
  document.addEventListener('pointerup', e => { if (owner || !store || !piece || hold || pop || !e.isPrimary || e.button || !scroll.contains(e.target) || e.target.closest('a, .tie, .meta, .note, .snd, .vid') || !from || Math.hypot(from[0] - e.clientX, from[1] - e.clientY) > 12) { tap = null; return; }
    const now = performance.now(), was = tap; tap = { x: e.clientX, y: e.clientY, t: now }; if (!was || now - was.t > 380 || Math.hypot(was.x - e.clientX, was.y - e.clientY) > 28) return; tap = null; two = true; clearTimeout(aboutSoon); getSelection().removeAllRanges(); const x = e.clientX, y = e.clientY + scroll.scrollTop, id = piece.id, on = e.target.closest('.thing.flower'), go = () => { if (piece && piece.id === id) on ? water(on._id) : grow(x, y - scroll.scrollTop); }; me ? go() : door(go); }, true);
  scroll.addEventListener('mousedown', e => { if (!owner && e.detail > 1) e.preventDefault(); });   // so that no word is selected
  function grow(cx, cy){ const s = scroll.getBoundingClientRect(), id = 'f_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 9), full = taken(); left0 = colLeft(); for (const x of els.values()) full.push(room(x, x.offsetLeft, x.offsetTop)); full.push(under());
    const w = Math.round(FW * SMALL), h = Math.round(FH * SMALL), to = free(cx - s.left - w / 2, cy - s.top + scroll.scrollTop - h * .85, w, h, full);   // off the words, and beside the other flowers, never on top of them
    const [x, y] = to, kinds = FLOWERS.shows(PAINT.combo(piece.c).bg), had = [...things.values()].filter(v => v && v.k === 'flower' && v.by === store.me).length, v = { p: piece.id, k: 'flower', w: kinds[(hash(store.me) + had) % kinds.length], n: me.n, c: me.c, by: store.me, x: Math.round(x - left0 - (FW - w) / 2), y: Math.round(y - (FH - h)), r: Math.round(tilt(id, 14)), t: Date.now() };
    things.set(id, v); store.put(id, v); draw(); const n = els.get(id); if (n) { n.classList.add('new'); if (y < scroll.scrollTop || y + h > scroll.scrollTop + scroll.clientHeight) n.scrollIntoView({ block: 'center', behavior: 'smooth' }); } if (!mem2.get('wb_grow')) { mem2.set('wb_grow', '1'); tellMe('double tap a flower to grow it', 6000); } else if (!hint.hidden) tellMe(''); }
  function noteCard(){ tellMe(''); const e = mk('div', 'write keep'), c = mk('canvas'), w = 300, t = mk('textarea'), who = mk('span', 'who'), foot = mk('div', 'ft'), name = cloth(me.c); t.maxLength = WORDS; t.rows = 3; t.placeholder = 'write a comment'; t.setAttribute('aria-label', 'your comment'); who.append(beeImg(me.c), mk('b', '', me.n));
    const go = () => { const v = t.value.trim().replace(/\n{3,}/g, '\n\n'); if (!v) { t.focus(); return; } shut(); lift({ k: 'note', w: v }); }; foot.append(who, but('cancel', shut), but('place', go, 'tx go')); t.onkeydown = x => { if (x.key === 'Enter' && (x.ctrlKey || x.metaKey)) go(); }; e.style.width = w + 'px'; e.append(c, t, foot); show(e, 'write a comment', true); e.style.color = scrap(c, w, e.offsetHeight, name, 'note').text; t.focus({ preventScroll: true }); }

  // the bee carries it until it is put down: press, or arrow keys and Enter
  function lift(o){ o = { id: o.k[0] + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 9), p: piece.id, n: me.n, c: me.c, by: store.me, ...o }; const e = make(o, 'div'); e.classList.add('held'); document.body.append(e); hold = { o, e }; sew(e, o); if (!ptr) { const r = scroll.getBoundingClientRect(); ptr = [r.left + r.width / 2, r.top + r.height / 2]; } carry(); corner(); document.activeElement?.blur(); mine?.classList.add('busy'); tellMe('press where you want it', 0, 'cancel', drop); }
  const carry = () => { const { e } = hold; e.style.left = clamp(ptr[0] - e._w / 2, 4, innerWidth - e._w - 4 - (innerWidth > 760 ? 122 : 0)) + 'px'; e.style.top = Math.min(ptr[1] + 14, innerHeight - (innerWidth > 760 ? 104 : 150) - e._h - 2) + 'px'; };
  function drop(){ if (!hold) return; hold.e.remove(); hold = null; mine?.classList.remove('busy'); tellMe(''); corner(); }
    function put(){ const { o, e } = hold, s = scroll.getBoundingClientRect(), full = taken(); left0 = colLeft(); for (const x of els.values()) full.push(room(x, x.offsetLeft, x.offsetTop)); full.push(under(true));
    const [x, y] = free(parseFloat(e.style.left) - s.left, parseFloat(e.style.top) - s.top + scroll.scrollTop, e._w, e._h, full), { id, ...v } = o; v.x = Math.round(x - left0); v.y = Math.round(y); v.t = Date.now(); drop(); things.set(id, v); store.put(id, v); draw(); const n = els.get(id); if (n) { n.classList.add('new'); if (y < scroll.scrollTop || y + n._h > scroll.scrollTop + scroll.clientHeight) n.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    tellMe('comment added', 7000, 'undo', () => { off(id); tellMe(''); }); }
  document.addEventListener('click', e => { if (!hold || hint.contains(e.target)) return; e.preventDefault(); e.stopPropagation(); if (scroll.contains(e.target) || $('#main').contains(e.target) && e.clientY > 66) { move(e); put(); } }, true);
  addEventListener('keydown', e => { if (!hold || !ptr || hint.contains(e.target)) return; const d = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[e.key]; if (d) { e.preventDefault(); ptr = [clamp(ptr[0] + d[0], 10, innerWidth - 10), clamp(ptr[1] + d[1], 70, innerHeight - 40)]; if (mine) { mine.hidden = false; mine.style.transform = `translate(${ptr[0]}px, ${ptr[1]}px)`; } carry(); } else if (e.key === 'Enter') { e.preventDefault(); if (!e.repeat) put(); } });
  const off = id => { const v = things.get(id); things.delete(id); store.del(id); draw(); return v; };
  function about(o, el){ if (hold) return; const own = store && o.by === store.me && me && o.n === me.n && !owner,   // the same browser under another name counts as somebody else
      e = mk('div', 'about'), h = mk('span', 'who'), who = signed;
    if (o.k === 'flower') { const say = (l, end) => { const all = [...new Set(l.map(who))], d = mk('div', 'by'); all.forEach((n, i) => d.append(i ? i === all.length - 1 ? ' and ' : ', ' : '', mk('b', '', i ? n : n === who('') ? n[0].toUpperCase() + n.slice(1) : n))); d.append(' ' + end); e.append(d); };   // whoever planted it and whoever grew it count the same
      const t = new Date(o.t); say([o.n], 'planted this ' + FLOWERS.label(o.w).replace(/^an? /, '') + ' on ' + t.toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(t.getFullYear() !== new Date().getFullYear() && { year: 'numeric' }) }).replace(/ /g, '\u00a0') + '.'); if (o.g.length) say(o.g.map(g => g.n), 'grew\u00a0it.'); }
    else { h.append(beeImg(o.c), mk('b', '', signed(o.n))); e.append(h, mk('div', 'sm', day(o.t))); }
    if (store && (own || owner)) e.append(but('delete', () => { shut(); const v = off(o.id); if (v) tellMe('deleted', 7000, 'undo', () => { things.set(o.id, v); store.put(o.id, v); draw(); tellMe(''); }); })); show(e, 'who left this');
    { const w = wide(), c = mk('canvas', 'cloth'), name = PAINT.combo(piece.c).bg === PAINT.combo('cloth').bg ? 'vårutstillingen' : 'cloth'; e.style.width = w + 'px'; e.style.color = scrap(c, w / .75, e.offsetHeight / .75, name, o.id).text; c.style.cssText = `left:-7.5px;top:-7.5px;width:${w + 15}px;height:${e.offsetHeight + 15}px`; e.append(c); }   // as big as a comment, with the same small stitches
    const r = el.getBoundingClientRect(); e.style.left = clamp(r.left + r.width / 2 - e.offsetWidth / 2, 34, innerWidth - e.offsetWidth - 34) + 'px'; e.style.top = clamp(r.bottom + 10, 8, innerHeight - e.offsetHeight - 40) + 'px'; }

  /* ---------- coming in ---------- */
  // the name comes first, on a cloth like the one comments are written on, on an olive patch with nothing else on it. people who would rather not say come in without one: they can do everything, without a name on it
  function door(then){ const f = mk('form'), bg = mk('canvas', 'page'), mid = mk('div', 'mid'), c = mk('canvas'), i = mk('input'), ask = mk('b', 'ask', "what's your name?"), go = mk('button', 'go'), gc = mk('canvas'), gt = mk('span'), mineC = PAIRS[crypto.getRandomValues(new Uint32Array(1))[0] % PAIRS.length]; go.append(gc, gt); f.id = 'door'; f.setAttribute('role', 'dialog'); f.setAttribute('aria-modal', 'true'); f.setAttribute('aria-label', 'come in'); i.maxLength = NAME; i.placeholder = 'your name'; i.setAttribute('aria-label', 'your name'); i.autocomplete = 'nickname'; i.enterKeyHint = 'go'; i.spellcheck = false; go.type = 'submit'; mid.append(c, ask, i, go); f.append(bg, mid); f.onkeydown = e => { if (e.key === 'Escape') { e.stopPropagation(); enter(''); } };
    // one button that says what will happen: it comes in without a name until there is one
    const name = () => i.value.trim().replace(/\s+/g, ' '), says = () => { const n = name(); gt.textContent = n ? 'come in as ' + n : 'come in without a name'; }; i.oninput = says; says();
    const paint = () => { const W = innerWidth, H = innerHeight; PAINT.ground(bg, W, H, { x: 12, y: 12, w: W - 26, h: H - 26 }, { ...PAINT.combo(PAINT.DAY ? PAINT.DAY[0] : 'hyperdub'), stitch: PAINT.combo(mineC).raw }); mid.style.color = scrap(c, mid.offsetWidth, mid.offsetHeight, mineC, 'name').text; go.style.color = scrap(gc, go.offsetWidth, go.offsetHeight, apart(bgOf(mineC), '#ffffff') > 120 ? 'cloth' : 'olive night', 'come in').text; };
    document.body.append(f); paint(); let t, w = innerWidth; const re = () => { if (innerWidth === w) return; w = innerWidth; clearTimeout(t); t = setTimeout(paint, 150); }; addEventListener('resize', re);   // width only: a phone keyboard changes the height
    const back = [$('#app'), $('#full')], shutOut = () => back.forEach(b => { if (!b.inert) b.inert = true; }), watch = new MutationObserver(shutOut); shutOut(); back.forEach(b => watch.observe(b, { attributeFilter: ['inert'] })); i.focus();
    const open = () => { watch.disconnect(); $('#app').inert = false; $('#full').inert = !$('#full').classList.contains('on'); removeEventListener('resize', re); clearTimeout(t); f.classList.add('gone'); f.inert = true; setTimeout(() => { f.remove(); howTo(); }, 700); };
    f.onsubmit = e => { e.preventDefault(); enter(name()); };
    const enter = n => { me = { n, c: mineC }; n ? mem.set('wb_bee', JSON.stringify(me)) : mem2.set('wb_in', JSON.stringify({ c: me.c })); open();
      const r = mid.getBoundingClientRect(); wake(); mine.hidden = false; mine.style.transform = `translate(${r.left + r.width / 2}px, ${r.top}px)`; void mine.offsetWidth; mine.classList.add('glide'); if (!ptr) ptr = [innerWidth / 2, innerHeight / 2]; mine.style.transform = `translate(${ptr[0]}px, ${ptr[1]}px)`; setTimeout(() => { if (mine && fine.matches) mine.classList.remove('glide'); }, 650); tell(); corner(); if (then && piece) then(); }; }
  document.documentElement.classList.toggle('visiting', !owner);
  if (!owner) { if (me) wake(); else door(); }
  BEES_STORE.connect().then(s => { store = s; s.onThings(m => { things = m; draw(); }); s.onBees(l => { list = l; bees(); }); tell(); corner(); }).catch(e => { console.warn(e); if (!owner) tellMe('comments could not load', 7000); });
  return { at(p, by){ alone = !!by; if ((piece && piece.id) !== (p && p.id) || (piece && piece.c) !== (p && p.c)) { drop(); shut(); if (piece) tellMe(""); things.size && layer.replaceChildren(); els.clear(); } piece = p; draw(); corner(); bees(); tell(); } };
})();
