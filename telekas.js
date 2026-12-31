'use strict';
// Telekas: hoiab mängu seisu ja otsustab, kes oli kiirem
let beat,S,pack,bus,buzzes={},buzzT,armT,hist=[],ac;
const RAM=`<svg class="ram" viewBox="0 0 150 120" aria-hidden="true"><g fill="#fff1d6"><circle cx="75" cy="30" r="20"/><circle cx="52" cy="36" r="17"/><circle cx="98" cy="36" r="17"/><circle cx="62" cy="22" r="14"/><circle cx="88" cy="22" r="14"/></g><path d="M52 40h46l-8 52q-15 20-30 0z" fill="#d99a1c"/><path d="M75 40h23l-8 52q-7 10-15 10z" fill="#b87a10"/><g fill="none" stroke="#f4b92f" stroke-width="13" stroke-linecap="round"><path d="M50 42C14 28 4 62 18 80s38 8 32-10-20-6-17 2"/><path d="M100 42c36-14 46 20 32 38s-38 8-32-10 20-6 17 2"/></g><g fill="#2a0512"><circle cx="65" cy="60" r="4"/><circle cx="85" cy="60" r="4"/><path d="M68 88q7 7 14 0l-7 9z"/></g></svg>`;
function beep(f,d,ty){try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume();
  f.forEach((x,i)=>{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+i*d;o.type=ty||'triangle';o.frequency.value=x;g.gain.setValueAtTime(.22,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+d)})}catch(e){}}
const P=id=>S.players.find(p=>p.id===id);
const fresh=(old)=>({room:old?old.room:rid(5),e:old?old.e:rid(6),n:old?old.n:0,ph:'lobby',players:old?old.players.filter(on).map(p=>Object.assign({},p,{score:0})):[],juht:old?old.juht:null,juhtSeen:old?old.juhtSeen:0,rounds:old?old.rounds:2,auto:old?old.auto:true,at:Date.now()});

function startTV(){
  const old=load('kv-seis',null);
  S=old&&Date.now()-old.at<216e5&&old.room?old:fresh();
  S.e=rid(6); // uus tunnus igal avamisel, muidu peaksid telefonid seisu pärast värskendamist vanaks
  const fs=()=>{document.documentElement.style.fontSize=Math.min(innerWidth/80,innerHeight/45)+'px'};fs();addEventListener('resize',fs);
  app.innerHTML='<div class="tv"><main id="m"></main><div id="ctl"></div><footer><div id="sc"></div><button id="menu" class="b2">Menüü</button></footer></div><div id="dlg" hidden></div>';
  let mt;addEventListener('mousemove',()=>{document.body.classList.add('mouse');clearTimeout(mt);mt=setTimeout(()=>document.body.classList.remove('mouse'),3000)});
  app.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;beep([1],.01);
    if(b.dataset.a==='full'){const r=document.documentElement;(r.requestFullscreen||r.webkitRequestFullscreen||function(){}).call(r);return}
    if(b.dataset.a==='edit'){location.hash='muuda';return}
    act(b.dataset.a,b.dataset.x?JSON.parse(b.dataset.x):null)});
  $('#menu').onclick=()=>menu(true);$('#dlg').onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;const a=b.dataset.m;menu(false);
    if(a==='reset'||a==='drop')act(a);if(a==='old'){seenQ=new Set();save('kv-nahtud',[]);save('kv-teemad',[]);S.note='';push();toast('Vanad küsimused on jälle mängus.')}if(a==='new'){try{localStorage.removeItem('kv-seis')}catch(x){}S=null;location.reload()}};
  addEventListener('keydown',e=>{const d=$('#dlg');if(e.key==='Escape')return menu(false);if(!d.hidden){const l=Array.from(d.querySelectorAll('button')),i=l.indexOf(document.activeElement),s=/Down|Right/.test(e.key)?1:/Up|Left/.test(e.key)?-1:0;if(s){e.preventDefault();l[(i+s+l.length)%l.length].focus()}return}
    if(e.key==='m'||e.key==='M')return menu(true);const bs=controls();const k=e.key===' '||e.key==='Enter'?0:e.key==='1'?0:e.key==='2'?1:-1;
    if(k>=0&&bs[k]&&e.target===document.body){e.preventDefault();act(bs[k][0],bs[k][2]||null)}});
  if(old&&load('kv-nahtud',null)===null)origText().then(t=>{const p=parsePack(t);p.cats.forEach(c=>{if(VANAD.includes(c.n))c.qs.forEach(x=>see(x.q))});p.fin.slice(0,6).forEach(f=>see(f.q));draw()}).catch(()=>{});
  getPack().then(p=>{pack=p;push()}).catch(()=>toast('Küsimusi ei õnnestunud laadida. Värskenda lehte.'));
  bus=Bus(S.room,['p','s'],(m,t)=>t==='s'?rival(m):onMsg(m),push);
  arm();push();beat=setInterval(()=>{if(S.juht&&Date.now()-S.juhtSeen>20000){S.juht=null;S.cur&&(S.cur.t=Date.now());arm()}if(bus.up())sendState();draw()},3000);
}
// Kui sama mäng avatakse teises aknas, jääb vanem aken seisma, muidu saadaksid nad telefonidele eri seise.
const boot=Date.now();
function rival(m){if(!m.ph||!S||m.e===S.e||!(m.bt>boot))return;bus.end();clearInterval(beat);clearTimeout(armT);clearTimeout(buzzT);S=null;app.innerHTML='<div class="tv"><div class="q"><p class="txt">Mäng on avatud teises aknas</p><button id="here">Mängi siin edasi</button></div></div>';$('#here').onclick=()=>location.reload()}
function menu(o){const d=$('#dlg');if(!d||!S)return;d.hidden=!o;if(!o)return;const n=S.ph!=='lobby';
  d.innerHTML=`<div class="mn"><div><h1>Menüü</h1>${n?'<button data-m="reset">Alusta algusest</button>':''}${S.ph==='q'?'<button class="b2" data-m="drop">Jäta see küsimus vahele</button>':''}<button class="b2" data-m="new">Täiesti uus mäng ja uus kood</button>${!n&&pack&&left_()<12?'<button class="b2" data-m="old">Luba vanad küsimused uuesti</button>':''}<button class="b2" data-m="x">Tagasi mängu</button><p>${n?'„Alusta algusest“ jätab mängijad alles, punktid lähevad nulli.':''} Uue koodi puhul skaneerivad kõik QR-koodi uuesti.</p></div><div class="qr">${qrSvg()}<p>Mängu kood</p><b>${S.room}</b></div></div>`;d.querySelector('button').focus()}
function qrSvg(){if(!qrc){const q=qrcode(0,'M');q.addData(location.href.split('#')[0]+'#'+S.room);q.make();qrc=q.createSvgTag({scalable:true,margin:0})}return qrc}
function onMsg(m){if(!S)return;
  const id=String(m.id||'').slice(0,20);if(!id)return;const now=Date.now();
  if(m.t==='pack'){if(S.ph!=='lobby'&&S.ph!=='end')return bus.send('s',{ack:0,to:id});
    const p=parsePack(m.txt);if(p.cats.filter(okCat).length<6)return bus.send('s',{ack:0,to:id});
    pack=p;save('kv-pakk',String(m.txt));save('kv-pakk-v',2);bus.send('s',{ack:1,to:id});toast('Uued küsimused on käes!');return push()}
  if(m.t==='hi'){let ch=false;
    if(m.role==='j'){if(S.juht!==id&&(!S.juht||now-S.juhtSeen>15000)){S.juht=id;S.players=S.players.filter(p=>p.id!==id);ch=true}
      if(S.juht===id)S.juhtSeen=now}
    else{if(S.juht===id){S.juht=null;ch=true}
      let p=P(id);if(!p&&S.players.length<16){p={id,name:'',score:0};S.players.push(p);ch=true;beep([660],.12)}
      if(p){const nm=String(m.name||'Mängija').trim().slice(0,16)||'Mängija';if(p.name!==nm){p.name=nm;ch=true}p.seen=now}}
    return ch||m.first?push():0}
  if(m.t==='b')return onBuzz(id,m.oid,Number(m.ms));
  if(m.t==='va'){const c=S.cur;if(S.juht||S.ph!=='q'||c.sub!=='ans'||c.ans!==id||m.oid!==c.oid)return;c.draft=String(m.txt||'').slice(0,60);if(m.done)judge();return}
  if(m.t==='fin'&&S.f){if(S.ph==='fs'&&m.stake!=null&&S.f.ord.includes(id)&&S.f.st[id]==null){S.f.st[id]=clamp(m.stake,0,P(id)?P(id).score:0);if(S.f.ord.every(i=>S.f.st[i]!=null))act('next');else push()}
    if(S.ph==='fq'&&m.txt!=null&&S.f.ord.includes(id)){S.f.an[id]=String(m.txt).slice(0,60);if(m.done&&!S.f.dn.includes(id)){S.f.dn.push(id);if(S.f.ord.every(i=>S.f.dn.includes(i)))act('next');else push()}}
    return}
  if(m.t==='act'){const boss=S.juht?S.juht===id:!!P(id);
    if(m.oid!==undefined&&m.oid!==stamp())return; // vajutus vana seisu peale
    if(m.a==='pick'&&!S.juht&&S.pick!==id&&P(S.pick)&&on(P(S.pick)))return; // valib ainult see, kelle kord on
    if(m.a==='stake'&&!S.juht&&!(S.cur&&S.cur.ans===id))return;
    if(boss||(m.a==='pick'&&S.pick===id)||(m.a==='stake'&&S.cur&&S.cur.ans===id))act(String(m.a),m.x)}
}
function judge(){const c=S.cur;if(S.ph!=='q'||c.sub!=='ans')return;const t=c.draft||'';c.tries=(c.tries||[]).concat([{id:c.ans,txt:t}]);c.draft='';act(isRight(t,Q().a)?'right':'wrong')}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,Math.round(Number(v))||0));
const stamp=()=>S.ph+(S.cur?S.cur.oid+S.cur.sub:'')+(S.f?S.f.i:'');
const keep=()=>{hist.push(JSON.stringify(S));if(hist.length>30)hist.shift()};
const top_=()=>S.r?100:50;
// Teema, millest on kas või üks küsimus nähtud, enam ei kordu. Näidatud, aga puutumata teemad tulevad alles viimasena.
const freshCats=()=>pack.cats.map(c=>({n:c.n,w:c.w,qs:c.qs.filter(x=>x.q&&x.a)})).filter(c=>c.w!=='-'&&c.qs.length>=5&&!c.qs.some(x=>isSeen(x.q)));
const left_=()=>freshCats().length;
function build(){
  const f=freshCats(),all=f.length,shown=load('kv-teemad',[]);S.note='';
  if(all<6){S.note='Uued teemad on otsas. Lisage uusi või lubage teleka menüüst vanad uuesti.';toast(S.note);push();return false}
  const R=S.rounds===2&&all>=12?2:1,n=R*6;if(R<S.rounds)toast('Uusi teemasid jätkub üheks vooruks.');
  const pickd=shuffle(shuffle(f.filter(c=>c.w==='+')).concat(shuffle(f.filter(c=>c.w!=='+'&&!shown.includes(c.n))),shuffle(f.filter(c=>c.w!=='+'&&shown.includes(c.n)))).slice(0,n));save('kv-teemad',shown.concat(pickd.map(c=>c.n)));
  S.board=[];for(let r=0;r<R;r++){const b=pickd.slice(r*6,r*6+6).map(c=>({n:c.n,qs:c.qs.filter(x=>x.q&&x.a).slice(0,5).map((x,i)=>({q:x.q,a:x.a,v:(i+1)*10*(r+1),u:0,hv:0}))}));
    let k=r+1;while(k){const x=b[rnd(6)].qs[1+rnd(4)];if(!x.hv){x.hv=1;k--}}S.board.push(b)}
  const fu=pack.fin.filter(f=>f.q&&f.a&&!isSeen(f.q));S.fin=fu[rnd(fu.length)]||null;
  return true;
}
function act(a,x){
  const c=S.cur;
  if(a==='set'&&S.ph==='lobby'){if(x==='rounds')S.rounds=S.rounds===2?1:2;if(x==='auto')S.auto=!S.auto}
  else if(a==='start'&&S.ph==='lobby'){if(!S.players.length)return toast('Enne peab keegi telefoniga liituma.');if(!pack||!build())return;
    hist=[];S.r=0;S.cur=S.f=null;S.players.forEach(p=>p.score=0);S.pick=S.players[rnd(S.players.length)].id;S.ph='board';beep([392,523,659,784],.14)}
  else if(a==='pick'&&S.ph==='board'&&Array.isArray(x)){const cat=S.board[S.r][x[0]],q=cat&&cat.qs[x[1]];if(!q||q.u)return;keep();q.u=1;see(q.q);
    if(!P(S.pick)&&S.players[0])S.pick=S.players[0].id;
    S.cur={c:x[0],i:x[1],v:q.v,hv:!!q.hv,sub:q.hv?'stake':'read',out:[],ans:q.hv?S.pick:null,oid:rid(6),t:Date.now()};S.ph='q';q.hv?beep([523,784,1047],.18):beep([440],.1)}
  else if(a==='stake'&&S.ph==='q'&&c.sub==='stake'){const p=P(c.ans);c.v=clamp(x==null?c.v:x,5,Math.max(top_(),p?p.score:0));c.sub='ans';c.t=Date.now()}
  else if(a==='open'&&S.ph==='q'&&c.sub==='read')open_();
  else if(a==='show'&&S.ph==='q'&&c.sub==='ans')c.sub='check';
  else if(a==='show'&&S.ph==='q'&&(c.sub==='open'||c.sub==='read')){keep();c.sub='done';c.win=null}
  else if(a==='right'&&S.ph==='q'&&(c.sub==='ans'||c.sub==='check')){keep();const p=P(c.ans);if(p)p.score+=c.v;S.pick=c.ans;c.win=c.ans;c.sub='done';beep([659,880],.15)}
  else if(a==='wrong'&&S.ph==='q'&&(c.sub==='ans'||c.sub==='check')){keep();const p=P(c.ans);if(p)p.score-=c.v;c.out.push(c.ans);beep([196,147],.22,'sawtooth');
    if(c.hv||c.sub==='check'||S.players.every(p=>c.out.includes(p.id))){c.sub='done';c.win=null}else open_()}
  else if(a==='fix'&&S.ph==='q'&&c.sub==='done'){const p=P(x);if(!p||c.win===x||!c.out.includes(x))return;keep();if(c.win&&P(c.win))P(c.win).score-=c.v;p.score+=2*c.v;c.out=c.out.filter(i=>i!==x);c.win=x;S.pick=x;beep([659,880],.15)}
  else if(a==='next'){
    if(S.ph==='q'&&c.sub==='done'){S.cur=null;S.ph='board';if(S.board[S.r].every(k=>k.qs.every(q=>q.u)))nextRound()}
    else if(S.ph==='fs'){S.f.ord.forEach(i=>{if(S.f.st[i]==null)S.f.st[i]=0});S.ph='fq';see(S.fin.q);S.f.t=Date.now();beep([523,659],.2)}
    else if(S.ph==='fq'){S.ph='fj';S.f.i=0}
    else return}
  else if(a==='drop'&&S.ph==='q'){keep();S.cur=null;S.ph='board';if(S.board[S.r].every(k=>k.qs.every(q=>q.u)))nextRound()}
  else if(a==='skip'&&S.ph==='board'){keep();nextRound()}
  else if((a==='right'||a==='wrong')&&S.ph==='fj'){keep();const id=S.f.ord[S.f.i],p=P(id);if(p)p.score+=(a==='right'?1:-1)*(S.f.st[id]||0);beep(a==='right'?[659,880]:[196,147],.18);if(++S.f.i>=S.f.ord.length)end()}
  else if(a==='undo'){const h=hist.pop();if(!h)return toast('Rohkem tagasi ei saa.');const o=JSON.parse(h);
    ['e','n','juht','juhtSeen'].forEach(k=>o[k]=S[k]);o.players=S.players.map(p=>{const q=o.players.find(z=>z.id===p.id);return Object.assign({},p,{score:q?q.score:p.score})});
    S=o;if(S.cur){S.cur.oid=rid(6);S.cur.t=Date.now()}if(S.f)S.f.t=Date.now()}
  else if(a==='adj'&&Array.isArray(x)&&P(x[0]))P(x[0]).score+=clamp(x[1],-1000,1000);
  else if(a==='kick'){const p=P(x);if(!p||Date.now()-(p.seen||0)<12000)return toast('Eemaldada saab ainult lahkunud mängijat.');S.players=S.players.filter(z=>z.id!==x);if(S.pick===x&&S.players[0])S.pick=S.players[0].id;if(S.f)S.f.ord=S.f.ord.filter(z=>z!==x);if(S.ph==='fj'&&S.f.i>=S.f.ord.length)end()}
  else if(a==='again'&&(S.ph==='end'))S=fresh(S);
  else if(a==='reset'){S=fresh(S);hist=[]}
  else return;
  arm();push();
}
function open_(){const c=S.cur;c.sub='open';c.ans=null;c.oid=rid(6);c.t=Date.now();buzzes={};clearTimeout(buzzT);buzzT=0}
function nextRound(){if(S.r+1<S.board.length){S.r++;S.pick=S.players.slice().sort((a,b)=>a.score-b.score)[0].id;beep([523,659,784],.15);return}
  const ord=S.players.filter(p=>p.score>0).sort((a,b)=>a.score-b.score).map(p=>p.id);if(!S.fin||!ord.length)return end();S.f={ord,st:{},an:{},dn:[],i:-1,t:Date.now()};S.ph='fs'}
function end(){S.ph='end';beep([523,659,784,1047],.2)}
// Taimerid
const ANS=30000;
const readMs=q=>1500+q.length*55;
function arm(){clearTimeout(armT);const c=S.cur,left=ms=>Math.max(50,ms-(Date.now()-(S.f&&/^f/.test(S.ph)?S.f.t:c.t)));
  if(S.ph==='q'&&c.sub==='read'&&S.auto)armT=setTimeout(()=>act('open'),left(readMs(Q().q)));
  if(S.ph==='q'&&c.sub==='stake'&&!S.juht)armT=setTimeout(()=>act('stake'),left(40000));
  if(S.ph==='q'&&c.sub==='open')armT=setTimeout(()=>{if(!buzzT)act('show')},left(15000));
  if(S.ph==='q'&&c.sub==='ans'&&!S.juht)armT=setTimeout(judge,left(ANS));
  if(S.ph==='fs')armT=setTimeout(()=>act('next'),left(45000));
  if(S.ph==='fq')armT=setTimeout(()=>act('next'),left(60000))}
const Q=()=>S.board[S.r][S.cur.c].qs[S.cur.i];
// Võidab väikseim reaktsiooniaeg, mitte kiirem internet: kogume 450 ms kõigi vajutusi.
function onBuzz(id,oid,ms){const c=S.cur;if(S.ph!=='q'||c.sub!=='open'||oid!==c.oid||!P(id)||c.out.includes(id)||!(ms>=0))return;
  if(buzzes[id]==null)buzzes[id]=ms;
  if(!buzzT)buzzT=setTimeout(()=>{buzzT=0;if(S.ph!=='q'||S.cur.oid!==oid||S.cur.sub!=='open')return;
    const o=Object.keys(buzzes).sort((a,b)=>buzzes[a]-buzzes[b]);c.ans=o[0];c.ord=o.slice(0,4).map(i=>[i,Math.round(buzzes[i])]);c.sub='ans';c.draft='';c.t=Date.now();beep([880,660],.1,'square');arm();push()},450)}

const on=p=>Date.now()-(p.seen||0)<12000;
function pub(){const c=S.cur,o={bt:boot,e:S.e,n:++S.n,ph:S.ph,st:stamp(),juht:S.juht&&Date.now()-S.juhtSeen<15000?S.juht:S.juht&&S.ph!=='lobby'?S.juht:null,pick:S.pick,rounds:S.rounds,auto:S.auto,note:S.note||'',
    pl:S.players.map(p=>({id:p.id,name:p.name,score:p.score,on:on(p)}))};
  if(S.ph==='board')o.b=S.board[S.r].map(k=>({n:k.n,v:k.qs.map(q=>q.u?0:q.v)}));
  if(S.ph==='q'){const q=Q();o.cur={cat:S.board[S.r][c.c].n,v:c.v,sub:c.sub,hv:c.hv,out:c.out,ans:c.ans,oid:c.oid,el:Date.now()-c.t,max:Math.max(top_(),P(c.ans)?P(c.ans).score:0),win:c.win,tr:c.tries||[]};
    if(c.sub!=='stake')o.cur.q=q.q;if(c.sub==='done'||c.sub==='check')o.cur.a=q.a}
  if(S.f&&/^f/.test(S.ph)){o.f={t:S.fin.t,ord:S.f.ord,st:Object.keys(S.f.st),dn:S.f.dn,i:S.f.i};if(S.ph!=='fs')o.f.q=S.fin.q;if(S.ph==='fj'){o.f.a=S.fin.a;o.f.an=S.f.an}}
  return o}
function sendState(){bus.send('s',pub());if(S.juht)bus.send('j',{st:stamp(),a:S.ph==='q'?Q().a:S.f&&S.fin?S.fin.a:''})}
function push(){if(!bus)return;S.at=Date.now();save('kv-seis',S);sendState();draw()}

function controls(){const c=S.cur,u=hist.length?[['undo','Võta tagasi']]:[];
  if(S.ph==='q')return({stake:[['stake','Mängi '+c.v+' punktile']],read:[['open','Ava nupud'],['show','Näita vastust']],open:[['show','Näita vastust']],ans:[['show','Näita vastust'],['right','Õige'],['wrong','Vale']],check:[['right','Õige'],['wrong','Vale']],done:[['next','Edasi']]})[c.sub].concat(u);
  if(S.ph==='fs'||S.ph==='fq')return[['next','Edasi']];if(S.ph==='fj')return[['right','Õige'],['wrong','Vale']].concat(u);
  if(S.ph==='end')return[['again','Uus mäng samade mängijatega']].concat(u);
  if(S.ph==='board')return[].concat(u);return[]}
const btns=l=>l.map(b=>`<button class="${b[0]==='right'?'ok':b[0]==='wrong'?'no':b[0]==='undo'?'b2':''}" data-a="${b[0]}">${esc(b[1])}</button>`).join('');
const nm=id=>P(id)?esc(P(id).name):'Lahkunud mängija';
let qrc='';
// Pikk küsimus muutub väiksemaks, kuni kõik mahub ekraanile
function fitQ(){const q=$('.q');if(!q)return;const t=q.querySelectorAll('.txt,.a,.say');let k=1;const big=()=>q.firstElementChild.getBoundingClientRect().top<q.getBoundingClientRect().top+q.clientHeight*.03||q.scrollHeight>q.clientHeight+1||q.scrollWidth>q.clientWidth+1;
  while(big()&&k>.4){k-=.06;t.forEach(e=>{if(!e.dataset.f)e.dataset.f=parseFloat(getComputedStyle(e).fontSize)/parseFloat(getComputedStyle(document.documentElement).fontSize);e.style.fontSize=e.dataset.f*k+'rem';e.style.marginTop=e.style.marginBottom=k+'rem'})}}
const tried=c=>(c.tries||[]).length?`<p class="say">${c.tries.slice(-3).map(t=>nm(t.id)+': '+(t.txt?'„'+esc(t.txt)+'“':'ei vastanud')+(c.out.includes(t.id)?' (vale)':' (õige)')).join(', ')}</p>`:'';
function draw(){if(!S)return;
  const c=S.cur;let h='';
  if(S.ph==='lobby'){qrSvg();
    h=`<div class="lobby"><div>${RAM}<h1>Kuldvillak</h1><p class="lead">${S.players.length||S.juht?'Mängus on:':'Skaneeri telefoniga QR-kood, kirjuta nimi ja oled mängus.'}</p><div class="who">${S.players.map(p=>`<span>${esc(p.name)}</span>`).join('')}${S.juht?'<span style="background:var(--pale)">Mängujuht olemas</span>':''}</div>
    <div class="ctl"><button data-a="start">Alusta mängu</button><button class="b2" data-a="set" data-x='"rounds"'>${S.rounds===2?'2 vooru':'1 voor'}</button><button class="b2" data-a="set" data-x='"auto"'>Nupud avab ${S.auto?'taimer':'mängujuht'}</button><button class="b2" data-a="edit">Muuda küsimusi</button><button class="b2" data-a="full">Täisekraan</button></div>
    <p>${bus.up()?(pack?left_()+' uut teemat valmis':'Laen küsimusi…'):'Loon ühendust…'}</p></div><div class="qr">${qrc}<p style="margin-top:1rem">Mängu kood</p><b>${S.room}</b></div></div>`}
  else if(S.ph==='board')h=`<div class="board">${S.board[S.r].map(k=>`<h2>${esc(k.n)}</h2>`).join('')}${[0,1,2,3,4].map(i=>S.board[S.r].map((k,j)=>k.qs[i].u?'<button disabled></button>':`<button data-a="pick" data-x="[${j},${i}]">${k.qs[i].v}</button>`).join('')).join('')}</div>`;
  else if(S.ph==='q'){const q=Q();h=`<div class="q"><p class="cat">${esc(S.board[S.r][c.c].n)}, ${c.v}</p>`+
    (c.sub==='stake'?`<p class="txt">Hõbevillak!</p><p class="now">${nm(c.ans)}, vali telefonis panus</p>`:
    `<p class="txt"${q.q.length>110?' style="font-size:3.4rem"':''}>${esc(q.q)}</p>`+
    ({read:'<p class="say">Loe küsimus läbi. Nupud on veel kinni.</p>',open:tried(c)+'<p class="now">Vajuta!</p><div class="bar"><i style="animation-duration:15s"></i></div>',
      ans:`<p class="now">Vastab ${nm(c.ans)}</p>${c.ord&&!c.hv?`<p class="say">${c.ord.map(o=>nm(o[0])+' '+(o[1]/1000).toFixed(2).replace('.',',')+' s').join(', ')}</p>`:''}${S.juht?'':'<p class="say">Kirjuta vastus telefoni</p>'}<div class="bar"><i style="animation-duration:${S.juht?12:30}s"></i></div>`,
      check:`<p class="a">${esc(q.a)}</p><p class="say">Kas ${nm(c.ans)} vastas õigesti?</p>`,done:tried(c)+`<p class="a" style="margin-top:1.5rem">${esc(q.a)}</p><p class="say">${c.win?nm(c.win)+' sai '+c.v+' punkti':'Seekord jäid punktid saamata'}</p>`})[c.sub])+'</div>'}
  else if(S.ph==='fs')h=`<div class="q"><p class="cat">Kuldvillak ehk finaal</p><p class="txt">${esc(S.fin.t)}</p><p class="now">Pange telefonis panus</p><p class="say">Ootame: ${S.f.ord.filter(i=>S.f.st[i]==null).map(nm).join(', ')||'keegi'}</p><div class="bar"><i style="animation-duration:45s"></i></div></div>`;
  else if(S.ph==='fq')h=`<div class="q"><p class="cat">${esc(S.fin.t)}</p><p class="txt">${esc(S.fin.q)}</p><p class="say">Kirjutage vastus telefoni</p><div class="bar"><i style="animation-duration:60s"></i></div></div>`;
  else if(S.ph==='fj'){const id=S.f.ord[S.f.i];h=`<div class="q"><p class="cat">${esc(S.fin.q)}</p><p class="a" style="margin-top:2rem">${esc(S.fin.a)}</p><p class="txt">${nm(id)}: ${esc(S.f.an[id]||'(vastamata)')}</p><p class="say">Panus ${S.f.st[id]||0}</p></div>`}
  else if(S.ph==='end'){const r=S.players.slice().sort((a,b)=>b.score-a.score);h=`<div class="q"><h1>${r[0]?esc(r[0].name)+' võitis!':'Mäng läbi'}</h1><div class="rank" style="margin-top:2rem">${r.slice(0,7).map(p=>`<div><span>${esc(p.name)}</span><span>${p.score}</span></div>`).join('')}</div></div>`}
  paint($('#m'),'m',h);paint($('#ctl'),'c',S.ph==='lobby'?' ':`<div class="ctl">${btns(controls())}</div>`);
  requestAnimationFrame(fitQ);
  paint($('#sc'),'s',S.ph==='lobby'||S.ph==='end'?' ':`<div class="sc">${S.players.map(p=>`<div class="${c&&c.ans===p.id&&c.sub!=='done'?'act':S.pick===p.id&&S.ph==='board'?'pick':''} ${on(p)?'':'off'}">${esc(p.name)}<b>${p.score}</b></div>`).join('')}</div>`);
}
