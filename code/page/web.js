/* what turns the tool into a website on GitHub Pages.
   visitors: read the files in writing/, and nothing else. the owner: writes in this browser, and puts pieces on the website with a GitHub key.
   putting a piece up is one commit to this repository. drafts, their pictures and sounds, and the key never leave the owner's browser.

   writing/list.json                 the names of the files below, because a page can't look inside a folder by itself
   writing/walking-home.json         a piece that is only words
   writing/letter-to-june/           a piece with sounds or pictures: words.json, and the sounds and pictures beside it */
const WEB = (() => {
  let dbp = null; const open = () => dbp = dbp || new Promise((y, n) => { const o = indexedDB.open('writing-basket', 1); o.onupgradeneeded = () => o.result.createObjectStore('pictures'); o.onsuccess = () => y(o.result); o.onerror = () => n(o.error); });
  const run = async (mode, fn) => { const t = (await open()).transaction('pictures', mode), r = fn(t.objectStore('pictures')); return new Promise((y, n) => { t.oncomplete = () => y(r.result); t.onerror = t.onabort = () => n({ code: 'quota_or_state' }); }); };
  
  /* ---------- the website ---------- */
  const set = window.SITE || {}, host = location.hostname, path = location.pathname.split('/').filter(Boolean)[0] || '', pages = /\.github\.io$/.test(host);
  const owner = set.owner || (pages ? host.split('.')[0] : ''), repo = set.repo || (pages ? (path && !/\.html$/.test(path) ? path : host) : ''), branch = set.branch || 'main';
  // each website keeps its key and its writing in its own place. the first version kept one key for all of them: that one is used here only if it can save here
  const own = 'wb/' + owner + '/' + repo + '/', box = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
  let key = box.get(own + 'key'), old = false; if (key === null) { key = box.get('wb_key') || ''; old = !!key; }
  const tryKey = async k => { const r = await api('', 'GET', null, k); if (r.permissions && !r.permissions.push) throw { status: 403 }; await api('/git/blobs', 'POST', { content: 'x', encoding: 'utf-8' }, k); };   // GitHub lets a key that can only read get as far as the first line, so try it: a loose file that nobody sees
  const okId = a => /^[\w-]{8,80}$/.test(a), SND = { 'audio/mpeg': 'mp3', 'audio/mp4': 'm4a', 'audio/wav': 'wav', 'audio/ogg': 'ogg', 'audio/webm': 'webm', 'audio/aac': 'aac', 'audio/flac': 'flac' }, PIC = { 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/jpeg': 'jpg' };
  const okPiece = f => /^[\p{L}\p{N}-]{1,90}(\/words)?\.json$/u.test(f) && f !== 'list.json', okFile = f => /^[\p{L}\p{N}-]{1,90}\.(png|jpg|webp|gif|mp3|m4a|wav|ogg|webm|aac|flac)$/u.test(f);
  let files = {};   // sound or picture id: { path, sha }, its file on the website
  const api = async (where, method = 'GET', data, k = key) => { const r = await fetch('https://api.github.com/repos/' + encodeURIComponent(owner) + '/' + encodeURIComponent(repo) + where, { method, cache: 'no-store', headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + k, 'X-GitHub-Api-Version': '2022-11-28' }, body: data && JSON.stringify(data) }).catch(() => { throw { status: 0 }; }); if (!r.ok) throw { status: r.status }; return r.status === 204 ? null : r.json(); };
  const b64 = async blob => { const u = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
  const words = b64 => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), c => c.charCodeAt(0)));
  const dirOf = f => f.endsWith('/words.json') ? f.slice(0, -10) : '';   // 'letter-to-june/', or nothing for a piece that is only words
  const mine = (f, d) => Object.entries(d.files || {}).filter(([a, x]) => okId(a) && okFile(x)).map(([a, x]) => [a, dirOf(f) + x]);
  const learn = (all, shas) => { files = {}; for (const { file, d } of all) for (const [a, x] of mine(file, d)) files[a] = { path: x, sha: shas && shas.get('writing/' + x) }; };
  const pieces = all => all.map(({ d: { files, ...p } }) => p);

  // everything in writing/ as it is on GitHub now. a file that was read before is not read again
  const read = new Map(), blob = async sha => { if (!read.has(sha)) read.set(sha, JSON.parse(words((await api('/git/blobs/' + sha)).content))); return structuredClone(read.get(sha)); };
  async function look(){ const ref = await api('/git/ref/heads/' + branch), top = ref.object.sha, tree = (await api('/git/commits/' + top)).tree.sha, t = await api('/git/trees/' + tree + '?recursive=1');
    const shas = new Map(t.tree.filter(x => x.type === 'blob').map(x => [x.path, x.sha])), names = [...shas.keys()].filter(x => x.startsWith('writing/')).map(x => x.slice(8)).filter(okPiece);
    const all = await Promise.all(names.map(async file => ({ file, d: await blob(shas.get('writing/' + file)) }))); return { top, tree, shas, all: all.filter(x => x.d && okId(x.d.id)) }; }

  // a name for a file, from the words in it. a number goes on the end when the name is taken
  const slug = (s, other) => String(s || '').normalize('NFC').toLowerCase().replace(/['\u2019]/g, '').replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 50).replace(/^-+|-+$/g, '') || other;
  const free = (name, taken) => { let n = name; for (let k = 2; taken.has(n); k++) n = name + '-' + k; taken.add(n); return n; };
  const sent = new Map(), send = async (a, b) => { if (!sent.has(a)) sent.set(a, (await api('/git/blobs', 'POST', { content: await b64(b), encoding: 'base64' })).sha); return sent.get(a); };

  // put p up in place of the piece with this id, or take that piece off when there is no p. all of it is one commit, so the website is never half changed.
  // if something else was saved in between, start again from that
  async function change(id, p, message){ for (let k = 0; ; k++) { const s = await look(), old = s.all.filter(x => x.d.id === id), all = s.all.filter(x => x.d.id !== id), next = new Map();
      if (p) { const taken = new Set(['list', ...all.map(x => x.file.replace(/(\/words)?\.json$/, ''))]), name = free(slug(p.title || TEXT.plain(p.body).slice(0, 40), 'untitled'), taken), has = {}, used = new Set(['words']);
        for (const b of p.body) if (TEXT.solid(b) && okId(b.a) && !has[b.a]) { const f = files[b.a] && s.shas.get('writing/' + files[b.a].path), was = f && files[b.a].path; let sha = f, end = was && was.split('.').pop();
            if (!f) { const x = await (b.t === 'snd' ? sound : picture)(b.a); sha = await send(b.a, x); end = b.t === 'snd' ? SND[x.type.split(';')[0]] || 'webm' : PIC[x.type] || 'jpg'; }
            has[b.a] = free(slug(b.t === 'snd' && b.n, b.t === 'snd' ? 'sound' : 'picture'), used) + '.' + end; next.set('writing/' + name + '/' + has[b.a], { sha }); }
        const some = Object.keys(has).length > 0, d = some ? { ...p, files: has } : p, file = name + (some ? '/words' : '') + '.json'; next.set('writing/' + file, { content: JSON.stringify(d, null, 1) }); all.push({ file, d }); }
      next.set('writing/list.json', { content: JSON.stringify({ writings: all.map(x => x.file).sort() }, null, 1) });
      const gone = old.flatMap(x => [x.file, ...mine(x.file, x.d).map(y => y[1])]).map(x => 'writing/' + x).filter(x => s.shas.has(x) && !next.has(x)), leaf = { mode: '100644', type: 'blob' };
      try { const t = await api('/git/trees', 'POST', { base_tree: s.tree, tree: [...[...next].map(([path, x]) => ({ path, ...leaf, ...x })), ...gone.map(path => ({ path, ...leaf, sha: null }))] }), me = { name: owner, email: owner + '@users.noreply.github.com' };
        const c = await api('/git/commits', 'POST', { message, tree: t.sha, parents: [s.top], author: me, committer: me }); await api('/git/refs/heads/' + branch, 'PATCH', { sha: c.sha, force: false });
        for (const [path, x] of next) if (x.sha) s.shas.set(path, x.sha); learn(all, s.shas); return; }
      catch (e) { if ((e.status !== 409 && e.status !== 422) || k > 2) throw e; await new Promise(r => setTimeout(r, 600)); } } }
  let line = Promise.resolve(); const inTurn = fn => { const r = line.then(fn); line = r.catch(() => {}); return r; };
  const site = { reading: !key, own, link: id => location.origin + location.pathname + '#' + id,
    load: async () => { if (key && old) { try { await tryKey(key); box.set(own + 'key', key); old = false; } catch (e) { if (![401, 403, 404].includes(e.status)) throw e; box.set(own + 'key', ''); location.reload(); return new Promise(() => {}); } }
      if (key) { const s = await look(); learn(s.all, s.shas); return { pieces: pieces(s.all) }; }
      const get = async f => { const r = await fetch('writing/' + f.split('/').map(encodeURIComponent).join('/'), { cache: 'no-store' }).catch(() => { throw { status: 0 }; }); if (r.status === 404) return null; if (!r.ok) throw { status: 0 }; return r.json(); };
      const l = await get('list.json'), all = (await Promise.all(((l && l.writings) || []).filter(okPiece).map(async file => ({ file, d: await get(file) })))).filter(x => x.d && okId(x.d.id)); learn(all); return { pieces: pieces(all) }; },
    signIn: async k => { if (!owner || !repo) throw { where: true }; await tryKey(k); localStorage.setItem(own + 'key', k); },
    signOut: () => { if (box.get('wb_key') === key) localStorage.removeItem('wb_key'); box.set(own + 'key', ''); },
    put: p => inTurn(() => change(p.id, p, 'Put a piece on the website')),
    take: id => inTurn(() => change(id, null, 'Take a piece off the website')) };

  // a sound or a picture: from this browser, or from the website. the owner asks GitHub itself, which has it a minute before the website does
  const get = async (id, types) => { const b = key ? await run('readonly', s => s.get(id)) : null; if (b) return b; const f = files[id]; if (!f) throw new Error('no such file'); const end = f.path.split('.').pop(), type = Object.keys(types).find(k => types[k] === end);
    if (key && f.sha) return new Blob([Uint8Array.from(atob((await api('/git/blobs/' + f.sha)).content.replace(/\s/g, '')), c => c.charCodeAt(0))], { type });
    const r = await fetch('writing/' + f.path.split('/').map(encodeURIComponent).join('/') + '?' + id.slice(0, 8)); if (!r.ok) throw new Error('no such file'); return new Blob([await r.arrayBuffer()], { type }); };   // the id at the end: a new picture under an old name is not mistaken for the old one
  const urls = new Map(), picture = id => get(id, PIC), sound = id => get(id, SND);
  const show = async (img, id) => { try { if (!urls.has(id)) urls.set(id, picture(id).then(b => URL.createObjectURL(b))); img.src = await urls.get(id); } catch (e) { urls.delete(id); img.alt = 'this picture is not in this browser'; } };
  if (key && navigator.storage && navigator.storage.persist && !/Firefox/.test(navigator.userAgent)) navigator.storage.persist().catch(() => {});   // ask the browser not to clear it when space is short

  const assets = {
    upload: async blob => { const id = [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join(''); await run('readwrite', s => s.put(blob, id)); return { id }; },
    delete: async id => { await run('readwrite', s => s.delete(id)); if (urls.has(id)) { URL.revokeObjectURL(await urls.get(id)); urls.delete(id); } return { deleted: true }; } };
  const downloads = { save: async ({ filename, data }) => { const a = document.createElement('a'), u = URL.createObjectURL(data); a.href = u; a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); } };

  // voice: the browser's own speech recognition. some browsers, Chrome among them, send the sound to their maker to turn it into words
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  const dictation = Rec && (() => { const on = { p: [], f: [], s: [] }, tell = (k, v) => on[k].forEach(f => f(v)), sub = k => f => { on[k].push(f); return () => on[k].splice(on[k].indexOf(f), 1); }; let rec = null, want = false, ended = [];
    const why = { 'not-allowed': 'not_granted', 'service-not-allowed': 'not_granted', 'audio-capture': 'not_granted', 'language-not-supported': 'unavailable', network: 'upstream_error' };
    return { onPartial: sub('p'), onFinal: sub('f'), onState: sub('s'), active: () => !!rec,
      start: () => new Promise((y, n) => { if (rec) { y(); return; } let up = false, bad = ''; want = true; rec = new Rec(); rec.continuous = true; rec.interimResults = true; rec.lang = navigator.language || 'en-US'; tell('s', { state: 'starting' });
        rec.onstart = () => { if (!up) { up = true; tell('s', { state: 'listening' }); y(); } };
        rec.onresult = e => { let live = ''; for (let i = e.resultIndex; i < e.results.length; i++) { const t = e.results[i][0].transcript; if (e.results[i].isFinal) tell('f', { text: ' ' + t.trim() }); else live += t; } tell('p', { text: live }); };
        rec.onerror = e => { if (e.error !== 'no-speech' && e.error !== 'aborted') { bad = why[e.error] || 'upstream_error'; want = false; } };
        rec.onend = () => { if (want && up) { try { rec.start(); return; } catch (e) {} } rec = null; want = false; if (!up) n({ code: bad || 'stopped' }); tell('s', { state: 'idle', reason: bad || 'stopped' }); ended.splice(0).forEach(f => f()); };   // browsers stop after a silence: carry on until told to stop
        try { rec.start(); } catch (e) { rec = null; want = false; n({ code: 'upstream_error' }); tell('s', { state: 'idle', reason: 'stopped' }); } }),
      stop: () => new Promise(y => { if (!rec) { y(); return; } want = false; ended.push(y); tell('s', { state: 'finishing' }); rec.stop(); }) }; })();
  const have = { assets, downloads, dictation: dictation || null };
  window.claude = { use: async name => have[name] || null };
  return { show, picture, sound, site };
})();
window.WEB = WEB;
