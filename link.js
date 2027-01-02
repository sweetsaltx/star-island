// 패드와 부모 휴대폰을 잇는 규칙. 두 앱이 이 파일을 같이 쓴다.
// 열쇠(k)는 패드가 만들고 QR로만 건넨다. 저장소에는 방 번호와 암호문만 남는다.
(function (root) {
  const C = root.crypto, te = new TextEncoder(), td = new TextDecoder();
  const b64 = (u) => { let t = ''; u.forEach((x) => { t += String.fromCharCode(x); }); return btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const un = (t) => { const b = atob(t.replace(/-/g, '+').replace(/_/g, '/')), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
  const sha = async (t) => new Uint8Array(await C.subtle.digest('SHA-256', te.encode(t)));
  const Link = {
    newKey: () => b64(C.getRandomValues(new Uint8Array(32))),
    validKey: (k) => /^[\w-]{43}$/.test(k || ''),
    validDb: (d) => /^https:\/\/[a-z0-9.-]+\.(firebasedatabase\.app|firebaseio\.com)$/.test(d || '') || /^http:\/\/(localhost|127\.0\.0\.1|10\.0\.2\.2)(:\d+)?$/.test(d || ''),
    room: async (k) => Array.from(await sha('star-island room ' + k)).slice(0, 16).map((x) => ('0' + x.toString(16)).slice(-2)).join(''),
    aes: async (k) => C.subtle.importKey('raw', await sha('star-island key ' + k), 'AES-GCM', false, ['encrypt', 'decrypt']),
    // kind를 함께 묶어 두어 패드 소식과 부모 결재를 서로 바꿔치기할 수 없다.
    async seal(k, kind, obj) { const iv = C.getRandomValues(new Uint8Array(12)), c = await C.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: te.encode(kind) }, await Link.aes(k), te.encode(JSON.stringify(obj))); return '1.' + b64(iv) + '.' + b64(new Uint8Array(c)); },
    async open(k, kind, t) { const p = String(t).split('.'); if (p[0] !== '1' || p.length !== 3) throw new Error('format'); return JSON.parse(td.decode(await C.subtle.decrypt({ name: 'AES-GCM', iv: un(p[1]), additionalData: te.encode(kind) }, await Link.aes(k), un(p[2])))); },
    async call(l, path, method, body) {
      const o = { method: method || 'GET', cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' }; if (body !== undefined) o.body = JSON.stringify(body);
      let timer = null; if (root.AbortController) { const a = new AbortController(); o.signal = a.signal; timer = setTimeout(() => a.abort(), 12000); }
      try { const r = await fetch(`${l.db}/rooms/${await Link.room(l.k)}${path}.json`, o); if (!r.ok) throw new Error('http ' + r.status); return await r.json(); } finally { clearTimeout(timer); }
    },
    // 다른 기기가 띄운 QR(일회용 암호)로 넘어온 열쇠를 받는다. 아직 없으면 null.
    async take(db, k) { const l = { db, k }, t = await Link.call(l, '/state'); if (t === null) return null; const g = await Link.open(k, 'pair', t); if (!Link.validDb(g.db) || !Link.validKey(g.k)) return null; await Link.call(l, '', 'DELETE').catch(() => {}); return { db: g.db, k: g.k }; },
    // 백업은 줄여서(gzip) 잠근다. 아이 이름과 열쇠, 신문 사본은 넣지 않는다.
    async zip(o) { const r = new Response(new Response(te.encode(JSON.stringify(o))).body.pipeThrough(new CompressionStream('gzip'))); return b64(new Uint8Array(await r.arrayBuffer())); },
    async unzip(t) { return JSON.parse(await new Response(new Response(un(t)).body.pipeThrough(new DecompressionStream('gzip'))).text()); },
    pack: (s) => Object.assign({}, s, { link: undefined, seen: undefined, newsCache: undefined, brush: undefined, focus: undefined, gt: undefined, more: undefined, baks: undefined, profile: Object.assign({}, s.profile, { name: '' }) }),
    good: (n) => !!(n && [1, 2].includes(n.v) && Array.isArray(n.ledger) && n.settings && n.days && typeof n.days === 'object'),
    hash(t) { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return (h >>> 0).toString(36); },
    url: (parent, l) => `${parent}#d=${encodeURIComponent(l.db)}&k=${l.k}`,
    parse(t) { const h = String(t || ''), p = {}; h.slice(h.indexOf('#') + 1).trim().split('&').forEach((x) => { const i = x.indexOf('='); if (i > 0) { try { p[x.slice(0, i)] = decodeURIComponent(x.slice(i + 1)); } catch (e) { /* 잘못된 글자 */ } } }); return Link.validDb(p.d) && Link.validKey(p.k) ? { db: p.d, k: p.k } : null; },

    // 패드가 내보내는 소식. 달마다의 학습 리포트는 sync.js가 따로 올린다. 아이 이름은 어디에도 넣지 않는다. 용돈기입장은 최근 60줄과 달마다의 합계를 보낸다.
    snapshot(st, U, seen) {
      const s = st.s, k = U.dayKey(), days = [];
      for (let i = 0; i < 7; i++) { const d = U.shift(k, -i), x = s.days[d] || {}, star = x.star || {}, ok = (n) => !!(x[n] && x[n].done); days.push({ day: d, attend: star.attend !== undefined, news: ok('news'), math: st.mathOk(d), calc: ok('calc'), deep: ok('math'), english: ok('english'), hist: ok('hist'), sci: ok('sci'), diary: ok('diary'), pen: ok('pen'), code: ok('code'), rt: ['am', 'pm'].filter((w) => x.rt && x.rt[w] && x.rt[w].done).length, brush: ['아침', '점심', '저녁'].filter((n) => star['brush:' + n] !== undefined).length }); }
      const wait = s.requests.filter((r) => r.status === 'pending'), old = s.requests.filter((r) => r.status !== 'pending').slice(-15);
      const M = st.money(), sums = {}; M.forEach((x) => { const o = sums[x.day.slice(0, 7)] = sums[x.day.slice(0, 7)] || { in: 0, out: 0 }; if (x.amount > 0) o.in += x.amount; else o.out -= x.amount; }); Object.keys(sums).sort().slice(0, -12).forEach((m) => delete sums[m]);
      const money = { bank: st.balance(), purse: st.purse(), sums, rows: M.slice(-60).map((x) => ({ day: x.day, amount: x.amount, memo: x.memo, cat: x.cat, left: x.left })) };
      return { v: 2, days, money, set: s.settings, skill: Object.keys(s.skill).reduce((o, x) => { o[x] = s.skill[x].level; return o; }, {}), next: root.Report.next(st, U, root.Eng, root.Kor, root.Hist, root.Sci), reps: Object.assign({}, (s.link || {}).rep), baks: Object.assign({}, s.baks), reqs: old.concat(wait).map((r) => { const o = { id: r.id, type: r.type, day: r.day || U.dayKey(new Date(r.ts)), amount: r.amount, memo: r.memo || '', status: r.status }; if (r.icon) o.icon = r.icon; if (r.min) o.min = r.min; if (r.tick) o.tick = 1; if (r.items) o.items = r.items.map((i) => Object.assign({ icon: i.icon, name: i.name, price: i.price }, i.no ? { no: 1 } : {})); if (r.paid) o.paid = r.paid; if (r.why) o.why = r.why; if (r.type === 'earn' && r.status === 'pending') o.left = st.room(r.day); return o; }), acks: seen || {} };
    },
    // 부모 결재를 통장 규칙에 그대로 넣는다. 한도와 중복 검사는 store.js가 한다.
    apply(st, c) {
      if (c && c.req === 'settings') { const n = c.a === 'set' && root.Admin.clean(c.set, st.s.settings); if (!n) return 'bad'; Object.assign(st.s.settings, n); return 'ok'; }
      if (c && c.a === 'give') return st.give(c.req, c.amount, c.memo);
      const r = c && st.s.requests.filter((x) => x.id === c.req)[0]; if (!r || r.status !== 'pending') return 'bad';
      if (c.a === 'approve' && r.type === 'earn') return Array.isArray(c.no) && Number.isInteger(c.amount) ? st.approve(r.id, c.amount, c.no) : 'bad';
      if (c.a === 'pay' && r.type === 'gift') return st.giftOk(r.id) ? 'ok' : 'bad';
      if (c.a === 'pay' && r.type === 'out') return st.settle(r.id, true) ? 'ok' : 'bad';
      if (c.a === 'reject') return st.reject(r.id, String(c.why || '').slice(0, 40)) === false ? 'bad' : 'ok';
      return 'bad';
    },
  };
  root.Link = Link;
})(typeof window !== 'undefined' ? window : globalThis);
