// رسم الشخصيات والبيئات (three.js r149)
const T = THREE;
T.ColorManagement.legacyMode = false;
const PI = Math.PI, rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;

/* ---------- مواد وأشكال ---------- */
const mats = {};
function M(c, o = {}) {
  const k = c + JSON.stringify(o);
  return mats[k] || (mats[k] = new T.MeshStandardMaterial({ color: c, roughness: .7, ...o }));
}
const GOLD = () => M('#f0b440', { metalness: .75, roughness: .3 });
function add(g, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) {
  const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
  Array.isArray(s) ? m.scale.set(...s) : m.scale.setScalar(s);
  m.castShadow = m.receiveShadow = true; g.add(m); return m;
}
const sph = (r, a = 24, b = 18) => new T.SphereGeometry(r, a, b);
const cyl = (a, b, h, s = 20) => new T.CylinderGeometry(a, b, h, s);
const tor = (r, t, a = 10, b = 36) => new T.TorusGeometry(r, t, a, b);
const cap = (r, h) => new T.CapsuleGeometry(r, h, 6, 14);
const lathe = (p, s = 40, a = 0, l = PI * 2) => new T.LatheGeometry(p.map(q => new T.Vector2(q[0], q[1])), s, a, l);
function rbox(w, h, d, r = .08) {
  r = Math.min(r, w * .45, h * .45); const s = new T.Shape(), x = w / 2 - r, y = h / 2 - r, c = Math.min(r * .6, .1, d * .4);
  s.moveTo(-x, -y - r + c); s.lineTo(x, -y - r + c); s.quadraticCurveTo(x + r - c, -y - r + c, x + r - c, -y);
  s.lineTo(x + r - c, y); s.quadraticCurveTo(x + r - c, y + r - c, x, y + r - c); s.lineTo(-x, y + r - c);
  s.quadraticCurveTo(-x - r + c, y + r - c, -x - r + c, y); s.lineTo(-x - r + c, -y); s.quadraticCurveTo(-x - r + c, -y - r + c, -x, -y - r + c);
  const g = new T.ExtrudeGeometry(s, { depth: Math.max(.01, d - 2 * c), bevelSize: c, bevelThickness: c, bevelSegments: 3, curveSegments: 4 });
  g.translate(0, 0, -Math.max(.01, d - 2 * c) / 2); return g;
}
const texs = {};
function tex(key, w, h, draw, rep) {
  if (texs[key]) return texs[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4;
  if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...rep); }
  return texs[key] = t;
}
// دمج القطع الثابتة حسب المادة لتخفيف الحمل على الجوال
function bake(g) {
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), by = new Map();
  g.traverse(m => { if (!m.isMesh) return; const e = by.get(m.material) || []; e.push(m); by.set(m.material, e); });
  const out = new T.Group();
  for (const [mat, ms] of by) {
    const P = [], N = [], U = [];
    for (const m of ms) {
      let q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      q.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, m.matrixWorld)); P.push(q.attributes.position.array); N.push(q.attributes.normal.array); U.push(q.attributes.uv.array); q.dispose(); m.geometry.dispose();
    }
    const j = (a, n) => { let L = 0; a.forEach(x => L += x.length); const r = new Float32Array(L); let o = 0; a.forEach(x => { r.set(x, o); o += x.length; }); return new T.BufferAttribute(r, n); };
    const b = new T.BufferGeometry(); b.setAttribute('position', j(P, 3)); b.setAttribute('normal', j(N, 3)); b.setAttribute('uv', j(U, 2));
    const m = new T.Mesh(b, mat); m.castShadow = m.receiveShadow = true; out.add(m);
  }
  out.position.copy(g.position); out.rotation.copy(g.rotation); out.scale.copy(g.scale); return out;
}

/* ---------- نقوش ---------- */
function sadu(c, w, h, cols = ['#a3202c', '#1c1a20', '#f4e6cc', '#e8932f']) {
  c.fillStyle = cols[0]; c.fillRect(0, 0, w, h); const b = h / 8;
  for (let r = 0; r < 8; r++) {
    c.fillStyle = r % 4 == 0 ? cols[1] : r % 4 == 2 ? cols[3] : cols[0]; c.fillRect(0, r * b, w, b);
    c.fillStyle = r % 2 ? cols[2] : cols[r % 4 ? 1 : 2];
    if (r % 2) for (let x = 0; x < w; x += b) { c.beginPath(); c.moveTo(x, (r + .9) * b); c.lineTo(x + b / 2, (r + .1) * b); c.lineTo(x + b, (r + .9) * b); c.fill(); c.fillStyle = cols[2]; }
    else for (let x = b * .1; x < w; x += b / 2) c.fillRect(x, (r + .35) * b, b * .25, b * .3);
  }
}
const saduTex = (k = 'a', cols, rep = [4, 1]) => tex('sadu' + k + rep, 256, 256, (c, w, h) => sadu(c, w, h, cols), rep);
const shemTex = () => tex('shem', 128, 128, (c, w, h) => {
  c.fillStyle = '#fbf6f2'; c.fillRect(0, 0, w, h); c.fillStyle = '#c4202e';
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const X = x * 32 + (y % 2) * 16, Y = y * 32; for (const o of [0, 128]) { c.beginPath(); c.moveTo(X + 16 - o, Y + 2); c.lineTo(X + 29 - o, Y + 15); c.lineTo(X + 16 - o, Y + 28); c.lineTo(X + 3 - o, Y + 15); c.fill(); } }
  c.strokeStyle = '#c4202e'; c.lineWidth = 3; for (let i = -128; i < 256; i += 32) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + 128, 128); c.moveTo(i + 128, 0); c.lineTo(i, 128); c.stroke(); }
}, [7, 4]);

/* ---------- الملابس ---------- */
// v من الأسفل للأعلى؛ u=0 منتصف الأمام
function cloth(k, base, f) { return tex('cl' + k, 1024, 512, (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h); f && f(c, w, h); }); }
const front = (c, w, f) => { for (const x of [0, w]) { c.save(); c.translate(x, 0); f(c); c.restore(); } };
function zig(c, y, w, s, col, up = 1) { c.fillStyle = col; for (let x = 0; x < w; x += s) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + s / 2, y - s * .8 * up); c.lineTo(x + s, y); c.fill(); } }
function dots(c, y, w, s, r, cols) { let i = 0; for (let x = s / 2; x < w; x += s) { c.fillStyle = cols[i++ % cols.length]; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } }
const buttons = (col, line) => (c, w) => front(c, w, c => { c.fillStyle = line; c.fillRect(-22, 0, 3, 250); c.fillRect(19, 0, 3, 250); c.fillStyle = col; for (let y = 40; y < 240; y += 48) { c.beginPath(); c.arc(0, y, 8, 0, 7); c.fill(); } });
const goldTrim = (col = '#f0c05a') => (c, w, h) => { front(c, w, c => { c.fillStyle = col; c.fillRect(-34, 0, 14, 512); c.fillRect(20, 0, 14, 512); for (let y = 14; y < 512; y += 30) { c.beginPath(); c.moveTo(0, y - 11); c.lineTo(11, y); c.lineTo(0, y + 11); c.lineTo(-11, y); c.fill(); } }); c.fillStyle = col; c.fillRect(0, h - 26, w, 8); zig(c, h - 34, w, 32, col); };
const asiri = (c, w, h) => { const cs = ['#ffcf3f', '#f0532d', '#38b6a0', '#f7f1e3', '#e23b6d']; [h - 20, h - 62, h - 104].forEach((y, i) => { c.fillStyle = cs[i]; c.fillRect(0, y, w, 9); zig(c, y - 4, w, 32, cs[i + 1]); dots(c, y - 12, w, 32, 5, cs); }); front(c, w, c => { cs.forEach((k, i) => { c.fillStyle = k; c.fillRect(-60 + i * 9, 0, 6, 210 - i * 18); c.fillRect(54 - i * 9, 0, 6, 210 - i * 18); }); }); };
const nashal = (c, w, h) => { const g = '#ffd26a'; for (let y = 60; y < h - 60; y += 58) for (let x = (y / 58 | 0) % 2 * 32; x < w; x += 64) { c.fillStyle = g; for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(x + 10 * Math.cos(i * 1.05), y + 10 * Math.sin(i * 1.05), 5, 3, i * 1.05, 0, 7); c.fill(); } } goldTrim(g)(c, w, h); c.fillStyle = g; c.fillRect(0, h - 58, w, 5); };
const CLOTHES = {
  b: [
    { t: 'ثوب أبيض', tx: () => cloth('w', '#f7f5f0', buttons('#cfc9bd', '#e2ddd2')), sl: '#f7f5f0' },
    { t: 'ثوب شتوي', tx: () => cloth('n', '#27406e', buttons('#f0c05a', '#1c2f55')), sl: '#27406e' },
    { t: 'بشت أسود', tx: () => cloth('w', '#f7f5f0', buttons('#cfc9bd', '#e2ddd2')), sl: '#f7f5f0', bisht: '#17161c' },
    { t: 'بشت بني', tx: () => cloth('w', '#f7f5f0', buttons('#cfc9bd', '#e2ddd2')), sl: '#f7f5f0', bisht: '#7a4a28' },
    { t: 'ثوب عسيري', tx: () => cloth('as', '#1d1b2c', asiri), sl: '#1d1b2c', cuff: '#ffcf3f' },
    { t: 'فروة سدو', tx: () => cloth('w', '#f7f5f0', buttons('#cfc9bd', '#e2ddd2')), sl: '#f7f5f0', bisht: 'sadu' },
    { t: 'سديري', tx: () => cloth('sd', '#f7f5f0', (c, w, h) => { c.fillStyle = '#7d2f3a'; c.fillRect(46, 0, w - 92, 270); c.fillStyle = '#f0c05a'; c.fillRect(46, 0, 9, 270); c.fillRect(w - 55, 0, 9, 270); c.fillRect(46, 262, w - 92, 9); }), sl: '#f7f5f0' },
    { t: 'قميص المنتخب', tx: () => cloth('gr', '#f7f5f0', (c, w, h) => { c.fillStyle = '#10814c'; c.fillRect(0, 0, w, 300); c.fillStyle = '#fff'; c.fillRect(0, 290, w, 10); front(c, w, c => { c.fillStyle = '#fff'; c.font = '800 110px "Baloo Bhaijaan 2"'; c.textAlign = 'center'; c.fillText('34', 0, 210); }); }), sl: '#10814c' }],
  g: [
    { t: 'عباية مذهبة', tx: () => cloth('ab', '#1b1a24', goldTrim()), sl: '#1b1a24', cuff: '#f0c05a' },
    { t: 'عباية وردية', tx: () => cloth('ar', '#c9788f', goldTrim('#ffe9e2')), sl: '#c9788f', cuff: '#ffe9e2' },
    { t: 'عباية فيروزية', tx: () => cloth('at', '#1f8a90', goldTrim('#d8f5e9')), sl: '#1f8a90', cuff: '#d8f5e9' },
    { t: 'ثوب النشل', tx: () => cloth('ns', '#a81f3c', nashal), sl: '#a81f3c', cuff: '#ffd26a' },
    { t: 'ثوب عسيري', tx: () => cloth('as', '#1d1b2c', asiri), sl: '#1d1b2c', cuff: '#ffcf3f' },
    { t: 'فروة سدو', tx: () => cloth('cr', '#e9dcc5', goldTrim('#a3202c')), sl: '#e9dcc5', bisht: 'sadu' },
    { t: 'عباية بنفسجية', tx: () => cloth('av', '#5e4a97', goldTrim('#ffd98a')), sl: '#5e4a97', cuff: '#ffd98a' },
    { t: 'عباية بيج', tx: () => cloth('be', '#c7a37e', goldTrim('#5a3420')), sl: '#c7a37e', cuff: '#5a3420' }]
};
const HATS = {
  b: [['shem', 'شماغ أحمر'], ['ghut', 'غترة بيضاء'], ['taq', 'طاقية'], ['taf', 'طفشة خوص'], ['flo', 'عصابة ورد'], ['cam', 'قبعة ناقة'], ['jer', 'قبعة جربوع'], ['hair', 'كشّة']],
  g: [['hj1', 'حجاب أسود'], ['hj2', 'حجاب وردي'], ['hj3', 'حجاب سماوي'], ['taf', 'طفشة خوص'], ['flo', 'عصابة ورد'], ['cam', 'قبعة ناقة'], ['jer', 'قبعة جربوع'], ['hal', 'حلي ذهب']]
};
const ACCS = [['none', 'بدون'], ['gls', 'نظارة شمس'], ['fal', 'صقر'], ['dal', 'دلّة'], ['mab', 'مبخرة'], ['lan', 'فانوس'], ['nec', 'قلادة'], ['mus', 'شنب']];
const FACES = ['مبتسم', 'متحدي', 'مروّق', 'متحمس'], SKINS = ['#f3c19d', '#dd9f72', '#b87a4e', '#7d4c30'];

/* ---------- الوجه ---------- */
function faceTex(face, skin, girl, blink) {
  return tex(`f${face}${skin}${girl}${blink}`, 640, 480, (c, w, h) => {
    c.clearRect(0, 0, w, h); const cx = w / 2, ey = 238, dx = 118;
    const g = (x, y, r, col) => { const q = c.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col); q.addColorStop(1, 'rgba(255,90,80,0)'); c.fillStyle = q; c.fillRect(x - r, y - r, 2 * r, 2 * r); };
    g(cx - 185, 322, 62, 'rgba(255,90,80,.42)'); g(cx + 185, 322, 62, 'rgba(255,90,80,.42)');
    c.lineCap = 'round';
    for (const s of [-1, 1]) {
      c.save(); c.translate(cx + s * dx, ey); c.scale(s, 1);
      const shut = blink || (face == 2 && 0);
      if (shut) { c.strokeStyle = '#2a1613'; c.lineWidth = 11; c.beginPath(); c.arc(0, -12, 44, .35, PI - .35); c.stroke(); }
      else {
        c.fillStyle = '#fff'; c.beginPath(); c.ellipse(0, 0, 56, 62, 0, 0, 7); c.fill(); c.save(); c.clip();
        const q = c.createRadialGradient(-6, 14, 6, -6, 4, 50); q.addColorStop(0, '#a5602c'); q.addColorStop(.55, '#5a2c14'); q.addColorStop(1, '#1d0d08');
        c.fillStyle = q; c.beginPath(); c.ellipse(-8, 4, 44, 50, 0, 0, 7); c.fill(); c.fillStyle = '#0d0605'; c.beginPath(); c.arc(-8, 2, 22, 0, 7); c.fill();
        c.fillStyle = 'rgba(60,20,20,.28)'; c.fillRect(-60, -66, 120, 26);
        if (face == 2) { c.fillStyle = skin; c.fillRect(-70, -70, 140, 44); }
        c.restore(); c.fillStyle = '#fff'; c.beginPath(); c.arc(-8 + s * 15, -18, 13, 0, 7); c.fill(); c.beginPath(); c.arc(-8 - s * 14, 22, 6, 0, 7); c.fill();
        c.strokeStyle = '#2a1613'; c.lineWidth = girl ? 13 : 9; c.beginPath(); if (face == 2) { c.moveTo(-54, -26); c.lineTo(56, -26); } else c.ellipse(0, 0, 57, 63, 0, PI * 1.08, PI * 1.95); c.stroke();
        if (girl) { c.lineWidth = 8; for (const [a, b] of [[48, -34], [58, -18]]) { c.beginPath(); c.moveTo(a, b); c.lineTo(a + 22, b - 14); c.stroke(); } }
      }
      c.strokeStyle = '#2b1712'; c.lineWidth = girl ? 14 : 24; c.beginPath(); const t = [0, 20, 4, -16][face];
      c.moveTo(-42, -92 + t); c.quadraticCurveTo(8, -114 - (face == 3 ? 14 : 0), 56, -88 - t * .6); c.stroke(); c.restore();
    }
    c.fillStyle = 'rgba(120,45,25,.35)'; c.beginPath(); c.ellipse(cx, 316, 22, 9, 0, 0, 7); c.fill();
    c.strokeStyle = '#7a2a22'; c.lineWidth = 9; c.beginPath();
    if (face == 0) { c.arc(cx, 336, 46, .45, PI - .45); c.stroke(); }
    else if (face == 1) { c.moveTo(cx - 34, 378); c.quadraticCurveTo(cx + 10, 390, cx + 42, 362); c.stroke(); }
    else if (face == 2) { c.arc(cx + 8, 348, 30, .3, PI - .5); c.stroke(); }
    else { c.fillStyle = '#6b1d1c'; c.moveTo(cx - 50, 356); c.quadraticCurveTo(cx, 368, cx + 50, 356); c.quadraticCurveTo(cx + 34, 416, cx, 416); c.quadraticCurveTo(cx - 34, 416, cx - 50, 356); c.fill(); c.fillStyle = '#ff7b77'; c.beginPath(); c.ellipse(cx, 404, 22, 9, 0, 0, 7); c.fill(); }
  });
}

/* ---------- أغطية الرأس ---------- */
const R = .56;
function shell(g, mat, r, th, tilt) { return add(g, new T.SphereGeometry(r, 40, 26, 0, PI * 2, 0, th), mat, 0, 0, 0, -tilt); }
function hijab(g, col, trim) {
  const m = M(col, { side: 2, roughness: .85 }), h = new T.Group(); h.rotation.x = -1.32; g.add(h);
  add(h, new T.SphereGeometry(R * 1.12, 40, 28, 0, PI * 2, 0, 2.2), m);
  add(h, tor(R * 1.12 * Math.sin(2.2), .045), trim ? M(trim, { metalness: .5, roughness: .4 }) : m, 0, R * 1.12 * Math.cos(2.2), 0, PI / 2);
  add(g, lathe([[.5, .06], [.46, -.22], [.36, -.42], [.42, -.6], [.5, -.78]].map(p => [p[0] * .98, p[1]]), 36), m, 0, -.06, -.04, 0, 0, 0, [1, 1, .92]);
  add(g, tor(.36, .075), m, 0, -.5, .02, PI / 2 + .12);
}
function drape(g, mat, egal) {
  add(g, new T.SphereGeometry(R * 1.13, 40, 20, 0, PI * 2, 0, 1.36), mat, 0, .03, -.01);
  add(g, lathe([[R * 1.1, .15], [R * 1.17, -.1], [R * 1.14, -.4], [R * 1.05, -.66], [R * .98, -.9]], 40, .78, PI * 2 - 1.56), mat, 0, 0, -.01);
  for (const s of [-1, 1]) add(g, rbox(.24, .62, .05, .06), mat, s * .47, -.5, .32, -.12, s * .75, s * .1);
  if (egal) for (const y of [.36, .44]) add(g, tor(R * (y == .36 ? .985 : .9), .042), M('#121118', { roughness: .5 }), 0, y, -.02, PI / 2);
}
function flowers(g, r, y) {
  const cs = ['#ff5a4e', '#ffc23d', '#ff8d2e', '#fff3df', '#e8447f'];
  add(g, tor(r, .05), M('#3d8a45'), 0, y, 0, PI / 2 + .08);
  for (let i = 0; i < 22; i++) { const a = i / 22 * PI * 2, x = Math.sin(a) * r, z = Math.cos(a) * r, Y = y + (i % 2) * .07 - z * .06, f = new T.Group(); f.position.set(x * 1.05, Y, z * 1.05); f.rotation.y = a; g.add(f); const m = M(cs[i % 5]); for (let k = 0; k < 5; k++) add(f, sph(.045, 8, 6), m, Math.cos(k * 1.257) * .055, Math.sin(k * 1.257) * .055, .02); add(f, sph(.034, 8, 6), M('#ffd95c'), 0, 0, .055); }
  for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2 + .2; add(g, sph(.08, 8, 6), M('#4ea355'), Math.sin(a) * r, y - .06, Math.cos(a) * r, 0, a, .6, [.5, 1.2, .3]); }
}
function camelHat(G) {
  const g = new T.Group(); g.position.set(0, .1, -.05); g.rotation.x = -.12; G.add(g);
  const m = M('#d6a062', { roughness: .95 }), d = M('#a8713c', { roughness: .95 }), l = M('#f3d3a4', { roughness: .95 });
  add(g, new T.SphereGeometry(R * 1.2, 40, 22, 0, PI * 2, 0, 1.42), m, 0, .02, -.02); add(g, tor(R * 1.18, .06), d, 0, .1, -.02, PI / 2);
  add(g, sph(.3), m, 0, .72, .12, 0, 0, 0, [1.05, .95, 1]); add(g, sph(.24), l, 0, .64, .4, 0, 0, 0, [1.25, .8, .9]);
  for (const s of [-1, 1]) {
    add(g, sph(.1, 14, 10), M('#fff'), s * .21, .86, .3); add(g, sph(.066, 12, 10), M('#1a0f0c', { roughness: .15 }), s * .21, .87, .365); add(g, sph(.106, 14, 10), m, s * .21, .9, .28, 0, 0, 0, [1.05, .75, 1]);
    add(g, sph(.022, 8, 6), d, s * .08, .7, .6); add(g, sph(.11, 12, 10), m, s * .35, .95, .02, 0, 0, -s * .7, [.7, 1.5, .5]);
    add(g, cap(.075, .72), m, s * .62, -.28, .1, 0, 0, s * .05); add(g, sph(.12, 12, 10), d, s * .645, -.72, .12, 0, 0, 0, [1, .8, 1.15]);
  }
  add(g, new T.TorusGeometry(.12, .014, 6, 20, 2.3), M('#8a4a35'), 0, .7, .625, .2, 0, PI + .42); for (let i = 0; i < 5; i++) add(g, sph(.1, 10, 8), d, rnd(-.13, .13), 1 + rnd(.05), rnd(-.12, .1));
  for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; add(g, sph(.045, 8, 6), M(['#c4202e', '#1f8a90', '#f0b440'][i % 3]), Math.sin(a) * R * 1.22, .03, Math.cos(a) * R * 1.22); }
}
function jerHat(G) {
  const g = new T.Group(); g.position.set(0, .1, -.05); g.rotation.x = -.12; G.add(g);
  const m = M('#d9b083', { roughness: .95 }), p = M('#f2a2a0', { roughness: .9 });
  add(g, new T.SphereGeometry(R * 1.19, 40, 22, 0, PI * 2, 0, 1.4), m, 0, .02, -.02); add(g, tor(R * 1.17, .065), M('#fbeedb', { roughness: 1 }), 0, .1, -.02, PI / 2);
  for (const s of [-1, 1]) { add(g, sph(.27), m, s * .5, .78, 0, -.1, 0, -s * .55, [.95, 1.25, .35]); add(g, sph(.22), p, s * .5, .78, .06, -.1, 0, -s * .55, [.85, 1.15, .25]); add(g, sph(.07, 12, 10), M('#1a0f0c', { roughness: .15 }), s * .19, .5, .5); }
  add(g, sph(.055, 10, 8), p, 0, .4, .64);
}
function hairCap(g) {
  const m = M('#241513', { roughness: .8 }); shell(g, m, R * 1.07, 1.62, .5);
  for (let i = 0; i < 26; i++) { const a = rnd(PI * 2), t = rnd(1.05); add(g, sph(.15, 10, 8), m, Math.sin(a) * Math.sin(t) * R * 1.02, Math.cos(t) * R * 1.04, Math.cos(a) * Math.sin(t) * R - .02, 0, 0, 0, [1, .85, 1]); }
}
function headwear(g, id, girl) {
  if (id == 'hj1') return hijab(g, '#211f2b', '#f0b440'); if (id == 'hj2') return hijab(g, '#e39aa9'); if (id == 'hj3') return hijab(g, '#63b7c9');
  if (id == 'shem') return drape(g, tex2mat('shem', shemTex()), 1); if (id == 'ghut') return drape(g, M('#fbfaf6', { side: 2, roughness: .85 }), 1);
  if (girl) hijab(g, { taf: '#7d2f3a', flo: '#ffc23d', cam: '#7a4a28', jer: '#c98a5a', hal: '#7b1730' }[id]); else if (id != 'cam' && id != 'jer') hairCap(g);
  if (id == 'taq') { const t = tex('taqt', 256, 64, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) for (let y = 6; y < h; y += 12) { c.fillStyle = '#d9d0bd'; c.beginPath(); c.arc(x + (y / 12 | 0) % 2 * 8, y, 3, 0, 7); c.fill(); } }, [2, 1]); add(g, lathe([[R * 1.12, .2], [R * 1.08, .4], [R * .85, .6], [R * .4, .68], [0, .69]]), tex2mat('taq', t)); }
  if (id == 'taf') { const t = tex('taf', 256, 128, (c, w, h) => { c.fillStyle = '#e3bd76'; c.fillRect(0, 0, w, h); c.strokeStyle = '#b98a43'; c.lineWidth = 3; for (let i = -h; i < w; i += 14) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + h, h); c.moveTo(i + h, 0); c.lineTo(i, h); c.stroke(); } c.fillStyle = '#a3202c'; c.fillRect(0, 60, w, 10); c.fillStyle = '#1f8a90'; c.fillRect(0, 78, w, 7); }, [4, 1]); add(g, lathe([[1.02, .2], [1.0, .24], [.62, .38], [.44, .72], [.2, 1.12], [.07, 1.24], [0, 1.25]]), tex2mat('taf', t, 2)); }
  if (id == 'flo') flowers(g, R * (girl ? 1.07 : 1.03), .37);
  if (id == 'cam') camelHat(g); if (id == 'jer') jerHat(g);
  if (id == 'hal') { const G = GOLD(); add(g, tor(R * 1.12, .03), G, 0, .26, 0, PI / 2 + .1); for (let i = -7; i <= 7; i++) { const a = i * .15; add(g, cyl(.05, .05, .015, 14), G, Math.sin(a) * R * 1.17, .19 - (i % 2 ? .0 : .05), Math.cos(a) * R * 1.17 + .02, PI / 2, 0, 0); } add(g, sph(.07, 12, 10), M('#1f9d8f', { roughness: .2 }), 0, .33, R * 1.14); }
}
const tex2mat = (k, map, side = 2) => mats['t' + k] || (mats['t' + k] = new T.MeshStandardMaterial({ map, side, roughness: .85 }));

/* ---------- الشخصية ---------- */
function headOf(c) {
  const h = new T.Group(), sk = M(SKINS[c.skin], { roughness: .55 });
  add(h, sph(R, 40, 30), sk, 0, 0, 0, 0, 0, 0, [1.05, .95, 1]);
  const f = add(h, new T.SphereGeometry(R * 1.008, 32, 24, PI / 2 - 1.02, 2.04, .82, 1.44), new T.MeshStandardMaterial({ map: faceTex(c.face, SKINS[c.skin], c.g == 'g', 0), transparent: true, roughness: .5 }), 0, 0, 0, 0, 0, 0, [1.05, .95, 1]);
  f.castShadow = false; h.userData.face = f; add(h, sph(.055, 12, 10), sk, 0, -.1, R * .985);
  if (c.g == 'b') for (const s of [-1, 1]) add(h, sph(.11, 12, 10), sk, s * .585, -.06, 0, 0, 0, 0, [.5, 1, .8]);
  const hw = new T.Group(); headwear(hw, c.hat, c.g == 'g'); h.add(bake(hw));
  if (c.acc == 'gls') { const m = M('#15131c', { roughness: .12, metalness: .3 }); for (const s of [-1, 1]) add(h, rbox(.32, .23, .05, .08), m, s * .2, .02, .56, 0, s * .3); add(h, cap(.02, .1), GOLD(), 0, .06, .6, 0, 0, PI / 2); }
  if (c.acc == 'mus') for (const s of [-1, 1]) add(h, sph(.1, 12, 10), M('#2b1712'), s * .1, -.17, .545, 0, s * .2, s * .35, [1.25, .5, .5]);
  return h;
}
function falcon(g, x, y, z, s = 1) {
  const f = new T.Group(); f.position.set(x, y, z); f.scale.setScalar(s); g.add(f); const b = M('#7a5334'), l = M('#f1e2c8');
  add(f, sph(.15), b, 0, .16, 0, .25, 0, 0, [.85, 1.35, .9]); add(f, sph(.11), l, 0, .15, .06, .2, 0, 0, [.85, 1.3, .8]); add(f, sph(.1), b, 0, .39, .02); add(f, sph(.075), l, 0, .36, .055);
  add(f, new T.ConeGeometry(.03, .08, 8), GOLD(), 0, .375, .14, 1.9); for (const s of [-1, 1]) { add(f, sph(.022, 8, 6), M('#120c0a', { roughness: .1 }), s * .055, .41, .08); add(f, sph(.12), M('#5a3a24'), s * .13, .15, -.03, .3, 0, s * .12, [.3, 1.4, .8]); }
  add(f, rbox(.12, .24, .03, .02), M('#5a3a24'), 0, -.06, -.12, .5); return f;
}
function dallah(g, x, y, z, s = 1) {
  const d = new T.Group(); d.position.set(x, y, z); d.scale.setScalar(s); g.add(d); const G = GOLD();
  add(d, lathe([[0, 0], [.17, .01], [.2, .1], [.15, .24], [.08, .34], [.12, .44], [.13, .46]]), G); add(d, lathe([[.135, .45], [.09, .56], [.03, .62], [.035, .68], [0, .72]]), G);
  add(d, new T.ConeGeometry(.06, .3, 10), G, .2, .38, 0, 0, 0, -1.0); add(d, tor(.13, .022, 8, 20), G, -.17, .27, 0, 0, 0, 0, [.8, 1.15, 1]); return d;
}
function lantern(g, x, y, z, s = 1) {
  const l = new T.Group(); l.position.set(x, y, z); l.scale.setScalar(s); g.add(l); const G = M('#9a6a2c', { metalness: .6, roughness: .4 });
  add(l, cyl(.13, .16, .05, 6), G, 0, .02); add(l, cyl(.12, .12, .24, 6), M('#ffd27a', { emissive: '#ff9f2e', emissiveIntensity: 1.6 }), 0, .16); add(l, new T.ConeGeometry(.17, .16, 6), G, 0, .36); add(l, tor(.05, .012, 6, 16), G, 0, .47); for (let i = 0; i < 6; i++) add(l, cyl(.012, .012, .24, 5), G, Math.sin(i * PI / 3) * .125, .16, Math.cos(i * PI / 3) * .125); return l;
}
function char(c) {
  const o = new T.Group(), body = new T.Group(); o.add(body); const sk = M(SKINS[c.skin], { roughness: .55 }), cl = CLOTHES[c.g][c.cl], girl = c.g == 'g';
  const key = c.g + c.cl, bm = tex2mat('body' + key, cl.tx(), 2);
  add(body, lathe(girl ? [[.0, .13], [.47, .1], [.45, .2], [.35, .55], [.27, .82], [.2, .93], [0, .96]] : [[0, .17], [.37, .15], [.36, .22], [.32, .5], [.27, .8], [.2, .93], [0, .96]]), bm);
  const legs = []; for (const s of [-1, 1]) { const l = new T.Group(); l.position.set(s * .15, .26, 0); o.add(l); add(l, cap(.075, .1), sk, 0, -.1, 0); add(l, sph(.13), girl ? M('#3a2530') : M('#6d4128'), 0, -.2, .05, 0, 0, 0, [.85, .48, 1.35]); legs.push(l); }
  if (cl.bisht) {
    const sad = cl.bisht == 'sadu', m = sad ? tex2mat('bsadu', saduTex('b', undefined, [5, 2])) : M(cl.bisht, { side: 2, roughness: .8 });
    add(body, lathe([[.5, .13], [.46, .3], [.39, .62], [.33, .86], [.2, .97]], 40, .34, PI * 2 - .68), m); for (const s of [-1, 1]) for (const [y, r, q] of [[.22, .48, .2], [.48, .425, .2], [.75, .36, .2]]) add(body, cap(.02, .27), sad ? M('#fbeedb') : GOLD(), Math.sin(s * .34) * r, y, Math.cos(.34) * r, -.22, 0, 0);
  }
  const arms = []; for (const s of [-1, 1]) { const a = new T.Group(); a.position.set(s * .27, .84, 0); o.add(a); const sm = cl.bisht ? (cl.bisht == 'sadu' ? M('#a3202c') : M(cl.bisht)) : M(cl.sl); add(a, cyl(.09, .14, .36, 18), sm, 0, -.2, 0); add(a, sph(.09, 14, 10), sm); if (cl.cuff || cl.bisht) add(a, tor(.135, .022, 8, 22), M(cl.cuff || '#f0b440', { metalness: .3 }), 0, -.37, 0, PI / 2); add(a, sph(.105, 16, 12), sk, 0, -.43, .01); a.rotation.z = s * .42; arms.push(a); }
  const head = headOf(c); head.position.y = 1.4; o.add(head);
  if (c.acc == 'fal') falcon(arms[1], .06, .02, -.02, .95).rotation.z = -.42; if (c.acc == 'dal') dallah(arms[1], .04, -.62, .16, .75).rotation.set(0, -.6, -.42);
  if (c.acc == 'lan') lantern(arms[1], 0, -.86, .06, .85).rotation.z = -.42; if (c.acc == 'mab') { const m = new T.Group(); m.position.set(0, -.5, .16); m.rotation.z = -.42; arms[1].add(m); add(m, lathe([[.12, -.12], [.05, -.02], [.05, .02], [.13, .12], [.14, .2], [.1, .2]], 4), tex2mat('mab', saduTex('m', undefined, [2, 1]))); add(m, sph(.05, 8, 6), M('#ff7b2e', { emissive: '#ff4d00', emissiveIntensity: 2 }), 0, .19); for (let i = 0; i < 3; i++) add(m, sph(.06 + i * .02, 10, 8), M('#dfe9f0', { transparent: true, opacity: .35 }), Math.sin(i * 2) * .04, .3 + i * .13); }
  if (c.acc == 'nec') { for (let i = -5; i <= 5; i++) add(body, sph(.038, 8, 6), M(['#1f9d8f', '#e8553c', '#f0b440'][(i + 5) % 3], { roughness: .3 }), Math.sin(i * .2) * .33, .72 + Math.abs(i) * .035, Math.cos(i * .2) * .33 + .02); add(body, cyl(.09, .09, .03, 18), GOLD(), 0, .62, .36, PI / 2 - .2); }
  o.userData = { head, legs, arms, body, face: head.userData.face, c, ph: rnd(9), bl: rnd(1, 4), open: head.userData.face.material.map };
  return o;
}
function pose(o, k, t, dt = .016) {
  const u = o.userData; t += u.ph; const [aL, aR] = u.arms, [lL, lR] = u.legs, s = Math.sin; let hy = 1.4, by = 0;
  u.bl -= dt; if (u.bl < 0) { const cl = u.face.material.map == u.open; u.face.material.map = cl ? faceTex(u.c.face, SKINS[u.c.skin], u.c.g == 'g', 1) : u.open; u.bl = cl ? .12 : rnd(2, 5); }
  let a = [.42 + s(t * 2) * .04, 0], b = [.42 + s(t * 2) * .04, 0], l = [0, 0], hr = [s(t * 1.3) * .04, s(t * .7) * .1, s(t) * .03]; hy += s(t * 2) * .012;
  if (k == 'run') { const q = t * 13; a = [.4, s(q) * 1]; b = [.4, -s(q) * 1]; l = [-s(q) * 1, s(q) * 1]; by = Math.abs(s(q)) * .08; hr = [.08, 0, s(q) * .06]; }
  if (k == 'cheer') { const q = t * 8; a = [2.5 + s(q) * .25, 0]; b = [2.5 - s(q) * .25, 0]; by = Math.abs(s(q * .7)) * .2; hr = [-.12, 0, s(q) * .1]; }
  if (k == 'wave') { b = [2.4 + s(t * 7) * .3, 0]; hr[2] = .1; }
  if (k == 'sit') { l = [-1.35, -1.35]; a = [.5, -.5]; b = [.5, -.5]; by = -.12; }
  if (k == 'pull') { a = [.1, -1.35]; b = [.1, -1.35]; l = [.35, -.35]; hr = [-.18, 0, s(t * 9) * .05]; }
  if (k == 'sad') { hr = [.35, s(t * 3) * .15, 0]; a = [.15, 0]; b = [.15, 0]; }
  aL.rotation.set(a[1], 0, -a[0]); aR.rotation.set(b[1], 0, b[0]); lL.rotation.x = l[0]; lR.rotation.x = l[1]; if (k == 'sit') { lL.position.z = lR.position.z = .2; }
  u.head.rotation.set(...hr); u.head.position.y = hy + by; u.body.position.y = by; aL.position.y = aR.position.y = .84 + by; lL.position.y = lR.position.y = .26 + by;
}

/* ---------- نطّاط الجربوع ---------- */
function jerboa() {
  const o = new T.Group(), m = M('#c48a50', { roughness: .9 }), l = M('#fbeedb', { roughness: .95 }), p = M('#f09c98'), k = M('#130b0a', { roughness: .08 }), h = new T.Group();
  add(o, sph(.36), m, 0, .5, 0, .15, 0, 0, [1, 1.1, .95]); add(o, sph(.28), l, 0, .47, .13, 0, 0, 0, [.95, 1.05, .9]); h.position.set(0, 1.02, .06); o.add(h);
  add(h, sph(.4), m, 0, 0, 0, 0, 0, 0, [1.05, .92, .95]); add(h, sph(.2), l, 0, -.12, .28, 0, 0, 0, [1.3, .75, .8]); add(h, sph(.055, 12, 10), p, 0, -.05, .46);
  for (const s of [-1, 1]) {
    add(h, sph(.145), k, s * .2, .06, .3); add(h, sph(.04, 10, 8), M('#fff', { emissive: '#ffffff', emissiveIntensity: .5 }), s * .2 + .05, .12, .425);
    add(h, sph(.27), m, s * .42, .4, -.05, -.1, 0, -s * .6, [.95, 1.2, .3]); add(h, sph(.22), p, s * .42, .4, .01, -.1, 0, -s * .6, [.85, 1.1, .22]);
    add(h, cap(.022, .15), M('#4a2a1a'), s * .2, .27, .33, 0, 0, PI / 2 - s * .35); for (const y of [-.02, .06]) add(h, cap(.007, .26), M('#fff'), s * .37, -.12 + y, .3, 0, s * .4, PI / 2 + s * y * 3);
    add(o, sph(.18), m, s * .24, .27, .02, 0, 0, 0, [.75, 1, 1.1]); add(o, sph(.12), l, s * .24, .07, .16, 0, 0, 0, [.8, .5, 1.9]); add(o, cap(.05, .16), m, s * .28, .55, .22, -1, s * -.4, 0);
  }
  add(h, rbox(.12, .1, .03, .02), M('#fff'), 0, -.2, .42); const bag = add(o, sph(.24), tex2mat('bag', saduTex('g', undefined, [3, 1])), .3, .62, -.32, 0, 0, -.3, [1, 1.1, .9]);
  const c = new T.CatmullRomCurve3([[0, .3, -.3], [-.25, .15, -.5], [-.62, .4, -.5], [-.7, .95, -.45]].map(p => new T.Vector3(...p))); add(o, new T.TubeGeometry(c, 20, .035, 8), m); add(o, sph(.13), M('#2b1a16'), -.7, 1, -.45, 0, 0, 0, [.8, 1.4, .8]); add(o, sph(.08), l, -.7, 1.17, -.45);
  const hb = bake(h); o.remove(h); const bb = bake(o); while (o.children.length) o.remove(o.children[0]); o.add(bb, hb); o.userData = { h: hb }; return o;
}
function hop(j, t, sp = 1) { j.position.y = Math.abs(Math.sin(t * 6 * sp)) * .35 * sp; j.userData.h.rotation.z = Math.sin(t * 3) * .1; }

/* ---------- عناصر البيئة ---------- */
function palm(g, x, z, h = 4, s = 1, dates = 1) {
  const p = new T.Group(); p.position.set(x, 0, z); p.rotation.y = rnd(6); p.scale.setScalar(s); g.add(p); const t = M('#8a5f3c'), t2 = M('#6f4a2e'), bend = rnd(-.25, .25);
  const n = Math.round(h / .28); for (let i = 0; i < n; i++) add(p, cyl(.2, .15, .3, 9), i % 2 ? t : t2, bend * (i / n) ** 2 * 2, i * .28 + .14, 0, rnd(-.08, .08), i, 0, 1.15 - i / n * .3);
  const tx = bend * 2, gm = [M('#2f8a52', { side: 2 }), M('#3fa45f', { side: 2 }), M('#23714a', { side: 2 })];
  for (let i = 0; i < 13; i++) { const a = i / 13 * PI * 2 + rnd(.2), up = i % 2 ? .75 : .15, L = rnd(1.7, 2.1), geo = new T.PlaneGeometry(.5, L, 4, 8), q = geo.attributes.position; for (let k = 0; k < q.count; k++) { const v = q.getY(k) / L + .5, w = q.getX(k); q.setXYZ(k, w * Math.sin(Math.min(1, v * 1.15 + .12) * PI) * 1.3, up * v * 1.3 - v * v * 1.7 - Math.abs(w) * .7, v * L * .95); } geo.computeVertexNormals(); add(p, geo, gm[i % 3], tx, h, 0, 0, a, 0); }
  if (dates) for (let i = 0; i < 4; i++) { const a = i * 1.57 + .4; for (let k = 0; k < 7; k++) add(p, sph(.06, 7, 5), M(k % 2 ? '#c4572b' : '#e08a35'), tx + Math.sin(a) * .32 + rnd(-.09, .09), h - .3 - k * .06, Math.cos(a) * .32 + rnd(-.09, .09)); }
}
function rock(g, x, y, z, s, col = '#6f8a8c') { const q = new T.DodecahedronGeometry(1, 1), p = q.attributes.position, sd = rnd(9); for (let i = 0; i < p.count; i++) { const v = new T.Vector3().fromBufferAttribute(p, i), k = 1 + .16 * Math.sin(v.x * 3 + sd) * Math.cos(v.z * 3 + v.y * 2 + sd); p.setXYZ(i, v.x * k, v.y * k, v.z * k); } q.computeVertexNormals(); return add(g, q, M(col, { flatShading: true, roughness: .9 }), x, y, z, 0, sd, 0, s); }
function bush(g, x, z, s = 1, c = '#3f9a62') { for (let i = 0; i < 9; i++) { const a = i * .7, q = new T.ConeGeometry(.1, .8, 4); q.translate(0, .4, 0); add(g, q, M(i % 2 ? c : '#2c7a53'), x, 0, z, .5 + (i % 3) * .15, a, 0, s); } }
function najdi(g, x, z, w = 3, h = 2.6, ry = 0, col = '#c98f5c') {
  const b = new T.Group(); b.position.set(x, 0, z); b.rotation.y = ry; g.add(b); const m = M(col, { roughness: .95 }), dk = M('#4b2b20'), wh = M('#f6e7cf');
  add(b, rbox(w, h, 2, .1), m, 0, h / 2); for (let i = 0; i < Math.round(w / .42); i++) { const X = -w / 2 + .21 + i * w / Math.round(w / .42), q = new T.ConeGeometry(.22, .42, 4); add(b, q, wh, X, h + .18, .9, 0, PI / 4); }
  for (let i = 0; i < Math.round(w / .32); i++) { const q = new T.ConeGeometry(.09, .16, 3); add(b, q, dk, -w / 2 + .2 + i * .32, h * .8, 1.0, 0, 0, 0, [1, 1, .4]); }
  add(b, rbox(.72, 1.25, .1, .04), M('#6b3d22'), -w * .18, .62, 1.02); for (const [a, c] of [['#1f8a90', .35], ['#e08a35', .65], ['#a3202c', .95]]) add(b, rbox(.56, .16, .04, .03), M(a), -w * .18, c, 1.08);
  const L = M('#ffcf7a', { emissive: '#ff9b30', emissiveIntensity: 1.1 }); for (const X of [w * .22, w * .38]) add(b, rbox(.26, .42, .06, .04), L, X, h * .5, 1.01);
}
function asirTower(g, x, z, h = 5, ry = 0) {
  const b = new T.Group(); b.position.set(x, 0, z); b.rotation.y = ry; g.add(b); const n = 6;
  for (let i = 0; i < n; i++) { const w = 2.1 - i * .13; add(b, rbox(w, h / n - .07, w, .06), M(i % 2 ? '#7b6a62' : '#8d7a6e', { roughness: 1 }), 0, (i + .5) * h / n); add(b, rbox(w + .12, .08, w + .12, .03), M('#f4ead8'), 0, (i + 1) * h / n - .02); if (i > 0) for (const s of [-1, 1]) { add(b, rbox(.36, .42, .06, .03), M(['#1f8a90', '#e2b13c', '#a3202c'][i % 3]), s * .42, (i + .5) * h / n, w / 2 + .01); add(b, rbox(.22, .28, .06, .02), M('#ffcf7a', { emissive: '#ff9b30', emissiveIntensity: 1 }), s * .42, (i + .5) * h / n, w / 2 + .03); } }
  add(b, rbox(.6, .7, .08, .03), M('#5a3420'), 0, .36, 1.06);
}
function jeddah(g, x, z, h = 5, ry = 0, col = '#f1dcc0') {
  const b = new T.Group(); b.position.set(x, 0, z); b.rotation.y = ry; g.add(b); add(b, rbox(2.6, h, 2, .06), M(col), 0, h / 2); add(b, rbox(2.8, .16, 2.2, .04), M('#d9b88f'), 0, h);
  const W = M(pick(['#8a5230', '#2d8c88', '#5e7f4b'])), W2 = M('#5a3420'), L = M('#ffd58a', { emissive: '#ffa63d', emissiveIntensity: .9 });
  for (let f = 1; f * 1.45 < h - .4; f++) for (const s of [-1, 1]) { const Y = f * 1.45 + .15; add(b, rbox(.86, 1.1, .5, .05), W, s * .62, Y, 1.05); add(b, rbox(1, .1, .62, .03), W2, s * .62, Y + .6, 1.08); add(b, rbox(.98, .1, .6, .03), W2, s * .62, Y - .58, 1.08); for (const q of [-.2, .2]) add(b, rbox(.26, .55, .05, .02), L, s * .62 + q, Y + .1, 1.31); for (const q of [-.4, 0, .4]) add(b, cyl(.025, .025, 1.05, 6), W2, s * .62 + q, Y, 1.33); }
  add(b, rbox(.8, 1.2, .1, .1), W2, 0, .6, 1.0);
}
function tent(g, x, z, ry = 0, s = 1) { const b = new T.Group(); b.position.set(x, 0, z); b.rotation.y = ry; b.scale.setScalar(s); g.add(b); const m = M('#241d22', { side: 2, roughness: 1 }); for (const k of [-1, 1]) add(b, new T.PlaneGeometry(4.4, 1.9), m, 0, 1.35, k * .8, k * -(PI / 2 - .5), 0, 0); add(b, new T.PlaneGeometry(4.2, 1.7), tex2mat('tent', saduTex('t', undefined, [5, 1])), 0, .85, -1.4); for (const X of [-2, 0, 2]) add(b, cyl(.05, .05, 1.9, 7), M('#8a5f3c'), X, .95, 0); add(b, rbox(3.6, .05, 1.8, .02), tex2mat('tr', saduTex('r', undefined, [1, .6])), 0, .04, 0); for (const X of [-1.1, 0, 1.1]) add(b, rbox(.9, .3, .3, .1), M('#a3202c'), X, .2, -.9); }
function jar(g, x, z, s = 1, c = '#b9623a') { const b = new T.Group(); b.position.set(x, 0, z); b.scale.setScalar(s); g.add(b); add(b, lathe([[0, 0], [.22, .01], [.36, .3], [.34, .55], [.17, .78], [.2, .9], [.24, .92]]), M(c, { side: 2 })); add(b, tor(.355, .025, 6, 24), M('#f4e6cc'), 0, .4, 0, PI / 2); return b; }
function camel(g, x, z, ry = 0, s = 1) {
  const b = new T.Group(); b.position.set(x, 0, z); b.rotation.y = ry; b.scale.setScalar(s); g.add(b); const m = M('#d09a5c', { roughness: .95 }), d = M('#9a6838');
  add(b, sph(.6), m, 0, 1.35, 0, 0, 0, 0, [.85, .85, 1.35]); add(b, sph(.36), m, 0, 1.85, -.05, 0, 0, 0, [.9, 1.05, 1]); for (const X of [-1, 1]) for (const Z of [-.5, .5]) { add(b, cap(.09, .8), m, X * .27, .55, Z); add(b, sph(.13), d, X * .27, .08, Z + .04, 0, 0, 0, [1, .6, 1.2]); }
  add(b, cap(.15, .75), m, 0, 1.75, .98, .65); add(b, sph(.24), m, 0, 2.25, 1.35, .2, 0, 0, [.85, .85, 1.3]); add(b, sph(.15), M('#f3d3a4'), 0, 2.18, 1.6); for (const X of [-1, 1]) { add(b, sph(.05), M('#130b0a', { roughness: .1 }), X * .18, 2.36, 1.42); add(b, sph(.07), m, X * .19, 2.48, 1.2, 0, 0, -X * .5, [.6, 1.4, .5]); }
  add(b, new T.SphereGeometry(.64, 24, 12, 0, PI * 2, 0, 1.25), tex2mat('cs', saduTex('c', undefined, [4, 1])), 0, 1.4, 0, 0, 0, 0, [.9, .9, 1]); return b;
}
function pedestal(g, x = 0, z = 0, r = 1.15) { const m = M('#3a5662', { flatShading: true, roughness: .9 }), t = M('#64828a', { flatShading: true, roughness: .9 }); add(g, cyl(r * .97, r * 1.12, .42, 9), m, x, -.24, z); add(g, cyl(r * .9, r * .97, .06, 9), t, x, -.02, z); }

/* ---------- العوالم ---------- */
const ENV = {
  oasis: { sky: ['#071c36', '#114a60', '#4fa39f'], fog: '#17515f', near: 8, far: 27, gr: '#1f5f55', hemi: ['#8fdcea', '#123a48', .6], key: ['#ffe9c8', 1.75], rim: ['#6fe0ff', 1.1], moon: 1 },
  najd: { sky: ['#2b3f86', '#b8615c', '#f3a869'], fog: '#cf7f58', near: 16, far: 46, gr: '#a5673a', hemi: ['#ffe3c4', '#8a5230', .8], key: ['#ffd9a8', 1.6], rim: ['#ff9d5c', 1] },
  hasa: { sky: ['#0f4a66', '#2f958f', '#a8dcae'], fog: '#3f978c', near: 12, far: 36, gr: '#8f7a45', hemi: ['#e5fff0', '#3a7a52', .85], key: ['#fff0cf', 1.5], rim: ['#8fffd8', .9] },
  asir: { sky: ['#27396f', '#7a7fc0', '#f0c9c4'], fog: '#9b98c4', near: 11, far: 34, gr: '#437c4c', hemi: ['#e6e0ff', '#3a5c4a', .85], key: ['#ffeed4', 1.6], rim: ['#c3a4ff', 1.1] },
  ula: { sky: ['#060d2a', '#142a5a', '#3d4f8f'], fog: '#13244e', near: 12, far: 40, gr: '#b0744a', hemi: ['#3c58a8', '#1a1420', .2], key: ['#8fb0ff', .1], rim: ['#6f8cff', .16], moon: 1 },
  jeddah: { sky: ['#173f7c', '#3c86b4', '#f0b98c'], fog: '#5c93ad', near: 13, far: 38, gr: '#94704e', hemi: ['#dff4ff', '#8a6a4a', .85], key: ['#ffedcf', 1.55], rim: ['#7fe3ff', 1] },
  rub: { sky: ['#2a1c55', '#a8477a', '#f58f55'], fog: '#b45c5c', near: 12, far: 44, gr: '#a9572f', hemi: ['#ffd9c9', '#6d3050', .75], key: ['#ffd3a0', 1.6], rim: ['#ff7fae', 1.2] }
};
function skyTex(k, e) {
  return tex('sky' + k, 1024, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h * .54); g.addColorStop(0, e.sky[0]); g.addColorStop(.62, e.sky[1]); g.addColorStop(1, e.sky[2]); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = e.fog; c.globalAlpha = .6; c.fillRect(0, h * .52, w, h); c.globalAlpha = 1;
    if (e.moon) { for (let i = 0; i < 420; i++) { c.fillStyle = `rgba(255,255,255,${rnd(.2, .95)})`; c.beginPath(); c.arc(rnd(w), rnd(h * .42), rnd(.4, 1.3), 0, 7); c.fill(); } }
    for (let i = 0; i < 16; i++) { const x = rnd(w), y = rnd(h * .28, h * .47), W = rnd(50, 130); c.fillStyle = e.sky[2]; c.globalAlpha = e.moon ? .08 : .12; for (let k = 0; k < 5; k++) { c.beginPath(); c.ellipse(x + (k - 2) * W * .28, y - rnd(6), W * .3, 7 + rnd(6), 0, 0, 7); c.fill(); } } c.globalAlpha = 1;
    const mx = w * .75 + 36, my = h * .36; const q = c.createRadialGradient(mx, my, 8, mx, my, 90); q.addColorStop(0, e.moon ? 'rgba(255,255,235,.75)' : 'rgba(255,240,190,.95)'); q.addColorStop(1, 'rgba(255,240,200,0)'); c.fillStyle = q; c.fillRect(mx - 90, my - 90, 180, 180); c.fillStyle = '#fffbe6'; c.beginPath(); c.arc(mx, my, 15, 0, 7); c.fill();
  });
}
function ground(g, col, f = () => 0) { const q = new T.PlaneGeometry(90, 90, 60, 60); q.rotateX(-PI / 2); const p = q.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, f(p.getX(i), p.getZ(i))); q.computeVertexNormals(); const m = add(g, q, M(col, { roughness: 1 })); m.castShadow = false; return m; }
const far = (x, z, a = 7, b = 14) => T.MathUtils.smoothstep(Math.hypot(x, z), a, b);
function buildEnv(k, lit) {
  const g = new T.Group(), e = ENV[k], s = new T.Group();
  if (k == 'oasis') {
    ground(g, e.gr, (x, z) => { const r = Math.hypot(x, z + .5); return -.55 + T.MathUtils.smoothstep(r, 3.4, 6) * (.55 + Math.sin(x * .7) * Math.cos(z * .6) * .25); });
    const wat = add(g, new T.CircleGeometry(6.6, 48), M('#166873', { metalness: .3, roughness: .2, transparent: true, opacity: .9 }), 0, -.3, -.5, -PI / 2); wat.castShadow = false;
    pedestal(s); for (const [x, z, h] of [[-4.6, -4.5, 4.6], [4.9, -4.2, 5], [-6.6, -7, 5.6], [6.8, -8, 6], [-3, -9, 5.2], [2.8, -10, 6.2], [-9, -4, 5], [9, -5, 5], [-5.4, 1, 3.8], [5.6, 1.4, 3.6]]) palm(s, x, z, h);
    najdi(s, -5.4, -12, 5, 3); najdi(s, 5.8, -13, 6, 3.4); najdi(s, 0, -15, 5, 2.4); for (let i = 0; i < 22; i++) { const a = rnd(PI * .95, PI * 2.05), r = rnd(4, 5.6); bush(s, Math.cos(a) * r, Math.sin(a) * r - .5, rnd(.9, 1.7)); }
    for (let i = 0; i < 9; i++) { const a = PI + i * .39; rock(s, Math.cos(a) * 3.9, -.25, Math.sin(a) * 3.9 - .6, rnd(.25, .6), pick(['#6f8a8c', '#56737a'])); } lantern(s, -1.7, -.2, -1.8, 1.5); lantern(s, 1.9, -.2, -1.6, 1.3);
    for (const [x, z] of [[-2, 1.1], [2.1, 1.3], [2.7, .1]]) { add(s, new T.CircleGeometry(.42, 20, .3, 5.7), M('#5fbf6b'), x, -.27, z, -PI / 2); add(s, sph(.09, 8, 6), M('#ffb3c7'), x + .1, -.22, z); }
  }
  if (k == 'najd') { ground(g, e.gr, (x, z) => far(x, 0, 14, 24) * 2); if (lit) { for (const [x, z, w, h, r] of [[-4, -6, 4, 3, .3], [0, -8.5, 4.4, 4, 0], [4.2, -6, 4, 2.8, -.35], [-8, -4, 4, 3.6, .7], [8, -4, 4, 3.4, -.7]]) najdi(s, x, z, w, h, r, pick(['#c98f5c', '#bd8150'])); for (const [x, z] of [[-2, -5.6], [2.4, -6], [-6, -8], [6.4, -9]]) palm(s, x, z, rnd(4.5, 6)); jar(s, -1.9, -2.6, 1); jar(s, 2, -2.8, 1.2); } }
  if (k == 'hasa') { ground(g, e.gr, (x, z) => far(x, z, 9, 16) * (.5 + Math.sin(x * .5) * .4)); for (const [x, z] of [[-6, -6], [-3.5, -9], [0, -11], [3.4, -9], [6.2, -6], [-8, -2], [8.3, -2], [-9, -9], [9.3, -10], [5.6, -13], [-5.5, -14], [-6, 3], [6.4, 3.4]]) palm(s, x, z, rnd(4, 6)); for (let i = 0; i < 26; i++) { const a = rnd(PI, PI * 2); bush(s, Math.cos(a) * rnd(6, 9), Math.sin(a) * rnd(5.5, 9), rnd(.8, 1.7), '#4bb06a'); } dallah(s, -4.3, 0, -3.4, 1.5); add(s, rbox(2.6, .06, 1.7, .03), tex2mat('tr', saduTex('r', undefined, [1, .6])), -4.7, .03, -3.2, 0, .4); jar(s, 4.4, -3.6, 1.2); jar(s, 5.2, -3, .9, '#8a4a30'); }
  if (k == 'asir') { ground(g, e.gr, (x, z) => far(x, z, 6, 20) * (2.4 + Math.sin(x * .4 + z * .2) * 1.4)); for (const [x, z, h, r] of [[-4.2, -6, 6, .3], [4.4, -6.5, 5, -.3], [-1, -10, 7.6, .1], [7.4, -10, 7, -.4], [-7.6, -10, 5.4, .4], [2.6, -13, 8.6, -.1]]) { const b = new T.Group(); b.position.y = far(x, z, 6, 20) * 1.4; s.add(b); asirTower(b, x, z, h, r); } for (let i = 0; i < 18; i++) { const a = rnd(PI, PI * 2), r = rnd(3.6, 6.5); bush(s, Math.cos(a) * r, Math.sin(a) * r, rnd(.6, 1.3)); for (let q = 0; q < 3; q++) add(s, sph(.07, 7, 5), M(pick(['#ffc23d', '#ff5a4e', '#fff'])), Math.cos(a) * r + rnd(-.3, .3), .5, Math.sin(a) * r + rnd(-.3, .3)); } for (let i = 0; i < 6; i++) rock(s, pick([-1, 1]) * rnd(3, 5), .1, rnd(-4, 1), rnd(.3, .7), '#8b8791'); }
  if (k == 'ula') { ground(g, e.gr, (x, z) => far(x, z, 9, 18) * .8); const c = '#c07a4c'; for (const [x, z, a] of [[-8, -11, 3.6], [8.5, -12, 4.2], [-12, -4, 3], [12, -5, 3.4], [2.5, -17, 5]]) { rock(s, x, a * .55, z, [a, a * 1.25, a], c); rock(s, x + a * .7, a * .3, z + 1, a * .5, c); } const el = new T.Group(); el.position.set(-2.4, 0, -11); s.add(el); rock(el, 0, 3, 0, [1.9, 1.6, 1.4], c); rock(el, -1.2, 1.2, 0, [.8, 1.7, .9], c); rock(el, 1.7, 3.3, 0, [1, .9, .9], c); rock(el, 2.3, 1.5, 0, [.45, 1.8, .5], c); }
  if (k == 'jeddah') { ground(g, e.gr); for (const [x, z, h, r] of [[-3.4, -7.5, 5.2, .15], [0, -8.4, 6.6, 0], [3.4, -7.5, 5.6, -.15], [-6.8, -5.6, 6.4, .5], [6.8, -5.6, 5, -.5], [-9, -2, 5.4, 1], [9, -2, 6, -1]]) jeddah(s, x, z, h, r, pick(['#f1dcc0', '#e9cba6', '#f6e8d4', '#dfeae4'])); for (const x of [-4.6, 4.6]) { palm(s, x, -4.4, 3.4, .8); jar(s, x * .85, -4.2, 1); } for (let i = -4; i < 5; i++) { lantern(s, i * 1.2, 4.2 + Math.abs(i) * .18, -5.6, 1.1); } add(s, cyl(2.9, 2.9, .05, 48), tex2mat('jr', tex('jr', 512, 512, (c, w) => { c.fillStyle = '#a3202c'; c.fillRect(0, 0, w, w); c.translate(w / 2, w / 2); for (let r = 8; r > 0; r--) { c.fillStyle = ['#a3202c', '#f4e6cc', '#1f6a7d', '#e8932f'][r % 4]; for (let i = 0; i < 24; i++) { c.save(); c.rotate(i * PI / 12); c.beginPath(); c.moveTo(0, -r * 31); c.lineTo(r * 4.4, -r * 24); c.lineTo(-r * 4.4, -r * 24); c.fill(); c.restore(); } c.beginPath(); c.arc(0, 0, r * 24, 0, 7); c.fill(); } })), 0, .02, 0).castShadow = false; }
  if (k == 'rub') { ground(g, e.gr, (x, z) => far(0, z, 5, 13) * (1.6 + Math.sin(x * .28 + z * .12) * 1.8) + Math.max(0, z) * -.02); tent(s, -4.8, -6.5, .4, 1.2); camel(s, 5, -5.8, -1, 1.05); camel(s, 7.4, -7.4, -.7, 1); palm(s, 8.6, -5, 4.4); for (const x of [-6.8, -2.6]) lantern(s, x, 0, -4.8, 2); }
  g.add(bake(s)); return g;
}
