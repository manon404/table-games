// 花札のルール（画面とは無関係。計算だけ）
// 札の番号: 月×4+順番（0〜47）
const Hanafuda = (() => {
  const MONTH = ['松', '梅', '桜', '藤', '菖蒲', '牡丹', '萩', '芒', '菊', '紅葉', '柳', '桐'];
  // h=光 t=タネ r=赤短(字入り) b=青短 s=短冊 k=カス
  const SPEC = ['hrkk', 'trkk', 'hrkk', 'tskk', 'tskk', 'tbkk', 'tskk', 'htkk', 'tbkk', 'tbkk', 'htsk', 'hkkk'];
  const FACE = { 0: '松に鶴', 4: '梅に鶯', 8: '桜に幕', 12: '藤に不如帰', 16: '菖蒲に八橋', 20: '牡丹に蝶', 24: '萩に猪', 28: '芒に月', 29: '芒に雁', 32: '菊に盃', 36: '紅葉に鹿', 40: '柳に小野道風', 41: '柳に燕', 44: '桐に鳳凰' };
  const CARDS = [...Array(48).keys()].map(i => { const m = i >> 2, s = SPEC[m][i % 4]; const type = s === 'h' ? 'hikari' : s === 't' ? 'tane' : s === 'k' ? 'kasu' : 'tan';
    return { m, s, type, pt: { hikari: 20, tane: 10, tan: 5, kasu: 0 }[type], name: FACE[i] || MONTH[m] + ({ r: 'に赤短', b: 'に青短', s: 'に短冊', k: 'のカラ' })[s] }; });
  const mon = c => c >> 2;
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // 実際に遊ぶ人数ごとの [手札, 場札]。2人=とっぱ、3人=ばか
  const DEAL = { 2: [10, 8], 3: [7, 6], 4: [5, 8], 5: [4, 8] };
  // ルール一覧。[キー, 名前, 説明, 最初の値, 単位, 1回で変わる量, 最大]。true/false はあり・なし
  const RULES = [
    ['札の点', [['ptK', 'カラ1枚', '光20・絵札10・短冊5は決まり', 0, '点', 1, 1]]],
    ['決まった札をそろえる役', [
      ['goko', '五光', '光5枚', 60, '点', 10, 300], ['shiko', '四光', '雨以外の光4枚', 40, '点', 10, 300], ['ame', '雨四光', '雨と、ほかの光3枚', 20, '点', 10, 300],
      ['mkb', '松桐坊主', '松・桐・坊主の光', 0, '点', 10, 300], ['ino', '猪鹿蝶', '萩・紅葉・牡丹の絵札', 0, '点', 10, 300], ['suga', '菅原（赤短）', '松・梅・桜の、字の書いた短冊', 20, '点', 10, 300],
      ['omote', '表菅原', '松に鶴・梅に鶯・桜に幕', 0, '点', 10, 300], ['ao', '青短', '牡丹・菊・紅葉の青い短冊', 20, '点', 10, 300], ['hana', '花見で一杯', '桜に幕と、菊に盃', 0, '点', 10, 300], ['tsuki', '月見で一杯', '坊主に月と、菊に盃', 0, '点', 10, 300]]],
    ['同じ月を4枚そろえる役', [['m0', '松', '1月を4枚', 20, '点', 10, 300], ['m3', '藤', '4月を4枚', 0, '点', 10, 300], ['m4', '菖蒲（かんこ）', '5月を4枚', 0, '点', 10, 300], ['m6', '萩（いぬ）', '7月を4枚', 0, '点', 10, 300], ['m10', '雨', '11月を4枚', 0, '点', 10, 300], ['m11', '桐', '12月を4枚', 20, '点', 10, 300]]],
    ['短冊の役', [['nana', '短冊の役（雨入り）', 'なしにすると、短冊の役は全部なし', 20, '点', 10, 300], ['nanaD', '短冊の役（雨なし）', '雨を使わずにそろえたとき', 20, '点', 10, 300], ['nanaN', '必要な枚数', '', 7, '枚', 1, 10], ['nanaP', '1枚増えるごと', '', 20, '点', 10, 100], ['rain', '雨の札4枚を、全部短冊に数える', 'なしなら、短冊の絵の1枚だけ', true]]],
    ['カラの役', [['kasu', 'カラの役', '', 20, '点', 10, 300], ['kasuN', '必要な枚数', '', 12, '枚', 1, 20], ['kasuP', '1枚増えるごと', '', 20, '点', 10, 100]]],
    ['さらし（配られた手札で）', [['sara1', 'トイチ・タンイチ', '絵札か短冊が1枚だけで、残りが全部カラ。全部見せる', 20, '点', 10, 300], ['saraA', '総ガラ', '手札が全部カラ。全部見せる', 40, '点', 10, 300], ['sara3', '三本ざらし', '同じ月が3枚。その3枚を見せる', 20, '点', 10, 300], ['sara2', '三族一（さんぞくいち）', '同じ月2枚が3組と、残り1枚（3枚・2枚・2枚でもよい）。全部見せる', 20, '点', 10, 300]]],
    ['そのほか', [['fuke', 'ふけ', '取った札の点が少ないともらえる', 0, '点', 10, 300], ['fukeN', 'ふけになる点', 'この点以下', 25, '点', 5, 60], ['kowa', '手札に同じ月4枚で配り直し', '場に4枚のときは、いつも配り直し', true]]]];
  const FLAT = RULES.flatMap(g => g[1]), DEF = Object.fromEntries(FLAT.map(r => [r[0], r[3]]));
  const DEF2 = { m11: 0, sara1: 0, saraA: 0, sara3: 0, sara2: 0 }; // 2人のときだけ違う最初の値
  const group = n => n === 2 ? 2 : 3;
  const cfg = (o, n) => ({ ...DEF, ...(n === 2 ? DEF2 : {}), ...(o && o.y && o.y[group(n)]) });
  const points = (cap, opt, n) => { const k = cfg(opt, n).ptK; return cap.reduce((a, c) => a + (CARDS[c].type === 'kasu' ? k : CARDS[c].pt), 0); };
  const isTan = (c, v) => CARDS[c].type === 'tan' || (v.rain && mon(c) === 10);

  function yaku(cap, opt, n, sara) {
    const v = cfg(opt, n), has = (...a) => a.every(c => cap.includes(c)), num = t => cap.filter(c => CARDS[c].type === t).length, y = [], add = (nm, p) => { if (p > 0) y.push([nm, p]); };
    const h = num('hikari');
    if (h === 5) add('五光', v.goko); else if (h === 4) add(...(has(40) ? ['雨四光', v.ame] : ['四光', v.shiko]));
    if (h < 5 && !(h === 4 && !has(40)) && has(0, 28, 44)) add('松桐坊主', v.mkb);
    if (has(24, 36, 20)) add('猪鹿蝶', v.ino);
    if (has(1, 5, 9)) add('菅原', v.suga);
    if (has(0, 4, 8)) add('表菅原', v.omote);
    if (has(21, 33, 37)) add('青短', v.ao);
    if (has(8, 32)) add('花見で一杯', v.hana); if (has(28, 32)) add('月見で一杯', v.tsuki);
    for (const [m, nm] of [[0, '松'], [3, '藤'], [4, '菖蒲'], [6, '萩'], [10, '雨'], [11, '桐']]) if (cap.filter(c => mon(c) === m).length === 4) add(nm + '4枚', v['m' + m]);
    const dry = cap.filter(c => CARDS[c].type === 'tan' && mon(c) !== 10).length, tan = cap.filter(c => isTan(c, v)).length;
    if (v.nana && tan >= v.nanaN) add(`短冊${tan}枚`, (dry >= v.nanaN ? v.nanaD : v.nana) + (tan - v.nanaN) * v.nanaP);
    const k = num('kasu'); if (v.kasu && k >= v.kasuN) add(`カラ${k}枚`, v.kasu + (k - v.kasuN) * v.kasuP);
    if (sara) for (const [nm, pt] of sara.list) add(nm, pt);
    return y;
  }
  const sum = y => y.reduce((a, b) => a + b[1], 0);
  const event = (s, seat, text, type, x) => { s.ev = { n: s.ev.n + 1, seat, text, type, ...x }; };

  // 配られた手札でできる「さらし」
  function saraOptions(hand, opt, n) {
    const v = cfg(opt, n), out = [], kinds = new Set(hand.map(c => CARDS[c].type)); kinds.delete('kasu');
    if (!kinds.size) { if (v.saraA) out.push({ t: 'sara', k: 'all', nm: '総ガラ', pt: v.saraA, open: hand.slice() }); }
    else if (v.sara1) { const x = hand.filter(c => CARDS[c].type !== 'kasu'); if (x.length === 1 && ['tane', 'tan'].includes(CARDS[x[0]].type)) out.push({ t: 'sara', k: 'one', nm: CARDS[x[0]].type === 'tane' ? 'トイチ' : 'タンイチ', pt: v.sara1, open: hand.slice() }); }
    if (v.sara3) for (let m = 0; m < 12; m++) { const g = hand.filter(c => mon(c) === m); if (g.length === 3) out.push({ t: 'sara', k: 'm' + m, nm: '三本ざらし（' + MONTH[m] + '）', pt: v.sara3, open: g }); }
    if (v.sara2 && hand.length === 7 && MONTH.filter((_, m) => hand.filter(c => mon(c) === m).length >= 2).length === 3) out.push({ t: 'sara', k: 'san', nm: '三族一', pt: v.sara2, open: hand.slice() });
    // 2つ以上できたときは、全部まとめてさらすこともできる（点は全部もらえる）
    if (out.length > 1) { const all = { t: 'sara', k: 'sum', nm: out.map(o => o.nm).join('＋'), pt: out.reduce((a, o) => a + o.pt, 0), open: [...new Set(out.flatMap(o => o.open))].sort((a, b) => a - b), list: out.map(o => [o.nm, o.pt]) }; return [all, ...out.filter(o => o.open.length < all.open.length)]; } // 見せる札が同じなら、点の低い方は出さない
    return out;
  }

  // rest: 4人以上のとき 'pick'=手札を見て降りる人を決め3人で / 'turn'=順番に休んで3人で / 'all'=全員で
  function create(names, opt = {}) {
    const s = { game: 'hanafuda', opt: { months: 3, rest: 'pick', ...opt }, month: 0, dealer: opt.seat === 'fix' ? 0 : Math.random() * names.length | 0, ev: { n: 0 }, p: names.map(() => ({ score: 0 })) };
    deal(s); return s;
  }
  const from = (n, i) => [...Array(n).keys()].map(d => (i + d) % n);
  function deal(s) {
    const n = s.p.length, cut = n > 3 && s.opt.rest !== 'all', k = cut ? 3 : n, [h, f] = DEAL[k], v = cfg(s.opt, k);
    let seats = from(n, s.dealer);
    if (cut && s.opt.rest === 'turn') { // 休む人は1回ごとに1つずつずれる
      if (s.rest == null) s.rest = (s.dealer + n - 1) % n; else s.rest = (s.rest + 1) % n;
      const out = from(n, s.rest).slice(0, n - 3); seats = seats.filter(i => !out.includes(i)); s.dealer = seats[0];
    }
    const four = a => MONTH.some((_, m) => a.filter(c => mon(c) === m).length === 4);
    for (;;) { // 同じ月が4枚そろったら「こわし」（配り直し）
      const d = shuffle([...Array(48).keys()]);
      s.p.forEach((p, i) => { const on = seats.includes(i), hand = on ? d.splice(0, h).sort((a, b) => a - b) : []; Object.assign(p, { hand, first: hand.slice(), out: !on, cap: [], last: 0, sara: null, open: [], names: [] }); });
      s.field = d.splice(0, f); s.deck = d;
      if (!four(s.field) && !(v.kowa && s.p.some(p => four(p.hand)))) break;
    }
    s.hold = []; s.flip = null; s.ready = {}; s.result = null; s.pend = {}; s.k = k; s.turn = s.dealer;
    event(s, -1, `${s.month + 1}回戦`, 'deal');
    if (cut && s.opt.rest === 'pick') { s.phase = 'drop'; s.q = seats; s.need = n - 3; } else begin(s);
  }
  function drop(s, i, forced) { const p = s.p[i]; s.deck = shuffle(s.deck.concat(p.hand)); p.hand = []; p.first = []; p.out = true; s.need--; event(s, i, forced ? '休み' : '降りる', 'drop'); }
  function begin(s) {
    if (s.p[s.dealer].out) s.dealer = from(s.p.length, s.dealer).find(i => !s.p[i].out);
    s.turn = s.dealer;
    s.p.forEach((p, i) => { if (p.out) return; const o = saraOptions(p.hand, s.opt, s.k); if (o.length) s.pend[i] = [...o, { t: 'nosara' }]; });
    s.phase = Object.keys(s.pend).length ? 'sara' : 'play';
  }
  const match = (s, c) => s.field.filter(x => x != null && mon(x) === mon(c));
  function actions(s, i) {
    if (s.phase === 'sara') return s.pend[i] || [];
    if (s.turn !== i) return [];
    if (s.phase === 'drop') return [{ t: 'in' }, { t: 'drop' }];
    if (s.phase === 'play') return s.p[i].hand.flatMap(c => { const m = match(s, c); return m.length === 2 ? m.map(x => ({ t: 'play', c, m: x })) : [{ t: 'play', c }]; });
    if (s.phase === 'pick') return match(s, s.flip).map(x => ({ t: 'pick', m: x }));
    return [];
  }
  // 場の札は「置き場所」を固定する（取られた所は空けたまま、次に置く札が入る）
  function take(s, c, choose) {
    const m = match(s, c), got = m.length === 2 ? [choose] : m;
    if (!m.length) { let k = 0; while (s.field[k] != null || s.hold.some(h => h.at === k)) k++; s.field[k] = c; return []; }
    const at = s.field.indexOf(got[0]); s.field = s.field.map(x => got.includes(x) ? null : x);
    s.hold.push({ at, cards: [...got, c] }); return [c, ...got]; // 合わせた札は、番が終わるまで場に重ねておく
  }
  function apply(s, i, act) {
    const a = actions(s, i).find(x => x.t === act.t && x.c === act.c && x.m === act.m && x.k === act.k); if (!a) return false;
    const p = s.p[i];
    if (a.t === 'in' || a.t === 'drop') {
      s.q = s.q.filter(x => x !== i); if (a.t === 'drop') drop(s, i); else event(s, i, '出る', 'drop');
      if (s.need && s.q.length === s.need) { for (const j of s.q) drop(s, j, true); s.q = []; }
      if (s.need) s.turn = s.q[0]; else begin(s);
    } else if (a.t === 'sara' || a.t === 'nosara') {
      if (a.t === 'sara') { p.sara = { nm: a.nm, pt: a.pt, list: a.list || [[a.nm, a.pt]] }; p.open = a.open.slice(); p.last = a.pt; event(s, i, 'さらし！', 'yaku'); }
      delete s.pend[i]; if (!Object.keys(s.pend).length) s.phase = 'play';
    } else if (a.t === 'play') { p.hand.splice(p.hand.indexOf(a.c), 1); p.open = p.open.filter(c => c !== a.c); const got = take(s, a.c, a.m); event(s, i, '', got.length ? 'take' : 'put', { c: a.c, got }); s.phase = 'flip'; }
    else if (a.t === 'pick') { const c = s.flip; s.flip = null; const got = take(s, c, a.m); event(s, i, '', 'take', { c, got }); s.phase = 'settle'; }
    return true;
  }
  // 出す → 山をめくる → めくった札を場へ → 取った札を手元へ、の順に1つずつ見せる
  const autoDelay = s => ({ flip: 750, show: 950, settle: 850 })[s.phase] || 0;
  function auto(s) {
    if (s.phase === 'flip') { s.flip = s.deck.shift(); event(s, s.turn, '', 'flip', { c: s.flip }); s.phase = match(s, s.flip).length === 2 ? 'pick' : 'show'; }
    else if (s.phase === 'show') { const c = s.flip; s.flip = null; const got = take(s, c); event(s, s.turn, '', got.length ? 'take' : 'put', { c, got }); s.phase = 'settle'; }
    else if (s.phase === 'settle') {
      const p = s.p[s.turn], bare = t => t.replace(/\d+枚/, ''); s.hold.forEach(h => p.cap.push(...h.cards)); s.hold = [];
      const y = yaku(p.cap, s.opt, s.k, p.sara), v = sum(y), fresh = y.find(z => !p.names.includes(bare(z[0])) && !p.sara?.list.some(x => x[0] === z[0])); p.names = y.map(z => bare(z[0]));
      event(s, s.turn, v > p.last && fresh ? fresh[0] + '！' : '', v > p.last && fresh ? 'yaku' : 'got'); p.last = v;
      do s.turn = (s.turn + 1) % s.p.length; while (s.p[s.turn].out); s.phase = 'play';
      if (s.p.every(p => !p.hand.length)) finish(s);
    }
  }
  // 札の点は基準点との差、役の点は「ほかの人から1人ずつ」もらう。全員の合計は必ず0
  function finish(s) {
    const v = cfg(s.opt, s.k), n = s.k, base = (240 + 24 * v.ptK) / n;
    const rows = s.p.map(p => p.out ? null : { pt: points(p.cap, s.opt, n), yaku: yaku(p.cap, s.opt, n, p.sara) });
    rows.forEach(r => { if (r && v.fuke && r.pt <= v.fukeN) r.yaku.push(['ふけ', v.fuke]); });
    const tot = rows.reduce((a, r) => a + (r ? sum(r.yaku) : 0), 0), delta = rows.map(r => r ? r.pt - base + n * sum(r.yaku) - tot : 0);
    const mx = Math.max(...delta.filter((_, i) => rows[i])), w = delta.map((x, i) => i).filter(i => rows[i] && delta[i] === mx), one = w.length === 1; event(s, one ? w[0] : -1, '終了', 'win');
    s.phase = 'end'; s.p.forEach((p, i) => { p.score += delta[i]; });
    s.result = { win: one ? w[0] : -1, delta, rows, base, tot, k: n, label: `${s.month + 1}回戦`, over: s.month + 1 >= s.opt.months }; if (one) s.dealer = w[0];
  }
  function next(s) { if (s.phase === 'end' && !s.result.over) { s.month++; deal(s); } }
  // 点数をそのままにして回数を足す
  function extend(s, m) { if (s.phase === 'end' && s.result.over) { s.opt = { ...s.opt, months: s.month + 1 + m }; s.result.over = false; next(s); } }
  const waiting = s => s.phase === 'sara' ? Object.keys(s.pend).map(Number) : ['play', 'pick', 'drop'].includes(s.phase) ? [s.turn] : [];
  function view(s, me, all = false) { // all: 見学・休みの人に全員の手札を見せる
    return { game: 'hanafuda', me, k: s.k, phase: s.phase, turn: s.turn, month: s.month, dealer: s.dealer, opt: s.opt, field: s.field, hold: s.hold, deck: s.deck.length, flip: s.flip, need: s.need, ev: s.ev, result: s.result, ready: s.ready,
      acts: me >= 0 ? actions(s, me) : [], p: s.p.map((p, i) => ({ score: p.score, cap: p.cap, n: p.hand.length, sara: p.sara, open: p.open, out: p.out, hand: all || i === me ? p.hand : null, first: i === me ? p.first : null })) };
  }

  // あと少しでできる役（ヒント）。ほかの人に取られて、もう作れない役は出さない
  const SETS = [['suga', '菅原', [1, 5, 9]], ['ao', '青短', [21, 33, 37]], ['ino', '猪鹿蝶', [24, 36, 20]], ['omote', '表菅原', [0, 4, 8]], ['mkb', '松桐坊主', [0, 28, 44]], ['hana', '花見で一杯', [8, 32]], ['tsuki', '月見で一杯', [28, 32]], ...[[0, '松4枚'], [3, '藤4枚'], [4, '菖蒲4枚'], [6, '萩4枚'], [10, '雨4枚'], [11, '桐4枚']].map(([m, n]) => ['m' + m, n, [0, 1, 2, 3].map(i => m * 4 + i)])];
  function hint(v, who = v.me) {
    const cap = v.p[who].cap, others = new Set(v.p.flatMap((p, i) => i === who ? [] : p.cap)), g = cfg(v.opt, v.k), out = [];
    for (const [k, n, set] of SETS) { if (!g[k]) continue; const miss = set.filter(c => !cap.includes(c)); if (miss.length === 1 && !others.has(miss[0])) out.push({ n, miss }); }
    const L = [0, 8, 28, 40, 44], got = L.filter(c => cap.includes(c)).length, rest = L.filter(c => !cap.includes(c) && !others.has(c));
    if (got === 3 && rest.length) out.push({ n: '四光', miss: rest, any: true }); if (got === 4 && rest.length) out.push({ n: '五光', miss: rest });
    const tan = cap.filter(c => isTan(c, g)).length, ka = cap.filter(c => CARDS[c].type === 'kasu').length;
    if (g.nana && tan >= g.nanaN - 2 && tan < g.nanaN) out.push({ n: '短冊', more: g.nanaN - tan }); if (g.kasu && ka >= g.kasuN - 2 && ka < g.kasuN) out.push({ n: 'カラ', more: g.kasuN - ka });
    return out;
  }
  function ai(s, i) {
    const acts = actions(s, i); if (!acts.length) return null;
    if (s.phase === 'sara') return acts[0];
    const p = s.p[i], v = view(s, i), n = s.k;
    if (s.phase === 'drop') { const h = p.hand, f = s.field, w = h.reduce((a, c) => a + ({ hikari: 3, tane: 1.5, tan: 1, kasu: 0 })[CARDS[c].type] * (f.some(x => mon(x) === mon(c)) ? 1.5 : 1), 0) + f.reduce((a, c) => a + (CARDS[c].type === 'hikari' && h.some(x => mon(x) === mon(c)) ? 3 : 0), 0); return acts[w + (saraOptions(h, s.opt, n).length ? 4 : 0) < 6 ? 1 : 0]; }
    const need = new Set([hint(v), ...s.p.map((_, j) => j === i ? [] : hint(v, j))].flat().flatMap(h => h.miss || []));
    const worth = c => ({ hikari: 20, tane: 10, tan: 6, kasu: 2 })[CARDS[c].type] + ([1, 5, 9, 21, 33, 37, 24, 36, 20].includes(c) ? 5 : 0) + (need.has(c) ? 25 : 0);
    const val = a => {
      const c = a.t === 'pick' ? s.flip : a.c, m = match(s, c), got = m.length === 2 ? [a.m] : m;
      if (!got.length) return -worth(c) - (p.hand.filter(x => mon(x) === mon(c)).length > 1 ? -4 : 0) - 10;
      const cap = [...p.cap, c, ...got]; return [c, ...got].reduce((x, y) => x + worth(y), 0) + sum(yaku(cap, s.opt, n)) - sum(yaku(p.cap, s.opt, n));
    };
    return acts.map(a => [val(a) + Math.random(), a]).sort((a, b) => b[0] - a[0])[0][1];
  }
  return { create, actions, apply, view, ai, next, waiting, auto, autoDelay, hint, extend, yaku, points, CARDS, MONTH, match, RULES, FLAT, cfg, group };
})();
if (typeof module !== 'undefined') module.exports = Hanafuda;
