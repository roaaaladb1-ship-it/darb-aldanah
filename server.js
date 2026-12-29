// خادم بدون أي مكتبات: صفحات اللعبة + غرف الأونلاين عبر SSE.
const zlib=require('zlib'),gz=new Map(),http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const {Room}=require('./game'),bank=require('./bank.json');
const PUB=path.join(__dirname,'public'),rooms=new Map(),subs=new Map(),hits=new Map();
const MIME={'.html':'text/html; charset=utf-8','.webp':'image/webp','.js':'text/javascript; charset=utf-8'};
const eq=(a,b)=>{a=Buffer.from(String(a));b=Buffer.from(String(b));return a.length===b.length&&crypto.timingSafeEqual(a,b)};
const json=(r,c,o)=>{r.writeHead(c,{'content-type':'application/json; charset=utf-8','cache-control':'no-store'});r.end(JSON.stringify(o))};
const limit=(ip,max)=>{const m=Math.floor(Date.now()/60000),k=ip+m,n=(hits.get(k)||0)+1;hits.set(k,n);return n>max};
function mk(v,cap){if(rooms.size>=400)throw Error('الخادم مشغول، جرّب بعد شوي');let code;do code=String(crypto.randomInt(10000,100000));while(rooms.has(code));
 const set=new Set();subs.set(code,set);const r=new Room(code,v,bank,ev=>{for(const s of set){try{s.res.write('data: '+JSON.stringify(ev||{s:r.view(s.id)})+'\n\n')}catch{}}},cap);rooms.set(code,r);return r}
const find=c=>{const r=rooms.get(String(c));if(!r)throw Error('ما لقينا هالغرفة، تأكد من الرقم');return r};
const auth=b=>{const r=find(b.code),p=r.p(b.id);if(!p||!eq(p.tok,b.tok))throw Error('طلعت من الغرفة، ادخل من جديد');return[r,p]};
const body=q=>new Promise((ok,no)=>{let s='';q.on('data',d=>{s+=d;if(s.length>60000){no(Error('كبير'));q.destroy()}});q.on('end',()=>{try{ok(JSON.parse(s||'{}'))}catch{no(Error('طلب غير صحيح'))}});q.on('error',no)});
const srv=http.createServer(async(q,r)=>{
 const u=new URL(q.url,'http://x'),ip=String(q.headers['x-forwarded-for']||q.socket.remoteAddress).split(',')[0].trim();
 try{
  if(u.pathname==='/health')return json(r,200,{ok:1});
  if(u.pathname==='/api/stream'){const[rm,p]=auth(Object.fromEntries(u.searchParams));r.writeHead(200,{'content-type':'text/event-stream','cache-control':'no-cache, no-transform','x-accel-buffering':'no',connection:'keep-alive'});const s={id:p.id,res:r},set=subs.get(rm.code);set.add(s);rm.conn(p.id,true);q.on('close',()=>{set.delete(s);if(![...set].some(x=>x.id===p.id))rm.conn(p.id,false)});return}
  if(q.method==='POST'&&u.pathname.startsWith('/api/')){const b=await body(q);
   if(u.pathname==='/api/create'){if(limit(ip+'c',12))throw Error('هدّي شوي وجرّب بعد دقيقة');const rm=mk(b.v==='bold'?'bold':'family',b.cap);let p;try{p=rm.join(b.name,b.a,b.c)}catch(e){rooms.delete(rm.code);subs.delete(rm.code);throw e}return json(r,200,{code:rm.code,v:rm.v,id:p.id,tok:p.tok})}
   if(u.pathname==='/api/join'){if(limit(ip+'j',40))throw Error('هدّي شوي وجرّب بعد دقيقة');const rm=find(b.code),p=rm.join(b.name,b.a,b.c);return json(r,200,{code:rm.code,v:rm.v,id:p.id,tok:p.tok})}
   if(u.pathname==='/api/act'){const[rm,p]=auth(b);rm.act(p.id,b);return json(r,200,{ok:1})}}
  if(q.method!=='GET'&&q.method!=='HEAD')return json(r,405,{err:'لا'});
  const map={'/':'game.html','/family':'game.html','/bold':'game.html'},f=map[u.pathname.replace(/(.)\/$/,'$1')]||u.pathname.slice(1);
  if(!/^game\.html$|^(three|dolls)\.js$|^(family|bold)\.webp$|^fleece_\w+\.webp$/.test(f))throw Object.assign(Error('غير موجود'),{c:404});
  const d=await fs.promises.readFile(path.join(PUB,f)).catch(()=>{throw Object.assign(Error('غير موجود'),{c:404})});
  const zip=/\.(js|html)$/.test(f)&&/gzip/.test(q.headers['accept-encoding']||'');if(zip&&!gz.has(f))gz.set(f,new Promise((ok,no)=>zlib.gzip(d,(e,z)=>e?no(e):ok(z))));const out=zip?await gz.get(f):d;
  r.writeHead(200,{...(zip?{'content-encoding':'gzip'}:{}),vary:'accept-encoding','content-type':MIME[path.extname(f)],'cache-control':/webp|three|dolls/.test(f)?'public, max-age=604800':'no-cache','x-content-type-options':'nosniff','referrer-policy':'no-referrer'});r.end(q.method==='HEAD'?undefined:out)
 }catch(e){if(!r.headersSent)json(r,e.c||400,{err:e.message});else r.end()}});
setInterval(()=>{for(const s of subs.values())for(const x of s)x.res.write(': \n\n')},20000).unref();
setInterval(()=>{const now=Date.now(),m=Math.floor(now/60000);for(const[c,r]of rooms){const idle=now-r.seen;if(idle>3*36e5||(!r.on().length&&idle>30*6e4)){r.kill();rooms.delete(c);subs.delete(c)}}for(const k of hits.keys())if(!k.endsWith(m))hits.delete(k)},60000).unref();
srv.listen(process.env.PORT||3000,'0.0.0.0',()=>console.log('kursi on',srv.address().port));
