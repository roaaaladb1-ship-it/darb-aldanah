// غرف اللعب: كل لاعب من جهازه.
// كل جهاز ينشر حالته هو فقط (presence)، وصاحب الغرفة ينشر معها حالة الرحلة g.
let ON = null, roomP = null;
const uid = () => Math.random().toString(36).slice(2, 10), toEn = s => String(s).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/\D/g, '');
const getRoom = () => roomP || (roomP = Promise.race([Promise.resolve(window.claude && window.claude.use ? window.claude.use('room') : null), wait(15000).then(() => null)]).catch(() => null).then(r => { if (!r) roomP = null; return r; }));
const num = (v, a, b) => { v = Math.round(Number(v)); return Number.isFinite(v) ? clamp(v, a, b) : 0; };
// بيانات الأجهزة الثانية ما نثق فيها: ننظفها قبل أي استخدام
function cleanCfg(c) { c = c && typeof c == 'object' ? c : {}; const g = c.g == 'g' ? 'g' : 'b', has = (l, v) => l.some(x => x[0] === v); return { g, hat: has(HATS[g], c.hat) ? c.hat : HATS[g][0][0], cl: num(c.cl, 0, 7), face: num(c.face, 0, 3), skin: num(c.skin, 0, 3), acc: has(ACCS, c.acc) ? c.acc : 'none' }; }
function cleanG(g) { if (!g || typeof g != 'object' || !Array.isArray(g.path)) return null; const path = g.path.slice(0, 6).map(v => num(v, 0, 5)); return path.length ? { path, i: num(g.i, 0, 6), go: num(g.go, -1, 6), ph: g.ph == 'play' ? 'play' : 'lobby', run: num(g.run, 0, 999), ep: num(g.ep, 0, 9999) } : null; }
const okId = v => typeof v == 'string' && /^[a-z0-9]{4,12}$/.test(v);
const rec = code => { try { const r = JSON.parse(localStorage.dana_room || 'null'); return r && /^\d{4}$/.test(r.code) && okId(r.id) && Date.now() - r.at < 6 * 36e5 && (!code || r.code == code) ? r : null; } catch { return null; } };
const others = () => ON.room.peers().filter(p => !p.sameTab && p.kind != 'agent' && p.presence && okId(p.presence.id));

function pub() {
  const m = ON.me; if (!m) return;
  ON.room.presence({ id: m.id, n: m.n, c: m.c, t: m.t, run: m.run, st: Array.from(m.st, v => v || 0), bonus: m.bonus, tx: m.tx, done: m.done, rd: m.rd, live: m.live, g: ON.host ? ON.g : null }).catch(() => { });
  try { localStorage.dana_room = JSON.stringify({ code: ON.code, at: Date.now(), id: m.id, n: m.n, c: m.c, t: m.t, run: m.run, st: Array.from(m.st, v => v || 0), bonus: m.bonus, tx: m.tx, done: m.done, g: ON.g }); } catch { }
}
function setG(o) { ON.g = { ...ON.g, ...o }; pub(); poll(); }
function poll() {
  if (!ON) return; const ps = others(), m = ON.me; let best = null;
  for (const p of ps) { const g = cleanG(p.presence.g); if (g && (!best || g.ep > best.g.ep || (g.ep == best.g.ep && p.presence.id < best.id))) best = { g, id: p.presence.id }; }
  if (best && (!ON.host || best.g.ep > ON.g.ep || (best.g.ep == ON.g.ep && m && best.id < m.id))) { ON.g = best.g; ON.hid = best.id; if (ON.host) { ON.host = false; pub(); } ON.lost = 0; }
  else if (!ON.host && !best && m && ON.g && ON.room.connected()) { // صاحب الغرفة طلع: أقدم لاعب يستلم بداله
    ON.lost = ON.lost || Date.now(); const old = ps.every(p => { const t = Number(p.presence.t) || 0; return t > m.t || (t == m.t && p.presence.id > m.id); });
    if (Date.now() - ON.lost > 3500 && old) { ON.host = true; ON.hid = m.id; ON.lost = 0; ON.g = { ...ON.g, ep: ON.g.ep + 1 }; pub(); toast('صرت أنت قائد الغرفة'); }
  }
  if (!m || !ON.g) return;
  if (m.run != ON.g.run) { Object.assign(m, { run: ON.g.run, st: [], bonus: 0, tx: [], done: 0, rd: -1, live: 0, last: 0 }); ON.known.clear(); pub(); }
  for (const q of ON.known.values()) q.here = false;
  for (const p of ps) {
    const d = p.presence; if (d.id == m.id) continue; let q = ON.known.get(d.id); if (!q) { if (ON.known.size >= 7) continue; ON.known.set(d.id, q = { id: d.id }); } const cur = d.run === ON.g.run, c = cleanCfg(d.c);
    if (JSON.stringify(c) != JSON.stringify(q.c)) q.c = c;
    Object.assign(q, { here: true, n: String(d.n || 'لاعب').slice(0, 12), t: Number(d.t) || 0, st: cur && Array.isArray(d.st) ? d.st.slice(0, 6).map(v => num(v, 0, 1000)) : [], bonus: cur ? num(d.bonus, -3000, 3000) : 0, tx: cur && Array.isArray(d.tx) ? d.tx.slice(0, 8).filter(x => x && okId(x.to)).map(x => ({ to: x.to, a: num(x.a, -100, 100) })) : [], done: cur ? num(d.done, 0, 6) : 0, rd: cur ? num(d.rd, -1, 6) : -1, live: num(d.live, 0, 1000) });
  }
  for (const [k, q] of ON.known) if (!q.here && !q.st.length) ON.known.delete(k);
  const all = [m, ...ON.known.values()]; m.here = true; for (const q of all) { q.ext = 0; q.last = q.st[q.done - 1] || 0; } for (const q of all) for (const x of q.tx) { const z = all.find(a => a.id == x.to); if (z && z != q) z.ext += x.a; }
  if (S && S.online) S.ps = all.sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1));
  if (ON.host && ON.g.ph == 'play' && ON.g.go < ON.g.i && ON.g.i < ON.g.path.length && all.filter(q => q.here).every(q => q.rd >= ON.g.i || q.done > ON.g.i)) setG({ go: ON.g.i });
}
function leaveRoom() { if (!ON) return; clearInterval(ON.tm); try { ON.off && ON.off(); ON.room.leave().catch(() => { }); } catch { } ON = null; }
// شاشة تتحدث لوحدها مع تغيّر اللاعبين، وتنتهي بضغطة أو لما يتحقق الشرط
function liveScreen(render, until) {
  const ep = epoch; return new Promise(r => {
    let old = ''; const end = v => { clearInterval(tm); r(v); }, draw = () => { if (ep != epoch || !ON) return clearInterval(tm); const u = until && until(); if (u) return end(u); const h = render(); if (h !== old) UI.innerHTML = old = h; };
    const tm = setInterval(draw, 250); UI.onclick = e => { const b = e.target.closest('[data-a]'); if (b && ep == epoch) { sfx('tick'); end(b.dataset.a); } }; draw();
  });
}
const nameList = () => S.ps.filter(q => q.here);
const statusRow = (q, tx) => `<div class="row ${q == ON.me ? 'me' : ''}"><img alt="" src="${ava(q.c)}">${q.id == ON.hid ? `<svg class="ld" viewBox="0 0 24 24" role="img" aria-label="القائد"><path d="M2 7l5 4 5-7 5 7 5-4-2 12H4z"/></svg>` : ''}<span>${esc(q.n)}</span><b class="s">${tx}</b></div>`;

async function online(len) {
  const msg = (h, p) => screen(`<div class="panel sheet mid"><h2>${h}</h2><p>${p}</p><button class="big y" data-a="x">تمام</button></div>`), back = rec(); let err = '', val = inv || '', auto = !!inv; inv = '';
  for (; ;) {
    const pr = screen(`<div class="panel sheet mid"><h2>كل واحد من جهازه</h2>${back ? `<button class="big y" data-a="back">ارجع لغرفتك ${N(back.code)}</button>` : ''}<button class="big ${back ? '' : 'y'}" data-a="new">أنشئ غرفة<small ${back ? '' : 'style="color:#6b4310"'}>ويطلع لك رقم ترسله للمجموعة</small></button><div class="join"><input id="rcode" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="رقم الغرفة" aria-label="رقم الغرفة" value="${esc(val)}"><button class="big" data-a="join">انضم</button></div>${err ? `<p class="err" role="alert">${err}</p>` : ''}<button data-a="x">رجوع</button></div>`);
    $('#rcode').oninput = e => val = e.target.value; const a = auto ? (back && back.code == val ? 'back' : 'join') : await pr; auto = false; if (a == 'x') return home(); err = '';
    let code = a == 'back' ? back.code : toEn(val); if (a == 'join' && code.length != 4) { err = 'رقم الغرفة ٤ أرقام'; continue; }
    const ep = epoch; UI.innerHTML = '<div class="panel sheet mid"><h2>لحظة، نجهّز الغرفة…</h2></div>'; UI.onclick = null; const lobby = await getRoom(); if (ep != epoch) return;
    if (!lobby) { await msg('ما قدرنا نوصل للغرف', 'تأكد من النت وجرّب مرة ثانية.'); return home(); }
    let room, g = null, full = 0;
    try {
      for (let k = 0; k < 5; k++) { if (a == 'new') code = String(1000 + Math.floor(rnd(9000))); room = await lobby.join('dana-' + code); if (a != 'new') break; await wait(1200); if (!room.peers().some(p => !p.sameTab)) break; await room.leave(); room = null; }
      if (!room) throw 0;
      if (a != 'new') for (let k = 0; k < 24 && !g; k++) { const ps = room.peers().filter(p => !p.sameTab && p.presence); g = ps.map(p => cleanG(p.presence.g)).filter(Boolean)[0] || null; full = ps.filter(p => okId(p.presence.id)).length; if (!g) await wait(250); }
    } catch (e) { err = e && e.message == 'full' ? 'الغرفة مليانة' : 'الاتصال تعثّر، تأكد من النت وجرّب مرة ثانية'; continue; }
    if (ep != epoch) { room.leave().catch(() => { }); return; }
    const old = a == 'new' ? null : rec(code); if (a != 'new' && !g && old && old.g) g = cleanG(old.g), g && (g.solo_ = 1);
    if (a != 'new' && !g) { room.leave().catch(() => { }); err = 'ما لقينا غرفة بهذا الرقم. تأكد منه، وخلّ صاحب الغرفة فاتح اللعبة'; continue; } if (full >= 8) { room.leave().catch(() => { }); err = 'الغرفة مليانة (٨ لاعبين)'; continue; }
    ON = { room, code, g: g && !g.solo_ ? g : null, host: false, me: null, known: new Map(), lost: 0 }; ON.tm = setInterval(poll, 250);
    ON.off = room.onConnection(c => { clearTimeout(ON && ON.ct); if (!c && ON) ON.ct = setTimeout(() => ON && !ON.room.connected() && toast('انقطع الاتصال، نحاول نرجعك'), 2500); }, () => { if (ON) { toast('انقطعت الغرفة'); home(); } });
    S = { online: 1, solo: false, path: g ? g.path : [], i: 0, ps: [] }; let m;
    if (old && !others().some(p => p.presence.id == old.id)) m = { id: old.id, n: String(old.n).slice(0, 12), c: cleanCfg(old.c), t: old.t, run: old.run, st: old.st || [], bonus: old.bonus || 0, tx: old.tx || [], done: old.done || 0, rd: -1, live: 0 };
    else { const d = await dress(0, 1); if (!d) return home(); m = { ...d, id: uid(), t: Date.now(), run: ON.g ? ON.g.run : 0, tx: [], done: 0, rd: -1, live: 0 }; }
    if (!ON) return; ON.me = m;
    if (a == 'new' || (g && g.solo_ && !ON.g)) { ON.host = true; ON.hid = m.id; ON.g = g ? { path: g.path, i: g.i, go: g.go, ph: g.ph, run: g.run, ep: g.ep + 1 } : { path: newPath(len), i: 0, go: -1, ph: 'lobby', run: 0, ep: 1 }; }
    pub(); poll(); return roomFlow();
  }
}
async function lobbyScreen() {
  const g = setWorld('oasis'); setCam([0, 1.9, 7], [0, 1, 0], 42, 34, 0, .13); let key = '', cs = [];
  W.tick = (dt, t) => { if (!ON) return; const l = nameList(), k = l.map(q => q.id + JSON.stringify(q.c)).join(); if (k != key) { key = k; cs.forEach(c => g.remove(c)); const n = l.length, cols = Math.min(4, n); cs = l.map((q, i) => { const c = char(q.c), r = i / 4 | 0, inR = Math.min(4, n - r * 4), s = n < 3 ? .85 : .66; c.scale.setScalar(s); c.position.set((i % 4 - (inR - 1) / 2) * (n < 3 ? 1.1 : .82), r ? .35 : 0, r ? -1.1 : .1); g.add(c); c.hi = 1.5; return c; }); sfx('coin'); } cs.forEach(c => { c.hi -= dt; pose(c, c.hi > 0 ? 'cheer' : 'idle', t, dt); }); };
  for (; ;) {
    const r = await liveScreen(() => `<div class="panel sheet"><div class="code"><span>رقم الغرفة</span><strong dir="ltr">${[...ON.code].map(d => `<i>${N(d)}</i>`).join('')}</strong></div><div class="rows two2">${nameList().map(q => statusRow(q, q == ON.me ? 'أنت' : '')).join('')}</div>${ON.host ? `<button class="big y" data-a="go">${nameList().length > 1 ? 'ابدأ الرحلة' : 'ابدأ لحالك أو انتظر ربعك'}</button>` : '<p style="text-align:center">ننتظر القائد يبدأ الرحلة…</p>'}<button class="big" data-share>أرسل رابط الغرفة لربعك</button><button data-a="x">الخروج من الغرفة</button></div>`, () => ON.g.ph == 'play' && 'play');
    if (r == 'x') return 'x'; if (r == 'go') setG({ ph: 'play', i: 0, go: -1 }); if (ON.g.ph == 'play') return 'play';
  }
}
async function roomFlow() {
  const me = ON.me, runOf = () => ON.g.run; 
  for (; ;) {
    poll(); S.path = ON.g.path; if (ON.g.ph == 'lobby') { if (await lobbyScreen() == 'x') { forget(); return home(); } continue; }
    const run = runOf(), i = ON.g.i, moved = () => (ON.g.i != i || ON.g.run != run || ON.g.ph != 'play') && 'moved';
    if (i >= S.path.length) { S.i = i; if (await finale() == 'x') { forget(); return home(); } continue; }
    S.i = i; const G = STAGES[S.path[i]];
    if (me.done <= i) {
      const late = ON.g.go >= i; if (!late) await talk(G.env, G.story, G.host[1], G.host[0], me);
      const w = setWorld(G.env, 1), c = char(me.c); setCam([0, 1.5, 6], [0, 1, 0], 38, 26, 0, .16); w.add(c); W.tick = (dt, t) => pose(c, me.rd >= i ? 'wave' : 'idle', t, dt);
      const a = await liveScreen(() => `<div class="panel sheet"><h2>${G.name} · ${G.place}</h2><p style="font-size:18px">${G.how}</p><button class="big y" data-a="go">جاهز</button></div>`, moved); if (a == 'moved') continue;
      me.rd = i; me.live = 0; pub(); poll(); let b;
      while (!(ON.g.go >= i || moved())) { b = await liveScreen(() => `<div class="panel sheet"><h2>ننتظر الكل يجهز</h2><div class="rows two2">${nameList().map(q => statusRow(q, q.rd >= i || q.done > i ? 'جاهز' : 'يقرأ…')).join('')}</div>${ON.host ? '<button class="big" data-a="f">ابدأ الحين</button>' : ''}</div>`, () => (ON.g.go >= i && 'go') || moved()); if (b == 'f') setG({ go: i }); }
      if (moved()) continue;
      const s = await play(G, me); if (run != runOf()) continue; me.st[i] = s; me.last = s; me.live = s; pub(); const n = starsOf(s);
      const w2 = setWorld(G.env, 1), c2 = char(me.c); setCam([0, 1.5, 6], [0, 1, 0], 38, 26, 0, .13); w2.add(c2); W.tick = (dt, t) => pose(c2, n > 1 ? 'cheer' : n ? 'idle' : 'sad', t, dt); if (n > 1) { confetti(); sfx('fan'); }
      await screen(`<div class="panel sheet mid">${starRow(n)}<h2>${['المرة الجاية أحسن', 'بداية طيبة!', 'كفو عليك!', 'أسطورة الحارة!'][n]}</h2><div class="sc">${N(s)}</div><button class="big y" data-a="ok">افتح صندوق المفاجآت</button></div>`);
      poll(); await surprise(me); if (run != runOf()) continue; me.done = i + 1; pub(); poll();
    }
    const w3 = setWorld(G.env, 1), c3 = char(me.c), j = jerboa(); c3.position.x = -.5; j.position.x = .7; j.rotation.y = -.3; w3.add(c3, j); setCam([0, 1.6, 6.8], [0, 1, 0], 38, 28, 0, .2); W.tick = (dt, t) => { pose(c3, 'idle', t, dt); hop(j, t, .5); };
    while (!moved()) {
      const b = await liveScreen(() => { const all = nameList().every(q => q.done > i), lastOne = i + 1 >= S.path.length; return `<div class="panel sheet"><h2>${all ? 'ترتيب الغرفة' : 'ننتظر الباقين يخلصون'}</h2><div class="rows">${rank().map((q, k) => `<div class="row ${q == me ? 'me' : ''}"><i>${N(k + 1)}</i><img alt="" src="${ava(q.c)}"><span>${esc(q.n)} <em>${!q.here ? 'طلع' : q.done > i ? '+' + N(q.st[i] || 0) : 'يلعب…'}</em></span><b>${N(tot(q))}</b></div>`).join('')}</div>${ON.host ? `<button class="big ${all ? 'y' : ''}" data-a="nx">${all ? (lastOne ? 'وين الدانة؟' : 'المرحلة الجاية') : 'كمّلوا بدون انتظار'}</button>` : all ? '<p style="text-align:center">القائد يبدأ المرحلة الجاية…</p>' : ''}</div>`; }, moved);
      if (b == 'nx') setG({ i: i + 1 });
    }
  }
}
const forget = () => { try { localStorage.removeItem('dana_room'); } catch { } };
// شريط نقاط الربع أثناء اللعب
function rivals(el, score) { if (!ON) return; const now_ = Date.now(); if (now_ - (ON.lp || 0) < 400) return; ON.lp = now_; if (ON.me.live != score) { ON.me.live = Math.min(1000, score); pub(); } const h = nameList().filter(q => q != ON.me).slice(0, 7).map(q => `<span><img alt="" src="${ava(q.c)}">${N(q.done > ON.g.i ? q.st[ON.g.i] || 0 : q.live)}</span>`).join(''); if (el.old != h) el.innerHTML = el.old = h; }
// رابط الدعوة: يدخّل الغرفة مباشرة
let inv = (new URLSearchParams(location.search).get('room') || '').match(/^\d{4}$/) ? new URLSearchParams(location.search).get('room') : '';
if (inv) history.replaceState(null, '', location.pathname);
document.addEventListener('click', async e => {
  if (!e.target.closest('[data-share]') || !ON) return; const url = location.origin + '/?room=' + ON.code, text = 'تعالوا نلعب درب الدانة! رقم الغرفة ' + ON.code;
  if (navigator.share) { try { await navigator.share({ title: 'درب الدانة', text, url }); return; } catch (x) { if (x.name == 'AbortError') return; } }
  try { await navigator.clipboard.writeText(text + '\n' + url); toast('انتسخ الرابط، ألصقه في القروب'); } catch { toast('أرسل لهم رقم الغرفة ' + N(ON.code)); }
});
