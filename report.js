// 학습 리포트 계산. 오래된 날은 문제 전체 대신 요약만 남겨 기록이 커지지 않게 한다.
(function (root) {
  const Hand = root.Hand || (typeof require !== 'undefined' ? require('./hand.js') : { lesson: () => ({ w: '' }) });
  const pct = (a, b) => (b ? Math.round((100 * a) / b) : null);
  // 한 과목의 하루 결과. 푼 문제만 센다.
  function subject(x) {
    if (!x) return null; if (x.sum) return x.sum; if (!x.list) return null;
    const o = { done: !!x.done, total: x.list.length, n: 0, first: 0, best: x.best || 0, kinds: {}, wrong: [] };
    x.list.forEach((p, i) => { const m = x.miss[i] || 0, left = x.queue.includes(i); if (left && !m) return; const k = p.kind || p.tag; o.n++; const z = o.kinds[k] || (o.kinds[k] = [0, 0]); z[1]++; if (!m) { o.first++; z[0]++; } else o.wrong.push({ q: p.q, a: String(p.a) + (p.unit || ''), k, key: p.key || '', lv: p.level || 0, miss: m, ok: !left, fig: p.fig }); });
    return o.n ? o : null;
  }
  const KOR = { 'k:fact': '내용 찾기', 'k:word': '낱말 뜻', 'k:main': '중심 생각', 'k:link': '까닭과 순서', 'k:guess': '짐작하기' };
  function news(d) { const x = subject(d.kor), done = !!(d.news && d.news.done); return x ? Object.assign({}, x, { done }) : done ? { done, n: 0, first: 0, kinds: {}, wrong: [] } : null; }
  // 낱말카드와 이야기 읽기. say는 문장마다 따라 말한 기록이고, 숫자가 있으면 기기가 매긴 점수다.
  function eng(d) { const e = d.eng; if (!e || !e.cards) return null; const L = Object.keys(e.say || {}), P = L.map((x) => e.say[x]).filter((x) => x >= 0); return { words: e.cdone ? e.cards.length : e.cards.length - e.q.length, all: e.cards.length, cdone: !!e.cdone, story: e.story, sdone: !!e.sdone, said: L.length, score: P.length ? Math.round(P.reduce((a, x) => a + x, 0) / P.length) : null }; }
  const mins = (t) => { const p = t.split(':').map(Number); return p[0] * 60 + p[1]; };
  const tale = (h) => (h && (h.done || h.p) ? { t: h.t, e: h.e, done: !!h.done } : null);
  function day(st, k) {
    const d = st.s.days[k] || {}, star = d.star || {};
    return { day: k, math: subject(d.math), calc: subject(d.calc), english: subject(d.english), news: news(d), eng: eng(d), think: d.think ? { q: d.think.q, kind: d.think.kind, t: d.think.t, p: d.think.p } : null, hist: tale(d.hist), sci: tale(d.sci), rt: ['am', 'pm'].reduce((o, w) => { const r = (d.rt || {})[w]; if (r && r.n) { const t = Object.keys(r.t).map((x) => r.t[x]).sort((a, b) => mins(a) - mins(b)); o[w] = { n: r.n, all: r.all, from: t[0], to: t[t.length - 1] }; } return o; }, {}), pen: d.pen && (d.pen.up || d.pen.done) ? { w: Hand.lesson(d.pen.n).w, n: d.pen.w || 0, note: !!d.pen.done, score: d.pen.score || null, s: d.pen.s || null } : null, code: d.code && (d.code.ok || d.code.tries || d.code.done) ? { l: d.code.l, ok: d.code.ok, tries: d.code.tries, help: d.code.help } : null, diary: d.diary && d.diary.done ? { q: d.diary.q, t: d.diary.t, p: d.diary.p } : null, focus: d.focus || 0, brush: ['아침', '점심', '저녁'].filter((x) => star['brush:' + x] !== undefined).length, habits: Object.keys(d.habits || {}).map((h) => d.habits[h].name), attend: star.attend !== undefined, stars: st.starsOn(k), won: st.earnedOn(k) };
  }
  const days = (st, m) => Object.keys(st.s.days).filter((k) => k.slice(0, 7) === m).sort().map((k) => day(st, k)), month = (st, m) => monthOf(m, days(st, m));
  function monthOf(m, days) {
    const o = { month: m, days, study: 0, full: 0, focus: 0, attend: 0, won: 0, stars: 0, pen: 0, pens: [], code: 0, codes: [], think: 0, diary: 0, am: 0, pm: 0, said: 0, stories: 0, hist: [], sci: [], calc: { n: 0, first: 0 }, math: { n: 0, first: 0 }, english: { n: 0, first: 0 }, news: { n: 0, first: 0, days: 0 }, kinds: [], kor: [], words: [] }, K = {}, KO = {}, W = {};
    days.forEach((d) => {
      if (d.math || d.calc || d.english || d.news || d.eng || d.hist || d.sci) o.study++; if (d.sci && d.sci.done) o.sci.push(d.sci.t); if (d.hist && d.hist.done) o.hist.push(d.hist.t); if (d.think) o.think++; if (d.diary) o.diary++; if (d.code) { o.code++; (d.code.l || []).forEach((x) => { if (!o.codes.includes(x)) o.codes.push(x); }); } if (d.pen) { o.pen++; if (d.pen.score) o.pens.push(d.pen.score); } ['am', 'pm'].forEach((w) => { const r = (d.rt || {})[w]; if (r && r.n >= r.all) o[w]++; }); if (d.eng) { o.said += d.eng.said; if (d.eng.sdone) o.stories++; } if (['english', 'news'].every((x) => d[x] && d[x].done) && ((d.math && d.math.done) || (d.calc && d.calc.done))) o.full++; o.focus += d.focus; o.won += d.won; o.stars += d.stars; if (d.attend) o.attend++;
      ['math', 'calc', 'english', 'news'].forEach((x) => { if (d[x]) { o[x].n += d[x].n; o[x].first += d[x].first; } }); if (d.news && d.news.done) o.news.days++;
      [[d.math, K], [d.calc, K], [d.news, KO]].forEach(([x, T]) => { if (x) Object.keys(x.kinds || {}).forEach((k) => { const z = T[k] || (T[k] = [0, 0]); z[0] += x.kinds[k][0]; z[1] += x.kinds[k][1]; }); });
      if (d.english) d.english.wrong.forEach((w) => { const k = w.key || w.a; W[k] = (W[k] || 0) + 1; });
    });
    ['math', 'calc', 'english', 'news'].forEach((x) => { o[x].rate = pct(o[x].first, o[x].n); });
    const rank = (T) => Object.keys(T).map((k) => ({ k, first: T[k][0], n: T[k][1], rate: pct(T[k][0], T[k][1]) })).sort((a, b) => a.rate - b.rate || b.n - a.n); o.kinds = rank(K); o.kor = rank(KO);
    o.words = Object.keys(W).map((k) => ({ k, n: W[k] })).sort((a, b) => b.n - a.n).slice(0, 12); return o;
  }
  // 리포트 결과로 그날 낼 문제를 정한다.
  // 수학: 최근 2주에 3문제 이상 풀고 한 번에 맞힌 비율이 70% 아래인 유형을 2개까지 더 내고, 2~7일 전에 틀린 문제와 비슷한 문제를 2개까지 다시 낸다.
  // 단순연산: 최근 2주에 가장 자주 틀린 셈(85% 아래)을 묶음마다 하나씩, 모두 4문제 더 낸다.
  // 영어: 다시 볼 때가 된 낱말과 새 낱말은 store.js의 cards가 고른다. 전에 틀린 낱말이 맨 먼저 나온다.
  // 국어: 최근 2주에 가장 약한 유형을 하나 더 내고, 신문에서 만난 낱말을 간격을 두고 다시 묻는다. 한국사는 점수가 없어 순서대로만 나아간다.
  function plan(st, k, shift, Eng) {
    const M = {}, KO = {}, CA = {}, used = {}, review = [];
    for (let i = 1; i <= 14; i++) {
      const d = st.s.days[shift(k, -i)]; if (!d) continue; const m = subject(d.math);
      const o = subject(d.kor); if (o) Object.keys(o.kinds).forEach((n) => { const z = KO[n] || (KO[n] = [0, 0]); z[0] += o.kinds[n][0]; z[1] += o.kinds[n][1]; });
      const ca = subject(d.calc); if (ca) Object.keys(ca.kinds).forEach((n) => { const z = CA[n] || (CA[n] = [0, 0]); z[0] += ca.kinds[n][0]; z[1] += ca.kinds[n][1]; });
      if (m) Object.keys(m.kinds).forEach((n) => { const z = M[n] || (M[n] = [0, 0]); z[0] += m.kinds[n][0]; z[1] += m.kinds[n][1]; }); ((d.math && d.math.again) || []).forEach((x) => { used[x] = 1; });
    }
    const low = (o) => Object.keys(o).map((n) => ({ k: n, n: o[n][1], rate: pct(o[n][0], o[n][1]) })).filter((x) => x.n >= 3 && x.rate < 70).sort((a, b) => a.rate - b.rate || b.n - a.n);
    for (let i = 7; i >= 2 && review.length < 2; i--) { const from = shift(k, -i), m = subject((st.s.days[from] || {}).math); if (m) m.wrong.forEach((w, j) => { const id = from + '|' + j; if (review.length < 2 && !used[id]) review.push({ id, from, k: w.k, lv: w.lv || 2, q: w.q }); }); }
    const V = st.s.vocab, C = st.cards(k, Eng.words), kor = low(KO).filter((x) => x.k !== 'k:fact')[0], ca1 = Object.keys(CA).map((n) => ({ k: n, n: CA[n][1], rate: pct(CA[n][0], CA[n][1]) })).filter((x) => x.n >= 5 && x.rate < 85).sort((a, b) => a.rate - b.rate)[0];
    return { kor: kor ? kor.k.slice(2) : '', korRate: kor ? kor.rate : null, calc: ca1 ? ca1.k : '', calcRate: ca1 ? ca1.rate : null, weak: low(M).slice(0, 2), review, words: C.filter((x) => V[x] && V[x].w), old: C.filter((x) => V[x] && !V[x].w), fresh: C.filter((x) => !V[x]) };
  }
  // 관리 화면에 보여 줄 다음 출제 계획. 오늘 것을 이미 시작했으면 내일 것을 계산한다.
  function next(st, U, Eng, Kor, Hist, Sci) {
    const t = U.dayKey(), D = st.s.days[t] || {}, tm = U.shift(t, 1), dm = !!D.math, de = !!(D.eng || D.english), V = st.s.vocab, a = plan(st, dm ? tm : t, U.shift, Eng), b = plan(st, de ? tm : t, U.shift, Eng), dk = !!D.kor, W = st.s.kw, o = plan(st, dk ? tm : t, U.shift, Eng), h = Hist.scenes[(st.s.hist || 0) % Hist.scenes.length], dc = !!D.calc, ca = plan(st, dc ? tm : t, U.shift, Eng), sc = Sci && Sci.scenes[(st.s.sci || 0) % Sci.scenes.length];
    return { dc, pc: { weak: ca.calc, rate: ca.calcRate }, ds: !!(D.sci && D.sci.done), ps: sc ? { t: sc.title, e: Sci.ERAS[sc.era].name, n: Math.min(st.s.sci || 0, Sci.scenes.length), total: Sci.scenes.length } : null, dm, de, dk, dh: !!(D.hist && D.hist.done), pk: { weak: o.kor, rate: o.korRate, words: Kor.due(W, dk ? tm : t).slice(0, 2), seen: Object.keys(W).length, known: Object.keys(W).filter((x) => W[x].b >= 4).length }, ph: { t: h.title, e: Hist.ERAS[h.era].name, n: Math.min(st.s.hist || 0, Hist.scenes.length), total: Hist.scenes.length }, pm: { weak: a.weak, review: a.review.map((x) => ({ from: x.from, k: x.k })) }, pe: { words: b.words, fresh: b.fresh, old: b.old, seen: Object.keys(V).length, known: Object.keys(V).filter((x) => V[x].b >= 4).length, total: Eng.words.length } };
  }
  // 어제보다 오래된 날의 문제 목록을 요약으로 바꾼다.
  function compact(st, today, shift) {
    const keep = shift(today, -1); let n = 0;
    Object.keys(st.s.days).forEach((k) => { if (k >= keep) return; ['math', 'calc', 'english', 'kor'].forEach((x) => { const b = st.s.days[k][x]; if (b && b.list) { const o = { done: !!b.done, best: b.best || 0, sum: subject(b) }; if (b.again) o.again = b.again; if (b.first !== undefined) o.first = b.first; st.s.days[k][x] = o; n++; } }); }); return n;
  }
  root.Report = { KOR, plan, next, day, days, monthOf, month, compact, subject, pct };
  if (typeof module !== 'undefined') module.exports = root.Report;
})(typeof window !== 'undefined' ? window : globalThis);
