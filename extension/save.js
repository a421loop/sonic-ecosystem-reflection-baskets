/* the part that saves. it runs on its own, so an add is finished even when the little window is closed.
   it talks only to GitHub, and writes the same files as the website does: see code/page/web.js there */
const newId = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), newRev = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6), newFile = () => [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join('');
const okId = a => typeof a === 'string' && /^[\w-]{8,80}$/.test(a), okPiece = f => /^[\p{L}\p{N}-]{1,90}(\/words)?\.json$/u.test(f) && f !== 'list.json';
const ENDS = { 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/jpeg': 'jpg', 'audio/mpeg': 'mp3', 'audio/mp4': 'm4a', 'audio/wav': 'wav', 'audio/ogg': 'ogg', 'audio/webm': 'webm', 'audio/aac': 'aac', 'audio/flac': 'flac', 'video/mp4': 'mp4', 'video/webm': 'webm' };
const slug = s => String(s || '').normalize('NFC').toLowerCase().replace(/['\u2019]/g, '').replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 50).replace(/^-+|-+$/g, '') || 'untitled';
const free = (name, taken) => { let n = name; for (let k = 2; taken.has(n); k++) n = name + '-' + k; return n; };
const words = b64 => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), c => c.charCodeAt(0)));
const b64 = async blob => { const u = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };

const sites = async () => (await chrome.storage.local.get('sites')).sites || [];
const api = async (s, where, method = 'GET', data) => {
  const r = await fetch('https://api.github.com/repos/' + encodeURIComponent(s.owner) + '/' + encodeURIComponent(s.repo) + where, { method, cache: 'no-store', headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + s.key, 'X-GitHub-Api-Version': '2022-11-28' }, body: data && JSON.stringify(data) }).catch(() => { throw { status: 0 }; });
  if (!r.ok) throw { status: r.status }; return r.json(); };

async function look(s){
  const top = (await api(s, '/git/ref/heads/' + s.branch)).object.sha, tree = (await api(s, '/git/commits/' + top)).tree.sha, t = await api(s, '/git/trees/' + tree + '?recursive=1');
  const shas = new Map(t.tree.filter(x => x.type === 'blob' && x.path.startsWith('writing/')).map(x => [x.path.slice(8), x.sha]));
  return { top, tree, shas, names: [...shas.keys()].filter(okPiece) }; }
const read = async (s, sha) => JSON.parse(words((await api(s, '/git/blobs/' + sha)).content));

// the pages of a website, last written in first. what is known about a file is kept, so only new and changed ones are read
async function pages(s){
  const at = 'pages/' + s.owner + '/' + s.repo, had = (await chrome.storage.local.get(at))[at] || {}, l = await look(s), now = {};
  await Promise.all(l.names.map(async f => { const sha = l.shas.get(f); let p = had[sha]; if (!p) { const d = await read(s, sha); if (!d || !okId(d.id)) return; p = brief(d); } now[sha] = p; }));
  await chrome.storage.local.set({ [at]: now }); menu(); return sorted(now); }
const brief = d => ({ id: d.id, title: String(d.title || '').trim() || (d.body || []).flatMap(b => b.r || []).map(r => r.s).join(' ').slice(0, 40).trim() || 'untitled', c: d.c, phone: d.phone ? 1 : 0, edited: +d.edited || 0 });
const sorted = o => Object.values(o).sort((a, b) => b.edited - a.edited);

// a picture, a sound or a video: a copy is kept, so it stays when its website is gone. the page it is on can always read it, this extension often can't
const MOST = { img: 25e6, snd: 20e6, vid: 35e6 };   // the same as on the website
const inPage = async (u, most) => { try { const r = await fetch(u); if (!r.ok || +r.headers.get('content-length') > most) return ''; const b = await r.blob(); if (b.size > most) return ''; return await new Promise(y => { const f = new FileReader(); f.onload = () => y(f.result); f.onerror = () => y(''); f.readAsDataURL(b); }); } catch (e) { return ''; } };
// what kind of file it is, from what the website says or else from its name
const typeOf = (b, u, k) => { const t = b.type.split(';')[0].toLowerCase(), x = (/\.(\w+)(?:[?#]|$)/.exec(u) || [])[1]; if (k === 'img') return /^image\//.test(t) ? t : '';
  const same = { 'audio/x-m4a': 'audio/mp4', 'audio/x-wav': 'audio/wav', 'audio/wave': 'audio/wav', 'audio/vnd.wave': 'audio/wav', 'audio/mp3': 'audio/mpeg', 'audio/x-flac': 'audio/flac', 'audio/x-aac': 'audio/aac', 'application/ogg': 'audio/ogg' }[t] || t, by = { mp3: 'audio/mpeg', m4a: 'audio/mp4', wav: 'audio/wav', ogg: 'audio/ogg', oga: 'audio/ogg', aac: 'audio/aac', flac: 'audio/flac', mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/mp4', webm: 'video/webm' }[(x || '').toLowerCase()] || '';
  let a = ENDS[same] ? same : /^(|application\/octet-stream|binary\/octet-stream|video\/quicktime)$/.test(same) ? by || (same === 'video/quicktime' ? 'video/mp4' : '') : ''; if (k === 'snd') a = a.replace('video/', 'audio/'); return a.startsWith(k === 'snd' ? 'audio/' : 'video/') ? a : ''; };
async function measure(b, k){ const c = await caches.open('carry'); await c.put('https://carry/it', new Response(b, { headers: { 'Content-Type': b.type } }));
  try { await chrome.offscreen.createDocument({ url: 'measure.html', reasons: ['BLOBS'], justification: 'reads how long a sound or a video is' }); return await chrome.runtime.sendMessage({ measure: k }); } catch (e) { return null; } finally { await chrome.offscreen.closeDocument().catch(() => {}); await caches.delete('carry'); } }
async function copy(u, tab, k){
  let b = null; try { const r = await fetch(u); if (r.ok && !(+r.headers.get('content-length') > MOST[k])) b = await r.blob(); } catch (e) {}
  if (!b && tab != null) try { const [x] = await chrome.scripting.executeScript({ target: { tabId: tab }, func: inPage, args: [u, MOST[k]] }); if (x && x.result) b = await (await fetch(x.result)).blob(); } catch (e) {}
  const type = b && b.size && b.size <= MOST[k] ? typeOf(b, u, k) : ''; if (!type) return null; if (k !== 'img') return b.slice(0, b.size, type);
  try { if (b.type === 'image/gif' && b.size < 1e7) return b; const i = await createImageBitmap(b), k = Math.min(1, 1600 / Math.max(i.width, i.height)); if (k === 1 && b.size < 6e5 && ENDS[b.type]) return b;
    const c = new OffscreenCanvas(Math.round(i.width * k), Math.round(i.height * k)), g = c.getContext('2d'), png = b.type === 'image/png'; if (!png) { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); } g.drawImage(i, 0, 0, c.width, c.height); return await c.convertToBlob({ type: png ? 'image/png' : 'image/jpeg', quality: .86 }); } catch (e) { return null; } }

const link = (title, u) => ({ t: 'p', r: [{ s: title || u, u }] });
// what was picked, as blocks of a page
async function blocks(t){
  if (!t) return { body: [], file: null };
  const ad = Date.now(), from = t.url ? { s: t.url } : {};
  if (t.k === 'img') { const b = await copy(t.src, t.tab, 'img'); if (b) { const a = newFile(); return { body: [{ t: 'img', a, ad, ...from }], file: { a, b } }; }
    return { body: [/^https:/.test(t.src) ? { t: 'web', k: 'img', u: t.src, ad, ...from } : link(t.title, t.url)], file: null }; }
  if (t.k === 'snd' || t.k === 'vid') { const b = await copy(t.src, t.tab, t.k), m = b && await measure(b, t.k), a = newFile(), url = [link(t.title, t.url)];
    if (m && t.k === 'snd') return { body: [{ t: 'snd', a, d: m.d, n: (t.title || '').slice(0, 60), w: m.w, look: 'thread', ad }, ...url], file: { a, b } };
    if (m) return { body: [{ t: 'vid', a, d: m.d, r: m.r, ...(m.lv && { lv: m.lv }), ad, ...from }], file: { a, b } };
    // too big, or its website does not let anyone copy it: a video file still plays from where it is, anything else is a link to its page
    return { body: [t.k === 'vid' && /^https:.*\.(mp4|m4v|mov|webm)([?#]|$)/i.test(t.src) ? { t: 'web', k: 'vid', u: t.src, r: t.r || 1.78, ad, ...from } : link(t.title, t.url)], file: null, plain: true }; }
  if (t.k === 'yt' || t.k === 'vm') return { body: [{ t: 'web', k: t.k, u: t.url, r: t.tall ? .5625 : 1.78, ad, ...(t.k === 'vm' && /^https:/.test(t.image || '') && { p: t.image }), ...from, ...(t.title && { n: t.title }) }], file: null };
  const said = (t.sel || '').split(/\n+/).map(x => x.trim()).filter(Boolean).map(s => ({ t: 'q', r: [{ s }] }));
  return { body: [...said, link(t.title, t.url)], file: null }; }

// to: { id } for a page that is there, or { title, c } for a new one. all of it is one commit. if something else was saved in between, start again from that
async function add(s, to, thing){
  const { body, file, plain } = await blocks(thing), fresh = to.id ? null : newId(); let up = null;
  for (let k = 0; ; k++) {
    const l = await look(s), next = [], leaf = { mode: '100644', type: 'blob' }, name = f => f.replace(/(\/words)?\.json$/, ''); let was = null, d;
    if (to.id) { for (const f of l.names) { const x = await read(s, l.shas.get(f)); if (x && x.id === to.id) { was = f; d = x; break; } } if (!d) throw { gone: true }; }
    else d = { id: fresh, title: to.title, body: [], c: to.c, made: Date.now(), edited: 0, pin: false };
    d.body = [...(d.body || []), ...body]; d.edited = Date.now(); d.rev = newRev();
    const n = was ? name(was) : free(slug(d.title), new Set(['list', ...l.names.map(name)])), some = file || (was && was.endsWith('/words.json')), f = n + (some ? '/words' : '') + '.json';
    if (file) { up = up || (await api(s, '/git/blobs', 'POST', { content: await b64(file.b), encoding: 'base64' })).sha; const has = d.files || {}, as = free({ i: 'picture', a: 'sound', v: 'video' }[file.b.type[0]], new Set(Object.values(has).map(x => x.replace(/\.\w+$/, '')))) + '.' + (ENDS[file.b.type] || 'jpg'); d.files = { ...has, [file.a]: as }; next.push({ path: 'writing/' + n + '/' + as, ...leaf, sha: up }); }
    next.push({ path: 'writing/' + f, ...leaf, content: JSON.stringify(d, null, 1) });
    if (was !== f) { if (was) next.push({ path: 'writing/' + was, ...leaf, sha: null }); next.push({ path: 'writing/list.json', ...leaf, content: JSON.stringify({ writings: [...l.names.filter(x => x !== was), f].sort() }, null, 1) }); }
    try { const t = await api(s, '/git/trees', 'POST', { base_tree: l.tree, tree: next }), me = { name: s.owner, email: s.owner + '@users.noreply.github.com' };
      const c = await api(s, '/git/commits', 'POST', { message: 'Add to a patch', tree: t.sha, parents: [l.top], author: me, committer: me }); await api(s, '/git/refs/heads/' + s.branch, 'PATCH', { sha: c.sha, force: false }); return { id: d.id, plain: !!plain }; }
    catch (e) { if ((e.status !== 409 && e.status !== 422) || k > 2) throw e; await new Promise(r => setTimeout(r, 600)); } } }

// a website is connected with the key that its owner already logged in with there. try the key first: one that can only read is no use
async function connect(list){
  const all = await sites(), out = [];
  for (const x of list) { const s = { ...x, branch: 'main' }, r = await api(s, ''); if (r.permissions && !r.permissions.push) throw { status: 403 }; s.branch = r.default_branch || 'main'; s.id = r.id; await api(s, '/git/blobs', 'POST', { content: 'x', encoding: 'utf-8' }); out.push(s); }
  // the same repository under the name it had before: GitHub still answers to that name, with the same id
  const moved = async a => { try { const r = await api(a, ''); return out.some(o => o.id && o.id === r.id); } catch (e) { return false; } }, keep = [];
  for (const a of all) if (!out.some(o => o.owner === a.owner && o.repo === a.repo) && !await moved(a)) keep.push(a);
  await chrome.storage.local.set({ sites: [...keep, ...out] }); }

const badge = t => chrome.action.setBadgeText({ text: t }).catch(() => {});
let line = Promise.resolve(); const inTurn = fn => { const r = line.then(fn); line = r.catch(() => {}); return r; };
const pick = async n => { const s = (await sites()).find(x => x.owner + '/' + x.repo === n); if (!s) throw { status: 401 }; return s; };
const jobs = {
  pages: async m => pages(await pick(m.site)),
  add: m => inTurn(async () => { try { const s = await pick(m.site), id = await add(s, m.to, m.thing); badge(''); pages(s).catch(() => {}); return id; } catch (e) { badge('!'); throw e; } }),
  connect: async m => { await connect(m.list); menu(); } };
chrome.runtime.onMessage.addListener((m, from, back) => { if (!m || !Object.hasOwn(jobs, m.do) || from.id !== chrome.runtime.id || (from.tab && !from.url.startsWith(chrome.runtime.getURL('')))) return;
  jobs[m.do](m).then(ok => back({ ok: ok === undefined ? true : ok }), e => back({ bad: { status: e && e.status, gone: !!(e && e.gone) } })); return true; });

// right click on a picture, a sound, a video, a link or picked words
// the patches you wrote in last are right there in the menu, all patches opens the little window
const ON = ['image', 'video', 'audio', 'link', 'selection'], plain = x => x.replace(/&/g, '&&').replace(/%s/g, '% s').slice(0, 60); let drawing = Promise.resolve();
const menu = () => drawing = drawing.then(async () => { const all = []; for (const s of await sites()) { const n = s.owner + '/' + s.repo, at = 'pages/' + n; for (const p of Object.values((await chrome.storage.local.get(at))[at] || {})) all.push({ n, p }); }
  await chrome.contextMenus.removeAll(); const put = o => new Promise(y => chrome.contextMenus.create({ contexts: ON, ...o }, () => { void chrome.runtime.lastError; y(); })); await put({ id: 'add', title: 'add to a patch' }); if (!all.length) return;
  for (const { n, p } of all.sort((a, b) => b.p.edited - a.p.edited).slice(0, 5)) await put({ id: JSON.stringify([n, p.id]), parentId: 'add', title: plain(p.title) });
  await put({ id: 'line', parentId: 'add', type: 'separator' }); await put({ id: 'all', parentId: 'add', title: 'all patches' }); }).catch(() => {});
chrome.runtime.onInstalled.addListener(menu); chrome.runtime.onStartup.addListener(menu);
// a scrap of cloth in the corner of the page says how it went
async function tell(tab, text){ const target = { tabId: tab }; try { const [h] = await chrome.scripting.executeScript({ target, func: () => typeof patchNote === 'function' }); if (!h.result) await chrome.scripting.executeScript({ target, files: ['look/colors.js', 'look/crayon.js', 'look/sew.js', 'look/paint.js', 'note.js'] }); await chrome.scripting.executeScript({ target, func: t => patchNote(t), args: [text] }); } catch (e) {} }
chrome.contextMenus.onClicked.addListener(async (i, tab) => {
  const t = { tab: tab && tab.id, url: i.pageUrl || (tab && tab.url), title: tab && tab.title, at: Date.now() };
  if (i.mediaType === 'image' && i.srcUrl) Object.assign(t, { k: 'img', src: i.srcUrl }); else if (/^(audio|video)$/.test(i.mediaType) && i.srcUrl) Object.assign(t, { k: i.mediaType === 'audio' ? 'snd' : 'vid', src: i.srcUrl }); else if (i.selectionText) t.sel = i.selectionText; else if (i.linkUrl) { const k = /\.(mp3|m4a|wav|ogg|aac|flac)([?#]|$)/i.test(i.linkUrl) ? 'snd' : /\.(mp4|m4v|mov|webm)([?#]|$)/i.test(i.linkUrl) ? 'vid' : ''; Object.assign(t, k ? { k, src: i.linkUrl } : { url: i.linkUrl, title: '' }); }
  if (i.menuItemId !== 'add' && i.menuItemId !== 'all') { const [n, id] = JSON.parse(i.menuItemId), at = 'pages/' + n; if (!t.k && t.url === (tab && tab.url) && !t.sel) t.title = tab.title; tell(t.tab, 'adding');
    try { const p = Object.values((await chrome.storage.local.get(at))[at] || {}).find(p => p.id === id), did = await jobs.add({ site: n, to: { id }, thing: t }); await tell(t.tab, 'added to ' + (p ? p.title : 'the patch') + (did.plain ? ', as a link' : '')); }
    catch (e) { await tell(t.tab, 'not added. ' + (e && e.gone ? 'this patch is not there any more' : e && [401, 403, 404].includes(e.status) ? 'log in on your site again, then press the extension there' : 'no connection to GitHub')); } return; }
  const kept = chrome.storage.session.set({ thing: t });
  try { await chrome.action.openPopup(); } catch (e) { await kept; chrome.windows.create({ url: 'popup.html', type: 'popup', width: 400, height: 620 }); } });
