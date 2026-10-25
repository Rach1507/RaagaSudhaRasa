// Chalk tracer: image → centreline strokes + dots, in a 1000-wide box. Used from run_script via eval.
async function traceKolam(file, opt) {
  const img = await readImage(file); const o = Object.assign({ crop: [0, 0, 1, 1], maxW: 640, dark: null, dotMax: 0.035, minLen: 10, eps: 1.8 }, opt || {});
  const [fx0, fy0, fx1, fy1] = o.crop; const sx = Math.round(img.width * fx0), sy = Math.round(img.height * fy0), sw = Math.round(img.width * (fx1 - fx0)), sh = Math.round(img.height * (fy1 - fy0));
  const sc0 = Math.min(1, o.maxW / sw); const w = Math.round(sw * sc0), h = Math.round(sh * sc0);
  const c = createCanvas(w, h); const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data; const N = w * h;
  // ink polarity: is the background dark?
  let lumSum = 0; for (let i = 0; i < N; i++) lumSum += 0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2]; const bgDark = o.dark ?? (lumSum / N < 128);
  let grid = new Uint8Array(N);
  for (let i = 0; i < N; i++) { const r = d[i * 4], gg = d[i * 4 + 1], b = d[i * 4 + 2]; const lum = 0.3 * r + 0.59 * gg + 0.11 * b; const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b); const sat = mx ? (mx - mn) / mx : 0;
    grid[i] = bgDark ? (lum > (o.thr ?? 150) ? 1 : 0) : ((lum < (o.thr ?? 165) || sat > 0.28) ? 1 : 0); }
  const dil = (a) => { const r = new Uint8Array(N); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (a[i] || a[i - 1] || a[i + 1] || a[i - w] || a[i + w]) r[i] = 1; } return r; };
  const ero = (a) => { const r = new Uint8Array(N); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (a[i] && a[i - 1] && a[i + 1] && a[i - w] && a[i + w]) r[i] = 1; } return r; };
  grid = ero(dil(dil(ero(grid))));
  // components: tiny round ones are pulli, drop specks
  const lab = new Int32Array(N); const comps = []; const N4 = [1, -1, w, -w];
  for (let i = 0; i < N; i++) { if (!grid[i] || lab[i]) continue; const id = comps.length + 1; const st = [i]; lab[i] = id; let n = 0, x0 = w, x1 = 0, y0 = h, y1 = 0, cx = 0, cy = 0;
    while (st.length) { const p = st.pop(); n++; const px = p % w, py = (p / w) | 0; cx += px; cy += py; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; for (const q of N4) { const j = p + q; if (j >= 0 && j < N && grid[j] && !lab[j] && Math.abs((j % w) - px) <= 1) { lab[j] = id; st.push(j); } } }
    comps.push({ id, n, bw: x1 - x0 + 1, bh: y1 - y0 + 1, cx: cx / n, cy: cy / n }); }
  const dots = []; const drop = new Set();
  for (const cp of comps) { const big = Math.max(cp.bw, cp.bh); if (cp.n < 6) { drop.add(cp.id); continue; } if (big <= o.dotMax * w && cp.n / (cp.bw * cp.bh) > 0.55 && cp.bw / cp.bh > 0.6 && cp.bh / cp.bw > 0.6) { dots.push([cp.cx, cp.cy, Math.sqrt(cp.n / Math.PI)]); drop.add(cp.id); } }
  for (let i = 0; i < N; i++) if (drop.has(lab[i])) grid[i] = 0;
  // thin
  let changed = true, it = 0;
  while (changed && it < 120) { changed = false; it++; for (let step = 0; step < 2; step++) { const del = [];
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (!grid[i]) continue; const p2 = grid[i - w], p3 = grid[i - w + 1], p4 = grid[i + 1], p5 = grid[i + w + 1], p6 = grid[i + w], p7 = grid[i + w - 1], p8 = grid[i - 1], p9 = grid[i - w - 1]; const B = p2 + p3 + p4 + p5 + p6 + p7 + p8 + p9; if (B < 2 || B > 6) continue; const s = [p2, p3, p4, p5, p6, p7, p8, p9, p2]; let A = 0; for (let q = 0; q < 8; q++) if (s[q] === 0 && s[q + 1] === 1) A++; if (A !== 1) continue; if (step === 0 ? (p2 * p4 * p6 || p4 * p6 * p8) : (p2 * p4 * p8 || p2 * p6 * p8)) continue; del.push(i); }
    for (const i of del) grid[i] = 0; if (del.length) changed = true; } }
  const N8 = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  const degOf = (i) => { let k = 0; for (const [dx, dy] of N8) if (grid[i + dy * w + dx]) k++; return k; };
  const spur = Math.round(o.spur ?? 8);
  for (let pass = 0; pass < 2; pass++) for (let i = w + 1; i < N - w - 1; i++) { if (!grid[i] || degOf(i) !== 1) continue; const path = [i]; let cur = i, prev = -1, ok = false; for (let st = 0; st < spur; st++) { let nx = -1; for (const [dx, dy] of N8) { const j = cur + dy * w + dx; if (grid[j] && j !== prev && !path.includes(j)) { nx = j; break; } } if (nx < 0 || degOf(nx) >= 3) { ok = true; break; } path.push(nx); prev = cur; cur = nx; } if (ok && path.length < spur) for (const p of path) grid[p] = 0; }
  const deg = new Uint8Array(N); for (let i = w + 1; i < N - w - 1; i++) if (grid[i]) deg[i] = degOf(i);
  const used = new Uint8Array(N);
  const walk = (start) => { const pts = [[start % w, (start / w) | 0]]; used[start] = 1; let cur = start; for (let gd = 0; gd < 100000; gd++) { const cx = cur % w, cy = (cur / w) | 0; let hx = 0, hy = 0; if (pts.length >= 2) { const b = pts[Math.max(0, pts.length - 8)]; hx = cx - b[0]; hy = cy - b[1]; const L = Math.hypot(hx, hy) || 1; hx /= L; hy /= L; } let best = -1, bs = -9; for (const [dx, dy] of N8) { const j = cur + dy * w + dx; if (!grid[j] || used[j]) continue; const L = Math.hypot(dx, dy); const s = pts.length >= 2 ? (dx * hx + dy * hy) / L : (deg[j] === 2 ? 1 : 0.5); if (s > bs) { bs = s; best = j; } } if (best < 0 || (pts.length >= 2 && bs < -0.2)) break; used[best] = 1; cur = best; pts.push([cur % w, (cur / w) | 0]); } return pts; };
  let lines = [];
  for (let i = 0; i < N; i++) if (grid[i] && deg[i] === 1 && !used[i]) { const p = walk(i); if (p.length > 1) lines.push(p); }
  for (let i = 0; i < N; i++) if (grid[i] && !used[i]) { const a = walk(i); used[i] = 0; const b = walk(i); const p = [...b.reverse(), ...a.slice(1)]; if (p.length > 1) lines.push(p); }
  const len = (p) => { let L = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return L; };
  const dirAt = (p, e) => { const a = e ? p[Math.max(0, p.length - 6)] : p[Math.min(p.length - 1, 5)], b = e ? p[p.length - 1] : p[0]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; };
  let merged = true; while (merged) { merged = false; outer: for (let i = 0; i < lines.length; i++) for (let j = 0; j < lines.length; j++) { if (i === j) continue; for (const [ei, ej] of [[1, 0], [1, 1], [0, 0], [0, 1]]) { const A = lines[i], B = lines[j]; const pa = ei ? A[A.length - 1] : A[0], pb = ej ? B[B.length - 1] : B[0]; if (Math.hypot(pa[0] - pb[0], pa[1] - pb[1]) > (o.join ?? 7)) continue; const da = dirAt(A, ei === 1), db = dirAt(B, ej === 1); if (ei === 0) { da[0] *= -1; da[1] *= -1; } if (ej === 1) { db[0] *= -1; db[1] *= -1; } if (da[0] * db[0] + da[1] * db[1] < 0.3) continue; const a2 = ei ? A : [...A].reverse(), b2 = ej ? [...B].reverse() : B; lines[i] = [...a2, ...b2]; lines.splice(j, 1); merged = true; break outer; } } }
  const dp = (pts, eps) => { if (pts.length < 3) return pts; const [a, b] = [pts[0], pts[pts.length - 1]]; let maxd = 0, idx = 0; const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); for (let i = 1; i < pts.length - 1; i++) { const dd = L < 1e-6 ? Math.hypot(pts[i][0] - a[0], pts[i][1] - a[1]) : Math.abs((pts[i][0] - a[0]) * dy - (pts[i][1] - a[1]) * dx) / L; if (dd > maxd) { maxd = dd; idx = i; } } if (maxd > eps) return [...dp(pts.slice(0, idx + 1), eps).slice(0, -1), ...dp(pts.slice(idx), eps)]; return [a, b]; };
  const chaikin = (pts) => { if (pts.length < 3) return pts; const out = [pts[0]]; for (let i = 0; i < pts.length - 1; i++) { const p = pts[i], q = pts[i + 1]; out.push([p[0] * 0.75 + q[0] * 0.25, p[1] * 0.75 + q[1] * 0.25], [p[0] * 0.25 + q[0] * 0.75, p[1] * 0.25 + q[1] * 0.75]); } out.push(pts[pts.length - 1]); return out; };
  const sc = 1000 / w;
  const strokes = lines.filter((p) => len(p) >= o.minLen).map((p) => chaikin(dp(p, o.eps)).map(([x, y]) => [+(x * sc).toFixed(1), +(y * sc).toFixed(1)])).sort((a, b) => len(b) - len(a));
  return { w: 1000, h: +(h * sc).toFixed(1), strokes, dots: dots.map(([x, y, r]) => [+(x * sc).toFixed(1), +(y * sc).toFixed(1), +(r * sc).toFixed(1)]), stats: { bgDark, thinIters: it, strokes: strokes.length, dots: dots.length, total: Math.round(strokes.reduce((a, p) => a + len(p), 0)) } };
}
