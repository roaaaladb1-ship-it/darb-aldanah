// تشغيل اللعبة: العرض، الصوت، الشاشات، وسير الرحلة
const $ = s => document.querySelector(s), N = n => Number(n).toLocaleString('ar-EG', { useGrouping: false });
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), wait = ms => new Promise(r => setTimeout(r, ms));
const FX = $('#fx'), UI = $('#ui'), HUD = $('#hud'), cv = $('#c');
const ICO = {
  hat: 'M3 16c0-7 4-11 9-11s9 4 9 11c-3-2-6-2.500-9-2.500S6 14 3 16zm-1 2c6-3 14-3 20 0v2c-6-2.500-14-2.500-20 0z', shirt: 'M8 3l-6 4 2 5 3-1v10h10V11l3 1 2-5-6-4c-1 2-7 2-8 0z', face: 'M12 2a10 10 0 100 20 10 10 0 000-20zM8 8a1.700 2 0 110 4 1.700 2 0 010-4zm8 0a1.700 2 0 110 4 1.700 2 0 010-4zm-9 6h10c-1 5-9 5-10 0z', acc: 'M2 8h8.500l1.500 1 1.500-1H22v3c0 7-8 7-9 1h-2c-1 6-9 6-9-1z',
  back: 'M8 4l8 8-8 8-2-2 6-6-6-6z', ok: 'M4 12l2-2 4 4 8-9 2 2-10 12z', pause: 'M6 4h4v16H6zm8 0h4v16h-4z', snd: 'M3 9v6h4l6 5V4L7 9zm13-1v8c4-2 4-6 0-8z', mute: 'M3 9v6h4l6 5V4L7 9zm12 0l2-1.500 2 2 2-2L22.500 9l-2 3 2 3-1.500 1.500-2-2-2 2L15 15l2-3z', dice: 'M5 3h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2zm3 3a2 2 0 100 4 2 2 0 000-4zm8 8a2 2 0 100 4 2 2 0 000-4zm-4-4a2 2 0 100 4 2 2 0 000-4z',
  star: 'M12 2l3 6.500 7 .8-5.200 4.800 1.400 7L12 17.600 5.800 21l1.400-7L2 9.300l7-.8z', lock: 'M6 10V8a6 6 0 0112 0v2h1v11H5V10zm3 0h6V8a3 3 0 00-6 0z',
  hoop: 'M10 5a8 8 0 100 16 8 8 0 000-16zm0 3a5 5 0 110 10 5 5 0 010-10zM17 2l5 3-6 8-2-1z', marble: 'M8 9a6 6 0 100 12A6 6 0 008 9zm9-6a4 4 0 100 8 4 4 0 000-8zm1 10a3 3 0 100 6 3 3 0 000-6z', stones: 'M8 3h8l2 4H6zM5 8h14l2 5H3zM2 14h20l1 6H1z', bone: 'M4 8a3 3 0 015-2 3 3 0 011 4l4 4a3 3 0 014 1 3 3 0 01-2 5 3 3 0 01-5-2 3 3 0 010-2l-4-4a3 3 0 01-2 0 3 3 0 01-1-4z', cap: 'M4 17V12c0-5 3-8 8-8s8 3 8 8v5c-5-2-11-2-16 0zm0 1c5-2 11-2 16 0v3c-5-2-11-2-16 0z', rope: 'M1 10h7l2-3h4l2 3h7v4h-7l-2 3h-4l-2-3H1z'
};
const ic = k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICO[k]}" fill-rule="evenodd"/></svg>`;

/* ---------- العرض ---------- */
const ren = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
ren.outputEncoding = T.sRGBEncoding; ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = 1.02; ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap;
const W = { scene: null, cam: new T.PerspectiveCamera(40, 1, .1, 120), act: null, cfg: null }, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let envMap; { const s = new T.Scene(), b = (c, x, y, z, r) => { const m = new T.Mesh(new T.SphereGeometry(r, 16, 12), new T.MeshBasicMaterial({ color: c })); m.position.set(x, y, z); s.add(m); }; s.background = new T.Color('#3d6078'); b('#ffffff', 5, 8, 5, 3); b('#ffe2b0', -7, 3, 3, 2); b('#8fe0ff', 0, 3, -9, 3); const p = new T.PMREMGenerator(ren); envMap = p.fromScene(s, .03).texture; }
function lights(s, e, lit) {
  const k = lit ? 1 : 0; s.add(new T.HemisphereLight(e.hemi[0], e.hemi[1], e.hemi[2] * .72 + k * .35)); const d = new T.DirectionalLight(e.key[0], e.key[1] * .85 + k * (e.moon ? 1.2 : .3)); d.position.set(4, 8, 6); d.castShadow = true; d.shadow.mapSize.set(1024, 1024); Object.assign(d.shadow.camera, { left: -7, right: 7, top: 8, bottom: -7, near: .5, far: 26 }); d.shadow.bias = -.0006; d.shadow.normalBias = .03; s.add(d);
  const r = new T.DirectionalLight(e.rim[0], e.rim[1]); r.position.set(-5, 5, -7); s.add(r);
}
function setWorld(k, lit) {
  if (W.scene) W.scene.traverse(o => o.geometry && o.geometry.dispose()); const e = ENV[k], s = new T.Scene(); W.k = k; s.fog = new T.Fog(e.fog, e.near, e.far); s.environment = envMap; lights(s, e, lit);
  Object.values(mats).forEach(m => m.envMapIntensity = k == 'ula' && !lit ? .035 : .24);
  const sky = new T.Mesh(new T.SphereGeometry(58, 40, 24), new T.MeshBasicMaterial({ map: skyTex(k, e), side: 1, fog: false, toneMapped: false })); sky.rotation.y = PI / 2; s.add(sky); W.env = buildEnv(k, lit); s.add(W.env); W.act = new T.Group(); s.add(W.act); W.scene = s; W.tick = null; parts.length = 0; return W.act;
}
function setCam(p, l, v = 42, h = 36, ox = 0, oy = 0) { W.cfg = [p, l, v, h, ox, oy]; aim(); }
function aim() { let [p, l, v, h, ox, oy] = W.cfg; if (innerWidth >= 820 && oy > 0 && oy != .12) { ox = .16; oy = 0; } const c = W.cam, a = innerWidth / innerHeight; c.aspect = a; c.fov = Math.max(v, 2 * Math.atan(Math.tan(h * PI / 360) / a) * 180 / PI); c.position.set(...p); c.lookAt(...l); ox || oy ? c.setViewOffset(innerWidth, innerHeight, ox * innerWidth, oy * innerHeight, innerWidth, innerHeight) : c.clearViewOffset(); c.updateProjectionMatrix(); c.updateMatrixWorld(); }
function size() { ren.setPixelRatio(Math.min(devicePixelRatio, 2)); ren.setSize(innerWidth, innerHeight, false); if (W.cfg) aim(); }
addEventListener('resize', size);
// صور مصغرة مرسومة من نفس المجسمات
const shots = {};
function shot(key, make, cam = [0, .1, 3.1], fov = 34) {
  if (shots[key]) return shots[key]; const s = new T.Scene(), g = make(); s.add(g); s.environment = envMap; lights(s, ENV.hasa); const c = new T.PerspectiveCamera(fov, 1, .1, 20); c.position.set(...cam); c.lookAt(0, cam[1] - .05, 0); g.traverse(o => { if (o.material) o.material.envMapIntensity = .38; });
  ren.setPixelRatio(1); ren.setSize(176, 176, false); ren.setClearColor(0, 0); ren.render(s, c); const q = document.createElement('canvas'); q.width = q.height = 176; q.getContext('2d').drawImage(cv, 0, 0); shots[key] = q.toDataURL(); g.traverse(o => o.geometry && o.geometry.dispose()); size(); if (W.scene) ren.render(W.scene, W.cam); return shots[key];
}
const ava = c => shot('a' + c.g + c.hat + c.face + c.skin + (['gls', 'mus'].includes(c.acc) ? c.acc : ''), () => { const h = headOf(c); h.rotation.y = -.25; return h; }, [0, .14, 3.5], 36);
const grp = (f, y = 0) => () => { const g = new T.Group(); f(g); g.position.y = y; g.rotation.y = -.35; return g; };
function thumb(cat, i, c) {
  if (cat == 'hat') return shot('h' + c.g + i, grp(g => headwear(g, HATS[c.g][i][0], c.g == 'g')), [0, .16, 3.9]);
  if (cat == 'cl') return shot('c' + c.g + i, () => { const o = char({ ...c, cl: i, acc: 'none' }); pose(o, 'idle', 0); o.remove(o.userData.head); o.rotation.y = -.3; return o; }, [0, .55, 2.5]);
  if (cat == 'face') return i < 4 ? shot('f' + c.g + i + c.skin, () => { const h = headOf({ ...c, face: i, hat: c.g == 'g' ? 'hj1' : 'hair', acc: 'none' }); h.rotation.y = -.15; return h; }) : shot('s' + (i - 4), grp(g => add(g, sph(.6, 30, 20), M(SKINS[i - 4], { roughness: .55 }))), [0, 0, 3.1]);
  const a = ACCS[i][0]; return a == 'none' ? shot('x0', grp(g => { add(g, tor(.4, .08), M('#8fa6c4')); add(g, cap(.08, .75), M('#8fa6c4'), 0, 0, 0, 0, 0, .78); })) : a == 'fal' ? shot('x2', grp(g => falcon(g, 0, -.5, 0, 2.2))) : a == 'dal' ? shot('x3', grp(g => dallah(g, 0, -.7, 0, 1.9))) : a == 'lan' ? shot('x5', grp(g => lantern(g, 0, -.65, 0, 2.6))) : a == 'mab' ? shot('x4', grp(g => { add(g, lathe([[.5, -.6], [.2, -.1], [.2, .05], [.55, .4], [.6, .6], [.4, .6]], 4), tex2mat('mab', saduTex('m', undefined, [2, 1]))); add(g, sph(.2), M('#ff7b2e', { emissive: '#ff4d00', emissiveIntensity: 2 }), 0, .55); })) : shot('x' + i + c.g + c.skin, () => { const o = a == 'nec' ? char({ ...c, acc: a }) : headOf({ ...c, hat: c.g == 'g' ? 'hj1' : 'hair', acc: a }); if (a == 'nec') { o.remove(o.userData.head); o.position.y = -.6; o.scale.setScalar(1.3); } o.rotation.y = -.2; return o; });
}

/* ---------- مؤثرات ---------- */
const parts = [], pgeo = new T.IcosahedronGeometry(.07, 0), cgeo = new T.PlaneGeometry(.13, .2);
function spawnP(p, col, v, life, geo) { const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: col, side: 2, transparent: true })); m.position.set(p.x, p.y + .3, p.z); m.v = v; m.L = life; m.l = life; W.scene.add(m); parts.push(m); }
function burst(p, col) { for (let i = 0; i < 14; i++) { const a = rnd(6.3), s = rnd(1.5, 4); spawnP(p, col, new T.Vector3(Math.cos(a) * s, rnd(1, 5), Math.sin(a) * s), rnd(.4, .8), pgeo); } }
function confetti() { if (calm) return; const d = new T.Vector3(); W.cam.getWorldDirection(d); const o = W.cam.position.clone().addScaledVector(d, 6); for (let i = 0; i < 90; i++) spawnP({ x: o.x + rnd(-3, 3), y: o.y + rnd(1.5, 4), z: o.z + rnd(-1.5, 1.5) }, pick(['#ffd84d', '#e3263a', '#35b56b', '#4fb8e8', '#fff', '#e8447f']), new T.Vector3(rnd(-1, 1), rnd(-.5, 1.5), 0), rnd(2, 3.4), cgeo); }
function toast(s) { FX.querySelectorAll('.toast').forEach(e => e.remove()); const d = document.createElement('div'); d.className = 'toast'; d.textContent = s; FX.append(d); setTimeout(() => d.remove(), 1900); }
const v3 = new T.Vector3();
function floatN(n, p) { v3.set(p.x, p.y + .8, p.z).project(W.cam); const d = document.createElement('div'); d.className = 'fl'; d.textContent = (n > 0 ? '+' : '−') + N(Math.abs(n)); d.style.cssText = `left:${(v3.x + 1) * 50}%;top:${(1 - v3.y) * 50}%;color:${n > 0 ? '#ffe678' : '#ff8d84'}`; FX.append(d); setTimeout(() => d.remove(), 900); }

/* ---------- الصوت ---------- */
let AC, mute = 0, beat = 0, bt = 0; try { mute = +localStorage.dana_mute || 0; } catch { }
function tone(f, d, type = 'triangle', v = .16, to, at = 0) { if (!AC || mute) return; const t = AC.currentTime + at, o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d); }
let nb; function noise(d, v, f, at = 0, q = 1) { if (!AC || mute) return; if (!nb) { nb = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; } const t = AC.currentTime + at, s = AC.createBufferSource(), g = AC.createGain(), b = AC.createBiquadFilter(); s.buffer = nb; s.loop = true; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(b).connect(g).connect(AC.destination); s.start(t); s.stop(t + d); }
function sfx(k) { ({ tick: () => tone(520, .07, 'triangle', .12), up: () => tone(320, .2, 'sine', .16, 760), coin: () => { tone(880, .09); tone(1320, .16, 'triangle', .14, 0, .06); }, win: () => [660, 880, 1175].forEach((f, i) => tone(f, .18, 'triangle', .15, 0, i * .07)), bad: () => tone(210, .28, 'sawtooth', .1, 80), hit: () => { tone(180, .12, 'sine', .3, 70); noise(.06, .2, 1800); }, click: () => noise(.05, .3, 3200, 0, 4), wind: () => noise(1.8, .25, 500, 0, .6), fan: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, .24, 'triangle', .16, 0, i * .11)), say: () => tone(rnd(300, 420), .06, 'triangle', .06) })[k](); }
function drums() { if (!AC || mute || !beat) return; const st = .19; while (bt < AC.currentTime + .25) { if (bt < AC.currentTime) bt = AC.currentTime + .02; const i = drums.i = ((drums.i || 0) + 1) % 12, at = bt - AC.currentTime; if ([0, 3, 7].includes(i)) tone(120, .2, 'sine', .22, 55, at); if ([2, 5, 6, 9, 11].includes(i)) noise(.05, .1, 2600, at, 2); if (i % 6 == 4) noise(.09, .12, 1300, at, 1); bt += st; } }
addEventListener('pointerdown', () => { if (!AC) try { AC = new (window.AudioContext || webkitAudioContext)(); } catch { } AC && AC.state == 'suspended' && AC.resume(); }, true);

/* ---------- الإدخال ---------- */
const I = {}, clearI = () => { I.down = I.move = I.up = I.key = I.hover = null; };
const pt = e => ({ px: e.clientX, py: e.clientY, x: e.clientX / innerWidth * 2 - 1, y: 1 - e.clientY / innerHeight * 2, touch: e.pointerType == 'touch' }), ray = new T.Raycaster();
function groundAt(p, y = 0) { ray.setFromCamera({ x: p.x, y: p.y }, W.cam); return ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -y), new T.Vector3()); }
let held = 0, paused = 0;
cv.addEventListener('pointerdown', e => { held = 1; try { cv.setPointerCapture(e.pointerId); } catch { } !paused && I.down && I.down(pt(e)); }); cv.addEventListener('pointermove', e => { if (!paused && I.move && (held || I.hover)) I.move(pt(e)); });
for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, e => { held = 0; !paused && I.up && I.up(pt(e)); });
addEventListener('keydown', e => { if (e.target.tagName == 'INPUT' || paused || !I.key) return; if (/^Arrow|^ $/.test(e.key)) e.preventDefault(); I.key(e.key); });

/* ---------- الحلقة ---------- */
let last = 0, now = 0, shakeT = 0;
function step(dt) {
  now += dt; if (!paused) { W.tick && W.tick(dt, now); for (let i = parts.length; i--;) { const m = parts[i]; m.l -= dt; m.v.y -= (m.geometry == cgeo ? 1.6 : 9) * dt; m.position.addScaledVector(m.v, dt); m.rotation.x += dt * 5; m.rotation.y += dt * 4; m.material.opacity = Math.min(1, m.l / m.L * 2); if (m.l <= 0) { W.scene.remove(m); m.material.dispose(); parts.splice(i, 1); } } }
  if (shakeT > 0 && !calm) { shakeT -= dt; W.cam.position.set(W.cfg[0][0] + rnd(-.09, .09), W.cfg[0][1] + rnd(-.09, .09), W.cfg[0][2]); if (shakeT <= 0) aim(); } drums();
}
function loop(t) { requestAnimationFrame(loop); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (window.STOP) return; step(dt); W.scene && ren.render(W.scene, W.cam); }
addEventListener('visibilitychange', () => { if (document.hidden) { if (AC) AC.suspend(); if (HUD.className) pause(1); } else if (AC) AC.resume(); });

/* ---------- الحالة ---------- */
let S = null, epoch = 0;
const NM = { b: ['سعود', 'راكان', 'فيصل', 'ماجد', 'تركي'], g: ['نورة', 'ريم', 'الجوهرة', 'سارة', 'لمى'] };
function randCfg(g) { return { g, hat: pick(HATS[g])[0], cl: Math.floor(rnd(8)), face: Math.floor(rnd(4)), skin: Math.floor(rnd(4)), acc: pick(['none', 'none', 'none', 'gls', 'nec']) }; }
const save = () => { if (S && S.online) return; try { localStorage.dana_save = JSON.stringify(S); } catch { } };
const saved = () => { try { const s = JSON.parse(localStorage.dana_save || 'null'); return s && s.path && s.i < s.path.length && s.ps.length ? s : null; } catch { return null; } };
// شاشة تنتظر ضغطة زر؛ لو رجع اللاعب للرئيسية تنتهي الرحلة القديمة بهدوء
function screen(html) { UI.innerHTML = html; const ep = epoch; return new Promise(r => { UI.onclick = e => { const b = e.target.closest('[data-a]'); if (!b || ep != epoch) return; sfx('tick'); r(b.dataset.a); }; }); }
const sndBtn = () => `<button class="rnd" data-snd aria-label="الصوت">${ic(mute ? 'mute' : 'snd')}</button>`;
document.addEventListener('click', e => { const b = e.target.closest('[data-snd]'); if (b) { mute = mute ? 0 : 1; try { localStorage.dana_mute = mute; } catch { } b.innerHTML = ic(mute ? 'mute' : 'snd'); } });
const newPath = len => len == 'full' ? [0, 1, 2, 3, 4, 5] : [...[0, 1, 2, 3, 4].sort(() => rnd() - .5).slice(0, 2).sort(), 5];
const give = (p, q, a) => { if (S.online && p != q) p.tx.push({ to: q.id, a }); else q.bonus += a; };
const tot = p => p.st.reduce((a, b) => a + b, 0) + p.bonus + (p.ext || 0), rank = () => [...S.ps].sort((a, b) => tot(b) - tot(a));

/* ---------- الشاشات ---------- */
async function home() {
  leaveRoom(); epoch++; paused = 0; FX.innerHTML = ''; beat = 0; clearI(); HUD.className = ''; const g = setWorld('oasis'), wide = innerWidth > 820; setCam([0, 1.5, 6], [0, 1.05, 0], wide ? 52 : 40, 29, 0, wide ? .12 : .05);
  const a = char({ g: 'b', hat: 'shem', cl: 2, face: 0, skin: 1, acc: 'fal' }), b = char({ g: 'g', hat: 'flo', cl: 4, face: 3, skin: 0, acc: 'none' }), j = jerboa(); a.position.set(-.55, 0, 0); a.rotation.y = .12; b.position.set(.55, 0, .1); b.rotation.y = -.12; j.scale.setScalar(.62); j.position.set(1.75, -.2, -1); j.rotation.y = -.4; a.scale.setScalar(.86); b.scale.setScalar(.84); g.add(a, b, j); const jb = new T.Group(); g.add(jb);
  W.tick = (dt, t) => { pose(a, 'idle', t, dt); pose(b, t % 7 < 2 ? 'wave' : 'idle', t, dt); hop(j, t, .6); j.position.y -= .2; j.position.x = 1.7 + Math.sin(t * .5) * .3; };
  const sv = saved(); let len = 'full';
  for (; ;) {
    const r = await screen(`<div class="home"><div class="t"><h1>درب الدانة</h1><p>جربوع سرق الدانة وهرب بين مناطق المملكة. الحقوه لعبة بلعبة!</p></div><div class="panel">${sv ? `<button class="big y" data-a="go">كمّل الرحلة<small style="color:#6b4310">المرحلة ${N(sv.i + 1)}: ${STAGES[sv.path[sv.i]].name}</small></button>` : ''}<button class="big ${sv ? '' : 'y'}" data-a="on">كل واحد من جهازه<small ${sv ? '' : 'style="color:#6b4310"'}>أنشئ غرفة أو ادخل برقمها، حتى ٨ لاعبين</small></button><div class="two"><button class="big" data-a="g">جهاز واحد بالدور</button><button class="big" data-a="1">لحالي</button></div><div class="seg" role="group" aria-label="طول الرحلة"><button data-a="full" class="${len == 'full' ? 'on' : ''}">الرحلة كاملة: ٦ مراحل</button><button data-a="quick" class="${len == 'quick' ? 'on' : ''}">سريعة: ٣ مراحل</button></div></div></div><div class="top pass">${sndBtn()}</div>`);
    if (r == 'full' || r == 'quick') { len = r; continue; } if (r == 'go') { S = sv; return journey(); } if (r == 'on') return online(len);
    let n = +r; if (r == 'g') { const q = await screen(`<div class="panel sheet mid"><h2>كم لاعب أو فريق؟</h2><p>الكل يلعب على نفس الجوال بالدور. لو كنتم كثير، سوّوا فرق.</p><div class="trio" style="width:100%;grid-template-columns:repeat(5,minmax(0,1fr))">${[2, 3, 4, 5, 6].map(k => `<button class="big" data-a="${k}">${N(k)}</button>`).join('')}</div><button data-a="x">رجوع</button></div>`); if (q == 'x') continue; n = +q; }
    S = { path: newPath(len), i: 0, solo: n == 1, ps: [] };
    for (let i = 0; i < n; i++) { const p = await dress(i, n); if (!p) return home(); S.ps.push(p); }
    if (n == 1) for (const [nm, g_, sk] of [['فهد', 'b', 640], ['العنود', 'g', 560], ['بندر', 'b', 460]]) S.ps.push({ n: nm == S.ps[0].n ? 'مشاري' : nm, c: randCfg(g_), st: [], bonus: 0, bot: sk });
    save(); return journey();
  }
}
async function dress(i, n) {
  const g = setWorld('oasis'); setCam([0, 1.5, 5.8], [0, 1.2, 0], innerWidth > 820 ? 47 : 40, 27.5, 0, -.045); const c = randCfg((S.online ? rnd() < .5 : i % 2) ? 'g' : 'b'), p = { n: pick(NM[c.g]), c, st: [], bonus: 0 }; if (i == 0 && !S.online) { c.hat = 'cam'; c.cl = 1; c.face = 0; } while (S.ps.some(q => q.n == p.n)) p.n = pick(NM[c.g]);
  let ch, cat = 'hat', ty = 0, cheer = 0; const re = () => { if (ch) { g.remove(ch); } ch = char(c); g.add(ch); }; re(); let sx = null; I.down = e => sx = e.px; I.move = e => { if (sx !== null) { ty += (e.px - sx) / 90; sx = e.px; } }; I.up = () => sx = null; W.tick = (dt, t) => { cheer -= dt; pose(ch, cheer > 0 ? 'cheer' : 'idle', t, dt); ch.rotation.y = lerp(ch.rotation.y, ty, 1 - Math.exp(-9 * dt)); };
  for (; ;) {
    const L = cat == 'hat' ? HATS[c.g].map(h => h[1]) : cat == 'cl' ? CLOTHES[c.g].map(h => h.t) : cat == 'face' ? [...FACES, 'بشرة فاتحة', 'بشرة حنطية', 'بشرة سمراء', 'بشرة داكنة'] : ACCS.map(a => a[1]), on = k => cat == 'hat' ? HATS[c.g][k][0] == c.hat : cat == 'cl' ? k == c.cl : cat == 'face' ? k == c.face || k - 4 == c.skin : ACCS[k][0] == c.acc, sel = L.filter((_, k) => on(k))[0] || '';
    const it = k => `<button class="it ${on(k) ? 'on' : ''}" data-a="i${k}" aria-label="${L[k]}" aria-pressed="${on(k)}"><img alt="" src="${thumb(cat, k, c)}"></button>`;
    const pr = screen(`<div class="top pass"><button class="rnd" data-a="back" aria-label="رجوع">${ic('back')}</button><span style="font-size:19px">${n == 1 ? 'جهّز شخصيتك' : `لاعب ${N(i + 1)} من ${N(n)}`}</span><button class="rnd" data-a="ok" aria-label="تم">${ic('ok')}</button></div><div class="name"><input id="pname" maxlength="12" aria-label="الاسم" value="${esc(p.n)}"><div class="seg"><button data-a="b" class="${c.g == 'b' ? 'on' : ''}">ولد</button><button data-a="g" class="${c.g == 'g' ? 'on' : ''}">بنت</button></div></div><div class="col r">${[0, 1, 2, 3].map(it).join('')}</div><div class="col l">${[4, 5, 6, 7].map(it).join('')}</div><div class="cap">${sel}</div><div class="cats pass">${[['face', 'face', 'الوجه'], ['hat', 'hat', 'الراس'], ['cl', 'shirt', 'اللبس'], ['acc', 'acc', 'إكسسوار'], ['dice', 'dice', 'عشوائي']].map(([a, k, l]) => `<button class="dia ${a == cat ? 'on' : ''}" data-a="${a}" aria-label="${l}">${ic(k)}</button>`).join('')}</div>`);
    $('#pname').oninput = e => { p.n = e.target.value; p.t = 1; }; const r = await pr;
    if (r == 'back') { clearI(); return null; } if (r == 'ok') { p.n = p.n.trim() || pick(NM[c.g]); clearI(); return p; }
    if (r == 'b' || r == 'g') { if (r != c.g) { Object.assign(c, randCfg(r), { face: c.face, skin: c.skin }); if (!p.t) p.n = pick(NM[r]); ty += PI * 2; re(); } } else if (r == 'dice') { Object.assign(c, randCfg(c.g)); re(); ty += PI * 2; cheer = 1; }
    else if (r[0] == 'i') { const k = +r.slice(1); if (cat == 'hat') c.hat = HATS[c.g][k][0]; if (cat == 'cl') c.cl = k; if (cat == 'face') k < 4 ? c.face = k : c.skin = k - 4; if (cat == 'acc') c.acc = ACCS[k][0]; re(); ch.rotation.y = ty; cheer = .8; sfx('coin'); } else cat = r;
  }
}
const row = (p, i, add) => `<div class="row ${p.bot ? '' : 'me'}"><i>${N(i + 1)}</i><img alt="" src="${ava(p.c)}"><span>${esc(p.n)}${add && p.last ? ` <em>+${N(p.last)}</em>` : ''}</span><b>${N(tot(p))}</b></div>`;
function podium(add) { const r = rank(), k = ['#8db7bf', '#8f9bd0', '#b08fce']; const one = i => r[i] ? `<div class="${i ? '' : 'w'}"><img alt="" src="${ava(r[i].c)}"><span class="dia" style="--k:${k[i]}"><span>${N(i + 1)}</span></span><span style="margin-top:8px">${esc(r[i].n)}</span><b>${N(tot(r[i]))}</b></div>` : '<div></div>'; return `<div class="pod">${one(1)}${one(0)}${one(2)}</div>${r.length > 3 ? `<div class="rows">${r.slice(3).map((p, i) => row(p, i + 3, add)).join('')}</div>` : ''}`; }
async function map() {
  const g = setWorld('oasis'); setCam([0, 3.4, 9], [0, 2.4, 0], 44, 34); W.tick = null; const n = S.path.length, P = S.path.map((_, i) => [i % 2 ? 27 : 73, 92 - i * (84 / Math.max(1, n - 1)) + (n < 4 ? -2 : 0)]); if (n > 3) P.forEach((p, i) => p[1] = 90 - i * 16);
  const d = P.map((p, i) => i ? `C${P[i - 1][0]} ${p[1] + 4} ${p[0]} ${P[i - 1][1] - 4} ${p[0]} ${p[1]}` : `M${p[0]} ${p[1]}`).join('');
  const r = await screen(`<div class="map"><div class="path"><svg class="ln" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${d}" fill="none" stroke="#fff6d8" stroke-width="5" stroke-dasharray="2 12" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>${S.path.map((s, i) => { const G = STAGES[s], lk = i > S.i; return `<div class="node ${lk ? 'off' : i == S.i ? 'now' : ''}" style="left:${P[i][0]}%;top:${P[i][1]}%;--k:${G.col}"><button class="dia" ${i == S.i ? 'data-a="go"' : 'disabled'} aria-label="${G.name}">${ic(lk ? 'lock' : i < S.i ? 'ok' : G.ic)}</button><span>${G.name}<br><small>${G.place}</small></span></div>`; }).join('')}</div><div class="panel">${S.i ? podium() : `<h2>ست ألعاب، ست مناطق، ودانة وحدة</h2><p style="color:var(--soft);margin:4px 0 14px">${S.solo ? 'تنافس فهد والعنود وبندر، وهم لاعبين من الجهاز.' : 'اللي يجمع أكثر نقاط في نهاية الدرب ياخذ الدانة.'}</p>`.replace('ست ألعاب، ست مناطق', n < 6 ? 'ثلاث ألعاب، ثلاث مناطق' : 'ست ألعاب، ست مناطق')}<button class="big y" data-a="go" style="margin-top:12px">${S.i ? 'المرحلة الجاية' : 'ابدأ الدرب'}</button></div></div><div class="top pass"><button class="rnd" data-a="home" aria-label="الرئيسية">${ic('back')}</button>${sndBtn()}</div>`);
  return r;
}
async function talk(env, lines, hostC, hostN, me) {
  const g = setWorld(env, 1), h = char(hostC), j = jerboa(), m = char(me.c); setCam([0, 1.7, 6.6], [0, 1.1, 0], 38, 31, 0, .09); h.position.set(-1.0, 0, 0); h.rotation.y = .35; m.position.set(-.02, 0, -.95); m.rotation.y = .1; j.position.set(1.05, 0, .1); j.rotation.y = -.35; g.add(h, m, j); if (env == 'oasis') { [h, m, j].forEach(o => o.scale.multiplyScalar(.85)); h.position.x = -.75; j.position.x = .75; }
  let who = 'h'; W.tick = (dt, t) => { pose(h, who == 'h' ? 'wave' : 'idle', t, dt); pose(m, who == 'p' ? 'cheer' : 'idle', t, dt); hop(j, t, who == 'j' ? 1 : 0); }; const ep = epoch;
  for (const [w, s] of lines) {
    who = w; const pr = screen(`<div class="panel sheet say" data-a="n"><h2>${w == 'h' ? hostN : w == 'j' ? 'نطّاط' : esc(me.n)}</h2><p></p><button class="nx" data-a="n">المس للمتابعة</button></div><div class="top pass"><button class="big" style="width:auto;font-size:16px;min-height:44px" data-a="skip">تخطّي القصة</button></div>`), e = UI.querySelector('p'); e.setAttribute('aria-label', s); let k = 0, full = 0;
    const tm = setInterval(() => { if (ep != epoch) return clearInterval(tm); k += 1; e.textContent = s.slice(0, k); if (k % 4 == 0) sfx('say'); if (k >= s.length) { full = 1; clearInterval(tm); } }, 26);
    let r = await pr; if (r != 'skip' && !full) { clearInterval(tm); e.textContent = s; r = await new Promise(q => UI.onclick = ev => { const b = ev.target.closest('[data-a]'); b && q(b.dataset.a); }); } clearInterval(tm); if (r == 'skip') return;
  }
}
const starsOf = s => s >= 650 ? 3 : s >= 380 ? 2 : s >= 150 ? 1 : 0, starRow = n => `<div class="stars" role="img" aria-label="${N(n)} من ٣ نجوم">${[0, 1, 2].map(i => `<svg viewBox="0 0 24 24" class="${i < n ? 'on' : ''}" style="animation-delay:${i * .18}s"><path d="${ICO.star}"/></svg>`).join('')}</div>`;
let pauseDone; async function pause(auto) { if (paused || (S.online && (auto || UI.innerHTML))) return; paused = S.online ? 0 : 1; beat = 0; const r = await screen(`<div class="panel sheet mid"><h2>${S.online ? 'الوقت يمشي! الباقين يلعبون' : 'وقفة قهوة'}</h2><button class="big y" data-a="r">كمّل اللعب</button><button class="big" data-a="h">الخروج للرئيسية</button></div>`); paused = 0; UI.innerHTML = ''; if (r == 'h') return home(); if (HUD.className) beat = 1; }
function play(G, p) {
  return new Promise(async res => {
    const ep = epoch, g = setWorld(G.env); UI.innerHTML = ''; clearI(); const x = { g, ch: char({ ...p.c, acc: ['dal', 'lan', 'mab'].includes(p.c.acc) ? 'none' : p.c.acc }), score: 0, time: 0, left: '', done: false, shake: 0, happy: 0, toast, add(n, q) { x.score = Math.max(0, x.score + n); n && floatN(n, q); } };
    HUD.className = 'on'; HUD.innerHTML = `<div class="bar"><button class="rnd" aria-label="إيقاف">${ic('pause')}</button><div class="pt">٠</div><div class="lf"></div></div><div class="tl"><i></i></div><div class="opp"></div>`; const opp = HUD.querySelector('.opp'); HUD.querySelector('button').onclick = () => pause(); const ptE = HUD.querySelector('.pt'), lf = HUD.querySelector('.lf'), tl = HUD.querySelector('.tl');
    const up = G.make(x), T0 = x.time; if (!T0) tl.style.display = 'none'; const save = { ...I }; clearI(); let go = 0, end = 0; x.g.traverse(o => { if (o.isMesh && o.material.opacity < 1) o.castShadow = false; });
    W.tick = (dt, t) => { if (!go) { if (!x.warm) { x.warm = 1; up(0.0001, t); } return; } if (end) { end += dt; if (end > 1.3) { W.tick = null; HUD.className = ''; HUD.innerHTML = FX.innerHTML = UI.innerHTML = ''; beat = 0; clearI(); res(Math.min(1000, x.score)); } return; } up(dt, t); if (x.shake) { shakeT = x.shake; x.shake = 0; } if (T0) { x.time -= dt; tl.firstChild.style.transform = `scaleX(${clamp(x.time / T0, 0, 1)})`; if (x.time <= 0) { x.done = true; toast('انتهى الوقت!'); } } ptE.textContent = N(x.score); if (S.online) rivals(opp, x.score); lf.textContent = T0 && !x.left ? N(Math.max(0, Math.ceil(x.time))) + ' ث' : x.left; if (x.done) { end = .01; clearI(); } };
    Object.assign(HUD, {}); for (const c of ['٣', '٢', '١', 'يلا!']) { FX.innerHTML = `<div class="cnt">${c}</div>`; sfx(c == 'يلا!' ? 'win' : 'tick'); await wait(window.FAST || 700); while (paused) await wait(100); if (ep != epoch) { FX.innerHTML = ''; return; } } FX.innerHTML = ''; Object.assign(I, save); go = 1; beat = 1; bt = 0; cv.focus({ preventScroll: true });
  });
}
async function turn(G, p) {
  let best = null, tries = 0;
  for (; ;) {
    const g = setWorld(G.env, 1), c = char(p.c); setCam([0, 1.5, 6], [0, 1, 0], 38, 26, 0, .13); g.add(c); W.tick = (dt, t) => pose(c, 'wave', t, dt);
    await screen(`<div class="panel sheet"><div class="who"><img alt="" src="${ava(p.c)}"><div><h2>${S.solo ? G.name : `دور ${esc(p.n)}`}</h2><span style="color:var(--soft)">${S.solo ? G.place : `عطوه الجوال. اللعبة: ${G.name}`}</span></div></div><p style="font-size:18px">${G.how}</p><button class="big y" data-a="go">جاهز</button></div>`);
    const s = await play(G, p); best = Math.max(best || 0, s); tries++; const n = starsOf(s), g2 = setWorld(G.env, 1), c2 = char(p.c); setCam([0, 1.5, 6], [0, 1, 0], 38, 26, 0, .13); g2.add(c2); W.tick = (dt, t) => pose(c2, n > 1 ? 'cheer' : n ? 'idle' : 'sad', t, dt); if (n > 1) { confetti(); sfx('fan'); }
    const r = await screen(`<div class="panel sheet mid">${starRow(n)}<h2>${['حاول مرة ثانية، الدرب طويل', 'بداية طيبة!', 'كفو عليك!', 'أسطورة الحارة!'][n]}</h2><div class="sc">${N(s)}</div>${S.solo ? `<div class="two"><button class="big" data-a="re">أعيدها</button><button class="big ${n ? 'y' : ''}" data-a="${best >= 150 || tries > 1 ? 'ok' : 're'}">${best >= 150 || tries > 1 ? 'كمّل' : 'تحتاج نجمة'}</button></div>` : `<button class="big y" data-a="ok">التالي</button>`}</div>`); if (r == 'ok') return best;
  }
}
function chest(g, x, col) { const o = new T.Group(), lid = new T.Group(); o.position.set(x, 0, 0); g.add(o); const m = M(col), G = GOLD(); add(o, rbox(.86, .5, .62, .06), m, 0, .28); for (const s of [-.3, .3]) add(o, rbox(.09, .54, .66, .03), G, s, .28); lid.position.set(0, .54, -.3); o.add(lid); const l = add(lid, new T.CylinderGeometry(.31, .31, .86, 24, 1, false, 0, PI), m, 0, 0, .3, 0, 0, PI / 2); for (const s of [-.3, .3]) add(lid, new T.CylinderGeometry(.33, .33, .09, 24, 1, false, 0, PI), G, s, 0, .3, 0, 0, PI / 2); add(lid, rbox(.16, .2, .08, .03), G, 0, -.02, .62); const gl = add(o, sph(.24), M('#ffe38a', { emissive: '#ffc53d', emissiveIntensity: 1.5 }), 0, .42, 0); gl.scale.y = .5; gl.visible = false; o.lid = lid; o.gl = gl; return o; }
async function surprise(p) {
  const env = STAGES[S.path[S.i]].env, g = setWorld(env, 1), cs = [-1.12, 0, 1.12].map((x, i) => chest(g, x, ['#a3202c', '#1f8a90', '#5e4a97'][i])), c = char(p.c); c.position.set(0, 0, -1.3); g.add(c); setCam([0, 2.3, 6], [0, .9, 0], 40, 32, 0, .14); let op = null, k = 0; W.tick = (dt, t) => { pose(c, op ? 'cheer' : 'idle', t, dt); cs.forEach((q, i) => { if (q == op) { k = Math.min(1, k + dt * 2.5); q.lid.rotation.x = -1.9 * k; q.gl.visible = true; q.position.y = 0; } else q.position.y = op ? 0 : Math.max(0, Math.sin(t * 5 - i * .9)) * .1; }); };
  const names = ['الأحمر', 'الفيروزي', 'البنفسجي']; UI.innerHTML = ''; const pr = screen(`<div class="panel sheet mid"><h2>صندوق المفاجآت${S.solo ? '' : ` يا ${esc(p.n)}`}</h2><p>فيها فزعة وفيها مقلب. اختر واحد!</p><div class="trio" style="width:100%;direction:ltr">${names.map((n, i) => `<button class="big" data-a="${i}">${n}</button>`).join('')}</div></div>`);
  const ix = await Promise.race([pr, new Promise(r => I.down = q => { const w = groundAt(q, .4); if (w && Math.abs(w.x) < 1.7 && Math.abs(w.z) < 1) r(String(clamp(Math.round(w.x / 1.12), -1, 1) + 1)); })]); clearI(); op = cs[+ix]; sfx('fan'); burst(op.position, '#ffd95c');
  const r = rank(), top = r[0], lastP = r[r.length - 1], lead = top == p && lastP != p, sp = p.last || 0, humans = !S.solo && !S.online, o = [];
  o.push(['قهوة وتمر', 'ضيافة أهل المنطقة تقوّيك. +١٥٠ نقطة', () => p.bonus += 150], ['نص الفزعة', `نقاط هالمرحلة زادت نصها. +${N(Math.round(sp / 2))} نقطة`, () => p.bonus += Math.round(sp / 2)], ['مقلب نطّاط', 'فتحت الصندوق ولقيت جربوع يضحك! −٨٠ نقطة', () => p.bonus -= Math.min(80, tot(p))], ['كنز صغير', 'خاتم فضة قديم. +١٠٠ نقطة', () => p.bonus += 100]);
  if (top != p || lead) o.push(lead ? ['كرم حاتمي', `أنت المتصدر، فأهديت ٦٠ نقطة لـ${esc(lastP.n)} وكسبت احترام الجميع`, () => { p.bonus -= 60; give(p, lastP, 60); }] : ['خفّة يد', `أخذت ١٠٠ نقطة من المتصدر ${esc(top.n)}!`, () => { const v = Math.min(100, tot(top)); give(p, top, -v); p.bonus += v; }]);
  let q = pick(o); if (humans && rnd() < .42) { const d = await screen(`<div class="panel sheet mid"><h2>تحدّي المجلس</h2><p style="font-size:21px;font-weight:700">${pick(DARES)}</p><p style="color:var(--soft)">الباقي هم الحكم. النجاح بـ٢٠٠ نقطة.</p><div class="two"><button class="big y" data-a="1">نجح!</button><button class="big" data-a="0">ما ضبطت</button></div></div>`); if (d == '1') { p.bonus += 200; confetti(); sfx('fan'); } else sfx('bad'); save(); return; }
  q[2](); save(); await screen(`<div class="panel sheet mid"><h2>${q[0]}</h2><p style="font-size:19px">${q[1]}</p><button class="big y" data-a="n">تمام</button></div>`);
}
async function finale() {
  const r = rank(), w = r[0], hs = [1.0, .62, .36], xs = [0, -1.2, 1.2]; await talk('oasis', [['j', S.solo && w.bot ? `الدانة راحت لـ${w.n}! بس لعبك عجبني…` : `ما شاء الله… الدانة لك يا ${w.n}، تستاهلها!`], ['h', 'والدرب ما خلص. كل مجلس فيه لعبة تستنى أحد يحييها.'], ['j', 'بكرة نلعب ثاني؟ وعد ما أسرق شي… تقريبًا.']], { g: 'g', hat: 'hj1', cl: 0, face: 0, skin: 1, acc: 'dal' }, 'الجدة شمّا', w);
  const g = setWorld('rub', 1), cc = r.slice(0, 3).map((p, i) => { const c = char(p.c); add(g, rbox(1.1, hs[i], 1.1, .08), tex2mat('pd' + i, saduTex('pd' + i, [['#a3202c', '#1c1a20', '#f4e6cc', '#f0b440'], ['#1f6a7d', '#142a44', '#f4e6cc', '#8fd0d8'], ['#5e4a97', '#251a44', '#f4e6cc', '#c8a4f0']][i], [1, 1])), xs[i], hs[i] / 2, 0); c.position.set(xs[i], hs[i], 0); c.scale.setScalar(.72); g.add(c); return c; }), pearl = add(g, sph(.24), M('#fdf3ff', { roughness: .06, metalness: .25, emissive: '#b08fd8', emissiveIntensity: .3 })), j = jerboa(); j.scale.setScalar(.6); j.position.set(.2, 0, 1.4); g.add(j); setCam([0, 2, 7.2], [0, 1.35, 0], 40, 32, 0, .17); let cf = 0; W.tick = (dt, t) => { cc.forEach((c, i) => pose(c, i == 0 ? 'cheer' : i == 1 ? 'wave' : 'idle', t, dt)); pearl.position.set(0, 3.3 + Math.sin(t * 2) * .07, .1); hop(j, t); cf -= dt; if (cf < 0) { cf = 2.6; confetti(); } }; sfx('fan');
  const ti = ['سيد الدرب', 'صقر المجلس', 'فزعة الربع', 'راعي القهوة', 'صديق نطّاط', 'حكم المباراة']; S.i = 99; save(); const fin = b => `<div class="panel sheet"><h2 style="text-align:center">الدانة لـ${esc(w.n)}!</h2><div class="rows">${r.map((p, i) => row({ ...p, n: `${p.n} · ${ti[i]}` }, i)).join('')}</div>${b}</div>`;
  if (S.online) { const run = ON.g.run; for (; ;) { const a = await liveScreen(() => fin(`${ON.host ? '<button class="big y" data-a="again">نلعب ثاني بنفس الغرفة</button>' : ''}<button data-a="x">الخروج من الغرفة</button>`), () => ON.g.run != run && 'again'); if (a == 'x') return 'x'; if (ON.host && ON.g.run == run) setG({ run: run + 1, ph: 'lobby', i: 0, go: -1, path: newPath(ON.g.path.length > 3 ? 'full' : 'quick') }); return 'again'; } }
  await screen(fin('<button class="big y" data-a="h">رحلة جديدة</button>')); home();
}
async function journey() {
  while (S.i < S.path.length) {
    if (await map() == 'home') return home(); const G = STAGES[S.path[S.i]], hum = S.ps.filter(p => !p.bot), ord = hum.map((_, i) => hum[(i + S.i) % hum.length]);
    await talk(G.env, G.story, G.host[1], G.host[0], ord[0]);
    const res = new Map(); for (const p of ord) res.set(p, await turn(G, p));
    for (const p of S.ps) { p.last = p.bot ? Math.round(clamp(p.bot + rnd(-190, 190), 80, 980)) : res.get(p); p.st[S.i] = p.last; }
    for (const p of ord) await surprise(p);
    S.i++; save();
  }
  finale();
}
/* ---------- بداية ---------- */
size(); (document.fonts ? Promise.race([document.fonts.load('800 40px "Baloo Bhaijaan 2"', 'درب'), wait(2500)]) : Promise.resolve()).catch(() => { }).then(() => { home(); if (inv) online('full'); $('#load').remove(); requestAnimationFrame(loop); });
