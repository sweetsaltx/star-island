// 수학 문제에 붙는 그래프와 도형 그림. 문제에는 짧은 자료만 저장하고 볼 때마다 그린다. 답이 되는 값은 그림에 적지 않는다.
(function (root) {
  const BLUE = '#2a78d6', INK = '#1d2440', MUT = '#5b6480', LINE = '#dde3ef', FILL = '#dbe9fb';
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const T = (x, y, s, o) => `<text x="${x}" y="${y}" fill="${(o && o.c) || INK}" font-size="${(o && o.z) || 17}" font-weight="${(o && o.w) || 600}" text-anchor="${(o && o.a) || 'middle'}">${esc(s)}</text>`;
  const box = (w, h, b, name) => `<svg class="mfig" viewBox="0 0 ${w} ${h}" role="img" aria-label="${name}" xmlns="http://www.w3.org/2000/svg">${b}</svg>`;
  const P = (pts, f) => `<polygon points="${pts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ')}" fill="${f || FILL}" stroke="${BLUE}" stroke-width="3" stroke-linejoin="round"/>`;
  // 막대그래프와 꺾은선그래프: n 이름, v 값, s 눈금 한 칸, lo 시작 눈금, u 단위
  function chart(f) {
    const W = 480, H = 268, L = 52, B = 226, top = 30, lo = f.lo || 0, max = Math.max.apply(null, f.v), k = Math.max(4, Math.ceil((max - lo) / f.s)) + (f.t === 'line' ? 1 : 0), cell = (B - top) / k, x = (i) => L + ((W - L - 8) / f.v.length) * (i + 0.5), y = (v) => B - ((v - lo) / f.s) * cell; let b = T(L - 6, 16, `(${f.u})`, { a: 'end', z: 15, c: MUT });
    for (let i = 0; i <= k; i++) { const Y = B - cell * i; b += `<line x1="${L}" x2="${W - 8}" y1="${Y}" y2="${Y}" stroke="${i ? LINE : MUT}" stroke-width="${i ? 1 : 2}"/>`; if (k <= 10 || i % 2 === 0) b += T(L - 8, Y + 5, lo + i * f.s, { a: 'end', z: 15, c: MUT }); }
    if (f.t === 'bar') f.v.forEach((v, i) => { const w = 34, X = x(i) - w / 2, Y = y(v), r = Math.min(4, B - Y); b += `<path d="M${X} ${B}V${Y + r}Q${X} ${Y} ${X + r} ${Y}H${X + w - r}Q${X + w} ${Y} ${X + w} ${Y + r}V${B}Z" fill="${BLUE}"/>`; });
    else { b += `<polyline points="${f.v.map((v, i) => `${x(i)},${y(v)}`).join(' ')}" fill="none" stroke="${BLUE}" stroke-width="3" stroke-linejoin="round"/>`; f.v.forEach((v, i) => { b += `<circle cx="${x(i)}" cy="${y(v)}" r="6" fill="${BLUE}" stroke="#fff" stroke-width="2"/>`; }); }
    f.n.forEach((n, i) => { b += T(x(i), B + 24, n, { z: 16 }); }); return box(W, H, b, f.t === 'bar' ? '막대그래프' : '꺾은선그래프');
  }
  // 표: n 이름, v 값 (빈칸은 null)
  function table(f) { const W = 480, c = (W - 4) / (f.n.length + 1); let b = ''; [[f.h || '이름'].concat(f.n), [`${f.w} (${f.u})`].concat(f.v.map((v) => (v === null ? '□' : v)))].forEach((r, y) => r.forEach((s, i) => { b += `<rect x="${2 + c * i}" y="${2 + y * 46}" width="${c}" height="46" fill="${y && i ? '#fff' : '#eef3fb'}" stroke="#b9c4da" stroke-width="1.5"/>${T(2 + c * (i + 0.5), 31 + y * 46, s, { z: String(s).length > 6 ? 13 : 16 })}`; })); return box(W, 96, b, '표'); }
  // 삼각형: d 세 각(각도), l 꼭짓점에 적을 말, e 변에 적을 말
  function tri(f) {
    const r = Math.PI / 180, A = f.d[0] * r, B = f.d[1] * r, C = f.d[2] * r, c = 100, b = (c * Math.sin(B)) / Math.sin(C); let p = [[0, 0], [c, 0], [b * Math.cos(A), -b * Math.sin(A)]];
    const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), x0 = Math.min.apply(null, xs), y0 = Math.min.apply(null, ys), w = Math.max.apply(null, xs) - x0, h = Math.max.apply(null, ys) - y0, k = Math.min(300 / w, 165 / h); p = p.map((q) => [(480 - w * k) / 2 + (q[0] - x0) * k, 42 + (q[1] - y0) * k + (165 - h * k) / 2]);
    const g = [0, 1].map((i) => (p[0][i] + p[1][i] + p[2][i]) / 3), out = (q, m) => { const d = Math.hypot(q[0] - g[0], q[1] - g[1]) || 1; return [q[0] + ((q[0] - g[0]) / d) * m, q[1] + ((q[1] - g[1]) / d) * m + 6]; }; let s = P(p);
    (f.l || []).forEach((t, i) => { if (t) { const q = out(p[i], 27); s += T(q[0], q[1], t); } }); (f.e || []).forEach((t, i) => { if (t) { const a = p[i], z = p[(i + 1) % 3], m = [(a[0] + z[0]) / 2, (a[1] + z[1]) / 2]; let n = [z[1] - a[1], a[0] - z[0]]; const d = Math.hypot(n[0], n[1]); n = [n[0] / d, n[1] / d]; if ((m[0] - g[0]) * n[0] + (m[1] - g[1]) * n[1] < 0) n = [-n[0], -n[1]]; const u = Math.abs(n[0]) * 30 + 14; s += T(m[0] + n[0] * u, m[1] + n[1] * u + 6, t); } }); return box(480, 250, s, '삼각형');
  }
  // 사각형: k 종류, e 아래와 오른쪽 변에 적을 말, l 아래 왼쪽·오른쪽 각에 적을 말
  const QUAD = { para: [[130, 180], [320, 180], [370, 60], [180, 60]], rhom: [[140, 185], [280, 185], [364, 73], [224, 73]], rect: [[125, 180], [355, 180], [355, 60], [125, 60]], trap: [[110, 180], [370, 180], [300, 60], [190, 60]], sq: [[175, 185], [305, 185], [305, 55], [175, 55]] };
  function quad(f) { const e = f.e || [], l = f.l || [], z = parseFloat(l[0]); let p = QUAD[f.k]; if (z) { const d = 120 / Math.tan((z * Math.PI) / 180), x = 145 - d / 2; p = [[x, 180], [x + 190, 180], [x + 190 + d, 60], [x + d, 60]]; } let s = P(p); if (e[0]) s += T((p[0][0] + p[1][0]) / 2, p[0][1] + 27, e[0]); if (e[1]) s += T((p[1][0] + p[2][0]) / 2 + 16, (p[1][1] + p[2][1]) / 2 + 8, e[1], { a: 'start' }); if (l[0]) s += T(p[0][0] + 42, p[0][1] - 9, l[0]); if (l[1]) s += T(p[1][0] - 26, p[1][1] - 9, l[1]); return box(480, 222, s, '사각형'); }
  function poly(f) { const p = []; for (let i = 0; i < f.m; i++) { const a = -Math.PI / 2 + ((i + (f.m % 2 ? 0 : 0.5)) * 2 * Math.PI) / f.m; p.push([240 + 88 * Math.cos(a), 104 + 88 * Math.sin(a)]); } return box(480, f.e ? 226 : 208, P(p) + (f.e ? T(240, 219, f.e) : ''), '다각형'); }
  // 3×3 칸 무늬. 첫 그림과 가나다라 보기.
  function grid(c, x, y, z) { let s = ''; for (let i = 0; i < 9; i++) s += `<rect x="${x + (i % 3) * z}" y="${y + Math.floor(i / 3) * z}" width="${z}" height="${z}" fill="${c[i] === '1' ? BLUE : '#fff'}" stroke="#b9c4da" stroke-width="1.5"/>`; return s; }
  function move(f) { let s = T(240, 18, '처음 모양', { z: 15, c: MUT }) + grid(f.c, 201, 26, 26); f.o.forEach((o, i) => { s += T(66 + i * 116, 138, '가나다라'[i]) + grid(o, 27 + i * 116, 147, 26); }); return box(480, 230, s, '모양 옮기기'); }
  // 모눈 위의 점: s 출발점, o 보기 네 점 [가로, 세로]
  function dots(f) { const z = 24, X = 144, Y = 6; let s = ''; for (let i = 0; i <= 8; i++) s += `<line x1="${X + i * z}" x2="${X + i * z}" y1="${Y}" y2="${Y + 8 * z}" stroke="${LINE}"/><line x1="${X}" x2="${X + 8 * z}" y1="${Y + i * z}" y2="${Y + i * z}" stroke="${LINE}"/>`; const D = (p, t, c) => `<circle cx="${X + p[0] * z}" cy="${Y + (8 - p[1]) * z}" r="6" fill="${c}" stroke="#fff" stroke-width="2"/>${T(X + p[0] * z + 9, Y + (8 - p[1]) * z - 6, t, { a: 'start', z: 15 })}`; s += D(f.s, '★', INK); f.o.forEach((o, i) => { s += D(o, '가나다라'[i], BLUE); }); return box(480, 206, s, '모눈종이'); }
  const K = { bar: chart, line: chart, table, tri, quad, poly, move, dots };
  root.MathFig = { svg: (f) => (f && Object.prototype.hasOwnProperty.call(K, f.t) ? K[f.t](f) : '') };
  if (typeof module !== 'undefined') module.exports = root.MathFig;
})(typeof window !== 'undefined' ? window : globalThis);
