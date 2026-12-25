/* the full view: every piece is a patch of one blanket with its own basket. the shapes are worked out the way the basket garden does it */
const QUILT = (() => {
  const { mix, mk, rng, hash } = CR, SOIL = PAINT.SOIL, KEYS = [5, 6, 7, 8, 9], IMG = {}, N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const ready = Promise.all(KEYS.flatMap(k => ['b', 'f'].map(t => { const i = IMG[t + k] = new Image(); i.src = 'art/baskets/' + t + k + '.png'; return i.decode().catch(() => {}); })));

  const kept = new Map();   // the last few layouts
  // stars: which ones have a star. first: the one with the sewing pin, or -1
  // texts: for each piece, the ways its name and date can be set, as [width, height], the one with the fewest lines first.
  // a patch that is too small for its words gets more ground, and the borders calm down a little, until everything is inside
  function layout(texts, W, room, stars, first){
    const n = texts.length, key = [W, room, JSON.stringify(texts), stars.map(Number), first].join(); if (kept.has(key)) return kept.get(key);
    const cols = n < 2 ? 1 : Math.max(2, Math.min(n, Math.floor(W / 300))), rows = Math.ceil(n / cols), pad = 26, ch = Math.max(250, Math.min(430, Math.floor((room - pad * 2) / rows)));
    const tall = Array(rows).fill(ch), more = Array(n).fill(0); let L;
    for (let k = 0; k < 20; k++) { L = ground(n, W, cols, pad, tall, more, 1 - k * .045); const tight = L.sites.map((s, i) => seat(L, i, texts[i], stars[i], i === first) ? -1 : i).filter(i => i >= 0); if (!tight.length) break;
      for (const i of tight) more[i] += .07; for (const y of new Set(tight.map(i => Math.floor(i / cols)))) tall[y] += 34; }
    L.key = key; kept.set(key, L); if (kept.size > 4) kept.delete(kept.keys().next().value); return L;
  }

  // the biggest basket with its words under it that stays inside the patch, as near the middle as it can be
  function seat(L, i, ways, star, first){
    const { own, w, q } = L, s = L.sites[i], bw = s.x1 - s.x0 + 1, bh = s.y1 - s.y0 + 1, sum = new Int32Array((bw + 1) * (bh + 1));
    for (let y = 0; y < bh; y++) for (let x = 0, row = 0; x < bw; x++) { row += own[(y + s.y0) * w + x + s.x0] === i; sum[(y + 1) * (bw + 1) + x + 1] = sum[y * (bw + 1) + x + 1] + row; }
    const inside = (x, y, X, Y) => x >= 0 && y >= 0 && X <= bw && Y <= bh && sum[Y * (bw + 1) + X] - sum[y * (bw + 1) + X] - sum[Y * (bw + 1) + x] + sum[y * (bw + 1) + x] === (X - x) * (Y - y);
    for (const edge of [16, 11]) for (const size of [86, 76, 66, 56, 50]) for (const [tw, th] of ways) {
      const up = size * .55 + 8, down = size / 2 - 4, half = Math.ceil((Math.max(size / 2, star ? size * .7 + 14 : 0, first ? size / 2 + 28 : 0) + edge) / q), wide = Math.ceil((tw / 2 + edge) / q), a = Math.ceil((up + edge) / q), b = Math.ceil(down / q), c = Math.ceil((down + th + edge) / q), mid = (up - down - th) / 2;
      let bd = 1e12, X, Y; for (let y = a; y + c <= bh; y += 2) for (let x = wide; x + wide <= bw; x += 2) { const dx = (x + s.x0) * q - s.cx, dy = (y + s.y0) * q - mid - s.cy, d = dx * dx + dy * dy; if (d < bd && inside(x - half, y - a, x + half, y + b) && inside(x - wide, y + b, x + wide, y + c)) { bd = d; X = x; Y = y; } }
      if (bd < 1e12) { s.cx = (X + s.x0) * q; s.cy = (Y + s.y0) * q; s.bw = size; s.lw = tw; s.sx = s.cx - size * .7; return true; } }
    s.bw = 50; s.lw = ways[ways.length - 1][0]; s.sx = s.cx - 35; return false;
  }

  function ground(n, W, cols, pad, tall, more, calm){
    const rows = tall.length, cw = (W - pad * 2) / cols, tops = [pad]; for (const t of tall) tops.push(tops[tops.length - 1] + t);
    const H = tops[rows] + pad, q = n > 24 ? 3 : 2, w = Math.ceil(W / q), h = Math.ceil(H / q), r = rng('sites' + n);
    const sites = Array.from({ length: n }, (_, i) => { const y = Math.floor(i / cols), size = Math.min(cw, tall[y]) * more[i]; return { x: pad + (W - pad * 2) * (i % cols + .5) / Math.min(cols, n - y * cols) + (r() - .5) * cw * .2, y: tops[y] + tall[y] / 2 + (r() - .5) * tall[y] * .2, more: size * cw }; });
    // nearest site, with the ground warped so the borders curve gently
    const own = new Int16Array(w * h).fill(-1);
    for (let y = 0, row = 0; y < h; y++) { const Y = y * q; while (row < rows - 1 && Y >= tops[row + 1]) row++; const a = Math.max(0, Math.min(rows - 2, row - 1)) * cols, b = Math.min(n, (row + 2) * cols);
      for (let x = 0; x < w; x++) { const X = x * q;
        const ex = Math.min(X - 6, W - 6 - X), ey = Math.min(Y - 6, H - 6 - Y); if (Math.min(ex, ey) < 10 + 9 * Math.sin(X * .011 + Y * .017) + 6 * Math.sin(X * .031 - Y * .023 + 2)) continue;   // a ragged outer edge
        const wx = calm * (44 * Math.sin(Y * .0105 + 1.3) + 24 * Math.sin(X * .0085 + Y * .0155) + 12 * Math.sin(X * .021 - Y * .017 + 2) + 6 * Math.sin(X * .04 + Y * .03));
        const wy = calm * (44 * Math.sin(X * .0095 + .4) + 24 * Math.sin(Y * .0115 - X * .0145 + 1) + 12 * Math.sin(Y * .023 + X * .014 + 5) + 6 * Math.sin(Y * .045 - X * .03 + 3));
        let bd = 1e12, bi = -1; for (let i = Math.max(0, a); i < Math.max(b, Math.min(n, cols)); i++) { const dx = X + wx - sites[i].x, dy = Y + wy - sites[i].y, d = dx * dx + dy * dy - sites[i].more; if (d < bd) { bd = d; bi = i; } }
        own[y * w + x] = bi; } }
    // round every corner
    { const src = own.slice(), cnt = new Int16Array(n), R = 6, off = []; for (let dy = -R; dy <= R; dy += 2) for (let dx = -R; dx <= R; dx += 2) if (dx * dx + dy * dy <= R * R) off.push([dx, dy]);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = y * w + x, me = src[k]; if (me < 0) continue;
        if (y >= R && y < h - R && x >= R && x < w - R && src[k - R * w] === me && src[k + R * w] === me && src[k - R] === me && src[k + R] === me && src[k - 4 * w - 4] === me && src[k - 4 * w + 4] === me && src[k + 4 * w - 4] === me && src[k + 4 * w + 4] === me) continue;
        let best = me, bc = 0; const hit = []; for (const [dx, dy] of off) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue; const v = src[ny * w + nx]; if (v < 0) continue; hit.push(v); if (++cnt[v] > bc) { bc = cnt[v]; best = v; } }
        for (const v of hit) cnt[v] = 0; own[k] = best; } }
    // keep each patch in one piece: loose bits go to a neighbour
    const seen = new Uint8Array(w * h), comps = sites.map(() => []);
    for (let k = 0; k < w * h; k++) { if (own[k] < 0 || seen[k]) continue; const i = own[k], comp = [k]; seen[k] = 1;
      for (let c = 0; c < comp.length; c++) { const p = comp[c], px = p % w, py = (p / w) | 0; for (const [dx, dy] of N4) { const nx = px + dx, ny = py + dy, m = ny * w + nx; if (nx >= 0 && ny >= 0 && nx < w && ny < h && !seen[m] && own[m] === i) { seen[m] = 1; comp.push(m); } } }
      comps[i].push(comp); }
    comps.forEach((cs, i) => { cs.sort((a, b) => b.length - a.length); cs.slice(1).forEach(c => { let nb = -1; for (const p of c) for (const d of [1, -1, w, -w]) if (own[p + d] >= 0 && own[p + d] !== i) nb = own[p + d]; for (const p of c) own[p] = nb; }); });
    // how far in from the edge, to seat the basket in the widest part
    const dist = new Float32Array(w * h), qd = [];
    for (let k = 0; k < w * h; k++) { if (own[k] < 0) continue; const px = k % w, py = (k / w) | 0; if (px < 1 || py < 1 || px >= w - 1 || py >= h - 1 || own[k + 1] !== own[k] || own[k - 1] !== own[k] || own[k + w] !== own[k] || own[k - w] !== own[k]) { dist[k] = 1; qd.push(k); } }
    for (let c = 0; c < qd.length; c++) { const p = qd[c], px = p % w; for (const d of [1, -1, w, -w]) { const m = p + d; if (m < 0 || m >= w * h || (d === 1 && px === w - 1) || (d === -1 && !px)) continue; if (own[m] === own[p] && !dist[m]) { dist[m] = dist[p] + 1; qd.push(m); } } }
    sites.forEach(s => { s.best = 0; s.cx = s.x; s.cy = s.y; s.x0 = s.y0 = 1e9; s.x1 = s.y1 = -1; });
    for (let k = 0; k < w * h; k++) { const i = own[k]; if (i < 0) continue; const s = sites[i], px = k % w, py = (k / w) | 0; if (px < s.x0) s.x0 = px; if (px > s.x1) s.x1 = px; if (py < s.y0) s.y0 = py; if (py > s.y1) s.y1 = py;
      const score = dist[k] - Math.hypot(px * q - s.x, py * q - s.y) / q * (n < 3 ? .8 : .08); if (score > s.best) { s.best = score; s.cx = px * q; s.cy = py * q; } }
    return { own, w, h, q, W, H, sites };
  }

  // one patch on its own canvas, only as big as the patch
  function paint(cv, L, i, { c, kind, star, first, fade = 0, bare }){
    const { own, w, h, q } = L, s = L.sites[i], x0 = s.x0 - 2, y0 = s.y0 - 2, bw = s.x1 - s.x0 + 5, bh = s.y1 - s.y0 + 5, W = bw * q, H = bh * q, k = Math.min(devicePixelRatio || 1, 2), C = PAINT.combo(c), bg = mix(C.bg, SOIL, fade), ink = mix(C.raw, SOIL, fade);
    const low = mk(bw, bh), lg = low.getContext('2d'), im = lg.createImageData(bw, bh), ed = lg.createImageData(bw, bh), at = (x, y) => x >= 0 && y >= 0 && x < w && y < h && own[y * w + x] === i;
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { const X = x + x0, Y = y + y0; if (!at(X, Y)) continue; const inner = at(X + 2, Y) && at(X - 2, Y) && at(X, Y + 2) && at(X, Y - 2) && at(X + 1, Y + 1) && at(X - 1, Y - 1) && at(X + 1, Y - 1) && at(X - 1, Y + 1); (inner ? im : ed).data[(y * bw + x) * 4 + 3] = 255; }
    const up = (d, blur) => { lg.putImageData(d, 0, 0); const M = mk(W, H), g = M.getContext('2d'); g.imageSmoothingQuality = 'high'; g.filter = `blur(${blur}px)`; g.drawImage(low, 0, 0, W, H); return M; };
    const T = mk(W, H), tg = T.getContext('2d'); PAINT.tex(tg, up(im, .6), bg); CR.colorIn(tg, up(ed, .5), mix(bg, ink, .5), 'e' + c + i, 3, 2, .9);
    cv.width = W * k; cv.height = H * k; const g = cv.getContext('2d'); g.scale(k, k); g.imageSmoothingQuality = 'high'; g.drawImage(T, 0, 0, W, H); g.translate(-x0 * q, -y0 * q);
    const key = KEYS[hash(kind) % KEYS.length], b = IMG['b' + key], f = IMG['f' + key]; if (!bare && b.naturalWidth && f.naturalWidth) { const hh = s.bw * b.naturalHeight / b.naturalWidth, x = s.cx - s.bw / 2, y = s.cy - hh / 2 - 8; g.drawImage(CR.tint(f, mix(mix(C.raw, '#000000', .7), SOIL, fade)), x, y, s.bw, hh); g.drawImage(CR.tint(b, ink), x, y, s.bw, hh); }
    if (first) PAINT.pushPin(g, s.cx + s.bw * .5, s.cy - 22, C, fade, 27);
    if (star) { const sy = s.cy - s.bw * .4, p = Array.from({ length: 11 }, (_, j) => { const R = j % 2 ? 6 : 14, a = -Math.PI / 2 + j * Math.PI / 5; return [s.sx + R * Math.cos(a), sy + R * Math.sin(a)]; }); g.beginPath(); p.forEach(([x, y], j) => j ? g.lineTo(x, y) : g.moveTo(x, y)); g.fillStyle = mix('#ffd700', SOIL, fade); g.fill(); CR.line(g, p, 3, mix('#c9a400', SOIL, fade), kind); }
  }
  const box = (L, i) => { const s = L.sites[i]; return { x: (s.x0 - 2) * L.q, y: (s.y0 - 2) * L.q, w: (s.x1 - s.x0 + 5) * L.q, h: (s.y1 - s.y0 + 5) * L.q }; };
  const at = (L, x, y) => { const X = Math.floor(x / L.q), Y = Math.floor(y / L.q); return X < 0 || Y < 0 || X >= L.w || Y >= L.h ? -1 : L.own[Y * L.w + X]; };
  return { layout, paint, box, at, ready, img: IMG };
})();
