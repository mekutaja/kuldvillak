'use strict';
// Ühine osa: side, küsimuste lugemine, abifunktsioonid
const $=s=>document.querySelector(s), app=$('#app');
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const rnd=n=>Math.floor(Math.random()*n);
const rid=n=>Array.from({length:n},()=>'ABCDEFGHJKLMNPRSTUVXYZ'[rnd(22)]).join('');
const load=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
let toastT;const toast=t=>{$('#toast').textContent=t;clearTimeout(toastT);toastT=setTimeout(()=>$('#toast').textContent='',3500)};
const shuffle=a=>{a=a.slice();for(let i=a.length;i>1;){const j=rnd(i--);[a[i],a[j]]=[a[j],a[i]]}return a};

// Sõnumid käivad korraga läbi mitme tasuta avaliku vahendaja: kui üks on maas, töötavad teised.
const BROKERS=/^(localhost|127\.0\.0\.1)$/.test(location.hostname)&&window.TEST_BROKERS||
  ['wss://broker.hivemq.com:8884/mqtt','wss://broker.emqx.io:8084/mqtt','wss://test.mosquitto.org:8081/mqtt','wss://mqtt.eclipseprojects.io:443/mqtt'];
function Bus(room,topics,fn,onup){
  const base='kuldvillak-ee-7q/'+room+'/',seen={},cs=BROKERS.map(u=>{
    const c=mqtt.connect(u,{clientId:'kv'+rid(12),reconnectPeriod:2500,connectTimeout:8000,clean:true,keepalive:20});
    c.on('connect',()=>c.subscribe(topics.map(t=>base+t),()=>onup&&onup()));
    c.on('message',(t,b)=>{let m;try{m=JSON.parse(b.toString())}catch(e){return}
      if(!m||typeof m!=='object'||seen[m.mid])return;seen[m.mid]=1;fn(m,t.slice(base.length))});
    c.on('error',()=>{});return c});
  return{up:()=>cs.some(c=>c.connected),
    send(t,m){m=Object.assign({mid:rid(10)},m);const s=JSON.stringify(m);cs.forEach(c=>{if(c.connected)c.publish(base+t,s)})},
    end(){cs.forEach(c=>c.end(true))}};
}
function parsePack(txt){
  const cats=[],fin=[];let cur=null;
  String(txt).split(/\r?\n/).forEach(l=>{l=l.trim();if(!l||l.startsWith('//'))return;
    if(/^#\s*FINAAL$/i.test(l)){cur=fin;return}
    if(l[0]==='#'){const m=/^#([+-]?)\s*(.*)$/.exec(l);cur={n:m[2],w:m[1],qs:[]};cats.push(cur);return}
    const p=l.split('|').map(s=>s.trim());
    if(cur===fin){if(p.length>2)fin.push({t:p[0],q:p[1],a:p.slice(2).join(' | ')})}
    else if(cur&&p.length>1)cur.qs.push({q:p[0],a:p.slice(1).join(' | ')})});
  return{cats,fin};
}
const packText=p=>p.cats.map(c=>'#'+c.w+' '+c.n+'\n'+c.qs.map(x=>x.q+' | '+x.a).join('\n')).join('\n\n')+'\n\n#FINAAL\n'+p.fin.map(f=>[f.t,f.q,f.a].join(' | ')).join('\n')+'\n';
const origText=()=>fetch('kysimused.txt',{cache:'no-cache'}).then(r=>{if(!r.ok)throw 0;return r.text()});
// Esimesed 24 teemat. Vajalik ainult seadmetele, kus mängiti enne, kui mäng hakkas nähtud küsimusi meeles pidama.
const VANAD=["Eesti linnad", "Eesti loodus", "Eesti saared", "Eesti ajalugu", "Eesti kirjandus", "Eesti muusika", "Eesti sport", "Eesti toit", "Eesti elu", "Pealinnad", "Geograafia", "Loomad", "Inimkeha", "Teadus ja kosmos", "Film", "Maailma ajalugu", "Tehnika ja internet", "Aastavahetus ja pühad", "Lõpeta vanasõna", "Arvud", "Riikide lipud", "Raamatud ja kunst", "Sport maailmas", "Söök ja jook"];
const getPack=()=>{const t=load('kv-pakk',null);if(!t)return origText().then(parsePack);
  const p=parsePack(t);if(load('kv-pakk-v',1)>=2)return Promise.resolve(p);
  return origText().then(x=>{x=parsePack(x);const has=p.cats.map(c=>c.n);x.cats.forEach(c=>{if(!VANAD.includes(c.n)&&!has.includes(c.n))p.cats.push(c)});
    const hf=p.fin.map(f=>f.q);x.fin.forEach(f=>{if(!hf.includes(f.q))p.fin.push(f)});save('kv-pakk',packText(p));save('kv-pakk-v',2);return p}).catch(()=>p)};
// Nähtud küsimused jäävad selle seadme mällu ka uue mängu ja uue koodi korral
const qkey=q=>words(q).join(' ');
let seenQ=new Set(load('kv-nahtud',[]));
const see=q=>{seenQ.add(qkey(q));save('kv-nahtud',Array.from(seenQ))},isSeen=q=>seenQ.has(qkey(q));
const okCat=c=>c.w!=='-'&&c.qs.filter(x=>x.q&&x.a).length>=5;
// Vastuse kontroll: ei hooli suurtähtedest, täppidest, sõnade järjekorrast ega väikesest kirjaveast
const NUMS=['null','uks','kaks','kolm','neli','vis','kus','seitse','kaheksa','uheksa','kumme'];
const words=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9а-я]+/g,' ').trim().split(' ').filter(Boolean)
  .map(w=>/^\d$|^10$/.test(w)?NUMS[+w]:w.replace(/([a-z])\1+/g,'$1'));
function lev(a,b){let p=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){const c=[i];for(let j=1;j<=b.length;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c}return p[b.length]}
const same=(a,b)=>a===b||(!/\d/.test(a+b)&&NUMS.indexOf(a)<0&&NUMS.indexOf(b)<0&&lev(a,b)<=(b.length<6?0:b.length<9?1:2));
function isRight(txt,ans){
  const g=words(txt);if(!g.length)return false;
  const main=ans.replace(/\([^)]*\)/g,' '),alts=[main].concat((ans.match(/\(([^)]*)\)/g)||[]).map(s=>s.slice(1,-1)));
  const raw=main.replace(/[„“"”]/g,'').trim().split(/\s+/),up=w=>/^[A-ZÕÄÖÜŠŽ]/.test(w||'');
  if(raw.length>1&&!/\d/.test(main)&&!/,/.test(main))alts.push(up(raw[raw.length-1])?raw[raw.length-1]:raw[0]);
  return alts.some(a=>{const w=words(a).filter(x=>x!=='ja'&&x!=='taps'&&x!=='tapselt');if(!w.length)return false;
    return(g.length<=w.length+3&&w.every(x=>g.some(y=>same(y,x))))||same(g.join(''),w.join(''))});
}
let lastHtml={};
const paint=(el,k,h)=>{if(lastHtml[k]!==h||!el.firstChild){lastHtml[k]=h;el.innerHTML=h}};

function go(){
  const h=decodeURIComponent(location.hash.slice(1));
  if(h==='tv')return startTV();
  if(h==='muuda')return startEdit();
  if(/^[A-Z]{5}$/i.test(h))return startPhone(h.toUpperCase());
  if(innerWidth>=700)return startTV();
  app.innerHTML=`<div class="ph"><h1>Kuldvillak sõpradega</h1><p>Ava see leht teleka või arvuti brauseris ja skaneeri sealt QR-kood. Võid ka koodi siia kirjutada.</p>
  <form id="jf"><label for="code">Mängu kood telekast</label><input id="code" maxlength="5" autocomplete="off" autocapitalize="characters" style="margin:6px 0 10px"><button style="width:100%">Liitu mänguga</button></form>
  <button class="b2" id="tvb">Kasuta seda ekraani telekana</button><button class="b2" id="edb">Muuda küsimusi</button></div>`;
  $('#jf').onsubmit=e=>{e.preventDefault();const c=$('#code').value.trim().toUpperCase();/^[A-Z]{5}$/.test(c)?location.hash=c:toast('Koodis on 5 tähte.')};
  $('#tvb').onclick=()=>location.hash='tv';$('#edb').onclick=()=>location.hash='muuda';
}
addEventListener('hashchange',()=>location.reload());
