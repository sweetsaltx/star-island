// 사용 시간 규칙. 시각은 자정부터 센 분이고, 빈 목록은 '제한 없음'이다.
(function (root) {
  const pad = (n) => String(n).padStart(2, '0'), hm = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
  // keep: 닫힌 시간에도 양치와 루틴은 열어 둔다. free: 이 날까지는 시간 제한 없이 쓴다(방학, 공휴일).
  const DEF = () => ({ wd: [[360, 480], [900, 1260]], we: [], keep: 1, free: '' });
  const day = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, weekend = (d) => d.getDay() % 6 === 0;
  // "6:00-8:00, 15:00-21:00" → [[360,480],[900,1260]]. 비우면 제한 없음, 잘못 적으면 null
  function parse(t) {
    t = String(t || '').trim(); if (!t || t === '제한 없음') return []; const L = t.split(/[,\n]+/).map((x) => x.trim()).filter(Boolean).map((x) => { const m = x.match(/^(\d{1,2})(?::(\d{2}))?\s*시?\s*[-~–]\s*(\d{1,2})(?::(\d{2}))?\s*시?$/); return m && Number(m[2] || 0) < 60 && Number(m[4] || 0) < 60 ? [Number(m[1]) * 60 + Number(m[2] || 0), Number(m[3]) * 60 + Number(m[4] || 0)] : null; });
    if (L.some((x) => !x)) return null; L.sort((a, b) => a[0] - b[0]); return good(L) ? L : null;
  }
  // 끝은 24:00까지. 서로 겹치지 않고 이른 것부터 놓는다. 하루 네 번까지.
  function good(L) { return Array.isArray(L) && L.length <= 4 && L.every((x, i) => Array.isArray(x) && x.length === 2 && x.every((v) => Number.isInteger(v) && v >= 0 && v <= 1440) && x[0] < x[1] && (!i || L[i - 1][1] <= x[0])); }
  const show = (L) => L.map((x) => `${hm(x[0])}-${hm(x[1])}`).join(', ');
  function valid(h) { return !!h && good(h.wd) && good(h.we) && (h.keep === 0 || h.keep === 1) && typeof h.free === 'string' && /^(\d{4}-\d{2}-\d{2})?$/.test(h.free); }
  const of = (h, d) => (h.free && day(d) <= h.free ? [] : weekend(d) ? h.we : h.wd);
  // open: 지금 쓸 수 있는지, left: 닫히기까지 남은 분(제한이 없으면 null), next: 다음에 열리는 시각
  function state(h, now, more) {
    const d = now || new Date(), t = d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60, L = h ? of(h, d) : [], ex = more && more > d.getTime() ? (more - d.getTime()) / 60000 : 0;
    if (!L.length) return { open: true, left: null };
    const i = L.findIndex((x) => t >= x[0] && t < x[1]); let end = -1; if (i >= 0) { end = L[i][1]; for (let j = i + 1; j < L.length && L[j][0] === end; j++) end = L[j][1]; }
    // 자정까지 열려 있으면 닫힘 알림은 다음 날 규칙을 보고 정한다.
    if (end === 1440) { const n = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1), N = of(h, n); if (!N.length || N[0][0] === 0) return { open: true, left: null }; }
    const left = Math.max(end - t, ex); if (left > 0) return { open: true, left };
    for (let k = 0; k < 8; k++) { const n = new Date(d.getFullYear(), d.getMonth(), d.getDate() + k, 12), N = of(h, n), a = !N.length ? 0 : (N.filter((x) => k || x[0] > t)[0] || [null])[0]; if (a !== null && (k || a > 0)) return { open: false, left: 0, next: { in: k, at: a, day: n.getDay() } }; }
    return { open: false, left: 0, next: null };
  }
  // 아이에게 보여 줄 말: '오후 3시', '아침 6시 30분'
  const say = (m) => { const h = Math.floor(m / 60), z = m % 60, n = h < 5 ? '새벽' : h < 12 ? '아침' : h === 12 ? '낮' : h < 18 ? '오후' : '저녁'; return m === 0 ? '밤 12시' : `${n} ${h > 12 ? h - 12 : h || 12}시${z ? ` ${z}분` : ''}`; };
  root.Hours = { DEF, parse, show, valid, state, say, hm };
  if (typeof module !== 'undefined') module.exports = root.Hours;
})(typeof window !== 'undefined' ? window : globalThis);
