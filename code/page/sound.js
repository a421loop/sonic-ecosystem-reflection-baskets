/* sounds kept in a piece: { t: 'snd', a: 'where it is kept', d: seconds, n: 'its name', w: 'its wave, as digits' }.
   each one is a scrap of cloth in the text with a play button and its own wave in crayon. dictation is something else: that one only keeps the words */
const SOUND = (() => {
  const mk = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; };
  const TYPES = { mp3: 'audio/mpeg', m4a: 'audio/mp4', wav: 'audio/wav', ogg: 'audio/ogg', webm: 'audio/webm', aac: 'audio/aac', flac: 'audio/flac' }, MAX = 20e6, NAME = 60;
  const clock = s => { s = Math.max(0, Math.round(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const okId = a => /^[\w-]{8,80}$/.test(a || ''), okWave = w => typeof w === 'string' && /^\d{8,120}$/.test(w) ? w : '';
  const clean = b => okId(b && b.a) ? { t: 'snd', a: b.a, d: Math.min(864e2, Math.max(0, +b.d || 0)), n: (typeof b.n === 'string' ? b.n : '').slice(0, NAME), w: okWave(b.w) } : null;
  const far = (a, b) => [1, 3, 5].reduce((n, i) => n + Math.abs(parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16)), 0);
  const clothFor = (id, page) => { const bg = PAINT.combo(page).bg, l = COLORS.filter(c => far(c[1], bg) > 230); return l[CR.hash(id) % l.length][0]; };
  const flat = '3'.repeat(24);
  function wave(cv, w, h, peaks, color, seed){ const d = Math.min(devicePixelRatio || 1, 2); cv.width = w * d; cv.height = h * d; cv.style.width = w + 'px'; cv.style.height = h + 'px'; const g = cv.getContext('2d'); g.scale(d, d); const n = Math.floor(w / 7);
    for (let i = 0; i < n; i++) { const a = 2 + (+peaks[Math.floor(i / n * peaks.length)] || 0) / 9 * (h / 2 - 5), x = 4 + i * 7; CR.line(g, [[x, h / 2 - a], [x, h / 2 + a]], 3.2, color, seed + i, 1, .7); } g.setTransform(1, 0, 0, 1, 0, 0); CR.wax(g, cv.width, cv.height, .4); }
  function mark(cv, kind, color){ const d = 2, s = 40; cv.width = cv.height = s * d; const g = cv.getContext('2d'); g.scale(d, d); g.fillStyle = color;
    if (kind === 'play') { const p = [[13, 9], [31, 20], [13, 31], [13, 9]]; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.fill(); CR.line(g, p, 3, color, 3, 2, .8); }
    if (kind === 'pause') { CR.line(g, [[14, 10], [14, 30]], 7, color, 3, 2, .8); CR.line(g, [[26, 10], [26, 30]], 7, color, 5, 2, .8); }
    if (kind === 'dot') { g.beginPath(); g.arc(20, 20, 10, 0, 7); g.fill(); CR.line(g, CR.blob(20, 20, 10, 10, 'd', 24, .4), 3, color, 4, 2, .8); }
    g.setTransform(1, 0, 0, 1, 0, 0); CR.wax(g, cv.width, cv.height, .45); }

  /* ---------- where the sound itself is ---------- */
  const b64 = b => new Promise((y, n) => { const f = new FileReader(); f.onload = () => y(f.result); f.onerror = n; f.readAsDataURL(b); });
  const fromURL = u => { const m = /^data:([\w/+.-]+);base64,([A-Za-z0-9+/=]+)$/.exec(u || ''); return m && new Blob([Uint8Array.from(atob(m[2]), c => c.charCodeAt(0))], { type: m[1] }); };
  // the Claude version cannot keep audio files as they are, so a sound is kept inside a small data file there
  const store = async (assets, blob) => window.WEB ? (await assets.upload(blob)).id : (await assets.upload(new Blob([JSON.stringify({ sound: await b64(blob) })], { type: 'application/json' }))).id;
  const fetchIt = async id => { if (window.WEB) return WEB.sound(id); const r = await fetch('/_blob/' + id); if (!r.ok) throw 0; const b = fromURL((await r.json()).sound); if (!b || !/^audio\//.test(b.type)) throw 0; return b; };
  const urls = new Map(), url = id => { if (!urls.has(id)) { const p = fetchIt(id).then(b => URL.createObjectURL(b)); urls.set(id, p); p.catch(() => urls.delete(id)); } return urls.get(id); };
  const forget = async id => { try { URL.revokeObjectURL(await urls.get(id)); } catch (e) {} urls.delete(id); };

  /* ---------- playing: one at a time ---------- */
  const au = new Audio(); let on = null, raf = 0;
  const shown = () => document.querySelectorAll('.snd');
  const paintPlay = e => { const go = e._b === on && !au.paused; mark(e._btn.firstChild, go ? 'pause' : 'play', e._ink); e._btn.setAttribute('aria-label', (go ? 'pause ' : 'play ') + (e._b.n || 'the sound')); };
  const progress = () => { cancelAnimationFrame(raf); for (const e of shown()) { const here = e._b === on, at = here ? au.currentTime : 0, k = here && e._b.d ? Math.min(1, at / e._b.d) : 0; e._full.style.clipPath = `inset(-6px ${100 - k * 100}% -6px 0)`; e._faint.style.opacity = here && at ? .4 : 1; e._time.textContent = clock(here && at ? at : e._b.d); } if (!au.paused) raf = requestAnimationFrame(progress); };
  const redraw = () => { for (const e of shown()) if (e._ink) paintPlay(e); progress(); };
  for (const k of ['play', 'pause']) au.addEventListener(k, redraw); au.addEventListener('ended', () => { on = null; redraw(); });
  const stop = () => { if (!au.paused) au.pause(); on = null; redraw(); };
  let tell = () => {};
  async function toggle(b, from){ if (on === b && from == null) { if (au.paused) au.play().catch(() => {}); else au.pause(); return; }
    if (on !== b) { au.pause(); on = b; try { const u = await url(b.a); if (on !== b) return; au.src = u; } catch (e) { if (on === b) on = null; redraw(); tell(window.WEB ? 'that sound is not in this browser' : 'that sound could not be opened'); return; } }
    if (from != null) try { au.currentTime = from; } catch (e) {} au.play().catch(e => { if (on !== b || (e && e.name === 'AbortError')) return; if (e && e.name === 'NotAllowedError') { redraw(); return; } on = null; redraw(); tell('this browser cannot play that sound'); }); }

  // the scrap in the text. it is not typed into, except for its name
  let page = () => '', canWrite = () => false, changed = () => {}, gone = () => {}, menu = () => {};
  // right click a scrap, or press and hold it on a phone, to delete it
  function hold(e, by, typing, before){ let t = 0, at = null, held = 0; const ask = (x, y) => menu(e, x, y, () => { if (before) before(); gone(e); });
    e.oncontextmenu = v => { if (typing && document.activeElement === typing && v.target === typing) return; v.preventDefault(); clearTimeout(t); if (performance.now() - held < 1200) return; if (v.pointerType === 'touch') held = performance.now(); const r = by.getBoundingClientRect(); if (v.clientX || v.clientY) ask(v.clientX, v.clientY); else ask(r.left + 22, r.bottom); };
    e.addEventListener('pointerdown', v => { clearTimeout(t); held = 0; if (v.pointerType !== 'touch') return; at = [v.clientX, v.clientY]; t = setTimeout(() => { held = performance.now(); ask(...at); }, 550); });
    e.addEventListener('pointermove', v => { if (at && Math.hypot(v.clientX - at[0], v.clientY - at[1]) > 10) clearTimeout(t); }); for (const k of ['pointerup', 'pointercancel']) e.addEventListener(k, () => clearTimeout(t));
    e.addEventListener('click', v => { if (held) { held = 0; v.preventDefault(); v.stopPropagation(); } }, true); }
  // a picture, sewn on to a scrap the same way
  function pic(b){ const e = mk('div', 'pic'), cl = mk('canvas', 'cl'), im = mk('img'); e.contentEditable = 'false'; im.dataset.a = b.a; im.alt = 'picture'; im.draggable = false; if (window.WEB) WEB.show(im, b.a); else im.src = '/_blob/' + b.a; e.append(cl, im); if (canWrite()) hold(e, im);
    let was = ''; e._paint = () => { const W = e.offsetWidth, H = e.offsetHeight, pg = page(), k = [W, H, pg].join(); if (!W || k === was) return; was = k; e.style.color = PAINT.scrap(cl, W, H, clothFor(b.a, pg), b.a).text; }; new ResizeObserver(e._paint).observe(e); return e; }
  function draw(b0){ const b = clean(b0), e = mk('div', 'snd'), cl = mk('canvas', 'cl'), btn = mk('button', 'pl'), mid = mk('div', 'mid'), nm = mk('input', 'nm'), wv = mk('div', 'wv'), tm = mk('span', 'tm'); e._b = b; e.contentEditable = 'false'; e.setAttribute('role', 'group'); e.setAttribute('aria-label', 'a sound');
    btn.type = 'button'; btn.append(mk('canvas')); e._btn = btn; e._faint = mk('canvas'); e._full = mk('canvas'); e._time = tm; wv.append(e._faint, e._full); nm.value = b.n; nm.maxLength = NAME; nm.spellcheck = false; nm.setAttribute('aria-label', 'name of the sound'); const w = canWrite(); nm.readOnly = !w; if (w) nm.placeholder = 'name this sound'; else if (!b.n) nm.hidden = true;
    mid.append(nm, wv); e.append(cl, btn, mid, tm); if (w) hold(e, btn, nm, () => { if (on === b) stop(); });
    btn.onclick = () => toggle(b); wv.onclick = v => { const r = wv.getBoundingClientRect(); toggle(b, Math.max(0, Math.min(.98, (v.clientX - r.left) / r.width)) * b.d); };
    nm.oninput = () => { b.n = nm.value; changed(); }; nm.onkeydown = v => { if (v.key === 'Enter') { v.preventDefault(); nm.blur(); } };
    for (const k of ['keydown', 'beforeinput', 'input', 'paste', 'cut', 'copy', 'click']) e.addEventListener(k, v => v.stopPropagation());   // typing a name is not typing in the piece
    let was = ''; const paint = () => { const W = e.offsetWidth, H = e.offsetHeight, pg = page(), k = [W, H, pg].join(); if (!W || k === was) return; was = k; const C = PAINT.scrap(cl, W, H, clothFor(b.a, pg), b.a); e._ink = C.text; e.style.color = C.text; const ww = Math.floor(wv.clientWidth); for (const c of [e._faint, e._full]) wave(c, ww, 24, b.w || flat, C.text, b.a); paintPlay(e); progress(); };
    e._paint = paint; new ResizeObserver(paint).observe(e); return e; }
  const read = e => clean(e._b);

  /* ---------- its length and its wave ---------- */
  async function measure(blob){ let d = 0, w = ''; if (blob.size < 8e6) try { const A = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 22050), a = await A.decodeAudioData(await blob.arrayBuffer()), x = a.getChannelData(0), n = 64, s = Math.max(1, Math.floor(x.length / n)), p = []; d = a.duration;
      for (let i = 0; i < n; i++) { let m = 0; for (let k = i * s; k < (i + 1) * s && k < x.length; k += 8) m = Math.max(m, Math.abs(x[k])); p.push(m); } const top = Math.max(...p, .01); w = p.map(v => Math.round(v / top * 9)).join(''); return { d, w }; } catch (e) {}
    d = await new Promise(y => { const a = new Audio(), u = URL.createObjectURL(blob), done = v => { clearTimeout(t); URL.revokeObjectURL(u); y(v); }, t = setTimeout(() => done(0), 5000); a.preload = 'metadata'; a.onloadedmetadata = () => done(isFinite(a.duration) ? a.duration : 0); a.onerror = () => done(-1); a.src = u; }); return { d, w }; }
  const bare = f => { const t = (f.type || '').split(';')[0].toLowerCase(), x = (/\.(\w+)$/.exec(f.name || '') || [])[1]; return { 'audio/x-m4a': 'audio/mp4', 'audio/x-wav': 'audio/wav', 'audio/wave': 'audio/wav', 'audio/vnd.wave': 'audio/wav', 'audio/mp3': 'audio/mpeg', 'audio/x-flac': 'audio/flac', 'audio/x-aac': 'audio/aac', 'application/ogg': 'audio/ogg', 'video/webm': 'audio/webm' }[t] || (/^audio\//.test(t) ? t : TYPES[(x || '').toLowerCase()] || t); };
  const isSound = f => Object.values(TYPES).includes(bare(f)) && !/^video\/(?!webm)/.test(f.type || '');

  /* ---------- recording ---------- */
  let rec = null;
  async function record(done, say){ if (rec) return; const hold = rec = { off: false }; let st;
    const no = navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder ? null : 'this browser cannot record. you can add a sound file'; if (no) { rec = null; say(no); return; }
    say('asking for the microphone', 60000); try { st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true } }); } catch (e) { rec = null; say(e && e.name === 'NotFoundError' ? 'there is no microphone here. you can add a sound file' : 'the microphone is off for this page. allow it, or add a sound file', 7000); return; } say('');
    const type = ['audio/mp4;codecs=mp4a.40.2', 'audio/webm;codecs=opus', 'audio/mp4', 'audio/webm', 'audio/ogg;codecs=opus'].find(t => MediaRecorder.isTypeSupported(t)); let mr; try { mr = new MediaRecorder(st, { ...(type && { mimeType: type }), audioBitsPerSecond: 96000 }); } catch (e) { st.getTracks().forEach(t => t.stop()); rec = null; say('this browser cannot record. you can add a sound file'); return; }
    const parts = [], e = mk('div', 'rec keep'), cl = mk('canvas', 'cl'), dot = mk('canvas', 'dot'), tm = mk('span', 'tm', '0:00'), wv = mk('div', 'wv'), wc = mk('canvas'), del = mk('button', '', 'delete'), ok = mk('button', 'go', 'save'); del.type = ok.type = 'button'; wv.append(wc); e.append(cl, dot, tm, wv, del, ok); e.setAttribute('role', 'group'); e.setAttribute('aria-label', 'recording a sound'); document.querySelector('.foot').before(e);   // in the patch, under the words, so it covers nothing
    mark(dot, 'dot', '#ee3e05'); let ink = '#000000'; const lay = () => { ink = PAINT.scrap(cl, e.offsetWidth, e.offsetHeight, PAINT.combo(page()).bg === PAINT.combo('cloth').bg ? 'vårutstillingen' : 'cloth', 'rec').text; e.style.color = ink; }; lay(); const ro = new ResizeObserver(lay); ro.observe(e);
    const AC = window.AudioContext || window.webkitAudioContext, ac = new AC(), an = ac.createAnalyser(), buf = new Float32Array(an.fftSize = 1024), t0 = performance.now(), levels = []; ac.createMediaStreamSource(st).connect(an); ac.resume().catch(() => {});
    const tick = setInterval(() => { an.getFloatTimeDomainData(buf); let m = 0; for (const v of buf) m = Math.max(m, Math.abs(v)); levels.push(Math.min(9, Math.round(Math.sqrt(m) * 10))); const sec = (performance.now() - t0) / 1000; tm.textContent = clock(Math.floor(sec)); const w = Math.floor(wv.clientWidth), n = Math.floor(w / 7); if (n > 0) wave(wc, w, 24, levels.slice(-n).join('').padStart(n, '0'), ink, 'r'); if (sec > 1200) end(true); }, 110);
    const end = keep => { if (hold.off) return; hold.off = true; clearInterval(tick); ro.disconnect(); const len = (performance.now() - t0) / 1000; mr.onstop = () => { st.getTracks().forEach(t => t.stop()); ac.close().catch(() => {}); e.remove(); rec = null; if (keep) done(new Blob(parts, { type: (mr.mimeType || type || 'audio/webm').split(';')[0] }), len); }; if (mr.state === 'inactive') mr.onstop(); else mr.stop(); };
    mr.ondataavailable = v => { if (v.data.size) parts.push(v.data); }; st.getAudioTracks()[0].onended = () => end(true); del.onclick = () => end(false); ok.onclick = () => end(true); hold.end = end; stop(); mr.start(1000); }

  return { draw, pic, read, clean, store, fromURL, b64, fetchIt, forget, measure, record, bare, isSound, stop, MAX, NAME, busy: () => !!rec, finish: () => { if (rec && rec.end) rec.end(true); },
    repaint: () => document.querySelectorAll('.snd, .pic').forEach(e => e._paint()), set: o => { ({ page = page, canWrite = canWrite, changed = changed, gone = gone, tell = tell, menu = menu } = o); } };
})();
