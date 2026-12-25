/* writing basket. every piece is kept in this browser as you type, and in the page's own store so it is there on your other devices */
{
const $ = s => document.querySelector(s), P = PAINT, H = 92, OVER = 14, now = () => Date.now();
const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const app = $('#app'), rows = $('#rows'), title = $('#title'), body = $('#body'), paper = $('#paper'), scroll = $('#scroll'), q = $('#q');
const root = document.documentElement.style; root.setProperty('--soil', P.SOIL); root.setProperty('--ink', P.INK); root.setProperty('--soft', P.SOFT);

/* ---------- pieces: { id, title, body: blocks, c: colour name, made, edited, pin, gone, rev, base, sent } ----------
   rev changes with every change; base is the last rev the store is known to hold, so rev !== base means not yet saved online */
const ls = { get(k){ try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v){ try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }, del(k){ try { localStorage.removeItem(k); } catch (e) {} } };
// on a website (web.js) visitors read, and only the owner writes. everywhere else there is no site and nothing here changes
const site = window.WEB ? WEB.site : null, reading = !!(site && site.reading); const OWN = site ? site.own : 'wb_', PRE = OWN + 'p_';   // where things are kept in this browser. every website has its own place, because all of YOUR-NAME.github.io shares one browser storage
let loading = !!site, noHash = false, siteErr = null, saving = null, saveT = 0, saveBy = 0;
const pieces = new Map();
if (!reading) try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(PRE)) { try { const p = JSON.parse(localStorage.getItem(k)); if (p && p.id) pieces.set(p.id, p); } catch (e) {} } } } catch (e) {}
const newId = () => 'p' + now().toString(36) + Math.random().toString(36).slice(2, 8), newRev = () => now().toString(36) + Math.random().toString(36).slice(2, 6);
let talk = null, voice, full = false, opened = false, onlyStars = false, cur = null, showGone = false, col = null, assets = null, downloads = null, localOk = true;
const isNew = p => !pieces.has(p.id), live = () => [...pieces.values()].filter(p => !p.gone);
function keep(p){ if (reading) return; localOk = ls.set(PRE + p.id, JSON.stringify(p)); }
function touch(p){ p.rev = newRev(); pieces.set(p.id, p); keep(p); pushSoon(p.id); saveSoon(); }
function nextColour(){ const used = [...pieces.values()].sort((a, b) => b.made - a.made).slice(0, 20).map(p => p.c), free = COLORS.filter(c => !used.includes(c[0])); return free[Math.random() * free.length | 0][0]; }
const blank = () => ({ id: newId(), title: '', body: [], c: nextColour(), made: now(), edited: now() });

/* ---------- saving online: one document per piece, one write at a time ---------- */
const timers = {}, busy = {}; let online = null;   // null: not known yet, false: this browser only, true: connected
function pushSoon(id, ms = 900){ clearTimeout(timers[id]); timers[id] = setTimeout(() => push(id), ms); status(); }
async function push(id){
  const p = pieces.get(id); clearTimeout(timers[id]); if (!col || !p || busy[id] || p.rev === p.base) return;
  busy[id] = true; p.sent = p.rev; keep(p); let wait = 0; const rev = p.rev;
  try { await col.doc(id).set({ title: p.title, body: p.body, c: p.c, made: p.made, edited: p.edited, pin: !!p.pin, gone: p.gone || 0, rev });
    p.base = rev; delete p.err; if (pieces.has(id)) keep(p); }
  catch (e) { p.err = (e && e.code) || 'unavailable'; wait = 20000; }
  busy[id] = false; if (pieces.has(id) && p.rev !== p.base) pushSoon(id, wait || 300); status();
}
function status(){
  if (talk) { $('#count').textContent = talk.words ? '…' + talk.words.slice(-(innerWidth > 760 ? 70 : 14)) : talk.state === 'starting' ? 'starting' : talk.state === 'finishing' ? 'finishing' : 'listening'; return; }
  const n = TEXT.words((cur ? TEXT.plain(cur.body) : '')), w = n + (n === 1 ? ' word' : ' words'); let s = '';
  if (cur && !isNew(cur)) { if (cur.rev === cur.base) s = ', saved'; else if (online === false || cur.err) s = localOk ? ', saved in this browser only' : ', not saved: copy it somewhere safe'; else s = localOk ? ', saving' : ', saving online'; }
  if (site && cur && !isNew(cur)) s = reading ? '' : !late(cur) ? ', saved' : siteErr ? ', not saved yet' : ', saving';   // saved means it is on GitHub
  $('#count').textContent = w + s; $('#dates').textContent = !cur || isNew(cur) ? '' : 'planted ' + date(cur.made) + ', last tended ' + date(cur.edited);
}
function fromStore(snap){
  const seen = new Set(), sure = !snap.metadata.fromCache && !snap.metadata.hasPendingWrites; let changed = false;   // sure: the store itself says so, not just this browser's own guess
  for (const d of snap.docs) { const r = d.data(); if (!r || !r.rev) continue; seen.add(d.id); const p = pieces.get(d.id);
    const take = () => { const n = { id: d.id, title: String(r.title || ''), body: JSON.parse(JSON.stringify(r.body || [])), c: String(r.c || 'julie'), made: +r.made || now(), edited: +r.edited || now(), rev: r.rev, base: r.rev }; if (r.pin) n.pin = true; if (r.gone) n.gone = r.gone;
      pieces.set(n.id, n); keep(n); changed = true; if (cur && cur.id === n.id) { const same = JSON.stringify([cur.title, cur.body]) === JSON.stringify([n.title, n.body]), c0 = cur.c; cur = n; if (!same) fillPage(); if (c0 !== n.c) paintPage(); tools(); } };
    if (!p) { take(); continue; }
    if (r.rev === p.base) continue;
    if (r.rev === p.rev) { if (sure) { p.base = r.rev; keep(p); } continue; }
    if (r.rev === p.sent || busy[d.id]) { if (r.rev === p.sent && sure) { p.base = r.rev; keep(p); } continue; }
    if (p.rev === p.base) { take(); continue; }
    // changed here and somewhere else: keep both
    const mine = { ...p, id: newId(), title: (p.title || 'untitled') + ' (other copy)', rev: newRev() }; delete mine.base; delete mine.sent; pieces.set(mine.id, mine); keep(mine); pushSoon(mine.id);
    const open = cur === p; if (open) cur = mine; take(); if (open) { fillPage(); tools(); } say('this was also changed somewhere else, both copies are kept');
  }
  if (!snap.metadata.fromCache && !snap.metadata.hasPendingWrites) for (const p of [...pieces.values()]) if (p.base && p.rev === p.base && !seen.has(p.id) && !busy[p.id]) { pieces.delete(p.id); ls.del(PRE + p.id); changed = true; if (cur === p) start(); }
  if (changed || !fromStore.done) { fromStore.done = true; list(); if (cur && isNew(cur) && !cur.title && !cur.body.length && document.activeElement !== body && document.activeElement !== title && (full || !opened)) { start(); if (live().length) showFull(); } }
  status();
}
async function connect(){
  const use = async n => { try { return window.claude && claude.use ? await claude.use(n) : null; } catch (e) { return null; } };
  use('assets').then(a => { assets = a; }); use('downloads').then(d => { downloads = d; }); use('dictation').then(hearing);
  const [db, user] = await Promise.all([use('db'), use('user')]); let id = null; try { id = user && await user.id(); } catch (e) {}
  if (!db || !id) { online = false; status(); return; }
  col = db.collection('data/users/' + id); online = true;
  col.onSnapshot(fromStore, () => { online = false; status(); });
  for (const p of pieces.values()) if (p.rev !== p.base) pushSoon(p.id, 1500);
}

// the same page open twice in one browser, with no online store: take in what the other one saved
addEventListener('storage', e => { if (online !== false || !e.key || !e.key.startsWith(PRE)) return; const id = e.key.slice(PRE.length); if (cur && cur.id === id && typing) return;
  let p = null; try { p = JSON.parse(e.newValue); } catch (x) {} if (p && p.id === id) pieces.set(id, p); else pieces.delete(id); if (cur && cur.id === id) { if (p && !p.gone) { cur = p; fillPage(); paintPage(); tools(); } else start(); } list(); status(); });

/* ---------- a backup: everything in one file, to keep or to carry to another copy of this page ---------- */
async function backup(){ flush(); const all = [...pieces.values()].map(p => ({ id: p.id, title: p.title, body: p.body, c: p.c, made: p.made, edited: p.edited, pin: !!p.pin, gone: p.gone || 0, rev: p.rev })), pictures = {}, sounds = {}; let lost = 0; if (!all.length) { say('nothing to download', 3000); return; } say('downloading', 60000);
  for (const a of new Set(all.flatMap(p => p.body.filter(b => b.t === 'img').map(b => b.a)))) try { const b = window.WEB ? await WEB.picture(a) : await fetch('/_blob/' + a).then(r => { if (!r.ok) throw 0; return r.blob(); }); pictures[a] = await new Promise((y, n) => { const f = new FileReader(); f.onload = () => y(f.result); f.onerror = n; f.readAsDataURL(b); }); } catch (e) { lost++; }
  for (const a of new Set(all.flatMap(p => p.body.filter(b => b.t === 'snd').map(b => b.a)))) try { sounds[a] = await SOUND.b64(await SOUND.fetchIt(a)); } catch (e) { lost++; }
  const d = new Date(), name = 'writing-basket-' + d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + '.json';
  try { await downloads.save({ filename: name, data: new Blob([JSON.stringify({ writingBasket: 1, pieces: all, pictures, sounds })], { type: 'application/json' }) }); say(lost ? 'saved, but ' + lost + (lost === 1 ? ' picture or sound' : ' pictures or sounds') + ' could not be packed' : 'downloaded', 5000); } catch (e) { say('not downloaded', 3000); } }
const str = v => typeof v === 'string' ? v : '', clean = b => !b || typeof b !== 'object' ? null : b.t === 'img' ? { t: 'img', a: str(b.a) } : b.t === 'snd' ? SOUND.clean(b) : /^(p|h|ul|ol)$/.test(b.t) ? { t: b.t, r: (Array.isArray(b.r) ? b.r : []).filter(r => r && typeof r.s === 'string').map(r => { const o = { s: r.s }; if (r.b) o.b = 1; if (r.i) o.i = 1; if (TEXT.safe(str(r.u))) o.u = r.u; return o; }) } : null;
const hello = p => p.id === 'start-here' ? 1 : 0;   // the piece that tells visitors what this is comes first, whenever it was written
function cleanPiece(r){ if (!r || !/^[\w-]{3,60}$/.test(str(r.id)) || !Array.isArray(r.body)) return null; const p = { id: r.id, title: str(r.title), body: r.body.map(clean).filter(Boolean), c: str(r.c) || 'julie', made: +r.made || now(), edited: +r.edited || now() }; if (r.pin) p.pin = true; return p; }
async function bringIn(file){ let d = null; try { d = JSON.parse(await file.text()); } catch (e) {} if (!d || d.writingBasket !== 1 || !Array.isArray(d.pieces)) { say('this file cannot be imported'); return; }
  flush(); say('importing', 60000); let n = 0, lost = 0; const got = {};
  for (const r of d.pieces) { if (!r || !/^[\w-]{3,60}$/.test(str(r.id)) || !Array.isArray(r.body)) continue; const have = pieces.get(r.id); if (have && have.rev === r.rev) continue;
    const body = r.body.map(clean).filter(Boolean); if (have && have.title === str(r.title) && JSON.stringify(TEXT.plain(have.body)) === JSON.stringify(TEXT.plain(body))) continue;
    for (const b of body) if (b.t === 'img') { if (!(b.a in got)) { got[b.a] = ''; const u = d.pictures && str(d.pictures[b.a]); if (assets && /^data:image\/(png|jpeg|webp|gif);base64,/.test(u)) try { got[b.a] = (await assets.upload(SOUND.fromURL(u))).id; } catch (e) {} if (!got[b.a]) lost++; } b.a = got[b.a]; }
    for (const b of body) if (b.t === 'snd') { if (!(b.a in got)) { got[b.a] = ''; const u = SOUND.fromURL(d.sounds && str(d.sounds[b.a])); if (assets && u && SOUND.isSound(u)) try { got[b.a] = await SOUND.store(assets, u); } catch (e) {} if (!got[b.a]) lost++; } b.a = got[b.a]; }
    const p = { id: have ? newId() : r.id, title: str(r.title) + (have ? ' (from the backup)' : ''), body: body.filter(b => !TEXT.solid(b) || b.a), c: str(r.c) || 'julie', made: +r.made || now(), edited: +r.edited || now() }; if (r.pin) p.pin = true; if (+r.gone) p.gone = +r.gone; touch(p); if (!have && r.rev) { p.rev = String(r.rev); keep(p); } n++; }
  if (cur && isNew(cur) && !cur.title && !cur.body.length) start(); showFull(); list(); say((n ? n + (n === 1 ? ' piece' : ' pieces') + ' imported' : 'already imported') + (lost ? '. ' + lost + (lost === 1 ? ' picture or sound' : ' pictures or sounds') + ' could not be' : ''), 6000); }

/* ---------- the list: patches that fit together ---------- */
const els = new Map(), bee = new Image(); bee.src = 'art/bee.png'; bee.alt = '';
const date = t => day(t).split(',')[0].replace(/ /g, '\u00a0');
const day = t => { const d = new Date(t), n = new Date(), p2 = x => String(x).padStart(2, '0'), date = d.getDate() + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()]; return d.toDateString() === n.toDateString() ? date + ', ' + p2(d.getHours()) + ':' + p2(d.getMinutes()) : date + (d.getFullYear() !== n.getFullYear() ? ' ' + d.getFullYear() : ''); };
const seer = new IntersectionObserver(es => es.forEach(e => { e.target._seen = e.isIntersecting; if (e.isIntersecting) paintRow(e.target); }), { root: $('#list'), rootMargin: '300px' });
function paintRow(el){ const w = el.clientWidth, k = el._i + el._c + w; if (!w || el._k === k) return; el._k = k; P.row(el.firstChild, el._i, w, H, OVER, P.combo(el._c)); }
const isTag = t => /^(tag:|#)/.test(t), tagCache = new Map(); let known = new Map();   // known: every tag in use, small letters: { name, n }
function tagsOf(p){ const c = tagCache.get(p.id); if (c && c.rev === p.rev && c.body === p.body) return c.m; const m = TEXT.tags(p.body); tagCache.set(p.id, { rev: p.rev, body: p.body, m }); return m; }
function countTags(){ known = new Map(); for (const p of live()) { const seen = new Set(); for (const [, name] of tagsOf(p)) { const parts = name.split('/'); for (let i = 1; i <= parts.length; i++) { const full = parts.slice(0, i).join('/'), k = full.toLowerCase(); if (!parts[i - 1] || seen.has(k)) continue; seen.add(k); const o = known.get(k); if (o) o.n++; else known.set(k, { name: full, n: 1 }); } } } }
const words = v => v.toLowerCase().split(/\s+/).filter(Boolean), has = (p, all) => { const toks = all.filter(t => !isTag(t)), T = all.filter(isTag); if (T.length) { const mine = [...tagsOf(p).keys()]; if (!T.every(t => { const n = t.replace(/^(tag:)?#?/, '').replace(/\/+$/, ''); return !n || mine.some(m => m === n || m.startsWith(n + '/') || (!known.has(n) && m.startsWith(n))); })) return false; } if (!toks.length) return true; const hay = (p.title + ' ' + TEXT.plain(p.body) + ' ' + day(p.edited) + ' ' + p.c).toLowerCase(); return toks.every(t => hay.includes(t)); };
const goneText = () => showGone ? 'back' : 'deleted (' + [...pieces.values()].filter(p => p.gone).length + ')';
function list(){
  countTags();
  if (full) blanket();
  const toks = words(q.value), all = [...pieces.values()].filter(p => showGone ? p.gone : !p.gone);
  const hits = all.filter(p => has(p, toks)).sort((a, b) => hello(b) - hello(a) || (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || b.edited - a.edited);
  const want = new Set(hits.map(p => p.id)); for (const [id, el] of els) if (!want.has(id)) { seer.unobserve(el); el.remove(); els.delete(id); }
  hits.forEach((p, i) => { let el = els.get(p.id);
    if (!el) { el = mk('button', 'row'); el.type = 'button'; el.append(mk('canvas')); const tx = mk('span', 'tx'); tx.append(mk('b'), mk('small')); el.append(tx); el.onclick = () => open(pieces.get(p.id)); els.set(p.id, el); }
    if (rows.children[i] !== el) rows.insertBefore(el, rows.children[i] || null);
    const text = TEXT.plain(p.body).replace(/\s+/g, ' '), C = P.combo(p.c); el._i = i; el._c = p.c; el.style.color = C.ink;
    el.querySelector('b').textContent = p.title.trim() || text.slice(0, 60) || 'untitled'; el.querySelector('small').textContent = day(p.edited) + '  ' + (p.title.trim() ? text.slice(0, 90) : text.slice(60, 150));
    el.classList.toggle('pin', !!p.pin); let st = el.querySelector('.st'); if (p.pin && !st) { st = mk('canvas', 'st'); el.append(st); P.icon(st, 'star', P.DO.keep, true); } if (!p.pin && st) st.remove(); let sp = el.querySelector('.sp'); if (hello(p) && !sp) { sp = mk('canvas', 'sp'); sp.width = 72; sp.height = 80; const g = sp.getContext('2d'); g.scale(2, 2); P.pushPin(g, 11, 0, P.combo(p.c), 0, 25); el.append(sp); } el.classList.toggle('first', !!hello(p));
    const on = cur && cur.id === p.id; el.setAttribute('aria-current', on ? 'true' : 'false'); if (on) el.append(bee);
    if (el._seen) paintRow(el); else seer.observe(el); });
  const em = $('#empty'); em.hidden = hits.length > 0; if (!hits.length) { const t = toks.length ? 'nothing found' : 'nothing yet'; em.querySelector('span') ? em.querySelector('span').textContent = t : em.append(mk('span', '', t)); }
  const n = [...pieces.values()].filter(p => p.gone).length, g = $('#gone'); g.hidden = !n && !showGone; g.textContent = goneText();
}
$('#gone').onclick = () => { showGone = !showGone; q.value = ''; list(); const first = [...pieces.values()].filter(p => showGone && p.gone).sort((a, b) => b.edited - a.edited)[0]; if (showGone && first && innerWidth > 760) open(first); else if (!showGone) start(); };
q.oninput = list; q.onkeydown = e => { if (e.key === 'Escape') { q.value = ''; list(); } };

/* ---------- the page ---------- */
function fillPage(){ title.value = cur.title; body.replaceChildren(TEXT.draw(cur.body)); if (!body.firstChild) body.innerHTML = '<p><br></p>'; if (!reading && body.lastElementChild.matches('.snd, .pic')) { const p = mk('p'); p.append(mk('br')); body.append(p); } look(); fit(); shine(); unsuggest(); const ro = !!cur.gone || reading; title.readOnly = ro; body.contentEditable = ro ? 'false' : 'true'; $('#fmt').style.visibility = ro ? 'hidden' : ''; }
const look = () => body.classList.toggle('blank', !cur.body.some(b => TEXT.solid(b) || TEXT.line(b).trim()) && body.children.length < 2 && !/^[UO]L$/.test(body.firstElementChild?.nodeName));
const fit = () => { title.style.height = 'auto'; title.style.height = title.scrollHeight + 'px'; };
function open(p, focus){ flush(); if (cur !== p && waiting().length) saveSoon(1500); closeCard(); if (cur !== p) SOUND.stop(); if (talk && cur !== p) hush(); cur = p; if (!isNew(p)) { if (!reading) ls.set(OWN + 'open', p.id); hash(p.id); } opened = true; showFull(false); fillPage(); scroll.scrollTop = 0; paintPage(); tools(); list(); status(); if (focus) title.focus(); }
function hash(id){ if (!site) return; const h = id ? '#' + id : '', t = id && cur && (cur.title.trim() || 'untitled'); document.title = (t ? t + ', ' : '') + siteName; if (!noHash && location.hash !== h) try { history.pushState(null, '', h || location.pathname + location.search); } catch (e) {} }
const siteName = document.title;
function route(){ let id = decodeURIComponent(location.hash.slice(1)); if (id === 'write') { id = ''; setTimeout(() => reading ? signCard($('#homeAt')) : ownerCard($('#homeAt')), 0); } const p = pieces.get(id); noHash = true; if (p && !p.gone) { if (full || cur !== p) open(p); } else showFull(); noHash = false; if (id && !p) say('this writing was deleted'); }
if (site) addEventListener('popstate', route);
function start(){ noHash = true; const p = pieces.get(ls.get(OWN + 'open')), l = live().sort((a, b) => b.edited - a.edited), was = [full, opened]; open(p && !p.gone ? p : l[0] || blank()); opened = was[1]; if (was[0]) showFull(); noHash = false; if (!full && !isNew(cur) && location.hash !== '#write') hash(cur.id); }
let typing = null;
function read(){ if (reading) return; const b = TEXT.read(body), t = title.value.replace(/\n/g, ' '); while (b.length && b[b.length - 1].t === 'p' && !b[b.length - 1].r.length) b.pop();
  if (t === cur.title && JSON.stringify(b) === JSON.stringify(cur.body)) return; if (isNew(cur) && !t.trim() && !b.length) return;
  const fresh = isNew(cur); cur.title = t; cur.body = b; cur.edited = now(); touch(cur); if (fresh) ls.set(OWN + 'open', cur.id); list(); }
function flush(){ if (typing) { clearTimeout(typing); typing = null; read(); } }
function changed(){ if (cur.gone) return; shine(); clearTimeout(typing); typing = setTimeout(() => { typing = null; read(); status(); }, 250); const some = body.textContent.trim() || body.querySelector('img,.snd,ul,ol,h2') || body.children.length > 1; body.classList.toggle('blank', !some); }
title.oninput = () => { if (/\n/.test(title.value)) title.value = title.value.replace(/\n/g, ' '); fit(); changed(); };
const caret = (el, end) => { body.focus(); const r = document.createRange(); r.selectNodeContents(el); r.collapse(!end); const s = getSelection(); s.removeAllRanges(); s.addRange(r); };
title.onkeydown = e => { if (e.isComposing) return; if (e.key === 'Enter' || (e.key === 'ArrowDown' && title.selectionEnd === title.value.length)) { e.preventDefault(); caret(body.firstElementChild || body); } };
scroll.onclick = e => { if (e.target === scroll && !cur.gone && !reading) caret(body.lastElementChild || body, true); };
addEventListener('pagehide', () => { flush(); for (const p of pieces.values()) if (p.rev !== p.base) push(p.id); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { flush(); for (const p of pieces.values()) if (p.rev !== p.base) push(p.id); } });

/* writing: headings, bold, italic, lists, links, pictures */
try { document.execCommand('defaultParagraphSeparator', false, 'p'); document.execCommand('styleWithCSS', false, false); } catch (e) {}
const block = () => { const s = getSelection(); let n = s.anchorNode; if (!n || !body.contains(n)) return null; while (n && n !== body && !/^(P|H2|LI|DIV)$/.test(n.nodeName)) n = n.parentNode; return n === body ? null : n; };
const cmd = (c, v) => { if (cur.gone || reading) return; if (!body.contains(getSelection().anchorNode)) caret(body.lastElementChild || body, true); document.execCommand(c, false, v); tidy(); changed(); };
// a list made inside a paragraph is lifted out of it
function tidy(){ const l = body.querySelector('p > ul, p > ol, h2 > ul, h2 > ol'); if (!l) return; const s = getSelection(), a = s.anchorNode, o = s.anchorOffset; l.parentNode.replaceWith(l); if (a && body.contains(a)) s.collapse(a, o); else caret(l.lastElementChild, true); }
const heading = () => { const b = block(); if (b && b.nodeName === 'LI') document.execCommand(b.parentNode.nodeName === 'OL' ? 'insertOrderedList' : 'insertUnorderedList'); cmd('formatBlock', b && b.nodeName === 'H2' ? 'p' : 'h2'); };
const bullets = () => { const b = block(); if (b && b.nodeName === 'H2') document.execCommand('formatBlock', false, 'p'); if (b && b.nodeName === 'LI' && b.parentNode.nodeName === 'OL') cmd('insertOrderedList'); else cmd('insertUnorderedList'); };
// the page is plain text. headings, lists and the rest come from the / menu, further down
const FMT = [['sound', 'sound', () => soundCard()], ['picture', 'picture', () => $('#pick').click()]], fmt = {};
function iconB(name, label, color, fn, on){ const b = mk('button', 'ib'); b.type = 'button'; b.setAttribute('aria-label', label); const c = mk('canvas'); b.append(c); P.icon(c, name, color, on); b.onclick = fn; return b; }
// what a button does, on a small scrap of cloth in place of the browser's own grey box. for a mouse, and for the tab key
{ const tip = mk('div'); tip.id = 'tip'; tip.hidden = true; tip.setAttribute('aria-hidden', 'true'); document.body.append(tip); let soon = 0, on = null; const off = () => { clearTimeout(soon); on = null; tip.hidden = true; };
  const show = (b, ms) => { off(); on = b; soon = setTimeout(() => { if (!b.isConnected || on !== b || document.querySelector('.card')) return; tip.hidden = false; tip.replaceChildren(mk('span', '', b.getAttribute('aria-label'))); P.lined(tip, full ? '' : cur && cur.c, 'tip');
    const r = b.getBoundingClientRect(), t = tip.getBoundingClientRect(); tip.style.left = Math.max(10, Math.min(innerWidth - t.width - 10, r.left + r.width / 2 - t.width / 2)) + 'px'; tip.style.top = (r.bottom + t.height + 14 < innerHeight ? r.bottom + 5 : r.top - t.height - 5) + 'px'; }, ms); };
  document.addEventListener('pointerover', e => { const b = e.pointerType === 'mouse' && e.target.closest && e.target.closest('.ib'); if (b !== on) b ? show(b, 350) : off(); }); document.addEventListener('focusin', e => { if (e.target.matches('.ib:focus-visible')) show(e.target, 200); }); document.addEventListener('focusout', off); addEventListener('pointerdown', off, true); document.documentElement.addEventListener('pointerleave', off); addEventListener('keydown', e => { if (e.key === 'Escape') off(); }); }
FMT.forEach(([n, l, f]) => { const b = fmt[n] = iconB(n, l, P.SOFT, f); b.onmousedown = e => e.preventDefault(); $('#fmt').append(b); });
body.addEventListener('input', () => { if (!body.firstElementChild) { const t = body.textContent; body.innerHTML = '<p><br></p>'; if (t) body.firstChild.textContent = t; caret(body.firstChild, true); } changed(); suggest(); });
body.addEventListener('beforeinput', e => {   // "# " starts a heading, "- " and "1. " start a list
  if (e.inputType !== 'insertText' || e.data !== ' ') return; const b = block(), s = getSelection(); if (!b || !/^(P|DIV)$/.test(b.nodeName) || !s.isCollapsed) return;
  const r = document.createRange(); r.selectNodeContents(b); r.setEnd(s.anchorNode, s.anchorOffset); const m = r.toString(); if (!/^(#{1,3}|[-*]|1\.)$/.test(m)) return;
  e.preventDefault(); s.removeAllRanges(); s.addRange(r); document.execCommand('delete'); if (m[0] === '#') cmd('formatBlock', 'h2'); else cmd(m === '1.' ? 'insertOrderedList' : 'insertUnorderedList'); });
body.onkeydown = e => { if (e.key === 'Backspace' && !e.isComposing) { const s = getSelection(), f = body.firstElementChild; if (s.isCollapsed && f && f.nodeName !== 'P' && !f.textContent && body.children.length === 1) { e.preventDefault(); body.innerHTML = '<p><br></p>'; caret(body.firstChild); changed(); } } };
addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 's') { e.preventDefault(); flush(); push(cur.id); say('saved automatically', 2500); } if (e.key === 'Escape') closeCard(); });
const asHTML = blocks => { const d = mk('div'); d.append(TEXT.draw(blocks)); return d.innerHTML; };
body.onpaste = e => { const d = e.clipboardData; if (!d) return; const pics = [...d.files].filter(f => /^image\//.test(f.type)), html = d.getData('text/html'), text = d.getData('text/plain'); e.preventDefault(); if (cur.gone || reading) return;
  if (pics.length && !text) { addPics(pics); return; }
  if (/^https?:\/\/\S+$/.test(text.trim())) { const u = text.trim(), sel = getSelection().toString(); document.execCommand('insertHTML', false, asHTML([{ t: 'p', r: [{ s: sel || u, u }] }]).replace(/^<p>|<\/p>$/g, '')); changed(); return; }
  let blocks = null; if (html) { const doc = new DOMParser().parseFromString(html, 'text/html'); blocks = TEXT.read(doc.body, true); }
  if (!blocks || !blocks.length) blocks = text.replace(/\r/g, '').split(/\n+/).map(s => ({ t: 'p', r: s ? [{ s }] : [] }));
  if (blocks.length === 1 && blocks[0].t === 'p') document.execCommand('insertHTML', false, asHTML(blocks).replace(/^<p>|<\/p>$/g, '')); else document.execCommand('insertHTML', false, asHTML(blocks)); tidy(); changed(); };
body.ondrop = e => { const f = [...(e.dataTransfer?.files || [])].filter(f => /^image\//.test(f.type)), s = [...(e.dataTransfer?.files || [])].filter(SOUND.isSound); if (f.length || s.length) e.preventDefault(); if (f.length) addPics(f); if (s.length) addSounds(s);  };
$('#pick').onchange = e => { addPics([...e.target.files]); e.target.value = ''; };
async function shrink(f){ const u = URL.createObjectURL(f); try { const i = new Image(); i.src = u; await i.decode(); const k = Math.min(1, 1600 / Math.max(i.naturalWidth, i.naturalHeight)), png = f.type === 'image/png', c = mk('canvas'); if (k === 1 && f.size < 6e5 && /png|jpeg|webp|gif/.test(f.type)) return f; c.width = i.naturalWidth * k; c.height = i.naturalHeight * k; const g = c.getContext('2d'); if (!png) { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); } g.drawImage(i, 0, 0, c.width, c.height); return await new Promise(r => c.toBlob(r, png ? 'image/png' : 'image/jpeg', .86)); } finally { URL.revokeObjectURL(u); } }
async function addPics(files){ if (!assets) { say('pictures can only be added when this page is open on claude.ai'); return; } const p = cur; if (p.gone) return;
  for (const f of files) { say('adding picture', 60000); try { const r = await assets.upload(await shrink(f)), b = { t: 'img', a: r.id };
      sew(p, b); say(''); } catch (e) { say(e && e.code === 'quota_or_state' ? 'there is no room left for more pictures' : 'that picture could not be added'); } } }
// puts something that is not words after the line you are in, with a line to go on writing under it
function sew(p, b){ if (cur === p && !cur.gone) { if (!body.contains(getSelection().anchorNode)) { if (spot && body.contains(spot.startContainer)) { const s = getSelection(); s.removeAllRanges(); s.addRange(spot); } else caret(body.lastElementChild || body, true); }
    let top = block(); while (top && top.parentNode !== body) top = top.parentNode; const el = TEXT.draw([b]).firstChild; if (top) { top.after(el); if (top.nodeName === 'P' && !top.textContent && !top.querySelector('img')) top.remove(); } else body.append(el); let nx = el.nextElementSibling; if (!nx) { nx = mk('p'); nx.append(mk('br')); el.after(nx); } if (!full) caret(nx); changed(); flush(); return el; }
  const now2 = pieces.get(p.id) || p; now2.body = [...now2.body, b]; now2.edited = now(); touch(now2); list(); }
async function addSounds(files, len){ if (!assets) { say(window.WEB ? 'sounds cannot be kept in this browser' : 'sounds can only be added when this page is open on claude.ai'); return; } const p = cur; if (p.gone || reading) return;
  for (const f of files) await keepSound(p, f, len); }
async function keepSound(p, f, len){ if (f.size > SOUND.MAX) { say('that sound is too big. up to 20 MB fits, about 25 minutes of a recording'); return; } say('adding sound', 60000);
  try { const blob = new Blob([f], { type: SOUND.bare(f) }), m = await SOUND.measure(blob); if (m.d < 0) { say('this browser cannot play that kind of sound, so it was not added'); return; }
    const b = { t: 'snd', a: await SOUND.store(assets, blob), d: Math.round((m.d || len || 0) * 10) / 10, n: (f.name || '').replace(/\.\w+$/, '').slice(0, SOUND.NAME), w: m.w }; sew(p, b); say(''); }
  catch (e) { say(e && e.code === 'quota_or_state' ? 'there is no room left for more sounds' : 'that sound could not be kept'); } }
const recordHere = () => { if (cur.gone || reading) return; hush(); flush(); const p = cur; SOUND.record((blob, len) => keepSound(p, blob, len), say); };
const soundFile = () => { const i = mk('input'); i.type = 'file'; i.accept = 'audio/*,.mp3,.m4a,.wav,.ogg,.webm,.aac,.flac'; i.multiple = true; i.onchange = () => addSounds([...i.files]); i.click(); };
function soundCard(){ if (cur.gone || SOUND.busy()) return; const c = card(fmt.sound), b = (t, fn) => { const x = mk('button', 'tx', t); x.type = 'button'; x.onmousedown = e => e.preventDefault(); x.onclick = () => { closeCard(); fn(); }; c.append(x); };
  b('record', recordHere); b('add a file', soundFile);
  place(c, fmt.sound); const r = fmt.sound.getBoundingClientRect(); c.style.top = Math.max(8, r.top - c.offsetHeight - 14) + 'px'; }
SOUND.set({ page: () => cur ? cur.c : 'julie', canWrite: () => !reading && !(cur && cur.gone), changed: () => changed(), tell: t => say(t),
  menu: (el, x, y, del) => { closeCard(); const c = card(el), b = mk('button', 'tx', 'delete'); b.type = 'button'; b.onclick = () => { closeCard(); del(); }; c.append(b); c.style.left = Math.max(12, Math.min(innerWidth - c.offsetWidth - 12, x)) + 'px'; c.style.top = Math.max(8, Math.min(innerHeight - c.offsetHeight - 12, y + 6)) + 'px'; },
  gone: el => { const nx = el.nextSibling, p = cur; el.remove(); changed(); flush(); say((el.matches('.pic') ? 'picture' : 'sound') + ' deleted', 8000, 'undo', () => { say(''); if (cur !== p) return; if (nx && nx.parentNode === body) nx.before(el); else body.append(el); changed(); flush(); }); } });
body.onclick = e => { const a = e.target.closest('a'); if (!a) { const t = tagAt(e); if (t && getSelection().isCollapsed) { unsuggest(); findTag(t); } return; } e.preventDefault(); const c = card(a), l = mk('a', 'tx', a.getAttribute('href')); l.href = TEXT.safe(a.getAttribute('href')); l.target = '_blank'; l.rel = 'noopener'; l.style.textDecoration = 'underline'; c.append(l); if (!cur.gone && !reading) { const b = mk('button', 'tx', 'remove the link'); b.onclick = () => { a.replaceWith(...a.childNodes); closeCard(); changed(); }; c.append(b); } place(c, a); };

/* ---------- tags, the way obsidian does them: write #word anywhere; the text itself stays plain ---------- */
const lines = () => [...body.querySelectorAll('p, h2, li')];
function letters(el){ const parts = []; let text = ''; const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT); while (w.nextNode()) { const n = w.currentNode; if (n.nodeType === 3) { parts.push([text.length, n]); text += n.data; } else if (n.nodeName === 'BR') text += '\n'; }
  return { text, at: (i, end) => { for (let k = parts.length - 1; k >= 0; k--) { const [s, n] = parts[k]; if (end ? i > s : i >= s) return [n, Math.min(n.data.length, i - s)]; } return parts.length ? [parts[0][1], 0] : [el, 0]; } }; }
let marksT = [];
function shine(){ marksT = []; for (const el of lines()) { if (!el.textContent.includes('#')) continue; const L = letters(el); for (const t of TEXT.find(L.text)) { const r = document.createRange(); r.setStart(...L.at(t.at)); r.setEnd(...L.at(t.at + t.len, true)); marksT.push({ r, name: t.name }); } }
  if (window.Highlight && CSS.highlights) CSS.highlights.set('tag', new Highlight(...marksT.map(m => m.r))); }
const tagAt = e => marksT.find(m => [...m.r.getClientRects()].some(b => e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top && e.clientY <= b.bottom))?.name;
body.addEventListener('pointermove', e => { if (marksT.length || body.classList.contains('ontag')) body.classList.toggle('ontag', !!tagAt(e)); });
// a tag was pressed: the list beside the page shows every piece that has it. where there is no list, on a phone and for visitors, the blanket does
function findTag(name){ flush(); showGone = false; const v = '#' + name; if (!full && $('#side').offsetWidth) { q.value = q.value.trim().toLowerCase() === v.toLowerCase() ? '' : v; $('#list').scrollTop = 0; list(); return; }
  if (!full) showFull(); fq.value = fq.value.trim().toLowerCase() === v.toLowerCase() ? '' : v; blanket(); const hit = shown.findIndex(p => has(p, words(fq.value))); if (fq.value && hit >= 0) field.scrollTop = Math.max(0, QL.sites[hit].cy - field.clientHeight / 2); }
// what / offers, anywhere a word could start: arrows and enter, or press one
const SLASH = [['heading', heading], ['bold', () => cmd('bold')], ['italic', () => cmd('italic')], ['list', bullets]].map(([name, run]) => ({ name, run }));
// suggestions while a tag is being written, or after a /
const sug = $('#sug'); let pickAt = 0, opts = [], typed = null;
function unsuggest(){ sug.hidden = true; opts = []; typed = null; }
function suggest(){ const s = getSelection(), el = block(); if (!el || !s.isCollapsed || document.activeElement !== body) return unsuggest();
  const r = document.createRange(); r.selectNodeContents(el); r.setEnd(s.anchorNode, s.anchorOffset); const f = document.createElement('div'); f.append(r.cloneContents()); const before = letters(f).text, sl = before.match(/(?:^|\s)\/(\p{L}*)$/u); if (sl) { const w = sl[1].toLowerCase(); opts = SLASH.filter(o => o.name.startsWith(w)); if (!opts.length) return unsuggest(); return offer(el, before.length - sl[1].length, before.length); }
  const m = before.match(/(?:^|\s)#([\p{L}\p{M}\p{N}\p{Extended_Pictographic}\u200d\ufe0f_\/-]*)$/u); if (!m) return unsuggest();
  countTags(); const w = m[1].toLowerCase(), mine = TEXT.tags(TEXT.read(el)); opts = [...known].filter(([k, t]) => k.includes(w) && k !== w && !(t.n === 1 && cur && tagsOf(cur).has(k) && w.startsWith(k) && mine.has(w))).sort((a, b) => b[0].startsWith(w) - a[0].startsWith(w) || b[1].n - a[1].n || a[0].localeCompare(b[0])).slice(0, 7).map(x => x[1]); if (!opts.length) return unsuggest();
  offer(el, before.length - m[1].length, before.length); }
function offer(el, from, to){ typed = { el, from, to }; pickAt = 0; showSug(); P.lined(sug, cur.c, 'sug'); const L = letters(el), h = document.createRange(); h.setStart(...L.at(typed.from - 1)); h.setEnd(...L.at(typed.from, true)); const b = h.getBoundingClientRect(); sug.hidden = false;
  sug.style.left = Math.max(12, Math.min(innerWidth - sug.offsetWidth - 12, b.left)) + 'px'; sug.style.top = (b.bottom + 6 + sug.offsetHeight > innerHeight ? b.top - sug.offsetHeight - 6 : b.bottom + 6) + 'px'; }
function showSug(){ sug.classList.toggle('slash', !!(opts[0] && opts[0].run)); sug.replaceChildren(...opts.map((t, i) => { const b = mk('button', i === pickAt ? 'on' : ''); b.type = 'button'; b.tabIndex = -1; b.setAttribute('role', 'option'); b.setAttribute('aria-selected', i === pickAt); b.append(mk('span', '', (t.run ? '' : '#') + t.name)); if (!t.run) b.append(mk('span', '', t.n)); b.onpointerdown = e => { e.preventDefault(); pickTag(i); }; return b; })); }
function pickTag(i){ const t = opts[i], a = typed; unsuggest(); if (!t || !a || !body.contains(a.el)) return; const L = letters(a.el), s = getSelection(), r = document.createRange(); r.setStart(...(t.run ? L.at(a.from - 1) : L.at(a.from, true))); r.setEnd(...L.at(a.to, true)); body.focus(); s.removeAllRanges(); s.addRange(r); if (t.run) { document.execCommand('delete'); changed(); t.run(); return; } document.execCommand('insertText', false, t.name + (/^\s/.test(L.text.slice(a.to)) ? '' : ' ')); changed(); unsuggest(); }
body.addEventListener('keydown', e => { if (sug.hidden || e.isComposing) return; const k = e.key; if (k === 'ArrowDown' || k === 'ArrowUp') { pickAt = (pickAt + (k === 'ArrowDown' ? 1 : opts.length - 1)) % opts.length; showSug(); } else if (k === 'Enter' || k === 'Tab') pickTag(pickAt); else if (k === 'Escape') unsuggest(); else { if (/^(Arrow|Home|End)/.test(k)) unsuggest(); return; } e.preventDefault(); e.stopImmediatePropagation(); }, true);
body.addEventListener('blur', unsuggest); scroll.addEventListener('scroll', () => { if (!sug.hidden) suggest(); });

/* ---------- voice: you speak, and the words are written where the caret was ---------- */
let spot = null; document.addEventListener('selectionchange', () => { const s = getSelection(); if (s.rangeCount && body.contains(s.anchorNode)) spot = s.getRangeAt(0).cloneRange(); });
const micB = iconB('mic', 'dictate', P.SOFT, () => {
  if (talk) { hush(); return; } if (cur.gone) return;
  if (!voice) { say(voice === undefined ? 'voice is still getting ready. try again in a moment' : window.WEB ? 'this browser has no voice typing. Chrome, Edge and Safari do' : 'voice needs this page open on claude.ai in Chrome or Edge, or in the main window of an up to date Claude app'); return; }
  talk = { p: cur, saved: !isNew(cur), words: '', state: 'starting' }; const t = talk; if (!spot || !body.contains(spot.startContainer)) spot = null;
  voice.start().catch(e => { const c = e && e.code; if (talk === t) quiet(); if (c !== 'stopped') why(c); }); micLook(); });
micB.id = 'mic'; micB.onmousedown = e => e.preventDefault(); $('#fmt').append(micB);
const micLook = () => { micB.classList.toggle('on', !!talk); micB.setAttribute('aria-pressed', !!talk); micB.setAttribute('aria-label', micB.title); status(); };
const quiet = () => { talk = null; micLook(); };
const hush = () => { if (talk && voice) voice.stop().catch(() => {}); };
const why = c => { const m = { not_granted: 'voice is off for this page. you can turn it on in the page\'s permissions', unavailable: 'voice is not available here', rate_limited: 'voice is busy just now. try again in a moment', hidden: 'stopped listening because the page was left', time_limit: 'stopped listening after an hour. press the microphone to go on' }; if (c && !/^(stopped|viewer_stopped|dismissed)$/.test(c)) say(m[c] || 'voice stopped working. try again in a moment'); };
function hearing(v){ voice = v || null; if (!v) return;
  v.onState(({ state, reason }) => { if (state === 'idle') { if (talk) { quiet(); why(reason); } } else if (talk) { talk.state = state; micLook(); } });
  v.onPartial(({ text }) => { if (talk) { talk.words = text; status(); } });
  v.onFinal(({ text }) => { if (talk) { talk.words = ''; hear(text, talk); status(); } }); }
const join = (before, s) => !before || /\s$/.test(before) ? s.trimStart() : /^[\s.,!?;:)’']/.test(s) || /[(“"]$/.test(before) ? s : ' ' + s;
function hear(text, t){
  if (!text.trim()) return; const p = pieces.get(t.p.id) || t.p; if (t.saved && !pieces.has(p.id)) return;
  if (cur.id !== p.id || full || cur.gone) {   // that piece is no longer on the screen: the last words go to its end
    let l = p.body[p.body.length - 1]; if (!l || TEXT.solid(l)) p.body.push(l = { t: 'p', r: [] }); l.r = [...(l.r || []), { s: join(TEXT.line(l), text) }]; p.edited = now(); touch(p); t.saved = true; if (cur.id === p.id) { cur = p; fillPage(); } list(); return; }
  const inTitle = document.activeElement === title && [title.selectionStart, title.selectionEnd], s = getSelection();
  if (document.activeElement === body && s.rangeCount && body.contains(s.anchorNode)) spot = s.getRangeAt(0).cloneRange();
  if (spot && body.contains(spot.startContainer)) { body.focus({ preventScroll: true }); s.removeAllRanges(); s.addRange(spot); } else caret(body.lastElementChild || body, true);
  const r = document.createRange(), b = block() || body; r.selectNodeContents(b); r.setEnd(s.getRangeAt(0).startContainer, s.getRangeAt(0).startOffset);
  document.execCommand('insertText', false, join(r.toString(), text)); spot = s.rangeCount ? s.getRangeAt(0).cloneRange() : null; changed(); flush(); t.saved = !isNew(cur);
  const c = spot && spot.getBoundingClientRect(), v = scroll.getBoundingClientRect(); if (c && c.bottom > v.bottom - 20) scroll.scrollTop += c.bottom - v.bottom + 60;
  if (inTitle) { title.focus(); title.setSelectionRange(...inTitle); }
}

/* ---------- top bar and its cards ---------- */
function tools(){
  const t = $('#tools'), g = mk('span', 'grow'); t.replaceChildren(iconB('basket', 'all baskets', P.DO.go, () => showFull()), g);
  if (reading) { t.append(iconB('share', 'share', P.DO.act, () => copyLink(cur))); return; }
  if (cur.gone) { t.append(iconB('back', 'restore', P.DO.act, () => { const p = cur; delete p.gone; touch(p); showGone = false; open(p); say('restored', 3000); }), iconB('bin', 'delete forever', P.DO.act, forever)); return; }
  t.append(iconB('star', cur.pin ? 'unfavorite' : 'favorite', P.DO.keep, () => { flush(); if (isNew(cur)) return; if (cur.pin) delete cur.pin; else cur.pin = true; touch(cur); tools(); list(); }, cur.pin),
    iconB('share', 'share', P.DO.act, e => site ? isNew(cur) ? say('write something first', 3000) : copyLink(cur) : out(e.currentTarget)), iconB('bin', 'delete', P.DO.act, remove));
}
function closeCard(){ document.querySelector('.card')?.remove(); }
function card(from){ const was = document.querySelector('.card'); closeCard(); const c = mk('div', 'card'); if (was && was._from === from) return mk('div'); c._from = from; document.body.append(c); P.lined(c, full ? '' : cur.c, 'card'); return c; }
function place(c, from){ const r = from.getBoundingClientRect(); c.style.left = Math.max(12, Math.min(innerWidth - c.offsetWidth - 12, r.left + r.width / 2 - c.offsetWidth / 2)) + 'px'; c.style.top = Math.max(8, Math.min(innerHeight - c.offsetHeight - 12, r.bottom + 6)) + 'px'; }
document.addEventListener('pointerdown', e => { const c = document.querySelector('.card'); if (c && !c.contains(e.target) && !c._from.contains(e.target)) closeCard(); });
function out(from){ flush(); const c = card(from), t = cur.title.trim();
  if (downloads) { const dl = mk('button', 'tx', 'download'); dl.onclick = async () => { closeCard(); const f = (t || 'untitled').replace(/[^\p{L}\p{N} _-]+/gu, '').trim().slice(0, 60) || 'untitled'; try { await downloads.save({ filename: f + '.md', data: new Blob([TEXT.md(t, cur.body)], { type: 'text/markdown' }) }); } catch (e) { say('not downloaded', 3000); } }; c.append(dl); }
  if (downloads) { const bu = mk('button', 'tx', 'download everything'); bu.onclick = () => { closeCard(); backup(); }; c.append(bu); }
  c.append(importB()); place(c, from); }
function importB(){ const bi = mk('button', 'tx', site ? 'import from Claude' : 'import'); bi.onclick = () => { closeCard(); const f = mk('input'); f.type = 'file'; f.accept = '.json,application/json'; f.onchange = () => { if (f.files[0]) bringIn(f.files[0]); }; f.click(); }; return bi; }
// the owner's own things, at the address ending in #write, so that nobody else is shown them
function ownerCard(from){ const c = card(from), n = mk('button', 'tx', 'change key'); n.onclick = () => { closeCard(); signCard(from); }; c.append(importB(), n); const f = mk('button', 'tx', 'log out'); f.onclick = () => { closeCard(); say('log out of this browser?', 9000, 'log out', async () => { say('saving', 60000); await saveUp(); if (waiting().length) { keyTrouble('not saved yet. ', siteErr); return; } site.signOut(); location.href = location.pathname; }); }; c.append(f); place(c, from); }
const copyLink = async p => { try { await navigator.clipboard.writeText(site.link(p.id)); say('link copied', 3000); } catch (e) { say(site.link(p.id), 15000); } };
/* ---------- the website: everything the owner writes is saved to GitHub by itself, and there are no drafts ---------- */
const siteWhy = e => { const s = e && e.status; return s === 401 ? 'this key does not work. make a new one' : s === 403 || s === 404 ? 'this key cannot save here. on GitHub, set Contents to Read and write' : 'no connection to GitHub'; };
// this browser keeps a copy only until GitHub has the piece, in case the connection drops. what is still waiting goes up the next time the page is opened
function late(p){ return !!site && !reading && (p.gone ? !!p.web : p.web !== p.rev); }
function waiting(){ return [...pieces.values()].filter(late); }
function saveSoon(ms = 6000){ if (!site || reading || loading) return; const t = Date.now(); saveBy = saveBy || t + 60000; clearTimeout(saveT); saveT = setTimeout(saveUp, Math.min(ms, Math.max(0, saveBy - t))); }   // once the writing pauses, and at least every minute
function saveUp(){ clearTimeout(saveT); saveBy = 0; if (!site || reading || loading) return Promise.resolve(); flush(); if (saving) return saving; if (!waiting().length) return Promise.resolve(); return saving = (async () => { await null; try { for (let p, n = 0; n < 200 && (p = waiting()[0]); n++) { const id = p.id, rev = p.rev, gone = !!p.gone;
      if (gone) await site.take(id); else await site.put(structuredClone({ id, title: p.title, body: p.body, c: p.c, made: p.made, edited: p.edited, pin: !!p.pin, rev })); siteErr = null;
      const q = pieces.get(id); if (q) { if (gone) delete q.web; else q.web = rev; keep(q); } status(); here(); if (q && late(q) && !q.gone) { saveSoon(); break; } } }   // written in while it was going up: wait for the next pause
    catch (e) { if (!siteErr) keyTrouble('not saved yet. ', e, '. trying again'); siteErr = e || {}; saveSoon(20000); } finally { saving = null; status(); } })(); }
if (site && !reading) { document.addEventListener('visibilitychange', () => { if (document.hidden) saveUp(); }); addEventListener('online', () => saveUp()); addEventListener('beforeunload', e => { if (leaving) return; flush(); if (waiting().length) { saveUp(); e.preventDefault(); } }); }
// when it is the key that is wrong, a new one can be put in right there. the words stay in this browser meanwhile
let leaving = false;
function keyTrouble(what, e, then = ''){ const bad = e && [401, 403, 404].includes(e.status); say(what + siteWhy(e) + (bad ? '' : then), bad ? 60000 : 9000, bad ? 'change key' : '', bad ? () => signCard($('#homeAt')) : null); }
function signCard(from){ const c = card(from), t = mk('div', '', 'paste your GitHub key'), i = mk('input'), b = mk('button', 'tx', 'log in'); t.style.cssText = 'font-size:14px;width:260px'; i.type = 'password'; i.autocomplete = 'off'; i.setAttribute('aria-label', 'GitHub key'); i.style.cssText = 'display:block;width:260px;height:44px;margin:10px 0 4px;font:16px var(--mono);color:var(--dark);background:none;border:2px solid var(--ink);padding:0 10px'; b.type = 'button';
  const go = async () => { if (!i.value.trim()) return; b.textContent = 'checking'; try { await site.signIn(i.value.trim()); leaving = true; flush(); history.replaceState(null, '', location.pathname + location.search); location.reload(); } catch (e) { b.textContent = 'log in'; say(e && e.where ? 'write your GitHub name and repository in site.js first' : siteWhy(e), 8000); } }; b.onclick = go; i.onkeydown = e => { if (e.key === 'Enter') go(); }; c.append(t, i, b); place(c, from); i.focus(); }
// writings the first version kept in a place that all websites shared. those that never got to GitHub are offered here, and the rest are on GitHub already
function leftOver(){ const l = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!k.startsWith('wb_p_')) continue; try { const p = JSON.parse(localStorage.getItem(k)); if (p && p.id && Array.isArray(p.body) && !p.gone && p.web !== p.rev && (p.title || p.body.length)) l.push(p); } catch (e) {} } } catch (e) {} return l; }
function offer(){ const l = leftOver(); if (!l.length) return; say(l.length === 1 ? '1 writing in this browser is not on GitHub yet' : l.length + ' writings in this browser are not on GitHub yet', 30000, 'add to this website', () => { flush();
    for (const o of l) { const q = pieces.get(o.id), p = cleanPiece(o); if (!p) continue; p.rev = newRev(); if (q && !q.gone && q.web && q.web === o.web && q.rev === q.web) p.web = q.web; else { delete p.web; if (q) p.id = newId(); } pieces.set(p.id, p); keep(p); if (localOk) ls.del('wb_p_' + o.id); if (cur && cur.id === p.id) { cur = p; if (!full) { fillPage(); paintPage(); tools(); } } }
    say(l.length === 1 ? 'writing added' : 'writings added'); list(); if (full) blanket(); status(); saveSoon(300); }); }
async function openSite(){ let d = null; try { d = await site.load(); } catch (e) { if (reading) say('could not load. try again', 9000); else if (!siteErr) keyTrouble('could not load. ', e); if (!reading) { siteErr = e || {}; setTimeout(openSite, 20000); status(); return; } } loading = false; siteErr = null;
  if (d) { const there = new Set(); for (const r of d.pieces || []) { const n = cleanPiece(r); if (!n) continue; there.add(n.id); n.rev = String(r.rev || '1'); n.web = n.rev; const p = pieces.get(n.id);
      if (!p || (p.web && p.rev === p.web && p.web !== n.rev)) { pieces.set(n.id, n); keep(n); } else if (p.rev === n.rev) { p.web = n.rev; keep(p); }
      else if (p.web !== n.rev) { const mine = { ...p, id: newId(), title: (p.title || 'untitled') + ' (other copy)', rev: newRev() }; delete mine.web; pieces.set(mine.id, mine); keep(mine); if (typing) flush(); pieces.set(n.id, n); keep(n); say('a piece was changed in two places, both copies are kept'); } }
    for (const p of pieces.values()) if (p.web && !there.has(p.id)) { if (p.rev === p.web) p.gone = now(); delete p.web; keep(p); } }   // deleted from another browser: it goes in the bin here too, unless it was changed here since
  if (reading && !location.hash && live().some(hello)) history.replaceState(null, '', '#' + live().find(hello).id);   // visitors come in on the welcome, unless their link is to another piece
  const asked = location.hash;   // a link to one piece still opens that piece, also in a browser that has never been here
  if (cur && isNew(cur) && !cur.title && !cur.body.length) { if (live().length) { start(); showFull(); } } else if (cur && pieces.get(cur.id) && pieces.get(cur.id) !== cur) { const o = full; cur = pieces.get(cur.id); if (!o) { fillPage(); paintPage(); tools(); } } if ((first || reading) && asked && location.hash !== asked) history.replaceState(null, '', asked); if (first || reading) route(); list(); if (full) blanket(); status(); if (!reading && waiting().length) saveSoon(300); if (!reading) offer(); }
function remove(){ flush(); hush(); if (isNew(cur)) { start(); return; } const p = cur; p.gone = now(); touch(p); ls.del(OWN + 'open'); start(); if (innerWidth <= 760) showFull(); list(); say('deleted ' + (p.title.trim() || 'untitled').slice(0, 40), 8000, 'undo', () => { delete p.gone; touch(p); open(p); say(''); }); }
function forever(){ const p = cur; say('delete forever?', 8000, 'delete', async () => { say(''); clearTimeout(timers[p.id]); pieces.delete(p.id); ls.del(PRE + p.id); if (![...pieces.values()].some(x => x.gone)) showGone = false; const next = [...pieces.values()].find(x => x.gone); if (showGone && next) open(next); else start(); if (innerWidth <= 760) showFull(); list();
  if (site && p.web) site.take(p.id).catch(e => say('not deleted. ' + siteWhy(e), 9000));
  if (col && (p.base || p.sent)) try { await col.doc(p.id).delete(); } catch (e) { pieces.set(p.id, p); keep(p); list(); say('not deleted. try again'); return; }
  const left = new Set([...pieces.values()].flatMap(x => x.body.filter(b => TEXT.solid(b)).map(b => b.a))); if (assets) for (const b of p.body) if (TEXT.solid(b) && !left.has(b.a)) { assets.delete(b.a).catch(() => {}); if (b.t === 'snd') SOUND.forget(b.a); } }); }
function say(t, ms = 6000, act, fn){ const s = $('#say'); clearTimeout(say.h); s.replaceChildren(); s.hidden = !t; if (!t) return; s.append(mk('span', '', t)); if (act) { const b = mk('button', '', act); b.onclick = fn; s.append(b); } s.classList.toggle('up', !full); P.lined(s, full ? '' : cur?.c, 'say'); say.h = setTimeout(() => { s.hidden = true; }, ms); }

/* ---------- the full view: one blanket, a basket on every patch ---------- */
const fullEl = $('#full'), field = $('#field'), quilt = $('#quilt'), fq = $('#fq'), qbee = new Image(); qbee.src = 'art/bee.png'; qbee.alt = '';
const starB = iconB('star', 'favorites', P.DO.keep, () => { if (!onlyStars && !live().some(p => p.pin)) { say('no favorites yet', 4000); return; } onlyStars = !onlyStars; showGone = false; starB.setAttribute('aria-pressed', onlyStars); field.scrollTop = 0; blanket(); }); starB.setAttribute('aria-pressed', 'false');
let QL = null, shown = [], hot = null; const cells = new Map();   // piece id: { cv, lab }
const near = new IntersectionObserver(es => es.forEach(e => { const c = e.target._cell; if (!c) return; c.near = e.isIntersecting; if (c.near) paintCell(c); else if (c.key) { c.cv.width = c.cv.height = 1; c.key = ''; } }), { root: field, rootMargin: '700px' });
function paintCell(c){ if (!full || !c.near || !QL) return; const k = [QL.key, c.i, c.p.c, !!c.p.pin, hello(c.p), c.fade, Math.min(devicePixelRatio, 2)].join(); if (c.key === k) return; c.key = k; QUILT.paint(c.cv, QL, c.i, { c: c.p.c, kind: c.p.id, star: c.p.pin, first: hello(c.p), fade: c.fade }); }
function showFull(on = true){ if (on) { SOUND.stop(); SOUND.finish(); }
  if (on) { flush(); closeCard(); hush(); }
  if (full === on) { if (on) blanket(); return; }
  full = on; app.classList.toggle('full', on); fullEl.classList.toggle('on', on); fullEl.inert = !on; hot = null;
  if (on) { hash(''); ground(); blanket(); if (opened) cells.get(cur.id)?.lab.focus({ preventScroll: true }); here(); } else fq.value = '';
}
// how wide and tall a name and its date come out, for a few widths. words are only broken when they are too long for any patch
const probe = mk('button', 'lab'), sized = new Map(); probe.append(mk('b'), mk('span')); probe.type = 'button'; probe.tabIndex = -1; probe.style.visibility = 'hidden'; probe.setAttribute('aria-hidden', 'true');
const named = p => p.title.trim() || TEXT.plain(p.body).replace(/\s+/g, ' ').trim().slice(0, 40) || 'untitled', dated = p => day(p.edited).replace(/ /g, '\u00a0');
function ways(p){ const a = named(p), b = dated(p), [t, d] = probe.children, k = [getComputedStyle(t).fontSize, a, b].join('\n'); if (sized.has(k)) return sized.get(k);
  const wide = el => { const g = document.createRange(); g.selectNodeContents(el); return Math.ceil(Math.max(...[...g.getClientRects()].map(x => x.width))) + 2; };
  probe.style.width = 'max-content'; d.textContent = ''; let least = 0; for (const x of a.split(/\s+/)) { t.textContent = x; least = Math.max(least, wide(t)); } t.textContent = ''; d.textContent = day(p.edited).replace(/ /g, '\u00a0'); least = Math.max(least, wide(d)); least = Math.min(least, innerWidth < 760 ? 120 : 200); t.textContent = a; d.textContent = b;
  const out = []; for (const x of [least, 104, 130, 160, 200, 250]) if (x >= least) { probe.style.width = x + 'px'; const w = [Math.max(wide(t), wide(d)), probe.offsetHeight]; if (!out.some(o => o.join() === w.join())) out.push(w); }
  out.sort((x, y) => x[1] - y[1] || x[0] - y[0]); if (sized.size > 600) sized.clear(); sized.set(k, out); return out; }
function blanket(){
  if (!full) return; countTags(); const toks = words(fq.value); if (onlyStars && !live().some(p => p.pin)) { onlyStars = false; starB.setAttribute('aria-pressed', 'false'); }
  shown = [...pieces.values()].filter(p => showGone ? p.gone : !p.gone && (!onlyStars || p.pin)).sort((a, b) => hello(b) - hello(a) || b.edited - a.edited);
  const W = Math.min(1400, field.clientWidth), want = new Set(shown.map(p => p.id)); for (const [id, c] of cells) if (!want.has(id)) { near.unobserve(c.cv); c.cv.remove(); c.lab.remove(); cells.delete(id); }
  const n = [...pieces.values()].filter(p => p.gone).length, g = $('#fgone'), hits = shown.filter(p => has(p, toks)), em = $('#fempty'); g.hidden = !n && !showGone; g.textContent = goneText(); em.hidden = shown.length > 0; em.querySelector('span').textContent = showGone ? 'nothing deleted' : loading ? 'opening' : 'nothing yet'; qbee.remove();
  if (toks.length && !hits.length && shown.length) say('nothing found', 2500);
  if (!shown.length || !W) { quilt.style.height = '0'; return; }
  quilt.append(probe); QL = QUILT.layout(shown.map(ways), W, field.clientHeight, shown.map(p => !!p.pin), shown.findIndex(hello)); probe.remove(); quilt.style.width = W + 'px'; quilt.style.height = QL.H + 'px';
  shown.forEach((p, i) => { let c = cells.get(p.id); if (!c) { c = { cv: mk('canvas'), lab: mk('button', 'lab') }; c.lab.type = 'button'; c.lab.append(mk('b'), mk('span')); c.cv._cell = c; cells.set(p.id, c); quilt.append(c.cv); near.observe(c.cv); }
    const s = QL.sites[i], b = QUILT.box(QL, i); c.p = p; c.i = i; c.fade = has(p, toks) ? 0 : .72;
    Object.assign(c.cv.style, { left: b.x + 'px', top: b.y + 'px', width: b.w + 'px', height: b.h + 'px' });
    Object.assign(c.lab.style, { left: s.cx + 'px', top: s.cy - s.bw / 2 - 8 + 'px', width: s.lw + 'px', paddingTop: s.bw + 4 + 'px', color: P.combo(p.c).text, opacity: c.fade ? .35 : 1 }); c.lab._i = i;
    c.lab.firstChild.textContent = named(p); c.lab.lastChild.textContent = dated(p); quilt.append(c.lab); paintCell(c);
    if (cur && cur.id === p.id) { qbee.style.left = (hello(p) ? s.cx - s.bw * .45 - 34 : Math.min(W - 40, s.cx + s.bw * .45)) + 'px'; qbee.style.top = s.cy - s.bw * .95 + 'px'; quilt.append(qbee); } });
}
const patchAt = e => { const l = e.target.closest('.lab'); if (l) return l._i; if (!QL) return -1; const r = quilt.getBoundingClientRect(); return QUILT.at(QL, e.clientX - r.left, e.clientY - r.top); };
quilt.onclick = e => { const p = shown[patchAt(e)]; if (p) { q.value = ''; open(p); } };
quilt.onpointermove = e => { if (e.pointerType !== 'mouse') return; const p = shown[patchAt(e)], c = p ? cells.get(p.id) : null; if (c === hot) return; hot?.cv.classList.remove('hot'); hot = c; c?.cv.classList.add('hot'); quilt.classList.toggle('hot', !!c); };
quilt.onpointerleave = () => { hot?.cv.classList.remove('hot'); hot = null; };
let ft; fq.oninput = () => { clearTimeout(ft); ft = setTimeout(blanket, 140); };
fq.onkeydown = e => { if (e.key === 'Escape') { fq.value = ''; blanket(); } if (e.key === 'Enter') { const p = shown.find(p => has(p, words(fq.value))); if (p && fq.value.trim()) open(p); } };
$('#fgone').onclick = () => { showGone = !showGone; onlyStars = false; starB.setAttribute('aria-pressed', 'false'); fq.value = ''; field.scrollTop = 0; blanket(); };
QUILT.ready.then(() => { cells.forEach(c => { c.key = ''; paintCell(c); }); });

/* ---------- painting ---------- */
let ik = '', gk = '';
function ground(){ const W = innerWidth, Hh = innerHeight; if (full) { const k = 'full' + W + ',' + Hh; if (k !== gk) { gk = k; P.ground($('#ground'), W, Hh); } return; } const m = $('#main'), r = m.getBoundingClientRect(), side = $('#side').getBoundingClientRect(), both = side.width > 0, box = r.width ? { x: both ? r.left - 9 : 12, y: 72, w: both ? W - r.left - 5 : W - 26, h: Hh - 90 } : null, rest = side.width && (both || !box) ? { x: 14, y: 72, w: (both ? side.width : W) - 22, h: Hh - 90 } : null, k = [W, Hh, box && box.x, box && box.w, box && cur.c, !!rest].join(); if (k === gk) return; gk = k; P.ground($('#ground'), W, Hh, box, P.combo(cur.c), rest); }
function paintPage(){ if (full) return; ground(); const C = P.combo(cur.c); paper.style.setProperty('--text', C.text); if (ik !== C.text) { ik = C.text; FMT.forEach(([n]) => P.icon(fmt[n].firstChild, n, C.text)); P.icon(micB.firstChild, 'mic', C.text); } SOUND.repaint(); fit(); here(); }
function here(){ if (window.BEES) BEES.at(full || !cur || isNew(cur) || cur.gone || (site && !cur.web) ? null : { id: cur.id, c: cur.c }); }   // bees.js, on the website: visitors, their stamps and comments
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { paintPage(); els.forEach(el => { if (el._seen) paintRow(el); }); frames(); if (full) blanket(); }, 120); });
const frames = () => document.querySelectorAll('.search .frame').forEach(f => P.frame(f, P.INK));

const fresh = () => { flush(); showGone = false; q.value = ''; open(blank(), true); }, plus = () => iconB('plus', 'add', P.DO.act, fresh); $('#newAt').append(plus()); $('#fnewAt').append(...(reading ? [] : [plus()]), starB); document.body.classList.toggle('reading', reading); $('#homeAt').append(iconB('basket', 'all baskets', P.DO.go, () => { showGone = onlyStars = false; fq.value = ''; starB.setAttribute('aria-pressed', 'false'); field.scrollTop = 0; blanket(); }));
document.querySelectorAll('.search .look').forEach(c => P.icon(c, 'look', P.DO.go)); frames();
{ const a = new Image(), b = new Image(); a.src = 'art/baskets/basket6.png'; b.src = 'art/baskets/bfill6.png'; Promise.all([a.decode(), b.decode()]).then(() => { const c = mk('canvas'); P.basket(c, a, b); $('#empty').prepend(c); const d = mk('canvas'); P.basket(d, a, b); $('#fempty').prepend(d); }).catch(() => {}); }
const first = location.hash.length > 1; start(); if (reading || live().length || innerWidth <= 760) { noHash = true; showFull(); noHash = false; } connect(); if (site) openSite();
}
