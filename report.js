// 학습 리포트 계산. 오래된 날은 문제 전체 대신 요약만 남겨 기록이 커지지 않게 한다.
(function (root) {
  const pct = (a, b) => (b ? Math.round((100 * a) / b) : null);
  // 한 과목의 하루 결과. 푼 문제만 센다.
  function subject(x) {
    if (!x) return null; if (x.sum) return x.sum; if (!x.list) return null;
    const o = { done: !!x.done, total: x.list.length, n: 0, first: 0, best: x.best || 0, kinds: {}, wrong: [] };
    x.list.forEach((p, i) => { const m = x.miss[i] || 0, left = x.queue.includes(i); if (left && !m) return; const k = p.kind || p.tag; o.n++; const z = o.kinds[k] || (o.kinds[k] = [0, 0]); z[1]++; if (!m) { o.first++; z[0]++; } else o.wrong.push({ q: p.q, a: String(p.a) + (p.unit || ''), k, key: p.key || '', lv: p.level || 0, miss: m, ok: !left }); });
    return o.n ? o : null;
  }
  function news(d) { const n = Object.keys(d.qz || {}).length, w = d.qw || {}; return n || (d.news && d.news.done) ? { done: !!(d.news && d.news.done), n, first: Object.keys(d.qz || {}).filter((i) => !w[i]).length } : null; }
  function day(st, k) {
    const d = st.s.days[k] || {}, star = d.star || {};
    return { day: k, math: subject(d.math), english: subject(d.english), news: news(d), focus: d.focus || 0, brush: ['아침', '점심', '저녁'].filter((x) => star['brush:' + x] !== undefined).length, habits: Object.keys(d.habits || {}).map((h) => d.habits[h].name), attend: star.attend !== undefined, stars: st.starsOn(k), won: st.earnedOn(k) };
  }
  const days = (st, m) => Object.keys(st.s.days).filter((k) => k.slice(0, 7) === m).sort().map((k) => day(st, k)), month = (st, m) => monthOf(m, days(st, m));
  function monthOf(m, days) {
    const o = { month: m, days, study: 0, full: 0, focus: 0, attend: 0, won: 0, stars: 0, math: { n: 0, first: 0 }, english: { n: 0, first: 0 }, news: { n: 0, first: 0, days: 0 }, kinds: [], words: [] }, K = {}, W = {};
    days.forEach((d) => {
      if (d.math || d.english || d.news) o.study++; if (['math', 'english', 'news'].every((x) => d[x] && d[x].done)) o.full++; o.focus += d.focus; o.won += d.won; o.stars += d.stars; if (d.attend) o.attend++;
      ['math', 'english', 'news'].forEach((x) => { if (d[x]) { o[x].n += d[x].n; o[x].first += d[x].first; } }); if (d.news && d.news.done) o.news.days++;
      if (d.math) Object.keys(d.math.kinds).forEach((k) => { const z = K[k] || (K[k] = [0, 0]); z[0] += d.math.kinds[k][0]; z[1] += d.math.kinds[k][1]; });
      if (d.english) d.english.wrong.forEach((w) => { const k = w.key || w.a; W[k] = (W[k] || 0) + 1; });
    });
    ['math', 'english', 'news'].forEach((x) => { o[x].rate = pct(o[x].first, o[x].n); });
    o.kinds = Object.keys(K).map((k) => ({ k, first: K[k][0], n: K[k][1], rate: pct(K[k][0], K[k][1]) })).sort((a, b) => a.rate - b.rate || b.n - a.n);
    o.words = Object.keys(W).map((k) => ({ k, n: W[k] })).sort((a, b) => b.n - a.n).slice(0, 12); return o;
  }
  // 리포트 결과로 그날 낼 문제를 정한다.
  // 수학: 최근 2주에 3문제 이상 풀고 한 번에 맞힌 비율이 70% 아래인 유형을 2개까지 더 내고, 2~7일 전에 틀린 문제와 비슷한 문제를 2개까지 다시 낸다.
  // 영어: 틀린 낱말 4개, 문장 2개까지 다시 내고 철자가 약하면 철자 문제를 하나 늘린다.
  function plan(st, k, shift, Eng) {
    const M = {}, T = {}, cnt = {}, used = {}, review = [];
    for (let i = 1; i <= 14; i++) {
      const d = st.s.days[shift(k, -i)]; if (!d) continue; const m = subject(d.math), e = subject(d.english);
      [[m, M], [e, T]].forEach((x) => { if (x[0]) Object.keys(x[0].kinds).forEach((n) => { const z = x[1][n] || (x[1][n] = [0, 0]); z[0] += x[0].kinds[n][0]; z[1] += x[0].kinds[n][1]; }); });
      if (e) e.wrong.forEach((w) => { cnt[w.key] = (cnt[w.key] || 0) + 1; }); ((d.math && d.math.again) || []).forEach((x) => { used[x] = 1; });
    }
    const low = (o) => Object.keys(o).map((n) => ({ k: n, n: o[n][1], rate: pct(o[n][0], o[n][1]) })).filter((x) => x.n >= 3 && x.rate < 70).sort((a, b) => a.rate - b.rate || b.n - a.n);
    for (let i = 7; i >= 2 && review.length < 2; i--) { const from = shift(k, -i), m = subject((st.s.days[from] || {}).math); if (m) m.wrong.forEach((w, j) => { const id = from + '|' + j; if (review.length < 2 && !used[id]) review.push({ id, from, k: w.k, lv: w.lv || 2, q: w.q }); }); }
    const weak = Object.keys(st.s.weak).filter((x) => st.s.weak[x] > 0).sort((a, b) => st.s.weak[b] - st.s.weak[a] || (cnt[b] || 0) - (cnt[a] || 0) || (a < b ? -1 : 1)), W = {}, S = {}; Eng.words.forEach((w) => { W[w.en] = 1; }); Eng.sents.forEach((x) => { S[x.a] = 1; });
    const words = weak.filter((x) => W[x]).slice(0, 4), sents = weak.filter((x) => S[x] && !words.includes(x)).slice(0, 2);
    return { weak: low(M).slice(0, 2), review, words, sents, spell: low(T).filter((x) => x.k === '철자')[0] || null };
  }
  // 관리 화면에 보여 줄 다음 출제 계획. 오늘 것을 이미 시작했으면 내일 것을 계산한다.
  function next(st, U, Eng) {
    const t = U.dayKey(), D = st.s.days[t] || {}, tm = U.shift(t, 1), dm = !!D.math, de = !!D.english, a = plan(st, dm ? tm : t, U.shift, Eng), b = plan(st, de ? tm : t, U.shift, Eng);
    return { dm, de, pm: { weak: a.weak, review: a.review.map((x) => ({ from: x.from, k: x.k })) }, pe: { words: b.words, sents: b.sents, spell: b.spell } };
  }
  // 어제보다 오래된 날의 문제 목록을 요약으로 바꾼다.
  function compact(st, today, shift) {
    const keep = shift(today, -1); let n = 0;
    Object.keys(st.s.days).forEach((k) => { if (k >= keep) return; ['math', 'english'].forEach((x) => { const b = st.s.days[k][x]; if (b && b.list) { const o = { done: !!b.done, best: b.best || 0, sum: subject(b) }; if (b.again) o.again = b.again; if (b.first !== undefined) o.first = b.first; st.s.days[k][x] = o; n++; } }); }); return n;
  }
  root.Report = { plan, next, day, days, monthOf, month, compact, subject, pct };
  if (typeof module !== 'undefined') module.exports = root.Report;
})(typeof window !== 'undefined' ? window : globalThis);
