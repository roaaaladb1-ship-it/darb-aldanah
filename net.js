// توصيل الغرف بسيرفر اللعبة. يرجع يتصل لوحده إذا انقطع النت.
window.DANA_SITE = 1;
{
  const openRoom = name => new Promise((ok, no) => {
    let ws, me = 'me', mine = {}, live = false, dead = false, first = true, tries = 0, beat, retry; const peers = new Map(), subs = new Set(), url = (location.protocol == 'https:' ? 'wss://' : 'ws://') + location.host + '/ws';
    const say = o => { if (ws && ws.readyState == 1) ws.send(JSON.stringify(o)); }, state = v => { if (live != v) { live = v; subs.forEach(f => f(v)); } };
    const fail = setTimeout(() => { if (first) { api.leave(); no(new Error('timeout')); } }, 12000);
    const api = {
      name, connected: () => live,
      peers: () => [{ peer: me, presence: mine, sameTab: true, isMe: true, kind: 'viewer' }, ...[...peers].map(([peer, presence]) => ({ peer, presence, sameTab: false, isMe: false, kind: 'viewer' }))],
      presence: async patch => { const n = { ...mine }; for (const k in patch) patch[k] === null ? delete n[k] : n[k] = patch[k]; const a = JSON.stringify(n), b = JSON.stringify(mine); mine = JSON.parse(a); if (live && a != b) say({ t: 'p', presence: mine }); },
      onConnection: f => { subs.add(f); setTimeout(() => subs.has(f) && f(live), 0); return () => subs.delete(f); },
      leave: async () => { dead = true; clearTimeout(fail); clearTimeout(retry); clearInterval(beat); say({ t: 'leave' }); if (ws) ws.close(); state(false); }
    };
    const go = () => {
      if (dead) return; clearTimeout(retry); const s = ws = new WebSocket(url);
      s.onopen = () => { if (s == ws) say({ t: 'join', room: name }); };
      s.onmessage = e => {
        if (s != ws) return; let m; try { m = JSON.parse(e.data); } catch { return; }
        if (m.t == 'joined') { me = m.you; peers.clear(); m.peers.forEach(p => peers.set(p.peer, p.presence || {})); tries = 0; if (Object.keys(mine).length) say({ t: 'p', presence: mine }); state(true); if (first) { first = false; clearTimeout(fail); ok(api); } }
        else if (m.t == 'p') peers.set(m.peer, m.presence || {}); else if (m.t == 'bye') peers.delete(m.peer);
        else if (m.t == 'full' && first) { api.leave(); no(new Error('full')); }
      };
      s.onclose = () => { if (s != ws || dead) return; state(false); clearTimeout(retry); retry = setTimeout(go, Math.min(5000, 500 * 2 ** tries++)); };
    };
    beat = setInterval(() => say({ t: 'k' }), 20000); // يبقي السيرفر صاحي ما دام أحد يلعب
    addEventListener('online', go0); document.addEventListener('visibilitychange', go0); function go0() { if (!dead && !document.hidden && ws.readyState > 1) go(); }
    go();
  });
  window.claude = { use: async n => n == 'room' ? { join: openRoom } : null };
  if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => { });
}
