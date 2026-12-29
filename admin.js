// 관리 화면. 패드의 관리자 모드와 휴대폰·PC 관리 페이지가 같이 쓴다.
(function (root) {
  const Report = root.Report, names = () => root.MathGen.NAMES;
  const esc = (t) => String(t === undefined || t === null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const won = (n) => Number(n).toLocaleString('ko-KR') + '원', kname = (k) => names()[k] || Report.KOR[k] || k, rate = (x) => (x && x.n ? `${Report.pct(x.first, x.n)}%` : '–'), WAIT = '<p class="empty">리포트를 가져오는 중이에요.</p>';
  const move = (m, n) => { const p = m.split('-').map(Number), d = new Date(p[0], p[1] - 1 + n, 1, 12); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
  // c: view(보는 날짜), today, shift, days(달) → 하루 목록(아직 없으면 null), level(유형), next(다음 출제)
  function report(c) {
    const v = c.view, m = v.rep === 'month', cur = m ? v.rm || c.today.slice(0, 7) : v.rd || c.today, last = m ? c.today.slice(0, 7) : c.today, p = cur.split('-').map(Number), name = m ? `${p[0]}년 ${p[1]}월` : `${p[1]}월 ${p[2]}일 ${'일월화수목금토'[new Date(p[0], p[1] - 1, p[2]).getDay()]}요일`;
    return `<div class="rhead"><div class="seg"><button class="${m ? '' : 'on'}" data-a="rtabs" data-v="day">일일</button><button class="${m ? 'on' : ''}" data-a="rtabs" data-v="month">월별</button></div><div class="rnav"><button data-a="rmove" data-v="-1" aria-label="이전">‹</button><h2>${name}</h2><button data-a="rmove" data-v="1" aria-label="다음" ${cur >= last ? 'disabled' : ''}>›</button></div></div>${m ? monthly(c, cur) : daily(c, cur)}${cur >= last && c.next ? nextPlan(c) : ''}`;
  }
  function act(view, a, v, today, shift) {
    if (a === 'rtabs') view.rep = v; if (a === 'rpick') { view.rep = 'day'; view.rd = v; }
    if (a === 'rmove') { if (view.rep === 'month') view.rm = move(view.rm || today.slice(0, 7), Number(v)); else view.rd = shift(view.rd || today, Number(v)); }
  }
  // 이 결과가 다음 문제에 어떻게 쓰이는지 보여 준다.
  function nextPlan(c) {
    const X = c.next, pm = X.pm, pe = X.pe, pk = X.pk, ph = X.ph, md = (k) => { const p = k.split('-').map(Number); return `${p[1]}월 ${p[2]}일`; }, w = (d) => (d ? '내일' : '오늘'), L = [];
    pm.weak.forEach((x) => L.push(`${w(X.dm)} 수학에 ${kname(x.k)} 문제를 2개 넣어요. 최근 2주 동안 한 번에 맞힌 비율이 ${x.rate}%예요.`));
    pm.review.forEach((x) => L.push(`${w(X.dm)} 수학에 ${md(x.from)}에 틀린 ${kname(x.k)} 문제와 비슷한 문제를 다시 내요.`));
    if (pe.words.length) L.push(`${w(X.de)} 영어에 틀렸던 낱말을 먼저 다시 봐요: ${pe.words.map(esc).join(', ')}`); if (pe.old.length) L.push(`${w(X.de)} 영어에 잊을 때쯤 된 낱말을 다시 봐요: ${pe.old.map(esc).join(', ')}`); if (pe.fresh.length) L.push(`${w(X.de)} 배울 새 영어 낱말: ${pe.fresh.map(esc).join(', ')}`);
    if (pk.weak) L.push(`${w(X.dk)} 국어에 ${kname('k:' + pk.weak)} 문제를 하나 더 내요. 최근 2주 동안 한 번에 맞힌 비율이 ${pk.rate}%예요.`); if (pk.words.length) L.push(`${w(X.dk)} 국어에 신문에서 만난 낱말을 다시 물어요: ${pk.words.map(esc).join(', ')}`); L.push(`${w(X.dh)} 한국사 이야기: ${esc(ph.e)}, ${esc(ph.t)}`);
    return `<h2>다음 학습에 이렇게 반영돼요</h2>${L.length ? `<ul class="plan">${L.map((x) => `<li>${x}</li>`).join('')}</ul>` : '<p>아직 따로 더 낼 문제가 없어서 골고루 내요.</p>'}<p>지금까지 만난 영어 낱말 ${pe.seen}개, 그중 잘 아는 낱말 ${pe.known}개 (전체 ${pe.total}개)</p><p>신문에서 만난 우리말 낱말 ${pk.seen}개, 그중 잘 아는 낱말 ${pk.known}개 · 한국사 이야기 ${ph.n} / ${ph.total}편</p><p class="note">수학 단계는 유형마다 두 번 이어서 맞히면 올라가고 두 번 이어서 틀리면 내려가요. 영어 낱말과 신문 낱말은 맞힐 때마다 1, 2, 4, 8, 16, 30일 뒤로 간격을 늘려 다시 나오고, 틀리면 다음 날 나와요. 한국사는 처음 배우는 과목이라 점수를 매기지 않아요.</p>`;
  }
  const tile = (n, v, t) => `<div class="tile"><small>${n}</small><b>${v}</b><small>${t}</small></div>`;
  const engBox = (e) => (e ? `<h2>영어 카드와 이야기</h2><p>낱말카드 ${e.words} / ${e.all}장 · 이야기 ${e.sdone ? '끝까지 읽었어요' : '아직이에요'} · 따라 말하기 ${e.said}번${e.score === null || e.score === undefined ? '' : ` · 말하기 점수 평균 ${e.score}점`}</p>${e.score === null || e.score === undefined ? '' : '<p class="note">말하기 점수는 패드가 알아들은 정도예요. 어린이 목소리는 잘못 알아들을 때가 있으니 참고만 해 주세요.</p>'}` : '');
  function daily(c, k) {
    const all = c.days(k.slice(0, 7)); if (!all) return WAIT;
    const d = all.filter((x) => x.day === k)[0] || { habits: [] }, sub = (x, all) => (x ? (x.done ? '모두 끝냈어요' : `${x.n}문제까지 풀었어요`) : all), one = (x) => (x ? `${x.first} / ${x.n}` : '–');
    if (!d.math && !d.english && !d.eng && !d.think && !d.news && !d.hist && !d.attend && !d.focus && !d.won && !d.habits.length && !d.brush) return '<p class="empty">이날은 기록이 없어요.</p>';
    const W = (x, n) => (x && x.wrong.length ? `<h2>${n}에서 다시 푼 문제</h2>${x.wrong.map((w) => `<div class="wq"><small>${esc(kname(w.k))}</small><p>${esc(w.q)}</p><b>정답 ${esc(w.a)}${w.key && w.key !== w.a ? ` (${esc(w.key)})` : ''}</b><span>${w.miss}번 틀리고 ${w.ok ? '맞혔어요' : '아직 못 풀었어요'}</span></div>`).join('')}` : x && x.done ? `<h2>${n}</h2><p>모든 문제를 한 번에 맞혔어요.</p>` : '');
    return `<p class="note">숫자는 한 번에 맞힌 문제 수예요.</p><div class="tiles">${tile('수학', one(d.math), sub(d.math, '안 풀었어요'))}${tile('영어', one(d.english), sub(d.english, '안 풀었어요'))}${tile('국어 (신문)', one(d.news), d.news ? (d.news.done ? '모두 끝냈어요' : '읽는 중이에요') : '안 읽었어요')}${tile('집중', d.focus + '회', `양치 ${d.brush}번`)}</div>${W(d.math, '수학')}${d.news && d.news.n ? W(d.news, '국어') : ''}${W(d.english, '영어')}${engBox(d.eng)}${d.think ? `<h2>오늘 쓴 글</h2><div class="wq"><small>${esc(d.think.kind)} · ${esc(d.think.q)}</small>${d.think.p.map((x, i) => `<p><small>${esc(d.think.t[i])}</small><br>${esc(x)}</p>`).join('')}</div>` : ''}${d.hist ? `<h2>한국사 이야기</h2><p>${esc(d.hist.e)}, ${esc(d.hist.t)} · ${d.hist.done ? '끝까지 읽었어요' : '읽는 중이에요'}</p>` : ''}<h2>생활</h2><p>${d.attend ? '출석했어요' : '출석 도장은 없어요'} · 습관 ${d.habits.length ? esc(d.habits.join(', ')) : '없음'} · 스타 ${d.stars}개 · 승인한 용돈 ${won(d.won)}</p>`;
  }
  function monthly(c, m) {
    const pre = move(m, -1), a = c.days(m), b = c.days(pre); if (!a || !b) return WAIT;
    const o = Report.monthOf(m, a), p = m.split('-').map(Number), before = Report.monthOf(pre, b), by = {}; if (!o.days.length) return '<p class="empty">이달은 기록이 없어요.</p>'; o.days.forEach((d) => { by[d.day] = d; });
    const diff = (x) => { if (o[x].rate === null) return '기록 없음'; if (before[x].rate === null) return `${o[x].n}문제`; const g = o[x].rate - before[x].rate; return g ? `지난달보다 ${Math.abs(g)}%p ${g > 0 ? '올랐어요' : '내렸어요'}` : '지난달과 같아요'; };
    const n = new Date(p[0], p[1], 0).getDate(), lead = (new Date(p[0], p[1] - 1, 1).getDay() + 6) % 7, cell = (i) => { const k = `${m}-${String(i).padStart(2, '0')}`, d = by[k]; return `<button class="cd ${d && (d.math || d.english || d.news || d.hist) ? 'on' : ''}" ${d ? `data-a="rpick" data-v="${k}"` : 'disabled'}><b>${i}</b>${d && d.math ? `<small>수 ${d.math.first}/${d.math.n}</small>` : ''}${d && d.english ? `<small>영 ${d.english.first}/${d.english.n}</small>` : ''}${d && d.news && d.news.done ? `<small>${d.news.n ? `국 ${d.news.first}/${d.news.n}` : '신문'}</small>` : ''}</button>`; };
    const lv = (k) => (c.level(k) ? ` <small>지금 ${c.level(k)}단계</small>` : '');
    return `<div class="tiles">${tile('공부한 날', o.study + '일', `모두 끝낸 날 ${o.full}일`)}${tile('수학 한 번에', rate(o.math), diff('math'))}${tile('영어 한 번에', rate(o.english), diff('english'))}${tile('신문', o.news.days + '일', `국어 한 번에 ${rate(o.news)}`)}</div>
      <h2>날짜별 결과</h2><p class="note">한 번에 맞힌 수예요. 날짜를 누르면 그날 리포트를 볼 수 있어요.</p><div class="cal">${'월화수목금토일'.split('').map((x) => `<i>${x}</i>`).join('')}${'<span></span>'.repeat(lead)}${Array.from({ length: n }, (_, i) => cell(i + 1)).join('')}</div>
      ${o.kor.length ? `<h2>국어 유형별</h2>${o.kor.map((x) => `<div class="row"><span>${esc(kname(x.k))}</span><div class="bar"><i style="width:${x.rate}%"></i></div><b>${x.rate}% <small>(${x.n}문제 중 ${x.first})</small></b></div>`).join('')}` : ''}<h2>수학 유형별</h2>${o.kinds.length ? `<p class="note">어려워한 유형이 위에 있어요.</p>${o.kinds.map((x) => `<div class="row"><span>${esc(kname(x.k))}${lv(x.k)}</span><div class="bar"><i style="width:${x.rate}%"></i></div><b>${x.rate}% <small>(${x.n}문제 중 ${x.first})</small></b></div>`).join('')}` : '<p>아직 푼 문제가 없어요.</p>'}
      <h2>자주 틀린 영어</h2><p>${o.words.length ? o.words.map((x) => `${esc(x.k)} ${x.n}번`).join(' · ') : '틀린 영어가 없어요.'}</p><h2>이야기와 글쓰기</h2><p>한국사 이야기 ${o.hist.length}편${o.hist.length ? `: ${o.hist.map(esc).join(', ')}` : ''}</p><p>영어 이야기 ${o.stories}편 · 따라 말하기 ${o.said}번 · 글쓰기 ${o.think}편</p><h2>생활</h2><p>출석 ${o.attend}일 · 집중 ${o.focus}회 · 스타 ${o.stars}개 · 승인한 용돈 ${won(o.won)}</p>`;
  }

  // ---- 설정
  function form(S) {
    const f = S.mathMin || 2, n = (id, l, v, u) => `<label class="n">${l}<span><input id="${id}" inputmode="numeric" value="${v}">${u}</span></label>`; return `<h2>수학 난이도</h2><div class="seg">${[[1, '기본부터'], [2, '심화'], [3, '최상위']].map((x) => `<button class="${f === x[0] ? 'on' : ''}" data-a="mathmin" data-v="${x[0]}">${x[1]}</button>`).join('')}</div><p class="note">고른 단계 아래로는 내려가지 않아요. 다음에 시작하는 수학 퀘스트부터 바뀌어요.</p><h2>용돈 한도</h2><div class="ns">${n('dailyCap', '하루', S.dailyCap, '원')}${n('weeklyCap', '일주일 (월~일)', S.weeklyCap, '원')}</div><h2>용돈 퀘스트</h2><p class="note">한 줄에 하나씩, 그림과 이름과 금액을 띄어 쓰세요.</p><textarea id="cb" rows="7">${esc(S.chores.map((h) => `${h.icon} ${h.name} ${h.price}`).join('\n'))}</textarea><h2>스타 기준</h2><div class="ns">${[['attend', '출석'], ['news', '신문'], ['think', '글쓰기'], ['math', '수학'], ['english', '영어'], ['hist', '한국사'], ['focus', '집중 1회'], ['brush', '양치 1회'], ['habit', '습관 1개'], ['game', '미니게임'], ['chest', '보물상자']].map((x) => n('s_' + x[0], x[1], S.stars[x[0]], '개')).join('')}</div><h2>집중 타이머</h2><div class="ns">${n('focusMin', '집중', S.focusMin, '분')}${n('breakMin', '휴식', S.breakMin, '분')}${n('focusMax', '스타 주는 횟수', S.focusMax, '회')}</div><h2>매일 습관 (스타)</h2><p class="note">한 줄에 하나씩, 그림과 이름 사이를 띄어 쓰세요. 5개까지예요.</p><textarea id="hb" rows="5">${esc(S.habits.map((h) => h.icon + ' ' + h.name).join('\n'))}</textarea>`;
  }
  const LIM = { dailyCap: [0, 100000], weeklyCap: [0, 700000], focusMin: [1, 90], breakMin: [1, 60], focusMax: [0, 10] }, STARS = ['attend', 'news', 'think', 'math', 'english', 'hist', 'focus', 'brush', 'habit', 'game', 'chest'];
  const list = (x, old, c) => x.map((h, i) => { const o = old.filter((y) => y.name === h.name)[0], r = { id: o ? o.id : c + Date.now() + i, icon: h.icon, name: h.name }; if (c === 'c') r.price = h.price; return r; });
  // 화면에 적은 값을 읽는다. 틀린 곳이 있으면 err에 이유를 담는다.
  function read(val, S) {
    const g = (id, lo, hi) => { const x = Number(val(id)); if (val(id) === '' || !Number.isInteger(x) || x < lo || x > hi) throw 0; return x; }, n = { stars: {} };
    try { Object.keys(LIM).forEach((k) => { n[k] = g(k, LIM[k][0], LIM[k][1]); }); STARS.forEach((k) => { n.stars[k] = g('s_' + k, 0, 1000); }); } catch (e) { return { err: '숫자를 확인해 주세요. 시간은 1분부터예요.' }; }
    const lines = (id, max) => val(id).split('\n').map((l) => l.trim()).filter(Boolean).slice(0, max); let bad = '';
    const chores = lines('cb', 12).map((l) => { const m = l.match(/^(?:(\S+)\s+)?(.+?)\s+([\d,]+)원?$/), price = m ? Number(m[3].replace(/,/g, '')) : 0; if (!m || !(price > 0) || price > 100000) { bad = l; return null; } const pic = m[1] && !/[가-힣a-zA-Z0-9]/.test(m[1]); return { icon: pic ? m[1] : '🧹', name: (pic || !m[1] ? m[2] : m[1] + ' ' + m[2]).slice(0, 20), price }; });
    if (bad) return { err: `용돈 퀘스트 줄 끝에 금액을 적어 주세요: ${bad}` };
    n.chores = list(chores, S.chores, 'c'); n.habits = list(lines('hb', 5).map((l) => { const j = l.indexOf(' '), pic = j > 0 && !/[가-힣a-zA-Z0-9]/.test(l.slice(0, j)); return { icon: pic ? l.slice(0, j) : '⭐', name: (pic ? l.slice(j + 1) : l).slice(0, 20) }; }), S.habits, 'h');
    return { n };
  }
  // 밖에서 온 설정은 정해 둔 항목과 범위만 받는다. 하나라도 어긋나면 모두 버린다.
  function clean(x, S) {
    const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi, txt = (t, n) => typeof t === 'string' && t.trim() && t.length <= n; if (!x || typeof x !== 'object' || !x.stars || !Array.isArray(x.chores) || !Array.isArray(x.habits) || x.chores.length > 12 || x.habits.length > 5) return null;
    const n = { stars: {} }; if (!int(x.mathMin, 1, 3)) return null; n.mathMin = x.mathMin;
    for (const k of Object.keys(LIM)) { if (!int(x[k], LIM[k][0], LIM[k][1])) return null; n[k] = x[k]; } for (const k of STARS) { if (!int(x.stars[k], 0, 1000)) return null; n.stars[k] = x.stars[k]; }
    if (!x.chores.every((h) => h && txt(h.name, 20) && txt(h.icon, 16) && int(h.price, 1, 100000)) || !x.habits.every((h) => h && txt(h.name, 20) && txt(h.icon, 16))) return null;
    n.chores = list(x.chores, S.chores, 'c'); n.habits = list(x.habits, S.habits, 'h'); return n;
  }
  root.Admin = { report, act, form, read, clean, move };
  if (typeof module !== 'undefined') module.exports = root.Admin;
})(typeof window !== 'undefined' ? window : globalThis);
