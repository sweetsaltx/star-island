// 휴대폰과 PC에서 쓰는 관리 페이지. 패드가 올린 암호문을 이 기기에서만 풀어 보여 준다.
(function () {
  'use strict';
  const $ = (q) => document.querySelector(q), app = $('#app'), layer = $('#layer');
  const esc = (t) => String(t === undefined || t === null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const won = (n) => Number(n).toLocaleString('ko-KR') + '원', md = (k) => { const p = k.split('-').map(Number); return `${p[1]}월 ${p[2]}일`; };
  const get = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 저장이 막혀도 이번에는 쓸 수 있다 */ } };
  const today = () => { const d = new Date(), z = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; };
  const pairOf = (h) => { const m = String(h).match(/^#pair=([\w-]{43})$/); return m ? m[1] : ''; }, asked = pairOf(location.hash);
  const fromUrl = Link.parse(location.hash); let link = fromUrl || get('link'); if (link && !(Link.validDb(link.db) && Link.validKey(link.k))) link = null;
  const old = get('link'); let out = old && link && old.k === link.k ? get('out') || {} : {}; if (link) { put('link', link); put('out', out); }
  let data = null, net = '', err = {}, amt = {}, chk = {}, give = { a: '', m: '' }, busy = false, tab = 'ok', view = {}, reps = {}, dirty = false, note = '', gnote = '', pairKey = '', pairT = 0;
  const Cfg = window.BoardCfg || {}, shift = (k, n) => { const p = k.split('-').map(Number), d = new Date(p[0], p[1] - 1, p[2] + n, 12), z = (x) => String(x).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; };

  // 결재를 보내고, 패드가 처리했다고 알려 올 때까지 들고 있는다.
  async function flush(id) { const c = out[id], l = link; await Link.call(l, '/cmd/' + id, 'PUT', await Link.seal(l.k, 'cmd', c)); }
  async function load() {
    if (!link || busy) return; busy = true; const l = link;
    try {
      const t = await Link.call(l, '/state'); if (t === null) { data = null; net = 'empty'; }
      else {
        let d; try { d = await Link.open(l.k, 'state', t); } catch (e) { d = null; } if (!d) net = 'key'; else {
          data = d; net = '';
          Object.keys(out).forEach((id) => { const a = d.acks[id], r = d.reqs.filter((x) => x.id === id)[0]; if (a && a.n === out[id].n) { if (out[id].a === 'give') gnote = a.r === 'ok' ? `${won(out[id].amount)}을 통장에 넣었어요.` : '패드에서 넣지 못했어요. 패드 앱이 최신인지 확인해 주세요.'; else if (id === 'settings') note = a.r === 'ok' ? '패드에 저장됐어요.' : '패드에서 저장하지 못했어요. 값을 확인해 주세요.'; else if (a.r !== 'ok') err[id] = a.r === 'cap' ? '한도를 넘어서 패드가 처리하지 않았어요. 금액을 줄여 주세요.' : '패드에서 처리하지 못했어요. 다시 확인해 주세요.'; delete out[id]; } else if (id !== 'settings' && out[id].a !== 'give' && (!r || r.status !== 'pending')) delete out[id]; }); put('out', out);
          const ids = Object.keys(out); if (ids.length) { const c = (await Link.call(l, '/cmd')) || {}; for (const id of ids) if (!c[id] && out[id]) await flush(id); }
          if (tab === 'rep') await months(l);
        }
      }
    } catch (e) { net = 'off'; }
    busy = false; if (!layer.innerHTML && !(tab === 'set' && dirty && data && !net) && !(document.activeElement && document.activeElement.tagName === 'INPUT')) render();
  }
  // 보고 있는 달과 그 전달의 리포트를 가져온다. 바뀌지 않았으면 다시 받지 않는다.
  async function months(l) {
    const m = view.rep === 'month' ? view.rm || today().slice(0, 7) : (view.rd || today()).slice(0, 7);
    for (const x of view.rep === 'month' ? [m, Admin.move(m, -1)] : [m]) {
      const h = (data.reps || {})[x] || ''; if (reps[x] && reps[x].h === h) continue; let d = [];
      if (h) { const t = await Link.call(l, '/rep/' + x); if (t !== null) d = await Link.open(l.k, 'rep:' + x, t); } if (l !== link) return; reps[x] = { h, d };
    }
  }
  async function send(id, a, more) {
    delete err[id]; const n = Date.now() + '-' + Math.random().toString(36).slice(2, 8); out[id] = Object.assign({ req: id, a, n }, more); put('out', out); render();
    try { await flush(id); } catch (e) { net = 'off'; render(); } setTimeout(load, 4000);
  }
  function ago(t) { const m = Math.max(0, Math.round((Date.now() - t) / 60000)); return m < 1 ? '방금 전' : m < 60 ? m + '분 전' : m < 1440 ? Math.floor(m / 60) + '시간 전' : Math.floor(m / 1440) + '일 전'; }
  function card(r) {
    const w = out[r.id], c = chk[r.id] || {}, I = r.items || [], id = esc(r.id), left = I.filter((_, i) => c[i] === undefined).length, sum = I.reduce((a, x, i) => a + (c[i] ? x.price : 0), 0), v = amt[r.id] === undefined ? Math.min(sum, r.left) : amt[r.id];
    const items = I.map((i, n) => `<div class="cr"><span>${esc(i.icon)} ${esc(i.name)}</span><b>${won(i.price)}</b></div>${w ? '' : `<div class="yn"><button class="${c[n] === true ? 'y' : ''}" data-a="chk" data-id="${id}" data-n="${n}" data-z="1">했어요</button><button class="${c[n] === false ? 'n' : ''}" data-a="chk" data-id="${id}" data-n="${n}" data-z="">안 했어요</button></div>`}`).join('');
    let act;
    if (w) act = `<p class="wait">${w.a === 'approve' ? won(w.amount) + ' 승인' : w.a === 'pay' ? (r.min ? '승인' : r.type === 'gift' ? '좋아요' : '지급 완료') : '반려'}을 보냈어요. 패드가 켜져 있으면 곧 처리돼요.</p>`;
    else if (r.type === 'earn' && (left || !sum)) act = `<p class="left">${left ? `집안일마다 했는지 확인해 주세요. ${left}개 남았어요.` : '한 일이 없어서 줄 용돈이 없어요.'}</p><div class="act"><button data-a="no" data-id="${id}">${left ? '전부 반려' : '이유 적고 반려'}</button></div>`;
    else if (r.type === 'earn') act = `<div class="amt"><button data-a="step" data-id="${esc(r.id)}" data-v="-100" aria-label="100원 줄이기">−</button><input id="v_${esc(r.id)}" data-id="${esc(r.id)}" inputmode="numeric" maxlength="6" value="${v}" aria-label="승인 금액"><button data-a="step" data-id="${esc(r.id)}" data-v="100" aria-label="100원 늘리기">+</button></div><p class="left">이날 줄 수 있는 돈 ${won(r.left)}</p><div class="act"><button data-a="no" data-id="${esc(r.id)}">반려</button><button class="pri" data-a="yes" data-id="${esc(r.id)}">승인</button></div>`;
    else if (r.type === 'gift') act = `<div class="act"><button data-a="no" data-id="${id}">${r.min ? '반려' : '이번엔 어려워요'}</button><button class="pri" data-a="pay" data-id="${id}">${r.min ? '승인' : '좋아요'}</button></div>`;
    else act = `<div class="act"><button data-a="no" data-id="${esc(r.id)}">반려</button><button class="pri" data-a="pay" data-id="${esc(r.id)}">돈을 줬어요</button></div>`;
    return `<section class="card"><p class="day">${md(r.day)} · ${r.type === 'earn' ? '용돈 기안' : r.min ? '게임 시간 교환' : r.type === 'gift' ? '스타 쿠폰' : '출금 기안'}</p>${items}${r.type === 'gift' ? `<div class="cr"><span>${esc(r.icon || '🎁')} ${esc(r.memo)}</span><b>${r.tick ? '선물 쿠폰' : `★ ${r.amount}`}</b></div><p class="left">${r.min ? '승인하면 아이가 패드에서 게임 시계를 켤 수 있어요. 반려하면' : '어렵다고 하면'} ${r.tick ? '선물 쿠폰은' : '스타는'} 아이에게 돌아가요.</p>` : r.type === 'out' ? `<div class="cr"><span>${esc(r.memo)}</span><b>${won(r.amount)}</b></div>` : r.memo ? `<p class="memo">${esc(r.memo)}</p>` : ''}${act}${err[r.id] ? `<p class="err">${err[r.id]}</p>` : ''}</section>`;
  }
  const wide = () => window.matchMedia('(min-width:900px)').matches;
  // PC는 QR을 보여 주고 기다린다. 이미 연결한 휴대폰이 열쇠를 한 번만 쓰는 암호로 싸서 넘겨준다.
  function setup(t) {
    if (wide() && Cfg.db && !link) {
      if (!pairKey) { pairKey = Link.newKey(); pairT = Date.now(); }
      app.innerHTML = `<main class="mid pc"><img src="think.webp" alt=""><h1>휴대폰으로 이 QR을 비춰 주세요</h1><p>패드와 이미 연결한 휴대폰이어야 해요. 휴대폰에서 ‘연결’을 누르면 여기가 열려요.</p><div class="qr">${QR.svg(location.origin + location.pathname + '#pair=' + pairKey)}</div><details><summary>연결 주소로 들어가기</summary><input id="code" placeholder="연결 주소 붙여 넣기" autocomplete="off"><button class="pri" data-a="paste">연결하기</button></details></main>`; return;
    }
    app.innerHTML = `<main class="mid"><img src="think.webp" alt=""><h1>${t || '패드와 연결해 주세요'}</h1><p>패드의 관리자 모드에서 ‘패드·용돈 관리’를 열고 ‘휴대폰·PC 연결’의 QR을 휴대폰 카메라로 비춰 주세요.</p><input id="code" placeholder="연결 주소를 붙여 넣어도 돼요" autocomplete="off"><button class="pri" data-a="paste">연결하기</button>${link ? '<button class="quiet" data-a="forget">이 기기에서 연결 지우기</button>' : ''}</main>`;
  }
  async function pairWait() {
    if (link || !pairKey || !Cfg.db) return; if (Date.now() - pairT > 600000) { pairKey = ''; return setup(); }
    try { const g = await Link.take(Cfg.db, pairKey); if (!g || link) return; pairKey = ''; use(g); } catch (e) { /* 다음에 다시 본다 */ }
  }
  function use(l) { link = l; out = {}; data = null; net = ''; reps = {}; err = {}; put('link', l); put('out', out); render(); load(); }
  function okTab() {
    const P = data.reqs.filter((r) => r.status === 'pending'), H = data.reqs.filter((r) => r.status !== 'pending').reverse().slice(0, 8), D = data.days.filter((d) => d.day === today())[0], ok = (v, n) => `<span class="${v ? 'ok' : ''}">${v ? '✓ ' : ''}${n}</span>`, c = (v) => `<td class="${v ? 'y' : 'n'}">${v ? (v === true ? '✓' : v) : '–'}</td>`;
    return `<div class="two"><div>${P.map(card).join('') || '<section class="card"><p class="empty">결재할 기안이 없어요.</p></section>'}
      <h2>지난 결재</h2><section class="card hist">${H.length ? H.map((r) => `<div class="line"><span>${esc(r.items ? r.items.filter((i) => !i.no).map((i) => i.name).join(', ') : r.memo)}${r.items && r.items.some((i) => i.no) ? `<small class="why">안 한 일: ${esc(r.items.filter((i) => i.no).map((i) => i.name).join(', '))}</small>` : ''}${r.why ? `<small class="why">${esc(r.why)}</small>` : ''}</span><b>${r.tick ? '선물 쿠폰' : r.type === 'gift' ? `★ ${r.amount}` : won(r.paid || r.amount)}<i class="st ${r.status}">${r.status === 'rejected' ? '반려' : r.min ? '승인' : r.type === 'gift' ? '좋아요' : r.type === 'out' ? '지급' : '승인'}</i></b></div>`).join('') : '<p>아직 없어요.</p>'}</section></div>
      <div><h2 class="first">오늘 한 일</h2><section class="card">${D ? `<div class="today">${ok(D.attend, '출석')}${ok(D.news, '신문')}${D.deep === undefined ? ok(D.math, '수학') : ok(D.calc, '단순연산') + ok(D.deep, '심화 수학')}${ok(D.english, '영어')}${ok(D.hist, '역사')}${D.sci === undefined ? '' : ok(D.sci, '과학')}${ok(D.brush, `양치 ${Math.min(2, D.brush)}/2`)}${D.rt === undefined ? '' : ok(D.rt, `루틴 ${D.rt}/2`) + ok(D.diary, '일기')}${D.pen === undefined ? '' : ok(D.pen, '글씨')}${D.code === undefined ? '' : ok(D.code, '코딩')}</div>` : '<p>오늘은 아직 패드 소식이 없어요.</p>'}</section>
      <h2>최근 7일</h2><section class="card"><table><tr><th>날짜</th><th>출석</th><th>신문</th><th>수학</th><th>영어</th><th>역사</th><th>과학</th><th>양치</th></tr>${data.days.map((d) => `<tr><td>${md(d.day)}</td>${c(d.attend)}${c(d.news)}${c(d.math)}${c(d.english)}${c(d.hist)}${c(d.sci)}${c(d.brush)}</tr>`).join('')}</table></section></div></div>`;
  }
  // 용돈 넣기와 용돈기입장. 잔액은 패드가 알려 온 값만 보여 준다.
  function wonTab() {
    const M = data.money; if (!M) return '<section class="card"><p class="empty">패드 앱을 업데이트하면 여기에서 용돈을 넣고 용돈기입장을 볼 수 있어요.</p></section>';
    const W = Object.keys(out).filter((id) => out[id].a === 'give').map((id) => out[id]), ms = Object.keys(M.sums).concat(today().slice(0, 7)).filter((x, i, a) => a.indexOf(x) === i).sort(), m = ms.includes(view.wm) ? view.wm : today().slice(0, 7), at = ms.indexOf(m), S = M.sums[m] || { in: 0, out: 0 }, R = M.rows.filter((x) => x.day.slice(0, 7) === m).reverse(), mv = (i, t, n) => `<button data-a="wmon" data-v="${ms[i] || ''}" aria-label="${n}" ${ms[i] ? '' : 'disabled'}>${t}</button>`;
    return `<div class="two"><div><section class="card"><div class="tiles"><div class="tile"><small>통장</small><b>${won(M.bank)}</b></div><div class="tile"><small>아이 지갑</small><b>${won(M.purse)}</b></div></div><h2>용돈 넣기</h2><div class="quick">${[500, 1000, 5000, 10000].map((v) => `<button data-a="gadd" data-v="${v}">+${v.toLocaleString('ko-KR')}</button>`).join('')}</div><div class="amt"><input id="ga" inputmode="numeric" maxlength="7" placeholder="금액" aria-label="넣을 금액" value="${esc(give.a)}"></div><input id="gm" class="full" maxlength="20" placeholder="아이에게 보일 말 (예: 세뱃돈)" value="${esc(give.m)}"><p id="gerr" class="err"></p><button class="pri save" data-a="give">통장에 넣기</button>${W.map((w) => `<p class="wait">${won(w.amount)}을 보냈어요. 패드가 켜져 있으면 곧 들어가요.</p>`).join('')}${gnote ? `<p class="wait">${gnote}</p>` : ''}<p class="note">집안일 한도와 따로 들어가요. 잘못 넣었으면 패드의 관리자 모드에서 뺄 수 있어요.</p></section></div>
      <div><section class="card hist"><div class="rnav wnav">${mv(at - 1, '‹', '앞 달')}<h2>${Number(m.slice(5))}월 용돈기입장</h2>${mv(at + 1, '›', '다음 달')}</div><div class="tiles"><div class="tile"><small>받은 돈</small><b>${won(S.in)}</b></div><div class="tile"><small>쓴 돈</small><b>${won(S.out)}</b></div></div>${R.map((x) => `<div class="line"><span>${esc(x.memo)}<small class="why">${Number(x.day.slice(8))}일 · ${esc(x.cat)} · 남은 돈 ${won(x.left)}</small></span><b class="${x.amount < 0 ? 'minus' : 'plus'}">${x.amount > 0 ? '+' : ''}${won(x.amount)}</b></div>`).join('') || `<p class="empty">${S.in || S.out ? '오래된 기록은 패드에서 볼 수 있어요.' : '이달에는 아직 기록이 없어요.'}</p>`}<p class="note">쓴 돈은 아이가 패드에 직접 적은 내용이에요. 최근 60줄까지 보여요.</p></section></div></div>`;
  }
  const repTab = () => `<section class="card rep">${Admin.report({ view, today: today(), shift, days: (m) => (reps[m] ? reps[m].d : null), level: (k) => (data.skill || {})[k], next: data.next })}</section>`;
  function setTab() {
    const w = out.settings, S = w ? w.set : data.set, bk = Math.max.apply(null, [0].concat(Object.keys(data.baks || {}).map((x) => data.baks[x]))); return `<section class="card set">${Admin.form(S)}<p id="serr" class="err"></p>${w ? '<p class="wait">설정을 보냈어요. 패드가 켜져 있으면 곧 저장돼요.</p>' : note ? `<p class="wait">${note}</p>` : ''}<button class="pri save" data-a="saveset" ${w ? 'disabled' : ''}>설정 저장</button><p class="note">잠금 풀기, 비밀번호, 와이파이, 용돈 빼기, 기록 되돌리기는 패드에서만 할 수 있어요.</p></section><section class="card"><h2>기록 백업</h2><p>${bk ? `마지막 백업 ${ago(bk)}` : '아직 백업이 없어요.'}</p><p class="note">패드 기록을 잠근 채로 일주일 치 보관해요. 패드를 초기화하면 새 패드의 첫 화면에서 ‘전에 쓰던 기록 불러오기’를 누르고, 연결된 이 휴대폰으로 QR을 비추면 돼요. 연결된 기기가 하나도 없으면 되찾을 수 없으니 휴대폰과 PC 둘 다 연결해 두세요.</p></section><button class="quiet" data-a="forget">이 기기에서 연결 지우기</button>`;
  }
  function render() {
    if (!link) return setup(); if (net === 'key') return setup('열쇠가 맞지 않아요'); if (net === 'empty') return setup('연결이 끊어졌어요');
    if (!data) { app.innerHTML = `<main class="mid"><img src="idle.webp" alt=""><h1>${net === 'off' ? '인터넷에 연결되지 않았어요' : '소식을 가져오는 중이에요'}</h1></main>`; return; }
    const todo = data.reqs.filter((r) => r.status === 'pending' && !out[r.id]).length, T = [['ok', '결재함'], ['won', '용돈'], ['rep', '리포트'], ['set', '설정']], h = { ok: todo ? `결재할 기안 ${todo}건` : '결재할 기안이 없어요', won: '용돈', rep: '학습 리포트', set: '설정' }[tab];
    app.innerHTML = `<div class="shell"><nav><div class="logo"><img src="icon.png" alt="">별섬 관리</div>${T.map((x) => `<button class="${tab === x[0] ? 'on' : ''}" data-a="tab" data-v="${x[0]}">${x[1]}${x[0] === 'ok' && todo ? `<i>${todo}</i>` : ''}</button>`).join('')}</nav><main><header><img src="${todo ? 'idle' : 'happy'}.webp" alt=""><div><h1>${h}</h1><small>${net === 'off' ? '인터넷이 끊겨 예전 소식을 보여 줘요 · ' : ''}패드 소식 ${ago(data.t)}</small></div></header>${{ ok: okTab, won: wonTab, rep: repTab, set: setTab }[tab]()}</main></div>`;
  }
  const close = () => { layer.innerHTML = ''; render(); }, req = (id) => data.reqs.filter((r) => r.id === id)[0];
  const val = (id) => $('#' + id).value.trim();
  const rep = (a) => (b) => { Admin.act(view, a, b.dataset.v, today(), shift); render(); if (a === 'rpick') window.scrollTo(0, 0); load(); };
  const A = {
    tab(b) { tab = b.dataset.v; dirty = false; note = ''; gnote = ''; render(); window.scrollTo(0, 0); load(); }, rtabs: rep('rtabs'), rmove: rep('rmove'), rpick: rep('rpick'),
    mathmin(b) { dirty = true; b.parentNode.querySelectorAll('button').forEach((x) => { x.className = x === b ? 'on' : ''; }); },
    wmon(b) { view.wm = b.dataset.v; render(); },
    gadd(b) { give.a = String(Math.min(100000, (Number(give.a) || 0) + Number(b.dataset.v))); $('#ga').value = give.a; },
    give() { const a = Number(give.a.replace(/,/g, '')), m = give.m.trim(); if (!Number.isInteger(a) || a < 100 || a > 100000) { $('#gerr').textContent = '100원부터 100,000원까지 숫자로 적어 주세요.'; return; } layer.innerHTML = `<div class="shade"><div class="sheet"><h2>${won(a)}을 넣을까요?</h2><p>통장에 보이는 말: ${esc(m || '부모님이 준 용돈')}</p><div class="act"><button data-a="close">취소</button><button class="pri" data-a="giveok" data-v="${a}">넣기</button></div></div></div>`; },
    giveok(b) { const a = Number(b.dataset.v), m = give.m.trim(); layer.innerHTML = ''; give = { a: '', m: '' }; gnote = ''; send('give-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8), 'give', { amount: a, memo: m }); },
    saveset() { const x = Admin.read(val, data.set); if (x.err) { $('#serr').textContent = x.err; return; } x.n.mathMin = Number(($('[data-a=mathmin].on') || { dataset: { v: 2 } }).dataset.v); dirty = false; note = ''; send('settings', 'set', { set: x.n }); },
    async pairok() { const k = asked; layer.innerHTML = ''; const back = () => history.replaceState(null, '', Link.url(location.pathname, link)); try { await Link.call({ db: link.db, k }, '/state', 'PUT', await Link.seal(k, 'pair', { db: link.db, k: link.k })); back(); say('연결했어요', 'QR이 떠 있던 화면이 곧 바뀌어요.'); } catch (e) { say('연결하지 못했어요', '인터넷을 확인하고 QR을 다시 비춰 주세요.'); } },
    chk(b) { const id = b.dataset.id; (chk[id] = chk[id] || {})[b.dataset.n] = !!b.dataset.z; delete amt[id]; delete err[id]; render(); },
    step(b) { const i = $('#v_' + b.dataset.id), r = req(b.dataset.id), v = Math.max(100, Math.min(r.left, (Number(i.value) || 0) + Number(b.dataset.v))); amt[r.id] = i.value = v; },
    yes(b) { const r = req(b.dataset.id), v = Number($('#v_' + r.id).value); if (!Number.isInteger(v) || v <= 0) { err[r.id] = '금액을 숫자로 적어 주세요.'; return render(); } if (v > r.left) { err[r.id] = `이날은 ${won(r.left)}까지 줄 수 있어요.`; return render(); } delete amt[r.id]; const c = chk[r.id]; send(r.id, 'approve', { amount: v, no: r.items.map((_, i) => i).filter((i) => !c[i]) }); },
    pay(b) { send(b.dataset.id, 'pay'); },
    no(b) { layer.innerHTML = `<div class="shade"><div class="sheet"><h2>반려하기</h2><input id="why" maxlength="40" placeholder="아이에게 보일 이유"><div class="act"><button data-a="close">취소</button><button class="pri" data-a="nook" data-id="${esc(b.dataset.id)}">반려</button></div></div></div>`; $('#why').focus(); },
    nook(b) { const w = $('#why').value.trim(); layer.innerHTML = ''; send(b.dataset.id, 'reject', { why: w }); }, close,
    paste() { const l = Link.parse($('#code').value); if (!l) return alert('연결 주소가 올바르지 않아요.'); use(l); },
    forget() { layer.innerHTML = '<div class="shade"><div class="sheet"><h2>이 기기에서 지울까요?</h2><p>다시 보려면 패드의 QR을 비춰야 해요. 패드의 기록은 그대로 있어요.</p><div class="act"><button data-a="close">취소</button><button class="pri" data-a="forgetok">지우기</button></div></div></div>'; },
    forgetok() { try { localStorage.removeItem('link'); localStorage.removeItem('out'); } catch (e) { /* 없음 */ } link = data = null; out = {}; net = ''; reps = {}; tab = 'ok'; view = {}; history.replaceState(null, '', location.pathname); close(); },
  };
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b) A[b.dataset.a](b); });
  document.addEventListener('input', (e) => { if (tab === 'set') dirty = true; if (e.target.id === 'ga') give.a = e.target.value; if (e.target.id === 'gm') give.m = e.target.value; if (e.target.dataset.id) amt[e.target.dataset.id] = e.target.value; });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) load(); });
  window.addEventListener('hashchange', () => { if (Link.parse(location.hash) || pairOf(location.hash)) location.reload(); });
  const say = (t, p) => { layer.innerHTML = `<div class="shade"><div class="sheet"><h2>${t}</h2><p>${p}</p><div class="act"><button class="pri" data-a="close">확인</button></div></div></div>`; };
  render(); load(); setInterval(() => { if (!document.hidden) load(); }, 15000); setInterval(() => { if (!document.hidden) pairWait(); }, 3000);
  if (asked) { if (link) layer.innerHTML = '<div class="shade"><div class="sheet"><h2>이 기기를 연결할까요?</h2><p>지금 앞에 있는 PC나 패드의 QR을 직접 비춘 경우에만 눌러 주세요. 연결한 기기에서는 결재와 설정, 기록 되찾기까지 할 수 있어요.</p><div class="act"><button data-a="close">취소</button><button class="pri" data-a="pairok">연결</button></div></div></div>'; else say('먼저 휴대폰을 연결해 주세요', '패드의 QR을 이 휴대폰으로 비춘 다음, QR을 다시 비춰 주세요.'); }
})();
