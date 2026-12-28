// 예비 4학년 심화 수학 문제 생성기. 모든 정답은 계산으로 만든다.
(function (root) {
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  let R = Math.random;
  const ri = (a, b) => a + Math.floor(R() * (b - a + 1));
  const pick = (arr) => arr[ri(0, arr.length - 1)];
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = ri(0, i); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  const won = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const num = (q, a, hint, unit) => ({ q, type: 'num', a: String(a), hint, unit: unit || '' });
  const choice = (q, a, others, hint) => {
    const opts = [String(a)];
    for (const o of others.map(String)) if (opts.length < 4 && !opts.includes(o)) opts.push(o);
    return { q, type: 'choice', a: String(a), choices: shuffle(opts), hint };
  };
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  // 숫자 끝소리에 맞는 조사
  const jo = (n, w, wo) => n + ('013678'.includes(String(n).slice(-1)) ? w : wo);
  const dec = (tenths) => (tenths / 10).toFixed(1);

  const G = {
    mul(l) {
      const a = l === 1 ? ri(12, 49) : l === 2 ? ri(23, 98) : ri(123, 489);
      const b = l === 1 ? ri(3, 9) : l === 2 ? ri(12, 39) : ri(12, 48);
      return num(`${a} × ${b} = ?`, a * b, l === 1 ? `${a}를 몇십과 몇으로 나눠서 각각 ${b}배 한 뒤 더해 봐.`.replace(`${a}를`, jo(a, '을', '를')) : `${jo(b, '을', '를')} 몇십과 몇으로 나눠서 각각 곱한 뒤 더해 봐.`);
    },
    div(l) {
      const b = l === 1 ? ri(3, 9) : l === 2 ? ri(6, 9) : ri(12, 29);
      const q = l === 1 ? ri(11, 29) : l === 2 ? ri(23, 98) : ri(12, 38);
      const r = l === 1 ? 0 : ri(1, b - 1);
      const n = b * q + r;
      if (!r) return num(`${n} ÷ ${b} = ?`, q, `${b} × □ = ${jo(n, '이', '가')} 되는 □를 찾아봐.`);
      return pick([
        () => num(`${n} ÷ ${b}의 나머지는?`, r, `${b}씩 묶고 남는 수야. 나머지는 ${b}보다 작아.`),
        () => num(`${n} ÷ ${b}의 몫은? (나머지는 빼고 몫만)`, q, `${b} × □가 ${jo(n, '을', '를')} 넘지 않는 가장 큰 □를 찾아봐.`),
      ])();
    },
    mixed(l) {
      const a = ri(3, 9), b = ri(4, 12), c = ri(2, 9), d = ri(2, 6);
      if (l === 1) return num(`${a * b + c + 10} − ${a} × ${b} = ?`, c + 10, '곱셈을 먼저 계산해.');
      if (l === 2) return num(`(${a} + ${b}) × ${c} − ${d} = ?`, (a + b) * c - d, '괄호 안을 먼저, 그다음 곱셈을 해.');
      return num(`${a * d + b} − ${c * d} ÷ ${d} + ${a} × ${b} = ?`, a * d + b - c + a * b, '곱셈과 나눗셈을 먼저 하고, 앞에서부터 더하고 빼.');
    },
    bignum(l) {
      if (l === 1) {
        const m = ri(2, 9), c = ri(1, 9), b = ri(1, 9);
        return num(`10000이 ${m}개, 1000이 ${c}개, 10이 ${b}개인 수는?`, m * 10000 + c * 1000 + b * 10, '빈 자리에는 0을 써야 해.');
      }
      if (l === 2) {
        const c = ri(12, 48), m = ri(2, 8);
        return num(`1000이 ${c}개, 100이 ${m}개, 1이 ${m + 1}개인 수는?`, c * 1000 + m * 100 + m + 1, `1000이 ${c}개면 ${won(c * 1000)}이야.`);
      }
      const ds = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4).concat(0).sort((x, y) => x - y);
      const small = Number([ds[1], ds[0], ds[2], ds[3], ds[4]].join(''));
      const big = Number(ds.slice().reverse().join(''));
      return num(`숫자 ${shuffle(ds).join(', ')} 카드를 한 번씩 모두 써서 다섯 자리 수를 만들어요. 가장 큰 수와 가장 작은 수의 차는?`, big - small, '가장 작은 수의 맨 앞에는 0이 올 수 없어.');
    },
    frac(l) {
      if (l === 1) {
        const d = pick([3, 4, 5, 6, 8]), n = ri(2, d - 1), k = ri(3, 9);
        return num(`${d * k}개의 ${n}/${d}${'013678'.includes(String(n).slice(-1)) ? '은' : '는'} 몇 개일까요?`, n * k, `먼저 ${d}묶음으로 똑같이 나눈 한 묶음을 구해.`, '개');
      }
      const d = pick([5, 7, 8, 9, 11]);
      if (l === 2) {
        const a = ri(1, d - 2), b = ri(1, d - 1 - a);
        return choice(`${a}/${d} + ${b}/${d} = ?`, `${a + b}/${d}`, [`${a + b}/${d * 2}`, `${a + b + 1}/${d}`, `${Math.abs(a - b) || a + b + 2}/${d}`, `${a * b}/${d * d}`], '분모는 그대로 두고 분자끼리 더해.');
      }
      const w = ri(3, 6), a = ri(1, d - 2), b = ri(a + 1, d - 1), v = ri(1, w - 2);
      const n = w * d + a - (v * d + b);
      const f = (x) => `${Math.floor(x / d)}과 ${x % d}/${d}`;
      return choice(`${w}과 ${a}/${d} − ${v}과 ${b}/${d} = ?`, f(n), [`${w - v}과 ${b - a}/${d}`, f(n + d), `${w - v - 1}과 ${(n % d) - 1 || 2}/${d}`, `${w - v}과 ${n % d}/${d}`, f(n + 2 * d), f(n + 3 * d)], '분자끼리 뺄 수 없으면 자연수에서 1을 빌려와.');
    },
    decimal(l) {
      const a = ri(12, 89), b = ri(11, 78), hi = Math.max(a, b) + 5, lo = Math.min(a, b);
      if (l === 1) return num(`${dec(a)} + ${dec(b)} = ?`, Number(dec(a + b)), '소수점 자리를 맞춰서 더해.');
      if (l === 2) return num(`${dec(hi)} − ${dec(lo)} = ?`, Number(dec(hi - lo)), '0.1이 몇 개인지로 바꿔 생각해 봐.');
      const x = ri(105, 480), y = ri(101, 395);
      return num(`리본 ${(x / 100).toFixed(2)} m와 ${(y / 100).toFixed(2)} m를 겹치지 않게 이어 붙이면 모두 몇 cm일까요?`, x + y, '1 m는 100 cm야. 먼저 cm로 바꿔 봐.', 'cm');
    },
    angle(l) {
      if (l === 1) { const a = ri(3, 14) * 10, x = 180 - a; return num(`직선 위에 각이 두 개 있어요. 하나가 ${a}°라면 다른 하나는 몇 도일까요?`, x, '직선이 이루는 각은 180°야.', '°'); }
      if (l === 2) { const a = ri(35, 80), b = ri(30, 75); return num(`삼각형의 두 각이 ${a}°와 ${b}°예요. 나머지 한 각은 몇 도일까요?`, 180 - a - b, '삼각형 세 각을 더하면 180°야.', '°'); }
      if (R() < 0.5) { const h = ri(1, 5); return num(`시계가 정각 ${h}시를 가리켜요. 긴바늘과 짧은바늘이 이루는 작은 각은 몇 도일까요?`, h * 30, '한 바퀴 360°를 숫자 12칸으로 나누면 한 칸은 30°야.', '°'); }
      const a = ri(70, 110), b = ri(60, 100), c = ri(65, 95); return num(`사각형의 세 각이 ${a}°, ${b}°, ${c}°예요. 나머지 한 각은 몇 도일까요?`, 360 - a - b - c, '사각형 네 각을 더하면 360°야.', '°');
    },
    time(l) {
      if (l === 1) { const m = ri(2, 6), s = ri(5, 55); return num(`${m}분 ${s}초는 모두 몇 초일까요?`, m * 60 + s, '1분은 60초야.', '초'); }
      const h = ri(1, 4), m = ri(25, 55), d = ri(l === 2 ? 40 : 95, l === 2 ? 85 : 170), t = h * 60 + m + d;
      if (l === 2) return choice(`오후 ${h}시 ${m}분에 숙제를 시작해서 ${d}분 동안 했어요. 끝난 시각은?`, tf(t), [tf(t + 60), tf(t - 10), tf(t + 10), tf(t - 60)], '60분이 넘으면 1시간으로 바꿔.');
      return choice(`영화가 ${d}분 동안 상영되고 오후 ${tf(t)}에 끝났어요. 시작한 시각은?`, tf(h * 60 + m), [tf(h * 60 + m + 60), tf(h * 60 + m - 10), tf(h * 60 + m + 10), tf(h * 60 + m + 20)], '끝난 시각에서 거꾸로 빼 봐.');
      function tf(x) { return `${Math.floor(x / 60)}시 ${x % 60}분`; }
    },
    pattern(l) {
      const s = ri(2, 9), d = ri(3, 9);
      if (l === 1) { const a = [0, 1, 2, 3].map((i) => s + d * i); return num(`규칙을 찾아 □를 구해요.\n${a.join(', ')}, □`, s + d * 4, '옆 수와 얼마나 차이 나는지 봐.'); }
      if (l === 2) { const a = [s]; for (let i = 1; i < 6; i++) a.push(a[i - 1] + d + i - 1); return num(`규칙을 찾아 □를 구해요.\n${a.slice(0, 5).join(', ')}, □`, a[5], '늘어나는 수도 조금씩 커지고 있어.'); }
      const n = ri(15, 40); return num(`${s}, ${s + d}, ${s + 2 * d}, ${s + 3 * d}, … 처럼 ${d}씩 커지는 수를 늘어놓았어요. ${n}번째 수는?`, s + d * (n - 1), `${n}번째까지는 ${d}씩 몇 번 커졌을까? ${n}번이 아니야.`);
    },
    reverse(l) {
      const x = ri(6, 24), a = ri(3, 8), b = ri(5, 30);
      if (l === 1) return num(`어떤 수에 ${jo(a, '을', '를')} 곱했더니 ${jo(x * a, '이', '가')} 되었어요. 어떤 수는?`, x, '곱셈을 거꾸로 하면 나눗셈이야.');
      if (l === 2) return num(`어떤 수에 ${jo(a, '을', '를')} 곱하고 ${jo(b, '을', '를')} 더했더니 ${jo(x * a + b, '이', '가')} 되었어요. 어떤 수는?`, x, '마지막에 한 계산부터 거꾸로 풀어.');
      const y = x * a; return num(`어떤 수에 ${jo(a, '을', '를')} 곱해야 하는데 잘못해서 나누었더니 ${jo(x, '이', '가')} 되었어요. 바르게 계산하면 얼마일까요?`, y * a, '먼저 잘못한 계산으로 어떤 수를 찾아.');
    },
    word(l) {
      if (l === 1) { const p = ri(4, 9), e = ri(12, 28), r = ri(3, 20); return num(`한 상자에 사과가 ${e}개씩 ${p}상자 있어요. ${r}개를 먹었다면 남은 사과는 몇 개일까요?`, e * p - r, '전체를 구한 뒤 먹은 수를 빼.', '개'); }
      if (l === 2) { const b = ri(6, 9), q = ri(8, 25), r = ri(1, b - 1); return num(`학생 ${b * q + r}명이 ${b}명까지 앉는 긴 의자에 모두 앉으려고 해요. 의자는 적어도 몇 개 필요할까요?`, q + 1, '남은 학생도 앉아야 해.', '개'); }
      return pick([
        () => { const g = ri(5, 9), n = ri(11, 30); return num(`길이 ${g * n} m인 길 한쪽에 처음부터 끝까지 ${g} m 간격으로 나무를 심어요. 나무는 모두 몇 그루 필요할까요?`, n + 1, '간격의 수와 나무의 수는 같지 않아. 짧은 길을 그려 봐.', '그루'); },
        () => { const c = ri(6, 14), r = ri(5, 12); return num(`닭과 토끼가 모두 ${c + r}마리 있고, 다리를 세어 보니 ${c * 2 + r * 4}개예요. 토끼는 몇 마리일까요?`, r, '모두 닭이라고 생각하면 다리가 몇 개 모자랄까?', '마리'); },
        () => { const s = ri(20, 60), d = ri(4, 16) * 2; return num(`형과 동생이 구슬을 모두 ${2 * s + d}개 가지고 있어요. 형이 동생보다 ${d}개 더 많다면 동생의 구슬은 몇 개일까요?`, s, '더 많은 만큼을 먼저 빼면 둘이 같아져.', '개'); },
      ])();
    },
    logic(l) {
      if (l === 1) { const a = ri(4, 9), b = ri(10, 15); return num(`가로 ${b} cm, 세로 ${a} cm인 직사각형의 네 변의 길이를 모두 더하면 몇 cm일까요?`, 2 * (a + b), '가로와 세로가 두 개씩 있어.', 'cm'); }
      if (l === 2) { const n = ri(5, 9); return num(`${n}명이 서로 한 번씩 모두 악수를 해요. 악수는 모두 몇 번일까요?`, (n * (n - 1)) / 2, 'A와 B의 악수는 B와 A의 악수와 같아.', '번'); }
      return pick([
        () => { const n = ri(4, 6); let t = 0; for (let k = 1; k <= n; k++) t += k * k; return num(`작은 정사각형으로 된 가로 ${n}칸, 세로 ${n}칸 모눈이 있어요. 크고 작은 정사각형은 모두 몇 개일까요?`, t, '한 칸짜리, 네 칸짜리, 아홉 칸짜리로 나눠서 세어 봐.', '개'); },
        () => { const a = pick([4, 6, 8, 9]), b = pick([10, 12, 15]); return num(`초록 불은 ${a}초마다, 노란 불은 ${b}초마다 깜박여요. 지금 동시에 깜박였다면 몇 초 뒤에 처음으로 다시 동시에 깜박일까요?`, (a * b) / gcd(a, b), `${b}의 배수를 차례로 쓰고 ${a}로 나누어떨어지는 수를 찾아.`, '초'); },
      ])();
    },
  };
  const NAMES = { mul: '곱셈', div: '나눗셈', mixed: '섞어 계산', bignum: '큰 수', frac: '분수', decimal: '소수', angle: '각도', time: '시간', pattern: '규칙', reverse: '거꾸로 풀기', word: '문장제', logic: '논리' };
  const BASE = ['mul', 'div', 'mixed'], CON = ['bignum', 'frac', 'decimal', 'angle', 'time'], ADV = ['pattern', 'reverse', 'word', 'logic'];

  function make(kind, level, seed) {
    R = rng(seed);
    const p = G[kind](level);
    p.kind = kind; p.level = level; p.tag = NAMES[kind];
    return p;
  }
  // plan이 있으면 약한 유형과 다시 볼 문제를 먼저 넣고 나머지를 평소처럼 채운다. 늘 10문제다.
  function daily(seed, levels, plan) {
    R = rng(seed);
    let kinds = BASE.concat(pick(BASE), shuffle(CON).slice(0, 3), shuffle(ADV).slice(0, 3));
    const again = ((plan && plan.review) || []).filter((r) => G[r.k]).slice(0, 2), weak = ((plan && plan.weak) || []).filter((w) => G[w.k]).slice(0, 2), fix = [];
    if (again.length || weak.length) {
      const must = again.map((r) => ({ k: r.k, r })); weak.forEach((w) => must.push({ k: w.k }, { k: w.k }));
      const skip = must.map((x) => x.k), rest = [0, 4, 7, 1, 5, 8, 2, 6, 9, 3].map((i) => kinds[i]).filter((k) => { const i = skip.indexOf(k); if (i < 0) return true; skip.splice(i, 1); return false; });
      const all = BASE.concat(CON, ADV), full = must.concat(rest.map((k) => ({ k }))).slice(0, 10).sort((a, b) => all.indexOf(a.k) - all.indexOf(b.k));
      kinds = full.map((x) => x.k); full.forEach((x, i) => { if (x.r) fix[i] = x.r; });
    }
    const seeds = kinds.map(() => Math.floor(R() * 4294967296));
    const out = [], seen = {}; again.forEach((r) => { seen[r.q] = 1; });
    kinds.forEach((k, i) => {
      let p, s = seeds[i];
      do { p = make(k, fix[i] ? fix[i].lv : (levels && levels[k]) || 2, s++); } while (seen[p.q]);
      seen[p.q] = 1; if (fix[i]) p.again = fix[i].id; out.push(p);
    });
    return out;
  }
  root.MathGen = { make, daily, NAMES, rng };
  if (typeof module !== 'undefined') module.exports = root.MathGen;
})(typeof window !== 'undefined' ? window : globalThis);
