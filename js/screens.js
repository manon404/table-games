// 画面の組み立て（HTML文字列を返すだけ。操作はapp.js）
const Screens = (() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const { tile, back, hana } = Art, M = Mahjong, H = Hanafuda;
  const num = n => Number(n).toLocaleString('ja-JP');
  const sign = n => (n > 0 ? '+' : n < 0 ? '−' : '±') + num(Math.abs(n));
  const btn = (a, label, cls = '', attr = '') => `<button type="button" data-a="${a}" class="${cls}" ${attr}>${label}</button>`;
  const seg = (key, cur, list) => `<div class="seg" role="group">${list.map(([v, l]) => btn('opt', l, String(cur) === String(v) ? 'on' : '', `data-k="${key}" data-v="${v}" aria-pressed="${String(cur) === String(v)}"`)).join('')}</div>`;

  // ---------- 表紙 ----------
  function home(u) {
    return `<div class="home"><div class="poster" aria-hidden="true"><div class="sun"></div>${[8, 0, 28].map((c, i) => hana(c, 'pc pc' + i)).join('')}<div class="ptiles">${[124, 128, 132, 108].map(t => tile(t)).join('')}</div></div>
    <div class="hcol"><h1>table games</h1><p class="lead">麻雀と花札を、それぞれのスマホで。</p>
    <label for="name">なまえ</label><input id="name" maxlength="8" autocomplete="nickname" placeholder="例：おかあさん" value="${esc(u.name)}">
    ${u.trial ? '<p class="note">これは体験版です。一人でコンピューターと遊べます。</p>' : `${btn('host', '部屋を作る', 'big gold')}
    <div class="joinrow"><input id="code" inputmode="numeric" maxlength="5" aria-label="部屋番号" placeholder="部屋番号" value="${esc(u.code)}">${btn('join', '入る', 'big white')}</div>`}
    ${u.trial ? btn('solo', '遊んでみる', 'big gold') : btn('solo', '一人で練習する', 'line')}
    ${u.canResume ? btn('resume', '前の部屋を再開する', 'line') : ''}
    <p class="status" id="status">${esc(u.status)}</p></div></div>`;
  }

  // ---------- 待合室 ----------
  function lobby(r, u) {
    const boss = Room.boss(), o = r.o, [min, max] = Room.limits(o), pl = r.members.filter(m => !m.watch && m.on), g = o.game, hf = g === 'hanafuda';
    const n = hf ? Math.min(max, Math.max(min, pl.length, o.n)) : max, cpu = Math.max(0, n - pl.length), extra = pl.slice(max);
    const names = { mahjong: '麻雀', hanafuda: '花札' };
    const art = { mahjong: tile(124) + tile(132), hanafuda: hana(0) + hana(8) + hana(28) };
    const row = (l, x) => `<div class="orow"><span>${l}</span>${x}</div>`;
    const val = x => `<b>${x}</b>`;
    return `<div class="lobby"><header>${btn('leave', 'やめる', 'txt')}<h2>${r.solo ? '一人で練習' : '待合室'}</h2><span></span></header>
    ${r.solo ? '' : `<section class="invite"><div id="qr"></div><div><p>部屋番号</p><strong class="code">${esc(r.code)}</strong><p class="small">QRコードを読むか、同じサイトで番号を入れてください</p>${btn('share', 'リンクを送る', 'white')}</div></section>
    <section class="mem"><h3>集まった人 <span>${r.members.filter(m => m.on).length}人</span></h3><ul>${r.members.map(m => `<li class="${m.on ? '' : 'off'}"><span class="nm">${esc(m.name)}${m.id === Room.myId ? '（自分）' : ''}</span><span class="tag">${!m.on ? '切断中' : m.watch ? '見学' : extra.includes(m) ? '見学（満席）' : '参加'}</span>${boss && o.seat === 'fix' && r.members[0] !== m ? btn('up', '↑', 'mini', `data-id="${esc(m.id)}" aria-label="上へ"`) : ''}${boss ? btn('watch', m.watch ? '参加に' : '見学に', 'mini', `data-id="${esc(m.id)}"`) : ''}${boss && m.id !== Room.myId ? btn('kick', '外す', 'mini', `data-id="${esc(m.id)}"`) : ''}</li>`).join('')}</ul></section>`}
    <section><h3>遊ぶもの</h3><div class="games">${Object.entries(names).map(([k, a]) => `<button type="button" data-a="game" data-v="${k}" class="game ${g === k ? 'on' : ''}" aria-pressed="${g === k}" ${boss ? '' : 'disabled'}><span class="gart">${art[k]}</span><b>${a}</b></button>`).join('')}</div>
</section>
    <section class="opts"><h3>ルール</h3>${!hf
      ? row('長さ', boss ? seg('rounds', o.rounds, [[1, '東風戦（短い）'], [2, '半荘']]) : val(o.rounds === 1 ? '東風戦' : '半荘')) + row('赤ドラ', boss ? seg('red', o.red, [[true, 'あり'], [false, 'なし']]) : val(o.red ? 'あり' : 'なし'))
      : row('人数', boss ? seg('n', n, [2, 3, 4, 5].map(x => [x, x + '人'])) : val(n + '人')) + row('回数', boss ? seg('months', o.months, [[1, '1回'], [3, '3回'], [6, '6回'], [12, '12回']]) : val(o.months + '回'))
        + (n > 3 ? row(`${n}人のとき`, boss ? seg('rest', o.rest, [['pick', '降りる人を決めて3人'], ['turn', '順番に休んで3人'], ['all', '全員で']]) : val({ pick: '降りる人を決めて3人で', turn: '順番に休んで3人で', all: '全員で' }[o.rest])) : '') + btn('rules', boss ? '花札のルール一覧・変更' : '花札のルール一覧', 'line')}
    ${row('席と最初の親', boss ? seg('seat', o.seat, [['rand', 'ランダム'], ['fix', '名前の並び順']]) : val(o.seat === 'fix' ? '名前の並び順' : 'ランダム'))}${o.seat === 'fix' ? `<p class="small">上の人が最初の親です。${boss && !r.solo ? '「↑」で並べ替えられます。' : ''}</p>` : ''}
    ${!r.solo || (hf && n > 3) ? row(hf && n > 3 ? '見学・休みの人に手札を' : hf ? '見学の人に手札を' : '見学の人に手牌を', boss ? seg('show', !!o.show, [[false, '見せない'], [true, '見せる']]) : val(o.show ? '見せる' : '見せない')) + (o.show ? `<p class="small">対戦中、${hf && n > 3 ? '見学・休みの人' : '見学の人'}には全員の${hf ? '手札' : '手牌'}が見えます。</p>` : '') : ''}</section>
    <footer>${boss ? `<p>${cpu ? `足りない${cpu}人はコンピューターが入ります` : 'メンバーがそろいました'}</p>${btn('start', 'はじめる', 'big gold')}` : `<p>部屋を作った人が始めるのを待っています</p>`}</footer></div>`;
  }

  // ---------- 麻雀 ----------
  const meldHtml = (m, red) => { // 鳴いた牌を横向きにして、誰から鳴いたか分かるようにする
    if (m.type === 'ankan') return `<span class="meld">${back()}${tile(m.tiles[1], '', '', red)}${tile(m.tiles[2], '', '', red)}${back()}</span>`;
    const t = m.tiles.filter(x => x !== m.got), pos = m.from === 3 ? 0 : m.from === 2 ? 1 : t.length;
    return `<span class="meld">${[...t.slice(0, pos).map(x => tile(x, '', '', red)), `<i class="side">${tile(m.got, '', '', red)}</i>`, ...t.slice(pos).map(x => tile(x, '', '', red))].join('')}</span>`;
  };
  function mahjong(r, v, u) {
    const me = v.me, base = Math.max(0, me), rel = i => (i - base + 4) % 4, red = v.opt.red, my = me >= 0 ? v.p[me] : null, last = v.last;
    const wait = v.p.map(p => p.river.length - 1), peek = me < 0 && v.phase !== 'end' && v.p.every(p => p.hand); // peek: 見学で全員の手牌が見える
    const layer = v.p.map((p, i) => {
      const k = rel(i), rows = [p.river.slice(0, 6), p.river.slice(6, 12), p.river.slice(12)]; let idx = 0;
      return `<div class="layer l${k}"><div class="river">${rows.map(rw => `<div>${rw.map(x => { const lt = last && last.i === i && idx === wait[i] && !x.c && last.t === x.t; idx++; const t = tile(x.t, (x.c ? 'gone ' : '') + (x.g ? 'tg ' : '') + (lt ? 'last' : ''), '', red); return x.r ? `<i class="side">${t}</i>` : t; }).join('')}</div>`).join('')}</div>
      <div class="edge"><span class="closed">${k === 0 && me >= 0 ? '' : p.hand && !peek ? p.hand.map(t => tile(t, '', '', red)).join('') : Array(p.n).fill(back()).join('')}</span><span class="melds">${p.melds.map(m => meldHtml(m, red)).join('')}</span></div></div>`;
    }).join('');
    const plates = v.p.map((p, i) => `<div class="plate p${rel(i)} ${v.phase === 'discard' && v.turn === i ? 'turn' : ''}"><b class="w ${i === v.dealer ? 'oya' : ''}">${M.WIND[M.wind(v, i)]}</b><span class="nm">${esc(r.seats[i]?.name)}</span><span class="sc">${num(p.score)}</span>${p.riichi ? '<em>リーチ</em>' : r.seats[i]?.off ? '<em class="off">切断中</em>' : ''}</div>`).join('');
    const h = u.hint && my && v.phase !== 'end' ? M.hint(v) : null;
    const cutT = v.acts.filter(a => a.t === 'cut').map(a => a.c), ri = v.acts.filter(a => a.t === 'riichi').map(a => a.c);
    const can = u.riichi ? ri : cutT, turn = cutT.length > 0;
    let hand = '';
    if (my) {
      const main = my.hand.filter(t => t !== my.drawn).sort((a, b) => a - b), all = my.drawn != null ? [...main, my.drawn] : main;
      hand = all.map(t => { const ok = can.includes(t), good = h?.rec === t; return tile(t, (t === my.drawn ? 'drawn ' : '') + (u.sel === t ? 'sel ' : '') + (turn && !ok ? 'dim ' : '') + (turn && good && !u.riichi ? 'good ' : ''), `role="button" tabindex="0" data-a="tile" data-t="${t}" aria-label="${M.kindName(t >> 2)}"`, red); }).join('');
    }
    // 見学の人に見せる、全員の手牌（引いた牌は少し離す）
    const peeks = peek ? `<div class="peek">${v.p.map((p, i) => `<div class="${v.phase === 'discard' && v.turn === i ? 'turn' : ''}"><b class="nm">${esc(r.seats[i]?.name)}</b><span>${p.hand.filter(t => t !== p.drawn).sort((a, b) => a - b).map(t => tile(t, '', '', red)).join('')}${p.drawn != null ? tile(p.drawn, 'pd', '', red) : ''}</span></div>`).join('')}</div>` : '';
    // ヒント行
    let hl = '';
    if (me < 0) hl = '見学中です'; else if (v.phase !== 'end') {
      const w = (sh, hd) => { if (sh > 0) return `あと<b>${sh}</b>枚でテンパイ`; const wi = M.waitInfo(v, hd); return `待ち ${wi.list.map(x => `<span class="wt">${tile(x.k * 4 + 1, 'xs', '', false)}<small>残${x.left}${x.ron ? '' : x.tsumo ? '・ツモのみ' : '・役なし'}</small></span>`).join('')}${wi.furiten ? '<b class="warn">フリテン</b>' : ''}`; };
      if (u.riichi && u.sel == null) hl = 'リーチで捨てる牌を選んでください';
      else if (turn && u.sel != null && my.hand.includes(u.sel)) hl = (h ? (h.cuts[u.sel] ? w(h.cuts[u.sel].sh, my.hand.filter(t => t !== u.sel)) + '　' : '') : '') + 'もう一度押すと捨てます';
      else if (h) hl = (turn ? (h.sh <= 0 ? h.sh < 0 ? 'あがりの形です' : 'テンパイにできます（「おすすめ」の牌を捨てる）' : `あと<b>${h.sh}</b>枚でテンパイ`) : h.wait ? w(0, my.hand) : `あと<b>${h.sh}</b>枚でテンパイ`) + (h.aims.length && h.sh > 0 ? `<span class="aim">狙い：${h.aims.join('・')}</span>` : '');
      else if (turn) hl = 'あなたの番です'; if (my.riichi && my.hand.length % 3 !== 1 && !v.acts.some(a => a.t === 'tsumo')) hl = 'リーチ中（自動で捨てます）';
    }
    // 操作ボタン
    const A = v.acts, B = [], ab = (a, l, c = '') => B.push(btn('act', l, c, `data-i="${A.indexOf(a)}"`)), mini = a => a.u.map(t => tile(t, 'xs', '', red)).join('');
    for (const a of A) { if (a.t === 'tsumo') ab(a, 'ツモ', 'win'); if (a.t === 'ron') ab(a, 'ロン', 'win'); }
    if (ri.length) B.push(btn('riichi', u.riichi ? 'リーチをやめる' : 'リーチ', 'red'));
    for (const a of A) { if (a.t === 'pon') ab(a, 'ポン' + (A.filter(x => x.t === 'pon').length > 1 ? mini(a) : '')); if (a.t === 'chi') ab(a, 'チー' + (A.filter(x => x.t === 'chi').length > 1 ? mini(a) : '')); if (a.t === 'kan') ab(a, 'カン'); if (a.t === 'ankan' || a.t === 'kakan') ab(a, 'カン' + tile(a.k * 4 + 1, 'xs', '', false)); if (a.t === 'kyushu') ab(a, '九種九牌で流す'); }
    const ps = A.find(a => a.t === 'pass'); if (ps) ab(ps, 'スキップ', 'ghost');
    const tp = v.wait[0];
    return `<div class="play mj ${peek ? 'peeking' : ''}"><header><span class="dora"><small>ドラ表示</small>${v.dora.map(t => tile(t, 'xs', '', red)).join('')}</span>${btn('nocall', '鳴かない', 'pill ' + (u.nocall ? 'on' : ''), `aria-pressed="${!!u.nocall}"`)}${btn('yaku', '役', 'pill')}${btn('menu', 'メニュー', 'pill')}</header>
    <div class="stage">${layer}<div class="center"><b>${esc(v.label)}</b><span>残り <b>${v.left}</b></span>${v.sticks ? `<span>供託 ${v.sticks}本</span>` : ''}</div>${plates}</div>
    <div class="hintline">${hl || (tp != null && tp !== me ? `${esc(r.seats[tp]?.name)}の番` : '')}</div>
    ${peek ? peeks : `<div class="acts">${B.join('')}</div><div class="hand ${turn ? 'my' : ''}">${hand}</div>`}</div>`;
  }
  function mjResult(r, v) {
    const x = v.result, nm = i => esc(r.seats[i]?.name), red = v.opt.red; let h = `<h2>${esc(x.title || (x.from == null ? 'ツモ' : 'ロン'))}</h2><p class="sub">${esc(x.label)}</p>`;
    for (const w of x.wins || []) {
      const p = v.p[w.i], hd = p.hand.slice(); const ix = hd.indexOf(w.t); if (ix >= 0) hd.splice(ix, 1); hd.sort((a, b) => a - b);
      h += `<section class="winner"><h3>${nm(w.i)}のあがり${x.from != null ? `<small>${nm(x.from)}から</small>` : ''}</h3><div class="rh">${hd.map(t => tile(t, '', '', red)).join('')}<span class="gap"></span>${tile(w.t, 'last', '', red)}${p.melds.map(m => meldHtml(m, red)).join('')}</div>
      <div class="rd"><span><small>ドラ表示</small>${v.dora.map(t => tile(t, 'xs', '', red)).join('')}</span>${w.ura.length ? `<span><small>裏ドラ</small>${w.ura.map(t => tile(t, 'xs', '', red)).join('')}</span>` : ''}</div>
      <ul class="ylist">${w.yaku.map(y => `<li><span>${esc(y[0])}</span><b>${w.ym ? '役満' : y[1] + '翻'}</b></li>`).join('')}</ul><p class="pts">${w.ym ? '' : `<small>${w.han}翻${w.han < 5 ? ' ' + w.fu + '符' : ''}</small>`}${w.name ? `<em>${esc(w.name)}</em>` : ''}<b>${esc(w.pay)}</b>点</p></section>`;
    }
    if (x.tenpai) h += x.tenpai.map((w, i) => `<section class="ten"><h3>${nm(i)}<small>${w.length ? 'テンパイ' : 'ノーテン'}</small></h3>${w.length && v.p[i].hand ? `<div class="rh">${v.p[i].hand.slice().sort((a, b) => a - b).map(t => tile(t, '', '', red)).join('')}</div>` : ''}</section>`).join('');
    return h + scores(r, v);
  }
  function scores(r, v, unit = '') {
    const x = v.result, ord = v.p.map((p, i) => i).sort((a, b) => v.p[b].score - v.p[a].score);
    const rank = i => 1 + v.p.filter(p => p.score > v.p[i].score).length;
    const rdy = Object.keys(v.ready || {}).length, hum = r.seats.filter(s => s.id && !s.off).length;
    return `<table class="scores ${x.over ? 'fin' : ''}"><tbody>${ord.map(i => `<tr class="${i === v.me ? 'me' : ''}"><td>${rank(i)}位</td><td>${esc(r.seats[i]?.name)}</td><td class="${x.delta[i] < 0 ? 'neg' : 'pos'}">${x.delta[i] ? sign(x.delta[i]) : '0'}</td><td><b>${num(v.p[i].score)}</b>${unit}</td></tr>`).join('')}</tbody></table>
    ${x.over ? `<p class="champ">${esc(ord.filter(i => rank(i) === 1).map(i => r.seats[i]?.name).join('・'))}の優勝！</p>${Room.boss() ? (v.game === 'hanafuda' ? btn('extend', '続ける（点数そのまま、もう1回）', 'big gold') : '') + btn('start', v.game === 'hanafuda' ? '0点から新しく始める' : 'もう一回', v.game === 'hanafuda' ? 'line dark' : 'big gold') + btn('lobby', '待合室に戻る', 'line dark') : '<p class="sub">部屋を作った人が次を選びます</p>'}`
      : v.me >= 0 ? btn('ready', v.ready[v.me] ? `ほかの人を待っています（${rdy}/${hum}）` : '次へ', 'big gold', v.ready[v.me] ? 'disabled' : '') : ''}`;
  }

  // ---------- 花札 ----------
  const TYPES = [['hikari', '光'], ['tane', '絵札'], ['tan', '短冊'], ['kasu', 'カラ']];
  const ofType = (cap, t) => cap.filter(c => H.CARDS[c].type === t).sort((a, b) => a - b);
  const capHtml = (cap, i) => `<button type="button" class="cap" data-a="cap" data-i="${i}" aria-label="取った札を大きく見る">${cap.length ? TYPES.map(([t]) => { const c = ofType(cap, t); return c.length ? `<span class="cg" style="--n:${c.length}">${c.map(x => hana(x, 'cm')).join('')}</span>` : ''; }).join('') : '<small>まだ取った札はありません</small>'}</button>`;
  const total = y => y.reduce((a, b) => a + b[1], 0);
  function hanafuda(r, v, u) {
    const me = v.me, base = Math.max(0, me), all = v.p.length, n = v.k, order = [...Array(all).keys()].map(d => (base + d) % all), ops = me < 0 ? order : order.slice(1), my = me >= 0 ? v.p[me] : null;
    const plays = v.acts.filter(a => a.t === 'play'), picks = v.acts.filter(a => a.t === 'pick'), dropA = v.phase === 'drop' && v.acts.length, sel = u.sel != null && plays.some(a => a.c === u.sel) ? u.sel : null, fld = v.field.filter(c => c != null);
    const targets = picks.length ? picks.map(a => a.m) : sel != null ? fld.filter(c => c >> 2 === sel >> 2) : [];
    const bar = i => { const p = v.p[i], y = total(H.yaku(p.cap, v.opt, n, p.sara)); return `<div class="hbar ${v.turn === i && !['end', 'sara'].includes(v.phase) ? 'turn' : ''}"><b class="nm">${esc(r.seats[i]?.name)}</b>${p.out ? '<em class="off">休み</em>' : i === v.dealer ? '<em>親</em>' : ''}${p.sara ? '<em class="koi">さらし</em>' : ''}${r.seats[i]?.off ? '<em class="off">切断中</em>' : ''}${p.out ? '' : `<span>札 <b>${H.points(p.cap, v.opt, n)}</b>${y ? ` 役 <b>${y}</b>` : ''}</span>`}<span>合計 ${p.score ? sign(p.score) : 0}</span></div>`; };
    const can = c => fld.some(f => f >> 2 === c >> 2), who = `${esc(r.seats[v.turn]?.name)}の番`;
    let hl = me < 0 ? '見学中です' : who;
    if (dropA) hl = '手札を見て、出るか降りるか選んでください';
    else if (v.phase === 'drop') hl = `${esc(r.seats[v.turn]?.name)}が、出るか降りるか考えています`;
    else if (picks.length) hl = 'めくった札と合わせる札を、場から選んでください';
    else if (plays.length) hl = sel == null ? 'あなたの番です。手札を1枚選んでください' : targets.length === 2 ? 'どちらを取るか、場の札を押してください' : targets.length ? 'もう一度押すと、光っている札と合わせます' : '合う札がありません。もう一度押すと場に出します';
    else if (v.phase === 'sara') hl = 'さらしをするか選んでいます';
    else if (my?.out) hl = '今回は休みです。' + who;
    let aim = '';
    if (u.hint && my && !my.out && !['end', 'drop'].includes(v.phase)) { const hs = H.hint(v), th = v.p.flatMap((p, i) => i === me ? [] : H.hint(v, i).filter(x => x.miss && !x.any).map(x => [i, x]));
      const need = x => x.more ? `あと${x.more}枚` : 'あと' + x.miss.map(c => H.CARDS[c].name).join('か');
      if (hs.length || th.length) aim = `<div class="aims">${hs.map(x => `<span><b>${x.n}</b>${need(x)}</span>`).join('')}${th.slice(0, 2).map(([i, x]) => `<span class="th">${esc(r.seats[i]?.name)}が<b>${x.n}</b>${need(x)}</span>`).join('')}</div>`; }
    const peek = (me < 0 || my.out) && v.p.some(p => p.hand?.length); // 見学・休みで全員の手札が見える
    const open = p => peek ? (p.hand?.length ? `<div class="open peekh">${p.hand.map(c => hana(c, 'op1')).join('')}</div>` : '') : p.open.length ? `<div class="open"><small>手札</small>${p.open.map(c => hana(c, 'op1')).join('')}</div>` : '';
    // 場も手札も、置き場所を動かさない（なくなった所は空きのまま）
    const slots = [...Array(Math.max(10, v.field.length, ...v.hold.map(h => h.at + 1))).keys()].map(k => { const c = v.field[k], h = v.hold.find(h => h.at === k); return `<span class="slot">${h ? h.cards.map((x, i) => hana(x, 'st', `style="--i:${i}"`)).join('') : c != null ? hana(c, targets.includes(c) ? 'hit' : '', `role="button" tabindex="0" data-a="field" data-c="${c}" aria-label="${H.CARDS[c].name}"`) : ''}</span>`; }).join('');
    const hand = (my?.first || []).map(c => my.hand.includes(c) ? hana(c, (sel === c ? 'sel ' : '') + (u.hint && plays.length && !can(c) ? 'no ' : ''), `role="button" tabindex="0" data-a="card" data-c="${c}" aria-label="${H.CARDS[c].name}"`) : '<i class="hana gone"></i>').join('');
    return `<div class="play hf"><header><b>${v.month + 1}<small>/${v.opt.months}回戦</small></b><span class="gname">${n === 2 ? 'とっぱ' : n === 3 ? 'ばか' : '花札'}</span>${btn('yaku', '役', 'pill')}${btn('menu', 'メニュー', 'pill')}</header>
    <div class="ops o${ops.length} ${peek && n < 4 ? "one" : ""}">${ops.map(i => `<div class="op" data-seat="${i}">${bar(i)}${v.p[i].out ? '' : capHtml(v.p[i].cap, i)}${open(v.p[i])}</div>`).join('')}</div>
    <div class="table"><div class="deck"><span class="slot"><i class="hana hb"></i>${v.flip != null ? hana(v.flip, 'flip') : ''}</span><small>山 ${v.deck}</small></div><div class="field">${slots}</div></div>
    <div class="hintline">${hl}</div>${dropA ? `<div class="acts">${btn('act', '出る', 'red', 'data-i="0"')}${btn('act', '降りる（今回は休み）', '', 'data-i="1"')}</div>` : ''}
    ${my ? `<div class="mine" data-seat="${me}">${bar(me)}${my.out ? '' : capHtml(my.cap, me)}${aim}</div>${my.first.length ? `<div class="hhand ${plays.length || dropA ? 'my' : ''} c${my.first.length > 5 ? Math.ceil(my.first.length / 2) : 5}">${hand}</div>` : ''}` : ''}</div>`;
  }
  const capSheet = (r, v, i) => { const p = v.p[i], y = H.yaku(p.cap, v.opt, v.k, p.sara); return `<h2>${esc(r.seats[i]?.name)}の取った札</h2><p class="sub">札の点 ${H.points(p.cap, v.opt, v.k)}点${y.length ? '　役 ' + y.map(x => esc(x[0]) + ' ' + x[1]).join('・') : ''}</p>${TYPES.map(([t, l]) => { const c = ofType(p.cap, t); return c.length ? `<h3 class="yh">${l}（${c.length}枚）</h3><div class="big4">${c.map(x => hana(x, 'yc')).join('')}</div>` : ''; }).join('') || '<p class="sub">まだありません</p>'}`; };
  const saraAsk = v => `<h2>さらしますか？</h2><p class="sub">手札を全員に見せたまま遊ぶかわりに、ほかの人から1人ずつ点をもらえます。</p>${v.acts.map((a, i) => a.t === 'sara' ? `<section class="winner"><h3>${esc(a.nm)}<small>${a.pt}点</small></h3><div class="big4">${a.open.map(c => hana(c, 'yc')).join('')}</div>${btn('act', a.list ? (a.list.length > 2 ? '全部さらす' : '両方さらす') : 'これをさらす', 'big gold', `data-i="${i}"`)}</section>` : btn('act', 'さらさない', 'line dark', `data-i="${i}"`)).join('')}`;
  function hfResult(r, v) {
    const x = v.result, nm = i => esc(r.seats[i]?.name), f = q => q ? sign(q) : '0';
    return `<h2>${x.win >= 0 ? nm(x.win) + 'の勝ち' : '引き分け'}</h2><p class="sub">${esc(x.label)}・札の点は${x.base}点が基準</p>${x.rows.map((w, i) => ({ w, i })).filter(z => z.w).sort((a, b) => x.delta[b.i] - x.delta[a.i]).map(({ w, i }) => `<section class="ten"><h3>${nm(i)}<small>札 ${w.pt}（${f(w.pt - x.base)}）　役 ${f(x.k * total(w.yaku) - x.tot)}</small></h3>${w.yaku.length ? `<p class="yl">${w.yaku.map(y => `<span>${esc(y[0])} ${y[1]}</span>`).join('')}</p>` : ''}</section>`).join('')}` + scores(r, v, '点');
  }
  // ルール一覧（待合室では変更できる）
  function rules(o, g, edit) {
    const Y = H.cfg(o, g), D = H.cfg({}, g);
    return `<h2>花札のルール一覧</h2><div class="seg wide">${[[2, '2人（とっぱ）'], [3, '3人（ばか）']].map(([k, l]) => btn('rtab', l, k === g ? 'on' : '', `data-v="${k}" aria-pressed="${k === g}"`)).join('')}</div>
    <p class="sub">${g === 2 ? '手札10枚・場8枚。' : '手札7枚・場6枚。4人以上で遊ぶときも、このルールです。'}役の点は、ほかの人から1人ずつもらいます。${edit ? '黄色は、最初の設定から変えたところです。' : '変えられるのは、部屋を作った人の待合室だけです。'}</p>
    ${H.RULES.map(([h, l]) => `<h3 class="yh">${h}</h3>${l.map(([k, nm, d, def, un]) => { const b = typeof def === 'boolean', t = b ? (Y[k] ? 'あり' : 'なし') : Y[k] || un === '枚' ? Y[k] + un : k === 'ptK' ? '0点' : 'なし'; return `<div class="rrow ${Y[k] !== D[k] ? 'ch' : ''}"><span><b>${nm}</b>${d ? `<small>${d}</small>` : ''}</span>${!edit ? `<b>${t}</b>` : b ? btn('rset', t, 'sw ' + (Y[k] ? 'on' : ''), `data-k="${k}" data-v="1" aria-label="${nm}"`) : `<span class="step">${btn('rset', '−', '', `data-k="${k}" data-v="-1" aria-label="${nm}を減らす"`)}<b>${t}</b>${btn('rset', '＋', '', `data-k="${k}" data-v="1" aria-label="${nm}を増やす"`)}</span>`}</div>`; }).join('')}`).join('')}${btn('rcopy', 'この一覧を文字でコピー', 'line dark')}${edit ? btn('rreset', `${g}人のルールを最初に戻す`, 'line dark') : ''}`;
  }

  // ---------- 役の一覧 ----------
  const T = s => { const o = []; let n = []; for (const ch of s) { if (/\d/.test(ch)) n.push(+ch); else if (ch === ' ') o.push(-1); else { const b = { m: 0, p: 9, s: 18, z: 27 }[ch]; n.forEach(d => o.push((b + d - 1) * 4 + 1)); n = []; } } return o.map(t => t < 0 ? '<span class="gap"></span>' : tile(t, 'xs', '', false)).join(''); };
  const YAKU = [['1翻', [['立直（リーチ）', '鳴かずにテンパイして宣言', ''], ['断幺九（タンヤオ）', '2〜8だけで作る。鳴いてもOK', '234m 567m 33p 456p 678s'], ['役牌', '白・發・中、または場・自分の風を3枚', '555z'], ['平和（ピンフ）', '順子4つ、役牌でない頭、両面待ち。鳴くとなし', '234m 567p 22p 345s 678s'], ['門前清自摸和（ツモ）', '鳴かずに自分で引いてあがる', ''], ['一盃口（イーペーコー）', '同じ順子が2つ。鳴くとなし', '223344m']]],
    ['2翻', [['七対子（チートイツ）', '2枚組を7つ', '11m 44m 77m 22p 55p 33s 66z'], ['対々和（トイトイ）', '3枚組を4つ', '222m 555p 888s 666z 11p'], ['三色同順', '同じ数の順子を3種類で。鳴くと1翻', '234m 234p 234s'], ['一気通貫', '同じ種類で1〜9。鳴くと1翻', '123456789p'], ['混全帯幺九（チャンタ）', 'すべての組に1・9か字牌。鳴くと1翻', '123m 789p 111z 99s'], ['三暗刻', '自力でそろえた3枚組が3つ', '222m 555p 888s']]],
    ['3翻以上', [['混一色（ホンイツ）3翻', '1種類＋字牌。鳴くと2翻', '123567m 444z 77z'], ['清一色（チンイツ）6翻', '1種類だけ。鳴くと5翻', '11123456678999s']]],
    ['役満', [['国士無双', '1・9と字牌を全種類', '19m 19p 19s 1234567z'], ['四暗刻', '自力の3枚組が4つ', '222m 555m 888p 333s 11z'], ['大三元', '白・發・中を3枚ずつ', '555z 666z 777z']]]];
  const mjYaku = () => `<h2>麻雀の役</h2><p class="sub">あがるには、役が1つ以上必要です（ドラは役になりません）</p>${YAKU.map(([h, l]) => `<h3 class="yh">${h}</h3>${l.map(([n, d, t]) => `<div class="yk"><b>${n}</b><span>${d}</span>${t ? `<div>${T(t)}</div>` : ''}</div>`).join('')}`).join('')}`;
  function hfYaku(o, n) {
    const Y = H.cfg(o, n), L = [['goko', '五光', [0, 8, 28, 40, 44]], ['shiko', '四光', [0, 8, 28, 44]], ['ame', '雨四光（雨と、ほかの光3枚）', [40, 0, 8, 28]], ['mkb', '松桐坊主', [0, 44, 28]], ['ino', '猪鹿蝶', [24, 36, 20]], ['suga', '菅原（赤短）', [1, 5, 9]], ['omote', '表菅原', [0, 4, 8]], ['ao', '青短', [21, 33, 37]], ['hana', '花見で一杯', [8, 32]], ['tsuki', '月見で一杯', [28, 32]], ...[[0, '松4枚'], [3, '藤4枚'], [4, '菖蒲4枚'], [6, '萩4枚'], [10, '雨4枚'], [11, '桐4枚']].map(([m, l]) => ['m' + m, l, [0, 1, 2, 3].map(i => m * 4 + i)])].filter(x => Y[x[0]]);
    const t = (on, nm, d, p) => on ? `<div class="yk row"><b>${nm}</b><em>${p}点</em><div><span>${d}</span></div></div>` : '';
    return `<h2>花札の役</h2><p class="sub">札の点は、光20・絵札10・短冊5・カラ${Y.ptK}。役の点は、ほかの人から1人ずつもらいます。</p>${L.map(([k, nm, a]) => `<div class="yk row"><b>${nm}</b><em>${Y[k]}点</em><div>${a.map(x => hana(x, 'yc')).join('')}</div></div>`).join('')}
    ${t(Y.nana, `短冊${Y.nanaN}枚`, `${Y.rain ? '雨の札はどれも短冊に数えます。' : ''}${Y.nanaD !== Y.nana ? `雨なしなら${Y.nanaD}点。` : ''}1枚増えるごとに+${Y.nanaP}点`, Y.nana)}${t(Y.kasu, `カラ${Y.kasuN}枚`, `1枚増えるごとに+${Y.kasuP}点`, Y.kasu)}${t(Y.sara3, '三本ざらし', '配られた手札に同じ月が3枚。その3枚を見せて遊ぶ', Y.sara3)}${t(Y.sara2, '三族一（さんぞくいち）', '配られた手札が、同じ月2枚を3組と、残り1枚（3枚・2枚・2枚でもよい）。全部見せて遊ぶ', Y.sara2)}${t(Y.sara1, 'さらし（トイチ・タンイチ）', '配られた手札が、絵札か短冊1枚と、残り全部カラ。全部見せて遊ぶ', Y.sara1)}${t(Y.saraA, '総ガラ', '配られた手札が全部カラ。全部見せて遊ぶ', Y.saraA)}${t(Y.fuke, 'ふけ', `取った札の点が${Y.fukeN}点以下`, Y.fuke)}`;
  }
  const credit = Art.pics ? '<p class="sub">花札の絵：Louie Mantia、すけじょ（<a href="https://creativecommons.org/licenses/by-sa/4.0/deed.ja" target="_blank" rel="noopener">CC BY-SA 4.0</a>・Wikimedia Commons）。月と点数の表示を重ねています。</p>' : '';
  const ruleText = o => [2, 3].map(g => { const Y = H.cfg(o, g), D = H.cfg({}, g); return `【${g}人のルール】\n` + H.RULES.map(([h, l]) => `■${h}\n` + l.map(([k, nm, , def, un]) => `${nm}：${typeof def === 'boolean' ? (Y[k] ? 'あり' : 'なし') : Y[k] || un === '枚' || k === 'ptK' ? Y[k] + un : 'なし'}${Y[k] !== D[k] ? '（変更）' : ''}`).join('\n')).join('\n'); }).join('\n\n');
  const menu = u => `<h2>メニュー</h2><div class="mlist"><div class="orow"><span>ヒント</span>${btn('tog', u.hint ? 'オン' : 'オフ', 'sw ' + (u.hint ? 'on' : ''), 'data-k="hint"')}</div><div class="orow"><span>音</span>${btn('tog', u.sound ? 'オン' : 'オフ', 'sw ' + (u.sound ? 'on' : ''), 'data-k="sound"')}</div><div class="orow"><span>花札に月と点数を出す</span>${btn('tog', u.mn ? 'オン' : 'オフ', 'sw ' + (u.mn ? 'on' : ''), 'data-k="mn"')}</div></div>${Room.boss() ? btn('asklobby', 'この対戦をやめて待合室へ', 'line dark') : ''}${btn('askleave', Room.role === 'guest' ? '部屋から出る' : '終わって表紙へ', 'line dark')}${credit}`;
  const ask = (msg, a, l) => `<h2>${msg}</h2><div class="two">${btn('close', '戻る', 'big white')}${btn(a, l, 'big red')}</div>`;
  return { esc, home, lobby, mahjong, mjResult, hanafuda, hfResult, saraAsk, capSheet, mjYaku, hfYaku, rules, ruleText, menu, ask };
})();
