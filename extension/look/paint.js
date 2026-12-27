/* the look, taken from the basket garden: soil, patches, and crayon icons. crayon.js and colors.js are its own files, unchanged */
const PAINT = (() => {
  const { mix, mk, rng, hash } = CR;
  const lum = c => { const n = parseInt(c.slice(1), 16); return (.3 * (n >> 16) + .59 * (n >> 8 & 255) + .11 * (n & 255)) / 255; };
  const tex = (g, mask, color, k = 1) => CR.speckle(g, mask, color, lum(color) < .3 ? mix(color, '#ffffff', .45) : mix(color, '#1a0f08', .6), (lum(color) < .3 ? .75 : .55) * k);

  // text has to be readable on every combo: push the ink away from its ground until it is
  const rel = c => { const v = [1, 3, 5].map(i => { const x = parseInt(c.slice(i, i + 2), 16) / 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
  const ratio = (a, b) => { const x = rel(a), y = rel(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  function readable(ink, bg, min = 5.5){ const to = ratio('#ffffff', bg) > ratio('#000000', bg) ? '#ffffff' : '#000000'; let c = ink; for (let k = 0; k < 20 && ratio(c, bg) < min; k++) c = mix(c, to, .15); return c; }

  // the ground is the green of "hyperdub", and the pink on it is from "olive night"
  // with data-daily on the first line of index.html, the background and the icons take another pair from colors.js every day.
  // only pairs whose icons can be seen well (31 of them, one for each day of a month), in another order every month. the same for everyone on that day
  const DAY = (() => { if (!('daily' in document.documentElement.dataset)) return null; const part = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }, light = h => .2126 * part(parseInt(h.slice(1, 3), 16)) + .7152 * part(parseInt(h.slice(3, 5), 16)) + .0722 * part(parseInt(h.slice(5, 7), 16)), clear = c => { const a = light(c[1]), b = light(c[2]); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05) >= 2.95; };
    const d = new Date(), q = CR.rng('days ' + d.getFullYear() + ' ' + d.getMonth()), l = COLORS.filter(clear); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(q() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l[(d.getDate() - 1) % l.length] || null; })();
  const [SOIL, INK] = DAY ? DAY.slice(1) : (window.SITE && SITE.tone) || ['#a08c2f', '#ff3b95'];
  const combo = name => { if (name && name.bg) return name; const c = COLORS.find(x => x[0] === name) || COLORS[hash(name) % COLORS.length]; return { name: c[0], bg: c[1], raw: c[2], ink: readable(c[2], c[1]), text: readable(c[2], c[1], 7) }; };

  const flip = name => { const c = combo(name); return { name: c.name, bg: c.raw, raw: c.bg, ink: readable(c.bg, c.raw), text: readable(c.bg, c.raw, 7) }; };   // the same two colors the other way round

  // the hatched seam between patches
  function seam(ctx, pts, color, seed, len = 7){
    const L = mk(ctx.canvas.width, ctx.canvas.height), g = L.getContext('2d'), r = rng(seed); g.strokeStyle = color; g.lineWidth = 2.2; g.lineCap = 'round'; g.beginPath();
    pts.forEach(([x, y], i) => { const [X, Y] = pts[(i + 1) % pts.length], n = Math.max(1, Math.round(Math.hypot(X - x, Y - y) / 2.6));
      for (let k = 0; k < n; k++) { const a = x + (X - x) * k / n + (r() - .5), b = y + (Y - y) * k / n + (r() - .5), l = len * (.7 + r() * .5) / 2; g.moveTo(a - l * .62, b - l * .78); g.lineTo(a + l * .62, b + l * .78); } });
    g.stroke(); CR.wax(g, L.width, L.height, .45); ctx.drawImage(L, 0, 0);
  }
  const wob = (k, u) => 6 * Math.sin(u * .021 + k * 2.1) + 4 * Math.sin(u * .047 + k * 5.3);

  // one patch of the list. its top and bottom edges are shared with its neighbours, so they fit together
  // the stitch of a private piece: the blue of wildest sky. on cloth of that same blue it takes the cloth's own second color, or it could not be seen
  const PRIV = '#99cfff', secret = C => C.bg === '#9ad6f8' ? C.text : PRIV;
  function row(cv, i, w, h, over, C, priv){
    const H = h + over * 2; cv.width = w; cv.height = H; const g = cv.getContext('2d'), p = [], side = (s, y) => 6 + 3 * Math.sin((y + i * h) * .035 + s * 2) + 2 * Math.sin((y + i * h) * .08 + s);
    const y0 = x => over + wob(i, x), y1 = x => over + h + wob(i + 1, x);
    for (let x = 6; x <= w - 6; x += 6) p.push([x, y0(x)]);
    for (let y = y0(w) + 6; y < y1(w) - 3; y += 6) p.push([w - side(1, y - over), y]);
    for (let x = w - 6; x >= 6; x -= 6) p.push([x, y1(x)]);
    for (let y = y1(0) - 6; y > y0(0) + 3; y -= 6) p.push([side(2, y - over), y]);
    tex(g, CR.polyMask(w, H, p), C.bg, .5); if (!window.CHADAR) seam(g, p, mix(C.bg, C.raw, .5), 's' + i);
    if (priv || window.CHADAR) { const q = []; for (let x = 16; x <= w - 16; x += 8) q.push([x, y0(x) + 9]); for (let y = y0(w) + 17; y < y1(w) - 16; y += 8) q.push([w - side(1, y - over) - 9, y]); for (let x = w - 16; x >= 16; x -= 8) q.push([x, y1(x) - 9]); for (let y = y1(0) - 17; y > y0(0) + 16; y -= 8) q.push([side(2, y - over) + 9, y]); stitches(g, q, 'r' + i, priv ? secret(C) : sewing(C)); }
  }
  // a private piece has light blue stitches all the way round, a little way in from its edge
  const sewing = C => window.CHADAR === 'quilt' ? C.text : mix(C.raw, '#ffffff', .1);
  function stitches(g, pts, seed, color = '#ffffff', w = 2.4){ if (window.CHADAR) { SEW.along(g, pts, color, 15, window.CHADAR === 'quilt', w / 2.4); return; } const at = [0], p = [...pts, pts[0]]; for (let i = 1; i < p.length; i++) at.push(at[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const all = at[at.length - 1], n = Math.max(1, Math.round(all / 17)), step = all / n; let k = 0;
    const to = d => { while (k > 0 && at[k] > d) k--; while (k < at.length - 2 && at[k + 1] < d) k++; const t = (d - at[k]) / (at[k + 1] - at[k] || 1); return [p[k][0] + (p[k + 1][0] - p[k][0]) * t, p[k][1] + (p[k + 1][1] - p[k][1]) * t]; };
    for (let i = 0; i < n; i++) CR.line(g, [to(i * step), to(i * step + step * .3), to(i * step + step * .58)], w, color, seed + i, 2, .6); }
  let soil = null;
  function ground(cv, W, H, box, C, rest){
    if (!soil || soil.width !== W || soil.height !== H) { soil = mk(W, H); const g = soil.getContext('2d'); tex(g, null, SOIL, .8); }
    cv.width = W; cv.height = H; const g = cv.getContext('2d'); g.drawImage(soil, 0, 0); 
    if (rest) patch(g, W, H, rest, { bg: mix(SOIL, '#ffffff', .09), raw: mix(SOIL, '#ffffff', .25) }, 20, .5);   // where the list has not reached yet: a plain patch, so the blanket stays whole
    if (box && C) patch(g, W, H, box, C, 11, .45);
  }
  function patch(g, W, H, { x, y, w, h }, C, s, k){ const p = [], e = u => wob(s + 1, u) - wob(s + 1, 0);
    for (let u = 0; u <= w; u += 8) p.push([x + u, y + wob(s, u)]);
    for (let u = 8; u <= h; u += 8) p.push([x + w + .8 * e(u), y + u]);
    for (let u = w; u >= 0; u -= 8) p.push([x + u, y + h + wob(s + 2, u)]);
    for (let u = h - 8; u > 0; u -= 8) p.push([x + .6 * wob(s + 3, u), y + u]);
    tex(g, CR.polyMask(W, H, p), C.bg, k); if (!window.CHADAR && (!C.stitch || C.priv)) seam(g, p, mix(C.bg, C.raw, .5), 'big' + s, 8); if (C.priv || window.CHADAR && C.text) { const q = []; for (let u = 14; u <= w - 14; u += 8) q.push([x + u, y + wob(s, u) + 13]); for (let u = 22; u <= h - 14; u += 8) q.push([x + w + .8 * e(u) - 13, y + u]); for (let u = w - 14; u >= 14; u -= 8) q.push([x + u, y + h + wob(s + 2, u) - 13]); for (let u = h - 22; u > 14; u -= 8) q.push([x + .6 * wob(s + 3, u) + 13, y + u]); stitches(g, q, 'pg', C.priv ? secret(C) : C.stitch || sewing(C), 2.8); if (window.CHADAR) return; } if (!C.stitch) return;
    // or the same stitches as a scrap, a little way in from the edge
    const d = 11, near = (a, b) => Math.abs(a - b) < 26, thread = mix(C.stitch, '#ffffff', .1), at = ([X, Y]) => [X + (near(X, x) ? d : near(X, x + w) ? -d : 0), Y + (near(Y, y) ? d : near(Y, y + h) ? -d : 0)];
    for (let i = 0; i + 1 < p.length; i += 2) CR.line(g, [at(p[i]), at(p[i + 1])], 2.4, thread, 'edge' + i);
  }
  function swatch(cv, C){ cv.width = cv.height = 40; const g = cv.getContext('2d'), p = CR.blob(20, 20, 16, 16, C.name, 40, .5); tex(g, CR.polyMask(40, 40, p), C.bg); seam(g, p, C.raw, C.name, 6); }

  const ring = (x, y, a, b, n = 22, from = 0, to = 6.4) => Array.from({ length: n }, (_, i) => { const t = from + i / (n - 1) * (to - from); return [x + a * Math.cos(t), y + b * Math.sin(t)]; });
  const starPts = (w, h, R1 = 12, R2 = 5) => Array.from({ length: 11 }, (_, k) => { const R = k % 2 ? R2 : R1, a = -Math.PI / 2 + k * Math.PI / 5; return [w / 2 + R * Math.cos(a), h / 2 + 1 + R * Math.sin(a)]; });
  const ICON = {   // drawn on a 36 grid
    quilt: L => { L([[4.6,6.6],[6.9,6.1],[10,5.4],[13.4,4.5],[17,4],[20.5,4.7],[24,5.4],[27.8,4.3],[31,3.8],[32.4,6.4],[32.8,10],[32.1,13.4],[31.4,17],[32.2,20.6],[33,24],[32.8,27.4],[31.4,30],[28.1,30.4],[24,30.4],[20,31.5],[16,32.4],[12.4,31.6],[9,30.8],[5.5,31.8],[3,32],[3.4,28.5],[4.4,24],[3.7,20.4],[3,17],[3.6,13.8],[4.4,11],[4.6,8.4],[4.6,6.6]], 2.6, .3); for (const s of [[[9.4,5.2],[8.9,6.7],[8.6,8.6],[9.4,10.5],[10.4,12]],[[10.4,12],[8.9,12.3],[7,12.4],[5.3,11.9],[4,11.4]],[[10.4,12],[10.4,14.1],[11,16.6],[13.3,18.6],[15.6,20]],[[15.6,20],[17.5,20.9],[20,21.4],[22.8,20],[25,18.4]],[[25,18.4],[23.7,16.3],[22.8,13.6],[24.1,11.6],[25.6,9.6],[25.3,7],[24.6,5]],[[23.6,12.4],[25.6,13.1],[28,13.6],[30.3,12.7],[32,11.6]],[[25,18.4],[26.6,19.5],[28.6,21],[30.7,23],[32.4,24.6]],[[15.6,20],[13.4,20.8],[11,22],[9.9,24.1],[9.4,26]],[[9.4,26],[8.1,25],[6.4,24],[4.9,24.1],[3.7,24.4]],[[9.4,26],[10.7,26.8],[12,28],[12.1,29.8],[11.8,31.4]]]) L(s, 2.2, .3); },
    plus: L => { L(ring(18, 18, 13, 11), 2.5); L([[18, 12], [18, 24]], 2.8); L([[12, 18], [24, 18]], 2.8); },
    look: L => { L(ring(15, 16, 7, 7, 17)); L([[20, 21], [26, 27]]); },
    star: (L, g, on) => { const p = starPts(36, 36); if (on) { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.fill(); } L(p); },
    crayon: L => { L([[9, 29], [7, 23], [22, 7], [28, 13], [13, 28], [9, 29]]); L([[18, 11], [24, 17]], 2); L([[7, 23], [13, 28]], 2); L([[20, 30], [29, 30]], 3); },
    pin: (L, g) => { const walk = p => p.flatMap(([x, y], i) => { const b = p[i + 1]; if (!b) return [[x, y]]; const n = Math.max(1, Math.round(Math.hypot(b[0] - x, b[1] - y) / 4)); return Array.from({ length: n }, (_, k) => [x + (b[0] - x) * k / n, y + (b[1] - y) * k / n]); });   // bent every few steps, so that straight sides wobble as much as the round icons
      g.beginPath(); [[14, 5], [14.5, 14], [8, 21], [28, 21], [21.5, 14], [22, 5]].forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill();
      L(walk([[11, 5], [25, 5]])); L(walk([[14, 5], [14.5, 14], [8, 21], [28, 21], [21.5, 14], [22, 5]])); L(walk([[18, 21], [18, 33]])); },
    share: L => { L([[18, 22], [18, 7]]); L([[11, 12], [18, 6], [25, 12]]); L([[8, 17], [8, 30], [28, 30], [28, 17]]); },
    bin: L => { L([[8, 11], [28, 11]]); L([[14, 11], [15, 6], [21, 6], [22, 11]]); L([[10, 11], [12, 30], [24, 30], [26, 11]]); L([[16, 16], [16.5, 25]], 2); L([[20, 16], [19.5, 25]], 2); },
    back: L => { L(ring(18, 19, 10, 9, 18, 3.6, 8.6)); L([[5, 10], [8.5, 17], [15, 13]]); },
    heading: L => { L([[10, 8], [10, 28]], 4); L([[26, 8], [26, 28]], 4); L([[10, 18], [26, 18]], 4); },
    bold: L => { L([[12, 8], [12, 28], [20, 28], [25, 25], [24, 20], [19, 18], [12, 18]], 4.6); L([[12, 8], [19, 8], [23, 11], [22, 16], [18, 18]], 4.6); },
    italic: L => { L([[15, 8], [25, 8]], 2.6); L([[20, 8], [16, 28]], 2.6); L([[11, 28], [21, 28]], 2.6); },
    list: L => { for (const y of [10, 18, 26]) { L([[8, y], [9, y + 1]], 4.5); L([[15, y], [29, y]], 3); } },
    globe: L => { L(ring(18, 18, 12, 12, 24)); L(ring(18, 18, 5, 12, 18), 2.2); L([[7, 14], [29, 14]], 2.2); L([[7, 22], [29, 22]], 2.2); },
    mic: L => { L([[14, 9], [14, 18]], 3); L([[22, 9], [22, 18]], 3); L(ring(18, 9, 4, 4, 9, Math.PI, Math.PI * 2)); L(ring(18, 18, 4, 4, 9, 0, Math.PI)); L([[18, 9], [18, 18]], 2.4); L(ring(18, 17, 9, 9, 13, 0, Math.PI), 2.6); L([[18, 26], [18, 31]]); L([[12, 31], [24, 31]]); },
    eye: (L, g, on) => { if (on) { L([[4, 18], [10, 11], [18, 8.5], [26, 11], [32, 18], [26, 25], [18, 27.5], [10, 25], [4, 18]], 2.7); g.beginPath(); CR.blob(18, 18, 4.6, 4.6, 'eye', 20, .4).forEach(q => g.lineTo(q[0], q[1])); g.fill(); } else { L([[4, 16], [10, 21], [18, 23.5], [26, 21], [32, 16]], 2.8); L([[8, 21], [5, 25]]); L([[14.5, 24], [13, 29]]); L([[21.5, 24], [23, 29]]); L([[28, 21], [31, 25]]); } },
    pull: L => { L([[30, 12], [29, 21], [30, 30], [21, 29], [12, 30]], 5); },
    tag: L => { L([[6, 6], [18, 6], [31, 19], [19, 31], [6, 18], [6, 6]]); L(ring(12, 12, 1.8, 1.8, 9), 2.6); },
    sound: L => { [[6, 4], [12, 9], [18, 13], [24, 8], [30, 4]].forEach(([x, h]) => L([[x, 18 - h], [x, 18 + h]], 3)); },
    video: (L, g) => { L([[4, 10], [23, 9], [24, 27], [5, 28], [4, 10]]); L([[24, 16], [32, 11], [32, 26], [24, 21]]); },
    link: L => { L([[16, 12], [20, 7], [25, 6], [30, 10], [30, 15], [22, 23], [17, 23], [15, 20]], 2.8); L([[20, 24], [16, 29], [11, 30], [6, 26], [6, 21], [14, 13], [19, 13], [21, 16]], 2.8); },
    record: (L, g) => { L(ring(18, 18, 12.5, 12.5, 22)); g.beginPath(); CR.blob(18, 18, 5.8, 5.8, 'record', 20, .4).forEach(q => g.lineTo(q[0], q[1])); g.fill(); },
    file: L => { L([[18, 25], [18, 7]]); L([[10, 14], [18, 6], [26, 14]]); L([[6, 22], [7, 30], [29, 30], [30, 22]]); },
    screen: L => { L([[5, 7], [31, 8], [30, 25], [6, 25], [5, 7]]); L([[18, 25], [18, 30]]); L([[12, 31], [24, 30]]); },
    screencam: L => { L([[5, 7], [31, 8], [30, 25], [6, 25], [5, 7]]); L([[18, 25], [18, 30]]); L([[12, 31], [24, 30]]); L([[9.5, 16], [16, 16], [16, 21.5], [9.5, 21.5], [9.5, 16]], 2.6); L([[10.5, 18.8], [15, 18.8]], 3.4); },
    picture: L => { L([[6, 8], [30, 9], [29, 28], [7, 28], [6, 8]]); L([[8, 26], [15, 17], [20, 23], [24, 19], [28, 25]], 2.4); L(ring(23, 14, 2, 2, 9), 2.4); },
  };
  function icon(cv, name, color, on){
    const k = Math.min(devicePixelRatio || 1, 2); cv.width = cv.height = 36 * k; const g = cv.getContext('2d'); g.scale(k, k); g.fillStyle = color; let s = hash(name);
    ICON[name]((p, wd = 3, j = .8) => CR.line(g, p, wd, color, s++, 2, j), g, on); g.setTransform(1, 0, 0, 1, 0, 0); CR.wax(g, cv.width, cv.height, .45);
  }
  function frame(cv, color){ const w = cv.clientWidth, h = cv.clientHeight; if (!w) return; cv.width = w * 2; cv.height = h * 2; const g = cv.getContext('2d'); g.scale(2, 2); if (window.CHADAR) { SEW.along(g, [[4, 4], [w - 4, 4], [w - 4, h - 4], [4, h - 4]], color, 13); return; } CR.line(g, [[3, 3], [w - 3, 4], [w - 4, h - 3], [4, h - 4], [3, 3]], 2.5, color, 7, 2, .8); g.setTransform(1, 0, 0, 1, 0, 0); CR.wax(g, cv.width, cv.height, .5); }
  function basket(cv, img, fill){ const w = 300, h = w * img.naturalHeight / img.naturalWidth; cv.width = w; cv.height = h; const g = cv.getContext('2d'); g.drawImage(CR.tint(fill, mix(INK, '#000000', .7)), 0, 0, w, h); g.drawImage(CR.tint(img, INK), 0, 0, w, h); }
  // a torn scrap of cloth with stitches around it, 10px wider than its box on every side
  function scrap(c, w, h, name, seed, plain, grain = .5){ const soft = !plain && window.CHADAR === 'quilt'; if (soft) { grain = .5; clearTimeout(c._soft); } const d = Math.min(devicePixelRatio || 1, 2); c.width = (w + 20) * d; c.height = (h + 20) * d; c.style.cssText = `left:-10px;top:-10px;width:${w + 20}px;height:${h + 20}px`; const k = mk(w + 20, h + 20), g = k.getContext('2d'), C = combo(name), q = rng(seed), p = [], j = () => (q() - .5) * 7;
    for (let u = 0; u < w; u += 22) p.push([10 + u, 10 + j()]); for (let u = 0; u < h; u += 22) p.push([10 + w + j(), 10 + u]); for (let u = w; u > 0; u -= 22) p.push([10 + u, 10 + h + j()]); for (let u = h; u > 0; u -= 22) p.push([10 + j(), 10 + u]);
    tex(g, CR.polyMask(w + 20, h + 20, p), C.bg, grain); const s = mix(C.raw, '#ffffff', .1);
    const o = c.getContext('2d'); o.imageSmoothingEnabled = true; o.drawImage(k, 0, 0, c.width, c.height); if (!plain && !soft) SEW.around(c, w, h, 10, s, 7, 15);
    // padded, like the sound patches. while it is being pulled to another size it only gets the stitches, and the rest when it is still
    if (soft) { const now = performance.now(), busy = now - (c._then || -1e9) < 220; c._then = now; if (busy) { SEW.around(c, w, h, 10, C.text, 9, 11, .9); c._soft = setTimeout(() => { const css = c.style.cssText; c._then = 0; scrap(c, w, h, name, seed); c.style.cssText = css; }, 180); } else SEW.pad(c, w, h, C.text, seed); } if (!plain && window.CHADAR && w > 170 && h > 60) SEW.fringe(c, w, h, C.bg); return C; }
  // cloth under anything that pops up: white, or yellow where the page itself is white. it follows the size and the contents
  function lined(e, page, seed, plain){ const bg = combo(page).bg, name = ['cloth', 'vårutstillingen'].find(n => combo(n).bg !== bg), C = combo(name); e.style.color = C.text; e.style.setProperty('--dark', C.text); e.style.setProperty('--text', C.text); e._page = name; if (e._lined) { e._lined(); return; }
    const c = document.createElement('canvas'); c.className = 'cloth'; c.setAttribute('aria-hidden', 'true'); let was = ''; const go = () => { if (c.parentNode !== e) e.append(c); const w = e.offsetWidth, h = e.offsetHeight, k = [w, h, e._page].join(); if (!w || k === was) return; was = k; scrap(c, w, h, e._page, seed, plain); };
    e._lined = go; go(); new ResizeObserver(go).observe(e); new MutationObserver(go).observe(e, { childList: true }); }
  // the push pin on "start here": an icon like the others, in the same pink crayon. x, y is its top left corner. on a patch that is nearly that pink it takes the color of the words
  function pushPin(g, x, y, C, fade = 0, size = 40){ const far = [1, 3, 5].reduce((n, i) => n + Math.abs(parseInt(C.bg.slice(i, i + 2), 16) - parseInt(INK.slice(i, i + 2), 16)), 0) > 90, m = mk(1, 1); icon(m, 'pin', mix(DAY ? starOn(C) : far ? INK : C.text, SOIL, fade)); g.drawImage(m, x, y, size, size); }

  // the sonic ecosystem's own rule: the pink takes you somewhere, cream is something you do, yellow is a favorite. no more colors than these
  const DO = DAY ? { go: INK, act: INK, keep: INK } : { go: INK, act: '#ffffff', keep: '#ffd700' };
  // the star on a patch. the color of the day may be the patch's own color, then it takes the color of the words
  const starOn = C => !DAY ? DO.keep : [1, 3, 5].reduce((n, i) => n + Math.abs(parseInt(C.bg.slice(i, i + 2), 16) - parseInt(INK.slice(i, i + 2), 16)), 0) > 200 ? INK : C.text;

  return { DAY, starOn, sewing, PRIV, secret, stitches, DO, pushPin, flip, tex, row, scrap, lined, ground, swatch, icon, frame, basket, combo, SOIL, INK, SOFT: DAY ? INK : mix(INK, '#ffffff', .7) };
})();
