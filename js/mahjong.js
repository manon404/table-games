// 麻雀のルール（画面とは無関係。計算だけ）
// 牌の番号: 0〜135。種類 k = 番号÷4（0-8萬子 9-17筒子 18-26索子 27東28南29西30北31白32發33中）
const Mahjong = (() => {
  const kind = t => t >> 2;
  const RED = [16, 52, 88];
  const WIND = ['東', '南', '西', '北'];
  const isHonor = k => k >= 27;
  const isYao = k => k >= 27 || k % 9 === 0 || k % 9 === 8;
  const YAO = [0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33];
  const counts = tiles => { const c = Array(34).fill(0); for (const t of tiles) c[kind(t)]++; return c; };
  const kindName = k => k >= 27 ? '東南西北白發中'[k - 27] : '一二三四五六七八九'[k % 9] + '萬筒索'[k / 9 | 0];
  const doraOf = k => k < 27 ? (k / 9 | 0) * 9 + (k % 9 + 1) % 9 : k < 31 ? 27 + (k - 26) % 4 : 31 + (k - 30) % 3;
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // ---- シャンテン数（あと何枚でテンパイか） ----
  const suitCache = new Map();
  function suitTable(c, off, len) {
    let key = len; for (let i = 0; i < len; i++) key = key * 5 + c[off + i];
    const hit = suitCache.get(key); if (hit) return hit;
    const best = [Array(5).fill(-1), Array(5).fill(-1)];
    const a = c.slice(off, off + len), seq = len === 9;
    (function rec(i, m, t, h) {
      while (i < len && !a[i]) i++;
      if (m <= 4 && t > best[h][m]) best[h][m] = t;
      if (i >= len) return;
      if (a[i] >= 3 && m < 4) { a[i] -= 3; rec(i, m + 1, t, h); a[i] += 3; }
      if (seq && i < 7 && a[i + 1] && a[i + 2] && m < 4) { a[i]--; a[i + 1]--; a[i + 2]--; rec(i, m + 1, t, h); a[i]++; a[i + 1]++; a[i + 2]++; }
      if (a[i] >= 2) {
        a[i] -= 2;
        if (!h) rec(i, m, t, 1);
        if (t < 4) rec(i, m, t + 1, h);
        a[i] += 2;
      }
      if (t < 4 && seq && i < 8 && a[i + 1]) { a[i]--; a[i + 1]--; rec(i, m, t + 1, h); a[i]++; a[i + 1]++; }
      if (t < 4 && seq && i < 7 && a[i + 2]) { a[i]--; a[i + 2]--; rec(i, m, t + 1, h); a[i]++; a[i + 2]++; }
      a[i]--; rec(a[i] ? i : i + 1, m, t, h); a[i]++;
    })(0, 0, 0, 0);
    if (suitCache.size > 60000) suitCache.clear();
    suitCache.set(key, best);
    return best;
  }
  function shantenNormal(c, melds) {
    let f = [Array(5).fill(-1), Array(5).fill(-1)];
    f[0][Math.min(4, melds)] = 0;
    for (const [off, len] of [[0, 9], [9, 9], [18, 9], [27, 7]]) {
      const s = suitTable(c, off, len), g = [Array(5).fill(-1), Array(5).fill(-1)];
      for (let h = 0; h < 2; h++) for (let m = 0; m < 5; m++) if (f[h][m] >= 0)
        for (let h2 = 0; h2 + h < 2; h2++) for (let m2 = 0; m2 + m < 5; m2++) if (s[h2][m2] >= 0)
          g[h + h2][m + m2] = Math.max(g[h + h2][m + m2], f[h][m] + s[h2][m2]);
      f = g;
    }
    let r = 8;
    for (let h = 0; h < 2; h++) for (let m = 0; m < 5; m++) if (f[h][m] >= 0) r = Math.min(r, 8 - 2 * m - Math.min(f[h][m], 4 - m) - h);
    return r;
  }
  function shantenSpecial(c) {
    let pairs = 0, kinds = 0; for (const n of c) { if (n) kinds++; if (n >= 2) pairs++; }
    let yk = 0, yp = 0; for (const k of YAO) { if (c[k]) yk++; if (c[k] >= 2) yp = 1; }
    return [6 - pairs + Math.max(0, 7 - kinds), 13 - yk - yp];
  }
  const shanten = (c, melds = 0) => melds ? shantenNormal(c, melds) : Math.min(shantenNormal(c, 0), ...shantenSpecial(c));
  // 13枚（+鳴き）の待ち
  function waits(c, melds = 0) {
    if (shanten(c, melds) !== 0) return [];
    const r = [];
    for (let k = 0; k < 34; k++) if (c[k] < 4) { c[k]++; if (shanten(c, melds) === -1) r.push(k); c[k]--; }
    return r;
  }

  // ---- 面子分解 ----
  function decompose(c) {
    const out = [];
    c = c.slice();
    for (let p = 0; p < 34; p++) if (c[p] >= 2) {
      c[p] -= 2;
      (function rec(i, g) {
        while (i < 34 && !c[i]) i++;
        if (i >= 34) { out.push({ pair: p, groups: g.slice() }); return; }
        if (c[i] >= 3) { c[i] -= 3; g.push({ t: 'k', k: i }); rec(i, g); g.pop(); c[i] += 3; }
        if (i < 27 && i % 9 < 7 && c[i + 1] && c[i + 2]) { c[i]--; c[i + 1]--; c[i + 2]--; g.push({ t: 's', k: i }); rec(i, g); g.pop(); c[i]++; c[i + 1]++; c[i + 2]++; }
      })(0, []);
      c[p] += 2;
    }
    return out;
  }

  // ---- 役と点数 ----
  // x: {hand(あがり牌を含む手の内), melds, win, tsumo, riichi, ippatsu, rinshan, last, chankan, first, round, seat, dora[], ura[]}
  function evaluate(x) {
    const c = counts(x.hand), wk = kind(x.win), melds = x.melds;
    const closed = melds.every(m => m.type === 'ankan');
    const all = x.hand.concat(...melds.map(m => m.tiles)), ac = counts(all);
    const base = [];
    if (x.riichi) base.push([x.riichi === 2 ? 'ダブル立直' : '立直', x.riichi === 2 ? 2 : 1]);
    if (x.ippatsu) base.push(['一発', 1]);
    if (x.tsumo && closed) base.push(['門前清自摸和', 1]);
    if (x.rinshan) base.push(['嶺上開花', 1]);
    if (x.chankan) base.push(['槍槓', 1]);
    if (x.last && !x.rinshan) base.push([x.tsumo ? '海底摸月' : '河底撈魚', 1]);
    const yaoAll = ac.every((n, k) => !n || isYao(k)), noYao = ac.every((n, k) => !n || !isYao(k));
    const suits = new Set(); let honor = false;
    ac.forEach((n, k) => { if (n) isHonor(k) ? honor = true : suits.add(k / 9 | 0); });
    if (noYao) base.push(['断幺九', 1]);
    if (suits.size === 1) base.push(honor ? ['混一色', closed ? 3 : 2] : ['清一色', closed ? 6 : 5]);
    const ym0 = [];
    if (x.first) ym0.push(x.seat === 0 ? '天和' : '地和');
    if (!suits.size) ym0.push('字一色');
    if (!honor && yaoAll) ym0.push('清老頭');
    if (ac.every((n, k) => !n || [19, 20, 21, 23, 25, 32].includes(k))) ym0.push('緑一色');
    const cands = [];
    const add = (yaku, fu, ym) => cands.push(ym.length ? { ym, yaku: ym.map(n => [n, 13]), han: 13 * ym.length, fu: 0 } : { ym, yaku, han: yaku.reduce((s, y) => s + y[1], 0), fu });
    if (!melds.length) {
      const [st, sk] = shantenSpecial(c);
      if (sk === -1) add([], 0, [...ym0.filter(n => n === '天和' || n === '地和'), '国士無双']);
      if (st === -1) { const y = [['七対子', 2], ...base]; if (yaoAll) y.push(['混老頭', 2]); add(y, 25, ym0); }
    }
    const mg = melds.map(m => m.type === 'chi' ? { t: 's', k: Math.min(...m.tiles.map(kind)), open: true } : { t: 'k', k: kind(m.tiles[0]), open: m.type !== 'ankan', kan: m.type !== 'pon' });
    if (shantenNormal(c, melds.length) === -1) for (const d of decompose(c)) {
      if (d.groups.length + mg.length !== 4) continue;
      const spots = []; if (d.pair === wk) spots.push(-1);
      d.groups.forEach((g, i) => { if (g.t === 'k' ? g.k === wk : wk >= g.k && wk <= g.k + 2) spots.push(i); });
      for (const sp of spots) {
        const gs = d.groups.map((g, i) => ({ ...g, open: false, ron: !x.tsumo && i === sp })).concat(mg);
        const y = base.slice(), ym = ym0.slice();
        const trip = gs.filter(g => g.t === 'k'), seqs = gs.filter(g => g.t === 's');
        const ank = trip.filter(g => !g.open && !g.ron).length, kans = trip.filter(g => g.kan).length;
        const has = k => trip.some(g => g.k === k);
        const yakuPair = (d.pair >= 31 ? 2 : 0) + (d.pair === 27 + x.round ? 2 : 0) + (d.pair === 27 + x.seat ? 2 : 0);
        let wfu = 0;
        if (sp === -1) wfu = 2; else { const g = gs[sp]; if (g.t === 's') { const o = wk - g.k; if (o === 1 || (o === 2 && g.k % 9 === 0) || (o === 0 && g.k % 9 === 6)) wfu = 2; } }
        const pinfu = closed && seqs.length === 4 && !yakuPair && !wfu;
        if (pinfu) y.push(['平和', 1]);
        if (closed) {
          const m = {}; seqs.forEach(g => m[g.k] = (m[g.k] || 0) + 1);
          const n = Object.values(m).reduce((s, v) => s + (v >> 1), 0);
          if (n === 1) y.push(['一盃口', 1]); if (n === 2) y.push(['二盃口', 3]);
        }
        for (const [k, n] of [[31, '白'], [32, '發'], [33, '中']]) if (has(k)) y.push(['役牌 ' + n, 1]);
        if (has(27 + x.round)) y.push(['場風 ' + WIND[x.round], 1]);
        if (has(27 + x.seat)) y.push(['自風 ' + WIND[x.seat], 1]);
        for (let i = 0; i < 7; i++) if ([0, 9, 18].every(o => seqs.some(g => g.k === i + o))) { y.push(['三色同順', closed ? 2 : 1]); break; }
        for (let i = 0; i < 9; i++) if ([0, 9, 18].every(o => has(i + o))) y.push(['三色同刻', 2]);
        for (const o of [0, 9, 18]) if ([0, 3, 6].every(i => seqs.some(g => g.k === o + i))) y.push(['一気通貫', closed ? 2 : 1]);
        if (trip.length === 4) y.push(['対々和', 2]);
        if (ank === 3) y.push(['三暗刻', 2]);
        if (kans === 3) y.push(['三槓子', 2]);
        const drag = [31, 32, 33].filter(has).length, wnd = [27, 28, 29, 30].filter(has).length;
        if (drag === 2 && d.pair >= 31) y.push(['小三元', 2]);
        if (yaoAll) y.push(['混老頭', 2]);
        else if (isYao(d.pair) && gs.every(g => g.t === 'k' ? isYao(g.k) : g.k % 9 === 0 || g.k % 9 === 6)) y.push(honor ? ['混全帯幺九', closed ? 2 : 1] : ['純全帯幺九', closed ? 3 : 2]);
        if (ank === 4) ym.push(sp === -1 ? '四暗刻単騎' : '四暗刻');
        if (drag === 3) ym.push('大三元');
        if (wnd === 4) ym.push('大四喜'); else if (wnd === 3 && d.pair >= 27 && d.pair <= 30) ym.push('小四喜');
        if (kans === 4) ym.push('四槓子');
        if (!melds.length && suits.size === 1 && !honor) { const o = [...suits][0] * 9; if ([3, 1, 1, 1, 1, 1, 1, 1, 3].every((n, i) => c[o + i] >= n)) ym.push('九蓮宝燈'); }
        let fu = 20 + yakuPair + wfu;
        for (const g of trip) { let f = isYao(g.k) ? 4 : 2; if (!g.open && !g.ron) f *= 2; if (g.kan) f *= 4; fu += f; }
        if (closed && !x.tsumo) fu += 10;
        if (x.tsumo && !pinfu) fu += 2;
        if (pinfu && x.tsumo) fu = 20;
        if (!closed && fu === 20) fu = 30;
        add(y, Math.ceil(fu / 10) * 10, ym);
      }
    }
    if (!cands.length) return null;
    const val = r => basePoint(r) * 1000 + r.han * 10 + r.fu / 100;
    const best = cands.filter(r => r.han > 0).sort((a, b) => val(b) - val(a))[0];
    if (!best) return { han: 0, fu: 0, yaku: [], base: 0, noYaku: true };
    if (!best.ym.length) {
      const cnt = inds => (inds || []).reduce((s, t) => s + ac[doraOf(kind(t))], 0);
      const n = cnt(x.dora), r = all.filter(t => RED.includes(t) && x.red !== false).length, u = x.riichi ? cnt(x.ura) : 0;
      if (n) best.yaku.push(['ドラ', n]); if (r) best.yaku.push(['赤ドラ', r]); if (u) best.yaku.push(['裏ドラ', u]);
      best.han += n + r + u;
    }
    best.base = basePoint(best);
    best.name = best.ym.length > 1 ? best.ym.length + '倍役満' : best.ym.length ? '役満' : best.han >= 13 ? '数え役満' : best.han >= 11 ? '三倍満' : best.han >= 8 ? '倍満' : best.han >= 6 ? '跳満' : best.base === 2000 ? '満貫' : '';
    return best;
  }
  function basePoint(r) {
    if (r.ym.length) return 8000 * r.ym.length;
    const h = r.han;
    return h >= 13 ? 8000 : h >= 11 ? 6000 : h >= 8 ? 4000 : h >= 6 ? 3000 : h >= 5 ? 2000 : Math.min(2000, r.fu * 2 ** (h + 2));
  }
  const up = n => Math.ceil(n / 100) * 100;

  // ---- 対局の進行 ----
  function create(names, opt = {}) {
    const s = { game: 'mahjong', opt: { rounds: 1, red: true, ...opt }, round: 0, kyoku: 0, honba: 0, sticks: 0, ev: { n: 0 }, p: names.map(() => ({ score: 25000 })) };
    deal(s); return s;
  }
  function event(s, seat, text, type) { s.ev = { n: s.ev.n + 1, seat, text, type }; }
  function deal(s) {
    s.wall = shuffle([...Array(136).keys()]); s.dead = s.wall.splice(122); s.pos = 0; s.kans = 0; s.dealer = s.kyoku; s.result = null; s.ready = {};
    s.p.forEach(p => Object.assign(p, { hand: [], melds: [], river: [], cut: [], riichi: 0, ippatsu: false, first: true, tempF: false, richF: false, kui: [], drawn: null }));
    for (let i = 0; i < 4; i++) s.p[i].hand = s.wall.slice(s.pos, s.pos += 13).sort((a, b) => a - b);
    s.turn = s.dealer; s.pend = null; s.resp = {}; event(s, -1, label(s), 'deal'); draw(s, s.turn);
  }
  const label = s => WIND[s.round] + (s.kyoku + 1) + '局' + (s.honba ? ' ' + s.honba + '本場' : '');
  const left = s => 122 - s.pos - s.kans;
  const wind = (s, i) => (i - s.dealer + 4) % 4;
  function draw(s, i, rin) {
    const p = s.p[i]; const t = rin ? s.dead[s.kans - 1] : s.wall[s.pos++];
    p.hand.push(t); p.drawn = t; p.tempF = false; p.kui = []; s.rin = !!rin; s.turn = i; s.phase = 'discard';
  }
  const doraInd = s => s.dead.filter((_, i) => i >= 4 && i % 2 === 0 && i < 6 + 2 * s.kans).slice(0, 5);
  const uraInd = s => s.dead.filter((_, i) => i >= 5 && i % 2 === 1 && i < 6 + 2 * s.kans).slice(0, 5);
  const closedP = p => p.melds.every(m => m.type === 'ankan');
  function winOf(s, i, t, how) {
    const p = s.p[i], tsumo = how === 'tsumo', hand = tsumo ? p.hand : p.hand.concat(t);
    if (shanten(counts(hand), p.melds.length) !== -1) return null;
    const r = evaluate({ hand, melds: p.melds, win: t, tsumo, riichi: p.riichi, ippatsu: p.ippatsu, rinshan: tsumo && s.rin, last: left(s) === 0 && how !== 'chankan', chankan: how === 'chankan', first: tsumo && p.first && !p.melds.length, round: s.round, seat: wind(s, i), dora: doraInd(s), ura: uraInd(s), red: s.opt.red });
    return r && !r.noYaku ? r : null;
  }
  const uniqKind = tiles => { const m = new Map(); for (const t of tiles) { const id = RED.includes(t) ? 'r' + kind(t) : kind(t); if (!m.has(id)) m.set(id, t); } return [...m.values()]; };
  function actions(s, i) {
    const p = s.p[i], out = [];
    if (s.phase === 'call') return s.resp[i] ? [] : s.pend[i] || [];
    if (s.phase !== 'discard' || s.turn !== i) return out;
    const c = counts(p.hand);
    if (p.drawn != null && winOf(s, i, p.drawn, 'tsumo')) out.push({ t: 'tsumo' });
    if (p.first && p.drawn != null && !p.melds.length && YAO.filter(k => c[k]).length >= 9) out.push({ t: 'kyushu' });
    if (p.drawn != null && left(s) > 0 && s.kans < 4) {
      for (let k = 0; k < 34; k++) if (c[k] === 4) {
        if (p.riichi) {
          if (kind(p.drawn) !== k) continue;
          const b = c.slice(); b[k]--; const w0 = waits(b, p.melds.length); b[k] = 0; const w1 = waits(b, p.melds.length + 1);
          if (w0.join() !== w1.join()) continue;
        }
        out.push({ t: 'ankan', k });
      }
      if (!p.riichi) p.melds.forEach(m => { if (m.type === 'pon' && c[kind(m.tiles[0])]) out.push({ t: 'kakan', k: kind(m.tiles[0]) }); });
    }
    if (p.riichi) { out.push({ t: 'cut', c: p.drawn }); return out; }
    const ri = closedP(p) && p.score >= 1000 && left(s) >= 4 && p.drawn != null && shanten(c, p.melds.length) <= 0;
    for (const t of p.hand) if (!p.kui.includes(kind(t))) {
      out.push({ t: 'cut', c: t });
      if (ri) { c[kind(t)]--; if (shanten(c, p.melds.length) === 0) out.push({ t: 'riichi', c: t }); c[kind(t)]++; }
    }
    return out;
  }
  function furiten(s, i, w) { const p = s.p[i]; return p.tempF || p.richF || (w || waits(counts(p.hand), p.melds.length)).some(k => p.cut.includes(k)); }
  function callsFor(s, from, t) {
    const pend = {}, k = kind(t), last = left(s) === 0;
    for (let d = 1; d < 4; d++) {
      const i = (from + d) % 4, p = s.p[i], a = [], c = counts(p.hand);
      if (winOf(s, i, t, 'ron') && !furiten(s, i)) a.push({ t: 'ron' });
      if (!last && !p.riichi) {
        const same = p.hand.filter(x => kind(x) === k), rest = kui => p.hand.length - 2 > 0 && kui;
        if (c[k] >= 2 && p.hand.some(x => kind(x) !== k)) {
          const seen = new Set();
          for (let a1 = 0; a1 < same.length; a1++) for (let b = a1 + 1; b < same.length; b++) { const u = [same[a1], same[b]], id = u.filter(x => RED.includes(x)).length; if (!seen.has(id)) { seen.add(id); a.push({ t: 'pon', u }); } }
        }
        if (c[k] === 3 && s.kans < 4) a.push({ t: 'kan', u: same });
        if (d === 1 && k < 27) for (const [x, y] of [[-2, -1], [-1, 1], [1, 2]]) {
          const n = k % 9; if (n + x < 0 || n + y > 8 || !c[k + x] || !c[k + y]) continue;
          const kui = kuikae('chi', k, [k + x, k + y]);
          for (const u1 of uniqKind(p.hand.filter(z => kind(z) === k + x))) for (const u2 of uniqKind(p.hand.filter(z => kind(z) === k + y)))
            if (p.hand.some(z => z !== u1 && z !== u2 && !kui.includes(kind(z)))) a.push({ t: 'chi', u: [u1, u2] });
        }
      }
      if (a.length) pend[i] = [...a, { t: 'pass' }];
    }
    return pend;
  }
  function kuikae(type, k, used) {
    const r = [k]; if (type !== 'chi') return r;
    const [a, b] = used.slice().sort((x, y) => x - y);
    if (k < a && b % 9 < 8) r.push(b + 1); if (k > b && a % 9 > 0) r.push(a - 1);
    return r;
  }
  const same = (a, b) => a.t === b.t && a.c === b.c && a.k === b.k && (a.u || []).join() === (b.u || []).join();
  function apply(s, i, act) {
    if (s.phase === 'end') return false;
    const a = actions(s, i).find(x => same(x, act)); if (!a) return false;
    const p = s.p[i];
    if (s.phase === 'call') { s.resp[i] = a; resolve(s); return true; }
    if (a.t === 'tsumo') { finish(s, [{ i, r: winOf(s, i, p.drawn, 'tsumo'), t: p.drawn }], null); return true; }
    if (a.t === 'kyushu') { event(s, i, '九種九牌', 'draw'); abort(s, '九種九牌'); return true; }
    if (a.t === 'ankan') {
      const u = p.hand.filter(t => kind(t) === a.k); p.hand = p.hand.filter(t => kind(t) !== a.k);
      p.melds.push({ type: 'ankan', tiles: u }); clearFirst(s); s.kans++; event(s, i, 'カン', 'call'); draw(s, i, true); return true;
    }
    if (a.t === 'kakan') {
      const t = p.hand.find(x => kind(x) === a.k); const pend = {};
      for (let d = 1; d < 4; d++) { const j = (i + d) % 4; if (winOf(s, j, t, 'chankan') && !furiten(s, j)) pend[j] = [{ t: 'ron' }, { t: 'pass' }]; }
      p.hand.splice(p.hand.indexOf(t), 1); event(s, i, 'カン', 'call');
      s.last = { i, t, kakan: a.k };
      if (Object.keys(pend).length) { s.phase = 'call'; s.pend = pend; s.resp = {}; } else doKakan(s);
      return true;
    }
    // 打牌
    const tg = a.c === p.drawn; p.hand.splice(p.hand.indexOf(a.c), 1); p.hand.sort((x, y) => x - y);
    p.drawn = null; p.cut.push(kind(a.c)); p.ippatsu = false; p.kui = [];
    if (a.t === 'riichi') { p.riichi = p.first ? 2 : 1; s.pendRiichi = i; event(s, i, 'リーチ', 'riichi'); } else event(s, i, '', 'cut');
    p.first = false;
    p.river.push({ t: a.c, r: a.t === 'riichi', g: tg });
    s.last = { i, t: a.c }; s.resp = {}; s.pend = callsFor(s, i, a.c); s.phase = 'call'; resolve(s);
    return true;
  }
  function clearFirst(s) { s.p.forEach(p => { p.first = false; p.ippatsu = false; }); }
  function doKakan(s) {
    const { i, t, kakan } = s.last, p = s.p[i], m = p.melds.find(m => m.type === 'pon' && kind(m.tiles[0]) === kakan);
    m.type = 'kakan'; m.tiles.push(t); clearFirst(s); s.kans++; s.pend = null; draw(s, i, true);
  }
  function missed(s) { // 見逃し・フリテン
    const { i, t } = s.last, k = kind(t);
    s.p.forEach((p, j) => { if (j !== i && !p.tempF && waits(counts(p.hand), p.melds.length).includes(k)) { p.tempF = true; if (p.riichi) p.richF = true; } });
  }
  const prio = t => t === 'ron' ? 3 : t === 'pon' || t === 'kan' ? 2 : t === 'chi' ? 1 : 0;
  function resolve(s) {
    const { i: from, t, kakan } = s.last;
    let best = 0; for (const j in s.resp) best = Math.max(best, prio(s.resp[j].t));
    for (const j in s.pend) if (!s.resp[j]) { const m = Math.max(...s.pend[j].map(a => prio(a.t))); if (m > best || (m === 3)) return; }
    const order = [1, 2, 3].map(d => (from + d) % 4);
    if (best === 3) {
      s.pendRiichi = null; if (s.p[from].riichi && s.p[from].river.at(-1)?.r && s.p[from].river.at(-1).t === t) s.p[from].riichi = 0;
      finish(s, order.filter(j => s.resp[j]?.t === 'ron').map(j => ({ i: j, r: winOf(s, j, t, kakan != null ? 'chankan' : 'ron'), t })), from); return;
    }
    missed(s);
    if (kakan != null) { doKakan(s); return; }
    if (s.pendRiichi != null) { const p = s.p[s.pendRiichi]; p.score -= 1000; s.sticks++; p.ippatsu = true; s.pendRiichi = null; }
    if (best) {
      const j = order.find(j => prio(s.resp[j]?.t) === best), a = s.resp[j], p = s.p[j];
      a.u.forEach(x => p.hand.splice(p.hand.indexOf(x), 1));
      s.p[from].river.at(-1).c = true; clearFirst(s);
      p.melds.push({ type: a.t === 'kan' ? 'kan' : a.t, tiles: a.t === 'chi' ? [t, ...a.u] : [...a.u, t], got: t, from: (from - j + 4) % 4 });
      event(s, j, { pon: 'ポン', chi: 'チー', kan: 'カン' }[a.t], 'call'); s.pend = null;
      if (a.t === 'kan') { s.kans++; draw(s, j, true); }
      else { s.turn = j; s.phase = 'discard'; p.drawn = null; p.tempF = false; s.rin = false; p.kui = kuikae(a.t, kind(t), a.u.map(kind)); }
      return;
    }
    s.pend = null;
    if (left(s) === 0) return exhaust(s);
    draw(s, (from + 1) % 4);
  }
  function exhaust(s) {
    const d = [0, 0, 0, 0], n = s.p.map((p, i) => i).filter(i => { const p = s.p[i]; return !p.river.some(r => r.c) && p.river.every(r => isYao(kind(r.t))); });
    const ten = s.p.map(p => waits(counts(p.hand), p.melds.length)), T = ten.filter(w => w.length).length;
    if (n.length) n.forEach(i => s.p.forEach((_, j) => { if (i !== j) { const v = i === s.dealer || j === s.dealer ? 4000 : 2000; d[i] += v; d[j] -= v; } }));
    else if (T && T < 4) ten.forEach((w, i) => d[i] = w.length ? 3000 / T : -3000 / (4 - T));
    event(s, -1, '流局', 'draw');
    end(s, { type: 'draw', title: n.length ? '流し満貫' : '流局', tenpai: ten, delta: d }, ten[s.dealer].length > 0, true);
  }
  function abort(s, title) { end(s, { type: 'abort', title, delta: [0, 0, 0, 0] }, true, true); }
  function finish(s, wins, from) {
    const d = [0, 0, 0, 0]; let first = true;
    for (const w of wins) {
      const b = w.r.base, oya = w.i === s.dealer, hb = first ? s.honba : 0; let got = 0;
      if (from == null) {
        s.p.forEach((_, j) => { if (j !== w.i) { const v = up(b * (oya || j === s.dealer ? 2 : 1)) + 100 * hb; d[j] -= v; got += v; } });
        w.pay = oya ? up(b * 2) + 'オール' : up(b) + '・' + up(b * 2);
      } else { const v = up(b * (oya ? 6 : 4)) + 300 * hb; d[from] -= v; got = v; w.pay = '' + up(b * (oya ? 6 : 4)); }
      w.gain = got; d[w.i] += got; if (first) { d[w.i] += s.sticks * 1000; first = false; }
    }
    event(s, wins[0].i, from == null ? 'ツモ' : wins.length > 1 ? 'ダブロン' : 'ロン', 'win');
    s.sticks = 0;
    end(s, { type: 'win', from, delta: d, wins: wins.map(w => ({ i: w.i, t: w.t, pay: w.pay, yaku: w.r.yaku, han: w.r.han, fu: w.r.fu, name: w.r.name, ym: w.r.ym.length > 0, ura: s.p[w.i].riichi ? uraInd(s) : [] })) }, wins.some(w => w.i === s.dealer), false);
  }
  function end(s, r, stay, ryu) {
    s.phase = 'end'; s.pend = null; s.ready = {}; s.result = { ...r, label: label(s) };
    s.p.forEach((p, i) => p.score += r.delta[i]);
    const lastRound = s.round === s.opt.rounds - 1 && s.kyoku === 3, top = Math.max(...s.p.map(p => p.score));
    const topIs = i => s.p[i].score === top && s.p.findIndex(p => p.score === top) === i;
    s.result.over = s.p.some(p => p.score < 0) || (lastRound && r.type !== 'abort' && (!stay || (topIs(s.dealer) && top >= 30000)));
    s.nextHand = { stay, honba: stay || ryu ? s.honba + 1 : 0 };
    if (s.result.over && s.sticks) { const i = s.p.findIndex(p => p.score === top); s.p[i].score += s.sticks * 1000; s.sticks = 0; }
  }
  function next(s) {
    if (s.phase !== 'end' || s.result.over) return;
    s.honba = s.nextHand.honba;
    if (!s.nextHand.stay) { s.kyoku++; if (s.kyoku > 3) { s.kyoku = 0; s.round++; } }
    deal(s);
  }
  const waiting = s => s.phase === 'call' ? Object.keys(s.pend).filter(i => !s.resp[i]).map(Number) : s.phase === 'discard' ? [s.turn] : [];

  // 他の人の手牌を伏せた、その人用の盤面
  function view(s, me, all = false) { // all: 見学の人に全員の手牌を見せる
    const end = s.phase === 'end';
    return {
      game: 'mahjong', me, phase: s.phase, turn: s.turn, round: s.round, kyoku: s.kyoku, honba: s.honba, sticks: s.sticks, dealer: s.dealer, label: label(s), left: left(s),
      dora: doraInd(s), ev: s.ev, last: s.last, opt: s.opt, result: s.result, ready: s.ready, acts: me >= 0 ? actions(s, me) : [],
      // 誰が鳴けるかは本人以外に見せない
      wait: s.phase === 'discard' ? [s.turn] : [],
      p: s.p.map((p, i) => ({ score: p.score, melds: p.melds, river: p.river, riichi: p.riichi, n: p.hand.length, cut: p.cut,
        hand: all || i === me || (end && (s.result.wins?.some(w => w.i === i) || s.result.tenpai?.[i].length)) ? p.hand : null,
        drawn: all || i === me ? p.drawn : p.drawn != null, fur: i === me && (p.tempF || p.richF) })),
    };
  }

  // ---- ヒント ----
  function seen(v) { // 自分から見えている枚数
    const c = Array(34).fill(0), add = t => c[kind(t)]++;
    v.p.forEach(p => { p.melds.forEach(m => m.tiles.forEach(add)); p.river.forEach(r => { if (!r.c) add(r.t); }); });
    (v.p[v.me]?.hand || []).forEach(add); v.dora.forEach(add); return c;
  }
  function waitInfo(v, hand) { // 13枚の手の待ち
    const p = v.p[v.me], c = counts(hand), sn = seen(v), w = waits(c, p.melds.length);
    const list = w.map(k => {
      const t = [0, 1, 2, 3].map(i => k * 4 + i).find(t => !hand.includes(t) && !RED.includes(t)) ?? k * 4;
      const x = { hand: hand.concat(t), melds: p.melds, win: t, round: v.round, seat: wind(v, v.me), dora: v.dora, red: v.opt.red, riichi: p.riichi };
      const ron = evaluate({ ...x, tsumo: false }), tsu = evaluate({ ...x, tsumo: true });
      return { k, left: Math.max(0, 4 - sn[k]), ron: ron && !ron.noYaku ? ron : null, tsumo: tsu && !tsu.noYaku ? tsu : null };
    });
    return { list, furiten: p.fur || w.some(k => p.cut.includes(k)) };
  }
  function aims(v) { // 狙えそうな役（目安）
    const p = v.p[v.me], hand = p.hand, c = counts(hand), closed = closedP(p), out = [];
    const all = counts(hand.concat(...p.melds.map(m => m.tiles)));
    const n = all.reduce((a, b) => a + b, 0), yao = YAO.reduce((a, k) => a + all[k], 0);
    const mine = [31, 32, 33, 27 + v.round, 27 + wind(v, v.me)];
    for (const k of new Set(mine)) if (all[k] >= 3) out.push('役牌(' + kindName(k) + ') できてる'); else if (all[k] === 2) out.push('役牌(' + kindName(k) + ') あと1枚');
    if (yao <= 3 && p.melds.every(m => m.tiles.every(t => !isYao(kind(t))))) out.push('タンヤオ');
    const h = all.slice(27).reduce((a, b) => a + b, 0), su = [0, 1, 2].map(i => all.slice(i * 9, i * 9 + 9).reduce((a, b) => a + b, 0)), mx = Math.max(...su);
    const others = p.melds.every(m => isHonor(kind(m.tiles[0])) || (kind(m.tiles[0]) / 9 | 0) === su.indexOf(mx));
    if (others && mx >= 11) out.push('清一色'); else if (others && mx + h >= 10) out.push('混一色');
    const pairs = c.filter(x => x >= 2).length, trip = c.filter(x => x >= 3).length + p.melds.filter(m => m.type !== 'chi').length;
    if (!p.melds.length && pairs >= 4 && trip < 2) out.push('七対子');
    if (p.melds.every(m => m.type !== 'chi') && trip + pairs >= 5 && trip >= 1) out.push('対々和');
    if (!p.melds.length && YAO.filter(k => c[k]).length >= 9) out.push('国士無双');
    if (closed && !p.riichi) out.push('リーチ');
    return out.slice(0, 4);
  }
  function hint(v) {
    const p = v.p[v.me]; if (!p || !p.hand) return null;
    const m = p.melds.length;
    if (p.hand.length % 3 === 1) { const sh = shanten(counts(p.hand), m); return { sh, wait: sh === 0 ? waitInfo(v, p.hand) : null, aims: aims(v) }; }
    const cuts = {}; const c = counts(p.hand); let best = 9;
    for (const a of v.acts) if (a.t === 'cut') { const k = kind(a.c); c[k]--; const sh = shanten(c, m); c[k]++; best = Math.min(best, sh); cuts[a.c] = { sh }; }
    // 遠回りにならない牌のうち、次に使える牌が一番多く残るものを「おすすめ」にする
    const sn = seen(v); let rec = null;
    for (const t in cuts) if (cuts[t].sh === best) {
      const k = kind(+t); c[k]--; let n = 0;
      for (let j = 0; j < 34; j++) if (c[j] < 4 && sn[j] < 4) { c[j]++; if (shanten(c, m) < best) n += 4 - sn[j]; c[j]--; }
      c[k]++; n = n * 10 + (isHonor(k) ? 6 : Math.abs(k % 9 - 4)) - (RED.includes(+t) ? 9 : 0) - (v.dora.some(d => doraOf(kind(d)) === k) ? 8 : 0);
      if (!rec || n > rec.n) rec = { t: +t, n };
    }
    return { sh: best, cuts, rec: rec && rec.t, aims: aims(v) };
  }

  // ---- コンピューター ----
  function ai(s, i) {
    const acts = actions(s, i); if (!acts.length) return null;
    const v = view(s, i), p = s.p[i], find = t => acts.find(a => a.t === t);
    if (find('tsumo')) return find('tsumo'); if (find('ron')) return find('ron');
    const sn = seen(v), m = p.melds.length, valueK = [31, 32, 33, 27 + s.round, 27 + wind(s, i)];
    const uke = (c, mm, sh) => { let n = 0; for (let k = 0; k < 34; k++) if (c[k] < 4 && sn[k] < 4) { c[k]++; if (shanten(c, mm) < sh) n += 4 - sn[k]; c[k]--; } return n; };
    if (s.phase === 'call') {
      const k = kind(s.last.t), c = counts(p.hand), now = shanten(c, m), open = !closedP(p);
      const threat = s.p.some((q, j) => j !== i && q.riichi);
      const pon = find('pon');
      const tanyao = open && [...p.hand, ...p.melds.flatMap(m => m.tiles)].filter(t => isYao(kind(t))).length === 0 && !isYao(k);
      const hasY = p.melds.some(m => valueK.includes(kind(m.tiles[0])) && m.type !== 'chi');
      if (pon && valueK.includes(k) && !(threat && now > 1)) { c[k] -= 2; if (shanten(c, m + 1) <= now) return pon; c[k] += 2; }
      if (hasY || tanyao) for (const a of acts) if (a.t === 'pon' || a.t === 'chi') {
        const b = c.slice(); a.u.forEach(t => b[kind(t)]--);
        if (shanten(b, m + 1) < now && (tanyao ? a.u.every(t => !isYao(kind(t))) : true) && !(threat && now > 1)) return a;
      }
      return find('pass');
    }
    const ank = find('ankan'); if (ank && (p.riichi || shanten(counts(p.hand), m) <= 2)) { const c = counts(p.hand), a = shanten(c, m); c[ank.k] = 0; if (shanten(c, m + 1) <= a) return ank; }
    if (find('kyushu') && shanten(counts(p.hand), 0) > 3) return find('kyushu');
    const c = counts(p.hand); let best = null;
    const threats = s.p.filter((q, j) => j !== i && q.riichi), dk = v.dora.map(t => doraOf(kind(t)));
    const danger = k => threats.reduce((d, q) => {
      if (q.cut.includes(k)) return d; if (isHonor(k)) return d + (sn[k] >= 3 ? 1 : 4);
      const n = k % 9, su = x => x >= 0 && x < 9 && q.cut.includes(k - n + x), low = n - 3 < 0 || su(n - 3), hi = n + 3 > 8 || su(n + 3);
      return d + (low && hi && (su(n - 3) || su(n + 3)) ? 4 : n === 0 || n === 8 ? 7 : 11);
    }, 0);
    const sh0 = Math.min(...uniqKind(p.hand).map(t => { c[kind(t)]--; const r = shanten(c, m); c[kind(t)]++; return r; }));
    const fold = threats.length && sh0 >= 2;
    const done = new Set();
    for (const a of acts) if (a.t === 'cut') {
      const k = kind(a.c), id = RED.includes(a.c) ? a.c : k; if (done.has(id)) continue; done.add(id);
      c[k]--; const sh = shanten(c, m); let v2 = -sh * 1000; if (!fold && sh === sh0) v2 += uke(c, m, sh) * 4; c[k]++;
      if (isHonor(k)) v2 += valueK.includes(k) ? (c[k] >= 2 ? -20 : 4) : 9; else v2 += Math.abs(k % 9 - 4);
      if (dk.includes(k)) v2 -= 12; if (RED.includes(a.c)) v2 -= 12;
      v2 -= danger(k) * (fold ? 5000 : sh0 === 0 ? 0.5 : 4);
      if (!best || v2 > best.v) best = { v: v2, a };
    }
    const ri = acts.filter(a => a.t === 'riichi');
    if (ri.length && best) { const r = ri.find(a => a.c === best.a.c); if (r) return r; }
    return best ? best.a : acts.find(a => a.t === 'cut');
  }
  return { create, actions, apply, view, ai, next, waiting, hint, waitInfo, evaluate, shanten, waits, counts, kind, kindName, doraOf, WIND, RED, wind, isYao, needReady: s => s.phase === 'end' };
})();
if (typeof module !== 'undefined') module.exports = Mahjong;
