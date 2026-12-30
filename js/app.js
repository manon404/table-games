// 操作の受け付けと画面の切り替え
{
  Art.install();
  const $ = s => document.querySelector(s), app = $('#app'), sheet = $('#sheet'), store = Room.store;
  const trial = self !== top || /claude/.test(location.hostname);
  const u = { name: store.get('name', ''), code: '', status: '', hint: store.get('hint', true), sound: store.get('sound', true), mn: store.get('mn', true), sel: null, riichi: false, nocall: false, trial, canResume: false };
  const INFO = ['menu', 'yaku', 'cap', 'rules'];
  let room = null, view = null, open = null, evn = null, busy = false, actx = null, lock = null, prevTurn = false, lastResult = '';
  const hashCode = () => (location.hash.match(/^#(\d{5})$/) || [])[1] || '';
  u.code = hashCode() || store.get('last', '') || '';

  function toast(t) { const el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => el.hidden = true, 3500); }
  function beep(f, d = .07, v = .08, type = 'triangle') { if (!u.sound || !actx) return; const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(actx.destination); o.start(t); o.stop(t + d); }
  async function awake() { try { if (view && !lock && !document.hidden) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => lock = null); } } catch { } }
  document.addEventListener('visibilitychange', awake);

  function showSheet(kind, html, closable = true) { const top = open === kind ? sheet.firstElementChild?.scrollTop : 0; open = kind; sheet.innerHTML = `<div class="panel" role="dialog" aria-modal="true">${html}${closable ? '<button type="button" data-a="close" class="line dark">閉じる</button>' : ''}</div>`; sheet.hidden = false; if (top) sheet.firstElementChild.scrollTop = top; }
  function hideSheet() { open = null; sheet.hidden = true; sheet.innerHTML = ''; }
  function info() { return ({ menu: () => showSheet('menu', Screens.menu(u)), yaku: () => showSheet('yaku', view?.game === 'hanafuda' ? Screens.hfYaku(view.opt, view.k) : Screens.mjYaku()), rules: () => showSheet('rules', Screens.rules(room.o, u.rg, Room.boss() && !view)), cap: () => showSheet('cap', Screens.capSheet(room, view, u.cap)) })[open]; }

  function render() {
    document.body.classList.toggle('nomn', !u.mn);
    const scr = !room ? 'home' : !view ? 'lobby' : view.game; document.body.dataset.s = scr;
    if (!room) { u.canResume = !trial && Date.now() - (store.get('room4')?.t || 0) < 12 * 3600e3; app.innerHTML = Screens.home(u); return; }
    if (!view) { app.innerHTML = Screens.lobby(room, u); qr(); if (open === 'rules') info()(); if (open === 'result' || open === 'sara') hideSheet(); return; }
    if (open === 'rules') hideSheet();
    const old = view.game === 'hanafuda' ? spots() : null; app.innerHTML = Screens[view.game](room, view, u); if (old) glide(old);
    const end = view.phase === 'end';
    if (end && !INFO.includes(open)) { if (!render.wait) { const key = view.result.label + view.ev.n; if (lastResult !== key) { lastResult = key; render.wait = setTimeout(() => { render.wait = null; render(); }, 1300); } else showSheet('result', view.game === 'mahjong' ? Screens.mjResult(room, view) : Screens.hfResult(room, view), false); } }
    else if (view.phase === 'sara' && view.acts.length && !INFO.includes(open)) showSheet('sara', Screens.saraAsk(view), false);
    else if (open === 'result' || open === 'sara') hideSheet();
  }
  // 札が前の場所から新しい場所へすべって動くようにする
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  const spots = () => new Map([...app.querySelectorAll('.hf [data-id]')].map(e => [e.dataset.id, (e.querySelector('svg') || e).getBoundingClientRect()]));
  function glide(old) {
    const e = view.ev; if (calm.matches || document.hidden || !old.size || e.type === 'deal') return;
    for (const el of app.querySelectorAll('.hf [data-id]')) {
      if (el.classList.contains('flip')) { if (!old.has(el.dataset.id)) el.animate([{ transform: 'rotateY(90deg)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' }); continue; }
      let a = old.get(el.dataset.id); const b = (el.querySelector('svg') || el).getBoundingClientRect();
      if (!a && +el.dataset.id === e.c) { const q = app.querySelector(`.op[data-seat="${e.seat}"] .hbar`)?.getBoundingClientRect(); if (q) a = { left: q.left + 20, top: q.top, width: b.width * .6 }; }
      if (!a || !b.width || Math.abs(a.left - b.left) + Math.abs(a.top - b.top) < 3) continue;
      const lift = getComputedStyle(el).transform; if (lift !== 'none' && el.classList.contains('sel')) continue;
      el.style.zIndex = 9; el.style.transformOrigin = '0 0';
      el.animate([{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${a.width / b.width})` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.3,.7,.3,1)' }).onfinish = () => { el.style.zIndex = ''; el.style.transformOrigin = ''; };
    }
  }
  const link = () => location.href.split('#')[0] + '#' + room.code;
  function qr() { const el = $('#qr'); if (!el || !room.code) return; const q = qrcode(0, 'M'); q.addData(link()); q.make(); el.innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); }

  function announce(e) {
    if (evn === e.n) return; const first = evn == null; evn = e.n; if (first && e.type !== 'deal') return;
    if (e.type === 'cut' || e.type === 'put' || e.type === 'got') beep(520, .05, .12, 'square'); if (e.type === 'take') { beep(660); setTimeout(() => beep(880), 70); } if (e.type === 'flip') beep(400, .05);
    if (!e.text) return; const c = $('#call'), n = view.p.length, base = Math.max(0, view.me), k = e.seat < 0 ? 'mid' : view.game === 'mahjong' ? 'c' + (e.seat - base + 4) % 4 : e.seat === base ? 'c0' : 'c2';
    c.innerHTML = `<div class="${k} ${e.type === 'win' ? 'win' : ''}">${e.seat >= 0 && k !== 'mid' && view.game === 'hanafuda' ? `<small>${Screens.esc(room.seats[e.seat]?.name)}</small>` : ''}${Screens.esc(e.text)}</div>`;
    beep(e.type === 'win' ? 880 : 740, .2, .1); if (e.type === 'win') setTimeout(() => beep(1175, .35, .1), 160); clearTimeout(announce.t); announce.t = setTimeout(() => c.innerHTML = '', 1300);
  }
  Room.on((r, v) => {
    const was = view && view.ev.n; room = r; view = v; busy = false; if (!v) { evn = null; lastResult = ''; prevTurn = false; }
    if (!v || v.ev.n !== was) { u.sel = null; u.riichi = false; }
    if (v && u.nocall && v.game === 'mahjong' && v.phase === 'call' && v.acts.length && !v.acts.some(a => a.t === 'ron')) { Room.act({ t: 'pass' }, v.ev.n); return; }
    render();
    if (v) { announce(v.ev); awake(); const t = v.acts.length > 0 && !v.p[v.me]?.riichi; if (t && !prevTurn) { beep(988, .12, .06, 'sine'); try { navigator.vibrate?.(30); } catch { } } prevTurn = t; }
  }, (t, fail) => { u.status = t; if (fail) { room = view = null; hideSheet(); render(); } else if (!room) { const s = $('#status'); if (s) s.textContent = t; } if (room && t) toast(t); });

  function name() { const v = ($('#name')?.value || u.name || '').trim().slice(0, 8); u.name = v || 'ゲスト'; store.set('name', v); return u.name; }
  function send(a) { if (busy || !a) return; busy = true; setTimeout(() => busy = false, 1500); u.sel = null; u.riichi = false; Room.act(a, view.ev.n); }
  function quit() { Room.leave(); room = view = null; evn = null; lastResult = ''; clearTimeout(render.wait); render.wait = null; u.status = ''; hideSheet(); lock?.release?.(); render(); }
  const DO = {
    host() { name(); Room.host(u.name); }, resume() { name(); Room.host(u.name, true); }, solo() { name(); Room.solo(u.name); },
    join() { const c = ($('#code').value || '').replace(/[０-９]/g, d => '０１２３４５６７８９'.indexOf(d)).replace(/\D/g, ''); if (c.length !== 5) { u.status = '5けたの部屋番号を入れてください'; $('#status').textContent = u.status; return; } u.code = c; name(); Room.join(c, u.name); },
    leave: quit, game(d) { Room.set({ game: d.v === 'hanafuda' ? 'hanafuda' : 'mahjong' }); }, start() { hideSheet(); evn = null; Room.start(); }, lobby() { hideSheet(); Room.lobby(); }, ready() { Room.ready(); },
    opt(d) { const v = d.v === 'true' ? true : d.v === 'false' ? false : /^\d+$/.test(d.v) ? +d.v : d.v; if (['rounds', 'red', 'months', 'n', 'rest', 'seat', 'show'].includes(d.k)) Room.set({ [d.k]: v }); },
    rules() { u.rg = Hanafuda.group(room.o.n); open = 'rules'; info()(); }, rtab(d) { u.rg = +d.v; info()(); },
    rset(d) { const r = Hanafuda.FLAT.find(r => r[0] === d.k), g = u.rg, now = Hanafuda.cfg(room.o, g)[d.k]; if (!r) return; const v = typeof r[3] === 'boolean' ? !now : Math.min(r[6], Math.max(r[4] === '枚' ? 1 : 0, now + r[5] * +d.v)); Room.set({ y: { ...room.o.y, [g]: { ...(room.o.y?.[g]), [d.k]: v } } }); }, rreset() { Room.set({ y: { ...room.o.y, [u.rg]: {} } }); },
    async rcopy() { const t = Screens.ruleText(room.o); try { await navigator.clipboard.writeText(t); toast('コピーしました'); } catch { const a = Object.assign(document.createElement('textarea'), { value: t }); document.body.append(a); a.select(); const ok = document.execCommand('copy'); a.remove(); toast(ok ? 'コピーしました' : 'コピーできませんでした'); } },
    extend() { hideSheet(); Room.extend(1); }, up(d) { Room.member(d.id, 'up'); }, cap(d) { u.cap = +d.i; open = 'cap'; info()(); },
    watch(d) { Room.member(d.id, 'watch'); }, kick(d) { Room.member(d.id, 'kick'); },
    async share() { const url = link(); try { if (navigator.share) { await navigator.share({ title: 'table games', text: `部屋番号 ${room.code}`, url }); return; } } catch (e) { if (e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(url); toast('リンクをコピーしました'); } catch { toast(url); } },
    menu() { open = 'menu'; info()(); }, yaku() { open = 'yaku'; info()(); }, close() { hideSheet(); if (view) render(); },
    tog(d) { u[d.k] = !u[d.k]; store.set(d.k, u[d.k]); render(); open = 'menu'; info()(); }, nocall() { u.nocall = !u.nocall; render(); },
    asklobby() { showSheet('ask', Screens.ask('対戦をやめますか？', 'lobby', 'やめる'), false); }, askleave() { showSheet('ask', Screens.ask('終わりますか？', 'leave', '終わる'), false); },
    act(d) { send(view.acts[+d.i]); }, riichi() { u.riichi = !u.riichi; u.sel = null; render(); },
    tile(d) { const t = +d.t, a = view.acts.find(a => a.c === t && a.t === (u.riichi ? 'riichi' : 'cut')); if (!a) return; if (u.sel === t) send(a); else { u.sel = t; render(); } },
    card(d) { const c = +d.c, as = view.acts.filter(a => a.t === 'play' && a.c === c); if (!as.length) return; if (u.sel === c && as.length === 1) send(as[0]); else { u.sel = u.sel === c ? null : c; render(); } },
    field(d) { const m = +d.c, pk = view.acts.find(a => a.t === 'pick' && a.m === m); if (pk) return send(pk); if (u.sel == null) return; const as = view.acts.filter(a => a.t === 'play' && a.c === u.sel), a = as.find(a => a.m === m) || (as.length === 1 && m >> 2 === u.sel >> 2 ? as[0] : null); if (a) send(a); },
  };
  document.addEventListener('click', e => { if (!actx) try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch { } actx?.resume?.(); const b = e.target.closest('[data-a]'); if (b && !b.disabled) DO[b.dataset.a]?.(b.dataset); else if (e.target === sheet && INFO.includes(open)) DO.close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'code') DO.join(); if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('i[data-a]')) { e.preventDefault(); e.target.click(); } if (e.key === 'Escape' && INFO.includes(open)) DO.close(); });
  document.addEventListener('input', e => { if (e.target.id === 'name') { u.name = e.target.value; store.set('name', e.target.value); } if (e.target.id === 'code') u.code = e.target.value; });
  window.addEventListener('hashchange', () => { if (!room && hashCode()) { u.code = hashCode(); render(); } });
  const solo = store.get('solo4');
  render();
  if (trial && solo && Date.now() - solo.t < 6 * 3600e3 && solo.R.G) Room.solo(u.name, true);
}
