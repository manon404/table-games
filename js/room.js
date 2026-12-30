// 部屋と通信。部屋を作った人（ホスト）の端末がゲームを進め、ほかの端末へ「その人に見える盤面」だけを送る
const Room = (() => {
  const PREFIX = 'table-games-v1-';
  const Eng = { mahjong: Mahjong, hanafuda: Hanafuda };
  const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('sg:' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('sg:' + k, JSON.stringify(v)); } catch {} }, del(k) { try { localStorage.removeItem('sg:' + k); } catch {} } };
  const myId = store.get('id') || Math.random().toString(36).slice(2, 12); store.set('id', myId);
  const CPU = ['ウメ', 'マツ', 'ツル', 'カメ'];
  const AWAY = 15000; // 切断からこの時間でコンピューターが代わりに打つ
  let onState = () => {}, onStatus = () => {}, role = null, R = null, peer = null, conn = null, timer = null, beat = null, conns = new Map(), code = '', heard = 0;
  const peerOpt = () => window.PEER_OPT || {};

  const limits = o => o.game === 'mahjong' ? [4, 4] : [2, 5];
  function freshRoom(name, solo) {
    return { code: '', solo, host: myId, members: [{ id: myId, name, on: true, watch: false }], o: { game: 'mahjong', rounds: 1, red: true, months: 3, n: 3, rest: 'pick', seat: 'rand', show: false, y: store.get('rules2', {}) }, G: null, seats: [] };
  }
  const player = () => R.members.filter(m => !m.watch);

  // ---------- ホスト側 ----------
  function start() {
    const o = R.o, [min, max] = limits(o); let hs = player().filter(m => m.on);
    hs = hs.slice(0, max);
    const n = o.game === 'hanafuda' ? Math.min(max, Math.max(min, hs.length, o.n)) : max;
    const seats = hs.map(m => ({ id: m.id, name: m.name }));
    for (let i = 0; seats.length < n; i++) seats.push({ id: null, name: CPU[i] });
    if (o.seat !== 'fix') for (let i = seats.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [seats[i], seats[j]] = [seats[j], seats[i]]; }
    R.seats = seats; R.G = Eng[o.game].create(seats.map(s => s.name), { ...o }); changed();
  }
  const away = s => { if (!s.id) return true; const m = R.members.find(m => m.id === s.id); return !m || (!m.on && Date.now() - (m.off || 0) > AWAY); };
  function pubRoom() { return { code: R.code, solo: R.solo, host: R.host, members: R.members.map(({ id, name, on, watch }) => ({ id, name, on, watch })), o: R.o, seats: R.seats.map(s => { const m = R.members.find(m => m.id === s.id); return { id: s.id, name: s.name, cpu: !s.id, off: !!s.id && !(m && m.on) }; }) }; }
  function viewFor(id) { // 「見せる」のときだけ、見学と休みの人へ全員の手札も送る
    if (!R.G) return null; const i = R.seats.findIndex(s => s.id === id);
    return Eng[R.G.game].view(R.G, i, !!R.o.show && (i < 0 || !!R.G.p[i].out));
  }
  function changed() {
    const room = pubRoom();
    if (role === 'host') { store.set('room4', { R, t: Date.now() }); for (const [id, c] of conns) if (c.open) c.send({ t: 's', room, v: viewFor(id) }); }
    if (R.solo) store.set('solo4', { R, t: Date.now() });
    onState(room, viewFor(myId)); loop();
  }
  function loop() {
    clearTimeout(timer); const s = R?.G; if (!s) return; const E = Eng[s.game];
    const later = (ms, f) => { timer = setTimeout(() => { try { f(); } catch (e) { console.error(e); } changed(); }, ms); };
    if (s.phase === 'end') {
      const hum = R.seats.map((x, i) => i).filter(i => !away(R.seats[i]));
      if (!s.result.over && hum.length && hum.every(i => s.ready[i])) later(200, () => E.next(s));
      return;
    }
    const d = E.autoDelay?.(s); if (d) return later(d, () => E.auto(s));
    let soon = null;
    for (const i of E.waiting(s)) {
      if (away(R.seats[i])) { const ms = s.phase === 'call' ? 350 : s.phase === 'drop' ? 1100 : s.game === 'mahjong' ? 550 : 900; return later(ms, () => { const a = E.ai(s, i); if (a) E.apply(s, i, a); }); }
      if (s.game === 'mahjong' && s.phase === 'discard' && s.p[i].riichi) { const a = E.actions(s, i); if (a.length === 1) return later(700, () => E.apply(s, i, a[0])); }
      const m = R.members.find(m => m.id === R.seats[i].id); if (m && !m.on) soon = AWAY - (Date.now() - m.off) + 200;
    }
    if (soon != null) timer = setTimeout(loop, Math.max(200, soon));
  }
  function handle(id, msg) { // 参加者からの操作
    const s = R.G; if (!s) return; const i = R.seats.findIndex(x => x.id === id); if (i < 0) return;
    if (msg.t === 'act' && msg.a && typeof msg.a === 'object') { if (msg.n !== s.ev.n && s.phase !== 'call') return changed(); if (Eng[s.game].apply(s, i, msg.a)) changed(); }
    if (msg.t === 'ready' && s.phase === 'end') { s.ready[i] = 1; changed(); }
  }
  function host(name, resume) {
    role = 'host'; const old = resume && store.get('room4');
    if (old) { R = old.R; R.members.forEach(m => { if (m.id !== myId) { if (m.on) m.off = Date.now(); m.on = false; } else m.on = true; }); } else { R = freshRoom(name, false); R.code = String(10000 + Math.random() * 90000 | 0); }
    onStatus('部屋を準備中…'); openHost(old ? 8 : 0);
  }
  function openHost(retry) {
    if (peer) { peer.destroy(); }
    const p = peer = new Peer(PREFIX + R.code, peerOpt()); code = R.code;
    p.on('open', () => { onStatus(''); changed(); });
    p.on('connection', c => {
      let id = null;
      c.on('data', m => {
        if (!m || typeof m !== 'object') return;
        if (m.t === 'hello') {
          id = String(m.id).slice(0, 20); if (id === myId) return; if (R.ban?.includes(id)) { c.send({ t: 'full' }); setTimeout(() => c.close(), 500); return; }
          const nm = String(m.name || 'ゲスト').slice(0, 8), old = conns.get(id); if (old && old !== c) old.close();
          conns.set(id, c); let mem = R.members.find(x => x.id === id);
          if (!mem) { if (R.members.length >= 10) { c.send({ t: 'full' }); return; } R.members.push(mem = { id, name: nm, watch: false }); }
          mem.name = nm; mem.on = true; c.seen = Date.now(); R.seats.forEach(s => { if (s.id === id) s.name = nm; }); changed();
        } else if (id) { c.seen = Date.now(); if (m.t === 'bye') { lost(id, c, true); } else if (m.t !== 'ping') handle(id, m); else c.send({ t: 'pong' }); }
      });
      const drop = () => id && lost(id, c); c.on('close', drop); c.on('error', drop);
    });
    p.on('disconnected', () => { if (p === peer && !p.destroyed) setTimeout(() => { if (p === peer && p.disconnected && !p.destroyed) p.reconnect(); }, 1500); });
    p.on('error', e => {
      if (p !== peer) return;
      if (e.type === 'unavailable-id') { if (retry > 0) { onStatus('部屋を復元中…'); setTimeout(() => role === 'host' && openHost(retry - 1), 3000); } else { R.code = String(10000 + Math.random() * 90000 | 0); openHost(0); } }
      else if (e.type === 'network' || e.type === 'server-error' || e.type === 'socket-error') onStatus('ネットにつながりません。電波を確認してください');
      else if (e.type === 'browser-incompatible') onStatus('このブラウザーでは通信対戦ができません');
    });
    clearInterval(beat); beat = setInterval(() => { for (const [id, c] of conns) if (Date.now() - c.seen > 12000) lost(id, c); }, 3000);
  }
  function lost(id, c, bye) {
    if (conns.get(id) !== c) return; conns.delete(id); try { c.close(); } catch {}
    const m = R?.members.find(x => x.id === id); if (!m) return; m.on = false; m.off = bye ? 0 : Date.now();
    if (bye && !R.G) R.members = R.members.filter(x => x !== m); changed();
  }

  // ---------- 参加側 ----------
  let joinName = '', joinTimer = null, ever = false;
  function join(c, name) { role = 'guest'; code = c; joinName = name; ever = false; onStatus('部屋を探しています…'); dial(); clearInterval(beat); beat = setInterval(() => { if (role !== 'guest') return; if (conn?.open) { if (Date.now() - heard > 11000) redial(); else conn.send({ t: 'ping' }); } }, 3500); }
  function redial() { if (role !== 'guest') return; onStatus('つなぎ直しています…'); clearTimeout(joinTimer); joinTimer = setTimeout(dial, 1200); }
  function dial() {
    if (role !== 'guest') return; if (peer) peer.destroy(); conn = null;
    const p = peer = new Peer(peerOpt()); clearTimeout(joinTimer); joinTimer = setTimeout(() => p === peer && !conn?.open && redial(), 12000);
    p.on('open', () => {
      const c = p.connect(PREFIX + code, { reliable: true }); conn = c;
      c.on('open', () => { heard = Date.now(); clearTimeout(joinTimer); c.send({ t: 'hello', id: myId, name: joinName }); });
      c.on('data', m => { heard = Date.now(); if (m.t === 's') { ever = true; store.set('last', code); onStatus(''); onState(m.room, m.v); } if (m.t === 'full') { leave(); onStatus('この部屋には入れません', true); } });
      c.on('close', () => c === conn && redial());
    });
    p.on('error', e => { if (p !== peer) return; if (e.type === 'peer-unavailable' && !ever) { leave(); onStatus('その番号の部屋が見つかりません', true); } else if (e.type === 'browser-incompatible') { leave(); onStatus('このブラウザーでは通信対戦ができません', true); } else redial(); });
  }

  function solo(name, resume) { role = 'solo'; const old = resume && store.get('solo4'); R = old ? old.R : freshRoom(name, true); changed(); }
  function leave() {
    clearTimeout(timer); clearTimeout(joinTimer); clearInterval(beat);
    if (role === 'guest' && conn?.open) conn.send({ t: 'bye' });
    if (role === 'host') store.del('room4');
    const p = peer; peer = null; role = null; R = null; conn = null; conns = new Map(); if (p) setTimeout(() => p.destroy(), 300);
  }
  const boss = () => role === 'host' || role === 'solo';
  document.addEventListener('visibilitychange', () => { if (document.hidden) return; if (role === 'guest' && (!conn?.open || Date.now() - heard > 6000)) redial(); if (role === 'host' && peer?.disconnected && !peer.destroyed) peer.reconnect(); if (boss()) loop(); });
  return {
    store, myId, limits, host, join, solo, leave, boss, start: () => boss() && start(), get role() { return role; },
    on(a, b) { onState = a; onStatus = b; },
    set(o) { if (boss()) { Object.assign(R.o, o); if (o.y) store.set('rules2', o.y); changed(); } },
    member(id, f) { if (!boss()) return; const m = R.members.find(m => m.id === id); if (!m) return; if (f === 'watch') m.watch = !m.watch; if (f === 'up') { const i = R.members.indexOf(m); if (i > 0) [R.members[i - 1], R.members[i]] = [R.members[i], R.members[i - 1]]; } if (f === 'kick' && id !== myId) { (R.ban ||= []).push(id); conns.get(id)?.send({ t: 'full' }); { const c = conns.get(id); setTimeout(() => c?.close(), 500); } conns.delete(id); R.members = R.members.filter(x => x !== m); } changed(); },
    extend(m) { if (boss() && R.G?.game === 'hanafuda') { Hanafuda.extend(R.G, m); changed(); } },
    lobby() { if (boss()) { clearTimeout(timer); R.G = null; R.members = R.members.filter(m => m.on); changed(); } },
    act(a, n) { if (boss()) handle(myId, { t: 'act', a, n }); else if (conn?.open) conn.send({ t: 'act', a, n }); },
    ready() { if (boss()) handle(myId, { t: 'ready' }); else if (conn?.open) conn.send({ t: 'ready' }); },
  };
})();
