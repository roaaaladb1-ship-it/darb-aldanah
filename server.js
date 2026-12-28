// سيرفر درب الدانة: يقدّم ملفات اللعبة ويربط الأجهزة داخل الغرف.
// ما يحفظ شي على القرص: الغرفة تختفي لما يطلع آخر لاعب.
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { WebSocketServer, WebSocket } = require('ws');
const PORT = process.env.PORT || 3000;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json; charset=utf-8' };
// فقط هذي الملفات تنفتح للزوار
const PUBLIC = ['index.html', 'art.js', 'games.js', 'net.js', 'online.js', 'main.js', 'three.min.js', 'fonts.css', 'sw.js', 'status.html', 'app.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', ...fs.readdirSync(__dirname).filter(f => /^font-[a-z]+-\d+\.woff2$/.test(f))];
const files = new Map(PUBLIC.map(f => { const body = fs.readFileSync(path.join(__dirname, f)); return ['/' + f, { body, type: TYPES[path.extname(f)], tag: '"' + crypto.createHash('sha1').update(body).digest('hex').slice(0, 16) + '"' }]; }));
files.set('/', files.get('/index.html'));

const server = http.createServer((req, res) => {
  const url = (req.url || '/').split('?')[0];
  if (url === '/health') { res.writeHead(200, { 'Content-Type': 'text/plain' }); return res.end('ok'); }
  const f = files.get(url);
  if (!f || (req.method !== 'GET' && req.method !== 'HEAD')) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('غير موجود'); }
  const h = { 'Content-Type': f.type, 'Cache-Control': 'no-cache', ETag: f.tag, 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' };
  if (req.headers['if-none-match'] === f.tag) { res.writeHead(304, h); return res.end(); }
  res.writeHead(200, { ...h, 'Content-Length': f.body.length }); res.end(req.method === 'HEAD' ? undefined : f.body);
});

const MAX_ROOMS = 500, MAX_PEERS = 10, MAX_BYTES = 6000, RATE = 40; // رسالة بالثانية لكل جهاز
const rooms = new Map(); // اسم الغرفة -> Map(رقم الجهاز -> {ws, presence})
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: MAX_BYTES, verifyClient: ({ origin, req }) => { try { return !origin || new URL(origin).host === req.headers.host; } catch { return false; } } });
const send = (ws, o) => { if (ws.readyState === 1 && ws.bufferedAmount < 1e6) ws.send(JSON.stringify(o)); };
const cast = (room, o, not) => { for (const [id, p] of room) if (id !== not) send(p.ws, o); };
function leave(ws) {
  const room = rooms.get(ws.room); if (!room) return; const me = room.get(ws.peer);
  if (me && me.ws === ws) { room.delete(ws.peer); cast(room, { t: 'bye', peer: ws.peer }); }
  if (!room.size) rooms.delete(ws.room); ws.room = null;
}
wss.on('connection', ws => {
  ws.peer = crypto.randomBytes(8).toString('hex'); ws.room = null; ws.alive = true; ws.budget = RATE * 2; ws.at = Date.now();
  ws.on('pong', () => { ws.alive = true; }); ws.on('error', () => { }); ws.on('close', () => leave(ws));
  ws.on('message', (raw, bin) => {
    const now = Date.now(); ws.budget = Math.min(RATE * 2, ws.budget + (now - ws.at) / 1000 * RATE); ws.at = now; if (ws.budget < 1) return; ws.budget--;
    let m; try { m = JSON.parse(raw); } catch { return; } if (bin || !m || typeof m !== 'object') return;
    if (m.t === 'join' && typeof m.room === 'string' && /^dana-\d{4}$/.test(m.room)) {
      leave(ws); let room = rooms.get(m.room);
      if (!room) { if (rooms.size >= MAX_ROOMS) return send(ws, { t: 'full' }); rooms.set(m.room, room = new Map()); }
      if (room.size >= MAX_PEERS) return send(ws, { t: 'full' });
      ws.room = m.room; room.set(ws.peer, { ws, presence: {} });
      send(ws, { t: 'joined', room: m.room, you: ws.peer, peers: [...room].filter(([id]) => id !== ws.peer).map(([id, p]) => ({ peer: id, presence: p.presence })) });
      cast(room, { t: 'p', peer: ws.peer, presence: {} }, ws.peer);
    } else if (m.t === 'p' && m.presence && typeof m.presence === 'object' && !Array.isArray(m.presence)) {
      const room = rooms.get(ws.room); if (!room) return; room.get(ws.peer).presence = m.presence; cast(room, { t: 'p', peer: ws.peer, presence: m.presence }, ws.peer);
    } else if (m.t === 'leave') leave(ws);
  });
});
// نفصل الأجهزة اللي انقطعت بدون ما تقول
setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } }, 10000).unref();
server.listen(PORT, () => console.log('درب الدانة شغالة على المنفذ ' + PORT));
// فحص ذاتي بعد التشغيل: جهازين يتراسلون عبر الرابط العام، والنتيجة في السجل
function selfCheck(base, left = 4) {
  const url = base.replace(/^http/, 'ws') + '/ws', opt = { origin: base, handshakeTimeout: 15000 }, room = 'dana-0' + crypto.randomInt(100, 999), a = new WebSocket(url, opt), b = new WebSocket(url, opt), ready = new Promise(r => b.on('open', r)); let over = false;
  const end = (ok, why) => { if (over) return; over = true; clearTimeout(t); a.terminate(); b.terminate(); console.log(ok ? 'فحص الغرف: شغّالة عبر ' + url : 'فحص الغرف: ما نجح (' + why + ')'); if (!ok && left > 1) setTimeout(selfCheck, 20000, base, left - 1).unref(); }, t = setTimeout(end, 20000, false, 'timeout');
  for (const w of [a, b]) w.on('error', e => end(false, e.message));
  a.on('open', () => a.send(JSON.stringify({ t: 'join', room }))); a.on('message', async d => { const m = JSON.parse(d); if (m.t === 'joined') { await ready; b.send(JSON.stringify({ t: 'join', room })); } if (m.t === 'p' && m.presence.hi) end(true); });
  b.on('message', d => { if (JSON.parse(d).t === 'joined') b.send(JSON.stringify({ t: 'p', presence: { hi: 1 } })); });
}
if (process.env.RENDER_EXTERNAL_URL) setTimeout(selfCheck, 20000, process.env.RENDER_EXTERNAL_URL).unref();
process.on('SIGTERM', () => { for (const ws of wss.clients) ws.close(1001); server.close(() => process.exit(0)); setTimeout(() => process.exit(0), 2000).unref(); });
