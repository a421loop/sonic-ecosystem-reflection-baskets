/* the little window: what is being added, the pages, and add */
const $ = s => document.querySelector(s), mk = (t, c = '', x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, P = PAINT, main = $('main'), W = 368, H = 64, OVER = 14;
const ask = async m => { const r = await chrome.runtime.sendMessage(m); if (!r) throw {}; if (r.bad) throw r.bad; return r.ok; }, nameOf = s => s.owner + '/' + s.repo, called = s => s.name || s.repo.replace(/\.github\.io$/, '').replace(/[-_]+/g, ' ');
const day = t => { const d = new Date(t), m = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()]; return d.getDate() + ' ' + m + (d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : ''); };
const BASKETS = {}, ready = Promise.all([0, 1, 2, 5, 6, 7, 8, 9].flatMap(k => ['b', 'f'].map(t => { const i = BASKETS[t + k] = new Image(); i.src = 'art/baskets/' + t + k + '.png'; return i.decode().catch(() => {}); })));
let thing = null, picked = null, busy = false, sought = '';

// a stitched scrap of cloth under e, drawn again when its size changes
function cloth(e, name, seed){ const c = mk('canvas'); c.setAttribute('aria-hidden', 'true'); e.prepend(c); let was = ''; const go = () => { const w = e.offsetWidth, h = e.offsetHeight, k = w + 'x' + h; if (!w || k === was) return; was = k; e.style.color = P.scrap(c, w, h, name, seed).text; }; go(); new ResizeObserver(go).observe(e); }
function say(t){ const s = $('#say'); s.hidden = !t; s.replaceChildren(); if (!t) return; s.append(mk('span', '', t)); cloth(s, 'cloth', 'say'); }
const why = e => e && e.gone ? 'this patch is not there any more' : e && [401, 403, 404].includes(e.status) ? 'the key does not work here. open your site, log in there, then press the extension again' : 'no connection to GitHub';

// each website has the colors it has itself: olive and pink, or the pair of the day. a third one, and the ones after it, get a cloth of their own
const MORE = ['#6d3000', '#5f5e2e', '#3b2806', '#755433', '#730d08'].map(c => [c, '#ffffff']);
const colors = s => s && s.tone || (s && s.daily && P.DAY ? [P.DAY[1], P.DAY[2]] : ['#a08c2f', '#ff3b95']);
const inkOf = s => s && s.daily && !MORE.includes(s.tone) ? P.combo({ name: '', bg: colors(s)[0] }).ink || colors(s)[1] : '#ffffff';
const HOME = { home: true, off: true, owner: '', repo: 'applying', name: 'applying' }, BROWN = ['#6d3000', '#ff90ff'];   // the private one, which lives in this extension: page/home.js has the same colors
function tones(all){ const used = [BROWN[0]]; all.forEach(s => { if (s.home) { s.tone = BROWN; return; } let c = colors(s); if (used.includes(c[0])) c = MORE.find(m => !used.includes(m[0])) || c; used.push(c[0]); s.tone = c; }); }
function band(s){ const e = mk('section', 'band'), c = mk('canvas', 'soil'); c.setAttribute('aria-hidden', 'true'); e.append(c); let was = '';
  const go = () => { const h = e.offsetHeight, k = h + colors(s)[0]; if (!h || k === was) return; was = k; c.width = e.offsetWidth; c.height = h; P.tex(c.getContext('2d'), null, colors(s)[0], .8); };
  e.wear = t => { s = t; e.style.color = colors(s)[1]; e.style.background = colors(s)[0]; go(); }; e.wear(s); new ResizeObserver(go).observe(e); return e; }

// one website at a time. each one is a tab of its own cloth, and the open one has no hem at the bottom
let open = null, tabs = [];
function hem(b, s, on){ const w = b.offsetWidth, h = b.offsetHeight, c = b.firstChild, q = [], k = 5, H2 = on ? h + 30 : h; if (!w) return; c.width = w; c.height = h; const g = c.getContext('2d'); P.tex(g, null, colors(s)[0], .8); b.style.color = inkOf(s);
  for (let x = k + 3; x < w - k; x += 8) q.push([x, k]); for (let y = k + 3; y < H2 - k; y += 8) q.push([w - k, y]); for (let x = w - k - 3; x > k; x -= 8) q.push([x, H2 - k]); for (let y = H2 - k - 3; y > k; y -= 8) q.push([k, y]); P.stitches(g, q, 'tab' + called(s), inkOf(s), 2.2); }
function turn(s){ if (busy) return; if (picked && picked.s !== s) { const was = picked; picked = null; was.on = false; draw(was); if (was.b) was.b.setAttribute('aria-pressed', 'false'); $('#add').hidden = true; say(''); }
  open = s; chrome.storage.local.set({ open: nameOf(s) }); document.body.style.background = colors(s)[0]; for (const t of tabs) { t.e.hidden = t.s !== s; t.b.setAttribute('aria-pressed', t.s === s); } top_.wear(s); top_.dress && top_.dress(s); for (const t of tabs) hem(t.b, t.s, t.s === s); }
let top_ = null;

// one page: a strip of cloth with its basket. a picked one is sewn on
function draw(r){ const { cv, i, C, on } = r; P.row(cv, i, W, H, OVER, C, false); if (!on) return; const g = cv.getContext('2d'), q = [], wob = (k, u) => 6 * Math.sin(u * .021 + k * 2.1) + 4 * Math.sin(u * .047 + k * 5.3), a = x => OVER + 9 + wob(i, x), b = x => OVER + H - 8 + wob(i + 1, x);   // the edge of the strip, a little way in
  for (let x = 20; x <= W - 20; x += 8) q.push([x, a(x)]); for (let y = a(W) + 9; y < b(W) - 6; y += 8) q.push([W - 16, y]); for (let x = W - 20; x >= 20; x -= 8) q.push([x, b(x)]); for (let y = b(0) - 9; y > a(0) + 6; y -= 8) q.push([16, y]); P.stitches(g, q, 'on' + i, C.text, 2.6); }
function pick(r){ if (busy) return; const was = picked; picked = r; for (const x of [was, r]) if (x) { x.on = x === picked; draw(x); x.b && x.b.setAttribute('aria-pressed', x.on); } $('#add').hidden = !picked; say(''); }
function strip(e, i, C){ const cv = mk('canvas', 'cl'), r = { cv, i, C, on: false, e }; cv.setAttribute('aria-hidden', 'true'); e.style.color = C.text; e.append(cv); draw(r); return r; }
function basket(p, C){ const K = p.phone ? [5, 6, 7, 8, 9] : [0, 1, 2], k = K[CR.hash(p.id) % K.length], b = BASKETS['b' + k], f = BASKETS['f' + k], c = mk('canvas', 'bk'), w = 102, h = Math.round(w * b.naturalHeight / b.naturalWidth) || 1; c.width = w; c.height = h; c.setAttribute('aria-hidden', 'true'); if (b.naturalWidth) { const g = c.getContext('2d'); g.drawImage(CR.tint(f, CR.mix(C.raw, '#000000', .7)), 0, 0, w, h); g.drawImage(CR.tint(b, C.raw), 0, 0, w, h); } return c; }
function fill(s, list, all){ const keep = picked && picked.s === s && picked.id; list.replaceChildren(); s.all = all;
  all.forEach((p, i) => { const C = P.combo(p.c), b = mk('button', 'row'), r = strip(b, i + 1, C), t = mk('span'); b.type = 'button'; Object.assign(r, { s, id: p.id, b }); t.append(mk('b', '', p.title), mk('i', '', day(p.edited))); b.append(basket(p, C), t); b.setAttribute('aria-pressed', 'false'); b.onclick = () => pick(r); list.append(b); if (keep === p.id) { picked = null; pick(r); } }); sift(); }
// search: only the pages with these words in their name. enter picks the first one, and enter again adds
function sift(){ const w = sought.toLowerCase().split(/\s+/).filter(Boolean); for (const b of document.querySelectorAll('button.row')) b.hidden = !w.every(x => b.querySelector('b').textContent.toLowerCase().includes(x)); if (!w.length || busy) return;
  const has = t => t.e.querySelector('button.row:not([hidden])'), now = tabs.find(t => t.s === open), other = now && !has(now) && tabs.find(has); if (other) turn(other.s); }   // nothing here, but another website of yours has it
function search(e){ const d = mk('label', 'search'), f = mk('canvas', 'frame'), l = mk('canvas', 'look'), i = mk('input'); for (const c of [f, l]) c.setAttribute('aria-hidden', 'true'); i.placeholder = 'search'; i.setAttribute('aria-label', 'search'); i.autocomplete = 'off'; i.spellcheck = false; d.append(f, l, i); e.append(d); e.dress = s => { i.style.color = inkOf(s); P.frame(f, colors(s)[1]); P.icon(l, 'look', colors(s)[1]); };
  i.oninput = () => { sought = i.value; sift(); if (picked && picked.b && picked.b.hidden) { const was = picked; picked = null; was.on = false; draw(was); was.b.setAttribute('aria-pressed', 'false'); $('#add').hidden = true; } };
  i.onkeydown = x => { if (x.key !== 'Enter') return; if (picked && picked.b && sought.trim()) { go(); return; } const b = sought.trim() && [...document.querySelectorAll('button.row')].find(n => !n.hidden && !n.closest('[hidden]')); if (b) b.click(); }; return i; }
function newRow(s, e){ const d = mk('label', 'row'), soil = colors(s)[0], C = { ...P.combo('cloth') }, r = strip(d, 0, C), i = mk('input'), ic = mk('canvas'); Object.assign(r, { s, input: i }); ic.style.cssText = 'position:relative;width:34px;height:34px;flex:none'; P.icon(ic, 'plus', C.text); i.placeholder = 'new patch'; i.setAttribute('aria-label', 'new patch'); i.maxLength = 200; i.autocomplete = 'off'; i.onfocus = () => { if (picked !== r) pick(r); }; i.onkeydown = x => { if (x.key === 'Enter') go(); }; d.append(ic, i); e.append(d); }

async function go(){ if (busy || !picked) return; const r = picked, b = $('#add'); let to = { id: r.id };
  if (r.input) { const title = r.input.value.trim(); if (!title) { r.input.focus(); return; } const used = (r.s.all || []).slice(0, 20).map(p => p.c), left = COLORS.filter(c => !used.includes(c[0])), l = left.length ? left : COLORS; to = { title, c: l[Math.random() * l.length | 0][0] }; } else if (!thing) { say('there is nothing here to add'); return; }
  busy = true; say(''); b.lastChild.textContent = 'adding';
  try { const did = await ask({ do: 'add', site: nameOf(r.s), to, thing }); chrome.storage.session.remove('thing'); b.lastChild.textContent = 'added'; document.body.dataset.done = 1; if (did.plain) say('this one could not be copied, so it is a link'); setTimeout(() => window.close(), did.plain ? 3500 : 1100); }
  catch (e) { busy = false; b.lastChild.textContent = 'add'; say('not added. ' + why(e)); } }

// what is on the page in front: the page itself, a video, a picture that is open by itself, and any words that are picked
const seen = () => { const m = p => { const e = document.querySelector(`meta[property="${p}"],meta[name="${p}"]`); return e ? e.content : ''; }; return { url: location.href, title: (m('og:title') || document.title || '').trim().slice(0, 300), sel: String(getSelection()).trim().slice(0, 20000), image: m('og:image'), kind: { image: 'img', audio: 'snd', video: 'vid' }[document.contentType.split('/')[0]] }; };
function video(u){ try { const x = new URL(u), h = x.hostname.replace(/^(www|m|music)\./, ''); if (h === 'youtu.be' || h === 'youtube.com') { const id = h === 'youtu.be' ? x.pathname.slice(1) : x.searchParams.get('v') || (/^\/(?:shorts|live)\/([^\/]+)/.exec(x.pathname) || [])[1]; return /^[\w-]{11}$/.test(id || '') ? { k: 'yt', tall: x.pathname.startsWith('/shorts/'), still: `https://i.ytimg.com/vi/${id}/hqdefault.jpg` } : null; } if (h === 'vimeo.com' && /^\/\d{5,12}(\/[0-9a-f]{6,20})?\/?$/.test(x.pathname)) return { k: 'vm' }; } catch (e) {} return null; }
async function find(tab){
  const { thing: t } = await chrome.storage.session.get('thing'); await chrome.storage.session.remove('thing');
  if (t && Date.now() - t.at < 60000) { const v = !t.k && !t.sel && video(t.url); if (v) Object.assign(t, v); return t; }
  if (!tab || !/^https?:/.test(tab.url || '')) return null;
  let d = { url: tab.url, title: tab.title }; try { const [r] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: seen }); if (r && r.result) d = r.result; } catch (e) {}
  d.tab = tab.id; if (d.kind) return { ...d, title: d.title || decodeURIComponent(d.url.split(/[?#]/)[0].split('/').pop()), k: d.kind, src: d.url }; const v = !d.sel && video(d.url); return v ? { ...d, ...v } : d; }
function show(e){ const t = thing, d = mk('div', 'scrap'), x = mk('div'), pic = t.k === 'img' ? t.src : t.still || (!t.sel && !/snd|vid/.test(t.k) && t.image); d.id = 'thing'; let host = ''; try { host = new URL(t.url).hostname.replace(/^www\./, ''); } catch (n) {}
  if (/^(https?|data):/.test(pic || '')) { const i = mk('img'); i.alt = ''; i.referrerPolicy = 'no-referrer'; i.onerror = () => i.remove(); i.src = pic; d.append(i); }
  const icon = { snd: 'sound', vid: 'video' }[t.k]; if (icon) { const c = mk('canvas'); c.style.cssText = 'position:relative;width:36px;height:36px;flex:none'; P.icon(c, icon, P.combo('cloth').text); d.append(c); }
  x.append(mk('b', '', t.sel || t.title || t.url), mk('span', '', host)); d.append(x); e.append(d); cloth(d, 'cloth', 'thing'); }

// a website of yours that is open in front, and where you are logged in: its key is in this browser already, kept there by the website
const keys = async () => { const host = location.hostname, out = []; for (let i = 0; i < localStorage.length; i++) { const m = /^wb\/([\w.-]+)\/([\w.-]+)\/key$/.exec(localStorage.key(i)), key = m && localStorage.getItem(m[0]); if (!key || (/\.github\.io$/.test(host) && m[1].toLowerCase() !== host.split('.')[0].toLowerCase())) continue;
    const [, owner, repo] = m, path = repo.toLowerCase() === host ? '/' : /\.github\.io$/.test(host) ? '/' + repo + '/' : location.pathname; try { const r = await fetch(path, { cache: 'no-store' }); if (!r.ok) continue; const doc = new DOMParser().parseFromString(await r.text(), 'text/html'); out.push({ owner, repo, key, daily: 'daily' in doc.documentElement.dataset, name: doc.title.trim().slice(0, 60) }); } catch (e) {} } return out; };
async function mine(tab){ if (!tab || !/^https:|^http:\/\/localhost/.test(tab.url || '')) return []; try { const [r] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: keys }); return (r && r.result) || []; } catch (e) { return []; } }
function offer(e, list){ const d = mk('button', 'scrap'), x = mk('span', '', 'connect ' + list.map(called).join(' and ')); d.id = 'none'; d.type = 'button'; d.append(x); e.append(d); cloth(d, 'cloth', 'connect'); d.onclick = async () => { if (busy) return; busy = true; x.textContent = 'connecting'; try { await ask({ do: 'connect', list }); await chrome.storage.local.set({ open: nameOf(list[0]) }); location.reload(); } catch (n) { busy = false; x.textContent = 'connect'; say(why(n)); } }; }

const home = () => { chrome.tabs.create({ url: 'applying.html' }); window.close(); };
(async () => { await ready; const b = $('#add'), x = mk('span', '', 'add'); b.replaceChildren(x); cloth(b, 'vårutstillingen', 'add'); b.onclick = go;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true }), { sites: had = [] } = await chrome.storage.local.get('sites'), sites = had.length ? [...had.filter(s => !s.home), had.find(s => s.home) || HOME] : [], here = (await mine(tab)).filter(h => !sites.some(s => nameOf(s) === nameOf(h) && s.key === h.key && s.name === h.name));
  chrome.action.setBadgeText({ text: '' }); if (!sites.length || here.length) { const e = band(here[0]); document.body.style.background = colors(here[0])[0]; main.append(e); if (here.length) offer(e, here); else { const d = mk('div', 'scrap'); d.id = 'none'; d.append(mk('span', '', 'open your site where you are logged in, then press this again')); e.append(d); cloth(d, 'cloth', 'none'); } if (!sites.length) return; }
  else thing = await find(tab);
  tones(sites); const { open: last } = await chrome.storage.local.get('open'), first = sites.find(s => nameOf(s) === last) || sites[0]; top_ = band(first); top_.classList.add('top'); main.append(top_); if (thing) show(top_); const q = search(top_), bar = mk('div', 'tabs'); top_.append(bar);
  sites.forEach(s => { const e = band(s), list = mk('div'), b = mk('button', 'tab'); e.classList.add('last'); b.type = 'button'; b.append(mk('canvas'), mk('span', '', called(s))); b.firstChild.setAttribute('aria-hidden', 'true'); b.onclick = () => s.home && open === s && !s.off ? home() : turn(s); bar.append(b); tabs.push({ s, e, b }); main.append(e); if (s.off) { const d = mk('button', 'scrap'); d.id = 'none'; d.type = 'button'; d.append(mk('span', '', 'log in')); d.onclick = home; e.append(d); requestAnimationFrame(() => cloth(d, 'cloth', 'log in')); return; } newRow(s, e); e.append(list);
    const at = 'pages/' + nameOf(s); let fresh = false; chrome.storage.local.get(at).then(o => { if (!fresh && o[at]) fill(s, list, Object.values(o[at]).sort((a, b) => b.edited - a.edited)); });
    ask({ do: 'pages', site: nameOf(s) }).then(all => { fresh = true; if (!busy) fill(s, list, all); }, e => say(called(s) + ': ' + why(e))); });
  turn(first); q.focus({ preventScroll: true });
  document.body.dataset.ready = 1; })();
