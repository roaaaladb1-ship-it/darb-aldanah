// منطق غرف «كرسي الاعتراف». الخادم وحده يقرر النتائج، والمتصفح يعرضها فقط.
const crypto=require('crypto');
const rnd=n=>crypto.randomInt(n),one=a=>a[rnd(a.length)];
const shuf=a=>{a=[...a];for(let i=a.length;i>1;){const j=rnd(i--);[a[i],a[j]]=[a[j],a[i]]}return a};
const clean=(s,n)=>String(s??'').replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g,' ').replace(/\s+/g,' ').trim().slice(0,n);
const int=(v,a,b,d)=>{v=Number(v);return Number.isInteger(v)&&v>=a&&v<=b?v:d};
const EVS=['dbl','flash','blind','thief','duel'];
// أسئلة تفترض وجود مجموعة، ما تطلع لاثنين
const GR=/الموجودين|الجلسة|الشلة|الكل|اثنين|كل واحد|الجمهور|يمينك|يسارك|القروب|الباقين|الأصدقاء|كلكم|الاستراحة|قدامك|الغرفة|يختارونه|توافق|مين من|لو عائلتنا/;
const FREE=['ab','fast','fill','know'];
const fit=(q,k,n)=>k==='act'?false:k==='two'?n===2:k==='who'?n>2:FREE.includes(k)||(n<3?!GR.test(q):n<8||!/كل واحد/.test(q));
const TEAM=()=>'الأغلبية';
class Room{
 constructor(code,v,bank,emit,cap){Object.assign(this,{code,v,bank,emit,cap:int(cap,2,20,20),box:[],log:[],players:[],host:null,ph:'lobby',set:{rounds:2,secs:90,lvl:2,evs:1},order:[],turn:0,used:new Set(),n:0,seen:Date.now()});this.clear()}
 clear(){Object.assign(this,{who:null,cat:'',q:'',ans:'',said:false,votes:{},w:null,j:'',jh:'',proof:'',ev:'',msg:'',why:'',gain:0,poll:null,jsw:false,flipped:false,dl:0,max:0,texts:{},opp:null,taps:{},pickd:null})}
 p(id){return this.players.find(p=>p.id===id)}
 on(){return this.players.filter(p=>p.on)}
 join(name,a,c){name=clean(name,14);if(!name)throw Error('اكتب اسمك');if(this.players.length>=this.cap)throw Error('الغرفة مليانة، عددها '+this.cap);if(this.players.some(p=>p.name===name))throw Error('هالاسم موجود في الغرفة');
  const p={id:crypto.randomBytes(5).toString('hex'),tok:crypto.randomBytes(16).toString('hex'),name,a:int(a,0,11,0),c:int(c,0,5,0),on:false,pts:0,hon:0,lie:0,skip:0,done:0,ref:0,swap:0,flip:0,shield:0};
  this.players.push(p);this.host??=p.id;
  if(!['lobby','over'].includes(this.ph)){const k=Math.floor((this.order.length-this.turn-1)/Math.max(1,this.players.length-1));for(let i=0;i<k;i++)this.order.push(p.id)}
  this.push();return p}
 conn(id,on){const p=this.p(id);if(!p)return;p.on=on;this.seen=Date.now();
  if(!on)setTimeout(()=>{if(!p.on&&this.p(id)){if(this.host===id){const h=this.on()[0];if(h)this.host=h.id}this.check();this.push()}},8000).unref?.();
  this.push()}
 drop(id){this.players=this.players.filter(p=>p.id!==id);const cut=this.order.slice(0,this.turn).filter(x=>x!==id);const rest=this.order.slice(this.turn).filter(x=>x!==id);const was=this.who===id;this.order=[...cut,...rest];this.turn=cut.length;delete this.votes[id];if(this.host===id)this.host=(this.on()[0]||this.players[0])?.id||null;
  if(!['lobby','over'].includes(this.ph)){if(this.players.length<2)return this.end();if(was)return this.spin()}this.check();this.push()}
 total(){return this.order.length}
 fire(){return this.total()-this.turn<=this.players.length&&this.set.rounds>1}
 go(ph,secs,fn){clearTimeout(this.t);this.ph=ph;this.n++;this.max=secs||0;this.dl=secs?Date.now()+secs*1000:0;if(secs)this.t=setTimeout(()=>{try{fn.call(this)}catch(e){console.error(e)}},secs*1000);this.push()}
 left(k){if(k==='box')return this.box.filter(b=>b.by!==this.who).map(b=>b.x);return this.bank[this.v].C[k].q.filter(x=>!this.used.has(x)&&fit(x,k,this.players.length))}
 cats(){return[...Object.keys(this.bank[this.v].C),'box'].filter(k=>this.left(k).length)}
 take(list,key){let f=list.filter(x=>!this.used.has(x));if(!f.length){list.forEach(x=>this.used.delete(x));f=list}const x=one(f);this.used.add(x);return x}
 start(used){if(this.on().length<2)throw Error('لازم لاعبين على الأقل');if(Array.isArray(used)){const all=new Set(Object.values(this.bank[this.v].C).flatMap(c=>c.q));used.slice(0,400).forEach(x=>all.has(x)&&this.used.add(x))}
  this.players.forEach(p=>Object.assign(p,{pts:0,hon:0,lie:0,skip:0,done:0,ref:0,swap:0,flip:0,shield:0}));let o=[];for(let r=0;r<this.set.rounds;r++){const x=shuf(this.players.map(p=>p.id));if(o.length&&x[0]===o.at(-1))x.push(x.shift());o.push(...x)}this.order=o;this.turn=0;this.log=[];this.spin()}
 spin(){this.clear();while(this.turn<this.total()&&!this.p(this.order[this.turn])?.on){if(!this.on().length)break;this.turn++}
  if(this.turn>=this.total())return this.end();this.who=this.order[this.turn];
  if(this.set.evs&&this.turn&&rnd(100)<35)this.ev=one(EVS.filter(e=>e!=='thief'||this.players.some(p=>p.id!==this.who&&p.pts>1)));
  const pick=()=>this.go('pick',30,()=>this.ask('luck'));
  this.go('spin',4,()=>{const o=this.voters();if(this.ev!=='duel'||!o.length){if(this.ev==='duel')this.ev='';return pick()}this.opp=one(o).id;this.taps={};this.go('duel',9,()=>{const a=this.p(this.who),b=this.p(this.opp),x=this.taps[this.who]||0,y=this.taps[this.opp]||0;if(!a||!b)return pick();const w=x===y?null:x>y?a:b;if(w)w.pts+=2;this.msg=w?`${w.name} فاز بالمبارزة وكسب نقطتين`:'تعادل في المبارزة!';this.ev='';pick()})})}
 ask(k){const all=this.cats();if(this.ev==='blind'||!all.includes(k))k=all.length?one(all):null;if(!k){this.used.clear();k=one(this.cats())}this.cat=k;this.msg='';this.q=one(this.left(k));if(k==='box')this.box=this.box.filter(b=>b.x!==this.q);else this.used.add(this.q);this.openQ()}
 openQ(){this.votes={};this.texts={};if(this.cat==='who')return this.go('poll',45,this.pollEnd);if(this.cat==='ab')return this.go('ab',35,this.abEnd);if(this.cat==='know')return this.go('know',70,this.knowEnd);const s=this.ev==='flash'||this.cat==='fast'?25:this.set.secs;this.go('q',s,()=>this.fail('خلص الوقت!','skip'))}
 mult(){return(this.fire()?2:1)*(this.ev==='dbl'?2:1)}
 answer(t,said){this.ans=clean(t,400);this.said=!!said;if(!this.ans&&!said)throw Error('اكتب جوابك أو اضغط «قلته في المكالمة»');if(this.cat==='feel')return this.good();this.votes={};this.go('vote',40,this.voteEnd);this.check()}
 voters(){return this.on().filter(p=>p.id!==this.who)}
 check(){const need=['poll','ab','know'].includes(this.ph)?this.on():this.voters();if(['poll','ab','know','vote','proof'].includes(this.ph)&&need.length&&need.every(p=>p.id in this.votes)){const n=this.n;clearTimeout(this.t);this.t=setTimeout(()=>{if(n===this.n)({poll:this.pollEnd,ab:this.abEnd,know:this.knowEnd,vote:this.voteEnd,proof:this.proofEnd})[this.ph].call(this)},900)}}
 abEnd(){const t=this.votes[this.who],p=this.p(this.who);if(t===undefined)return this.fail('ما اختار شي!','skip');this.pickd=t;const o=this.players.filter(x=>x!==p&&this.votes[x.id]!==undefined);this.guessed(o.filter(x=>this.votes[x.id]===t),o.length)}
 guessed(ok,all){const p=this.p(this.who),m=this.mult(),g=Math.min(4,all-ok.length)*m;p.hon++;p.pts+=g;ok.forEach(x=>x.pts+=m);this.res(g||1,(ok.length?ok.map(x=>x.name).join(' و')+' توقعوا صح. ':'محد توقع صح! ')+p.name+(g?` كسب ${g} نقاط`:' مكشوف للكل'))}
 knowEnd(){this.ans=this.texts[this.who]||'';if(!this.ans)return this.fail('ما كتب جوابه!','skip');this.go('kj',60,()=>this.knowDone([]))}
 knowDone(ids){const o=this.players.filter(x=>x.id!==this.who&&this.texts[x.id]);this.guessed(o.filter(x=>ids.includes(x.id)),o.length)}
 tally(){const v=Object.values(this.votes);return[v.filter(x=>x===1).length,v.filter(x=>x===0).length]}
 voteEnd(){const[y,n]=this.tally();n>y?this.fail(`${n} ما صدّقوا الجواب!`,'lie'):this.good()}
 good(){const p=this.p(this.who);p.hon++;let g=3*this.mult()+(['flash','blind'].includes(this.ev)?2:0),m=`${p.name} كسب ${g} نقاط`;p.pts+=g;if(this.ev==='thief'){const l=this.players.filter(x=>x!==p).sort((a,b)=>b.pts-a.pts)[0];if(l?.pts>1){l.pts-=2;p.pts+=2;g+=2;m+=` وسرق نقطتين من ${l.name}!`}}this.res(g,m)}
 pollEnd(){const c={};Object.values(this.votes).forEach(id=>c[id]=(c[id]||0)+1);const mx=Math.max(0,...Object.values(c)),win=Object.keys(c).filter(id=>c[id]===mx&&this.p(id));this.poll=c;if(!mx)return this.res(0,'محد صوّت!');
  const g=this.mult();this.players.forEach(p=>{if(win.includes(this.votes[p.id]))p.pts+=g});this.res(0,`${TEAM(this.v)} اختاروا: ${win.map(id=>this.p(id).name).join(' و')}. واللي صوّت معهم كسب ${g===1?'نقطة':g+' نقاط'}.`)}
 fail(why,stat){this.p(this.who)[stat]++;this.why=why;const soft=this.cat==='feel';if(soft){this.jh='حكم حنون';this.j=this.newJ();return this.go('judge',240,()=>this.refuse())}
  this.w=null;this.go('wheel',30,this.whirl)}
 newJ(){const B=this.bank[this.v].J,two=this.players.length<3,f=l=>two?l.filter(x=>!GR.test(x)):l;return this.cat==='feel'?this.take(f(B.soft)):this.take([...f(B.on[this.set.lvl]),...(two?B.two[this.set.lvl]:[])])}
 whirl(){this.w=rnd(8);this.go('whirl',5.5,()=>{if(this.w===1)return this.res(0,`${this.p(this.who).name} نجا من الحكم!`);const two=this.players.length<3;this.jh=two?(this.w===3||this.w===7?'سووها سوا!':this.w===5?'الثاني يقرر!':'هذا حكمك'):this.w===3?'الكل ينفّذ معك!':this.w===5?'الباقين يقررون!':this.w===7?'اختر شريك ينفّذ معك!':'هذا حكمك';this.j=this.w===5?(two?'الثاني يختار لك حكم خفيف ومعقول، وأنت تنفذه.':'الموجودين يتفقون على حكم خفيف ومعقول في القروب أو المكالمة، وأنت تنفذه.'):this.newJ();this.go('judge',240,()=>this.refuse())})}
 done(t){this.proof=clean(t,400);this.votes={};this.go('proof',40,this.proofEnd);this.check()}
 proofEnd(){const p=this.p(this.who),[y,n]=this.tally();if(n>y){p.ref++;p.pts-=1;return this.res(-1,`ما اقتنعوا إن ${p.name} نفّذ الحكم. ناقص نقطة.`)}p.done++;p.pts+=1;this.res(1,`${p.name} نفّذ الحكم وكسب نقطة`)}
 refuse(){const p=this.p(this.who);p.ref++;p.pts-=2;this.res(-2,`${p.name} رفض الحكم وخسر نقطتين`)}
 res(g,m){const w=this.p(this.who);if(w&&this.q)this.log=[...this.log,{n:w.name,q:this.q.replace(' || ',' ولا '),a:this.cat==='ab'?(this.q.split(' || ')[this.pickd]||''):this.ans,r:m}].slice(-60);this.gain=g;this.msg=m;this.go('res',12,this.next)}
 next(){this.turn++;this.spin()}
 end(){clearTimeout(this.t);this.who=null;this.ev='';this.go('over')}
 act(id,b){const p=this.p(id);if(!p)throw Error('لست في الغرفة');this.seen=Date.now();const host=id===this.host,me=id===this.who,ph=this.ph,t=b.t,need=c=>{if(!c)throw Error('مو وقتها')};
  switch(t){
  case'ping':return;
  case'av':need(ph==='lobby'||ph==='over');p.a=int(b.a,0,11,p.a);p.c=int(b.c,0,5,p.c);break;
  case'set':need(host&&(ph==='lobby'||ph==='over'));{const o={rounds:[1,2,3,5],secs:[60,90,180],lvl:[1,2,3],evs:[0,1]}[b.k];need(o&&o.includes(b.v));this.set[b.k]=b.v}break;
  case'start':need(host&&(ph==='lobby'||ph==='over'));return this.start(b.used);
  case'kick':need(host&&b.to!==id&&this.p(b.to));return this.drop(b.to);
  case'leave':return this.drop(id);
  case'pick':need(me&&ph==='pick');return this.ask(String(b.k));
  case'ans':need(me&&ph==='q');return this.answer(b.x,b.said);
  case'skip':need(me&&ph==='q');return this.fail('ما بغى يجاوب!','skip');
  case'swap':need(me&&ph==='q'&&!p.swap&&this.left(this.cat).length);p.swap=1;this.q=one(this.left(this.cat));if(this.cat==='box')this.box=this.box.filter(q=>q.x!==this.q);else this.used.add(this.q);return this.openQ();
  case'flip':{const o=this.p(b.to);need(me&&ph==='q'&&!p.flip&&!this.flipped&&o&&o.on&&o!==p);p.flip=1;this.flipped=true;this.who=o.id;return this.openQ()}
  case'vote':need((ph==='ab'||(['vote','proof'].includes(ph)&&!me))&&(b.v===0||b.v===1));this.votes[id]=b.v;this.check();break;
  case'poll':need(ph==='poll'&&this.p(b.to));this.votes[id]=b.to;this.check();break;
  case'txt':{const x=clean(b.x,160);need(ph==='know'&&x);this.texts[id]=x;this.votes[id]=1;this.check();break}
  case'kd':need(me&&ph==='kj'&&Array.isArray(b.ids));return this.knowDone(b.ids.map(String));
  case'tap':{need(ph==='duel'&&(me||id===this.opp));const el=(this.max*1000-(this.dl-Date.now()))/1000;this.taps[id]=Math.max(this.taps[id]||0,Math.min(int(b.c,0,400,0),Math.ceil(el*16)));break}
  case'box':{const x=clean(b.x,160);if(!x)throw Error('اكتب سؤال');if(this.box.length>=60||this.box.filter(q=>q.by===id).length>=5)throw Error('الصندوق مليان، خلّ فرصة لغيرك');if(!this.box.some(q=>q.x===x))this.box.push({x,by:id});break}
  case'whirl':need(me&&ph==='wheel');return this.whirl();
  case'shield':need(me&&!p.shield&&['wheel','judge'].includes(ph));p.shield=1;return this.res(0,`${p.name} استخدم الدرع وألغى الحكم`);
  case'jswap':need(me&&ph==='judge'&&!this.jsw);this.jsw=true;this.j=this.newJ();break;
  case'done':need(me&&ph==='judge');return this.done(b.x);
  case'refuse':need(me&&ph==='judge');return this.refuse();
  case'next':need((host||me)&&ph==='res');return this.next();
  case'end':need(host&&!['lobby','over'].includes(ph));return this.end();
  case'react':need(['clap','booo','drum','heart'].includes(b.k)&&Date.now()-(p.rt||0)>350);p.rt=Date.now();return this.emit({react:b.k,from:id});
  default:throw Error('طلب غير معروف')}
  this.push()}
 view(id){const show=this.ph==='res'||this.ph==='over';return{code:this.code,cap:this.cap,box:this.box.length,log:this.ph==='over'?this.log:[],texts:this.ph==='kj'?this.texts:{},opp:this.opp,taps:this.taps,pickd:this.ph==='res'?this.pickd:null,v:this.v,ph:this.ph,n:this.n,host:this.host,me:id,set:this.set,turn:this.turn,total:this.total(),fire:!['lobby','over'].includes(this.ph)&&this.fire(),who:this.who,cat:this.cat,q:this.q,ans:this.ans,said:this.said,w:this.w,j:this.j,jh:this.jh,proof:this.proof,ev:this.ev,msg:this.msg,why:this.why,gain:this.gain,poll:show?this.poll:null,jsw:this.jsw,flipped:this.flipped,left:this.dl?Math.max(0,this.dl-Date.now()):0,max:this.max,
  voted:Object.keys(this.votes),mine:this.votes[id]??null,cats:this.ph==='pick'?this.cats():[],
  players:this.players.map(({tok,rt,...p})=>p)}}
 push(){this.emit(null)}
 kill(){clearTimeout(this.t)}
}
module.exports={Room,clean};
