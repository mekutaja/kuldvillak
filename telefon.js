'use strict';
// Telefon: mängija nupp või mängujuhi pult
let G=null,pbus,me,room,ansJ={},openAt={},early=0,sent='',vib,adjOpen=false,lastVa=null,askT=0,lastS=0;
function startPhone(code){
  room=code;me=load('kv-mina',null)||{id:rid(12),name:''};
  const ses=load('kv-liitus',{});me.role=ses.room===room?ses.role:null;
  if(!me.role)return joinForm();
  connect();
}
function joinForm(note){
  app.innerHTML=`<div class="ph"><h1>Kuldvillak</h1><p>${note||'Mäng '+esc(room)+'. Nimi ilmub telekasse, hüüdnimi sobib hästi.'}</p><label for="nm">Sinu nimi</label><input id="nm" maxlength="16" autocomplete="off" value="${esc(me.name)}"><button id="jm">Mängin kaasa</button><button class="b2" id="jj">Olen mängujuht</button><p>Mängujuht näeb oma telefonis õigeid vastuseid, juhib mängu ja ise ei vasta. Mängujuhita kirjutab kiirem vajutaja vastuse telefoni ja mäng kontrollib seda ise.</p></div>`;
  const j=r=>{const n=$('#nm').value.trim();if(r==='m'&&!n){$('#nm').focus();return toast('Kirjuta oma nimi.')}
    me.name=n;me.role=r;save('kv-mina',{id:me.id,name:n});save('kv-liitus',{room,role:r});pbus?(hi(1),render()):connect()};
  $('#jm').onclick=()=>j('m');$('#jj').onclick=()=>j('j');
}
const hi=f=>me.role&&pbus.send('p',{t:'hi',id:me.id,name:me.name,role:me.role,first:f?1:0});
const actP=(a,x)=>pbus.send('p',{t:'act',id:me.id,a,x,oid:a==='adj'||a==='kick'||a==='reset'||a==='set'?undefined:G.st});
function connect(){
  pbus=Bus(room,['s','j'],(m,t)=>{
    if(t==='j'){ansJ=m;return render()}
    if(!m.ph||(G&&G.e===m.e&&m.n<=G.n))return;
    G=m;lastS=Date.now();
    if(m.cur&&m.cur.sub==='open'&&openAt.oid!==m.cur.oid){openAt={oid:m.cur.oid,t:performance.now()-(m.cur.el>1200?m.cur.el:0)};sent='';if(navigator.vibrate)try{navigator.vibrate(40)}catch(e){}}
    render()},()=>hi(1));
  setInterval(()=>{hi();render()},4000);render();
  const wl=()=>{if(navigator.wakeLock&&!document.hidden)navigator.wakeLock.request('screen').catch(()=>{})};wl();addEventListener('pointerdown',wl,{once:true});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){wl();hi(1)}});
  app.addEventListener('pointerdown',e=>{if(e.target.closest('#bz')){e.preventDefault();buzz()}});
  app.addEventListener('contextmenu',e=>{if(e.target.closest('#bz'))e.preventDefault()});
  app.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
    if(a==='role'){me.role=null;save('kv-liitus',{});return joinForm()}
    if(a==='adjt'){adjOpen=!adjOpen;return render()}
    if(a==='reset'){if(Date.now()-askT>6000){askT=Date.now();setTimeout(render,6100);return render()}askT=0;adjOpen=false}
    if(a==='stk'||a==='fstk'){const v=Number($('#stk').value);if($('#stk').value===''||isNaN(v))return toast('Kirjuta panus numbrina.');
      a==='stk'?actP('stake',v):pbus.send('p',{t:'fin',id:me.id,stake:v});return}
    if(a==='va'){const t=$('#va').value.trim();if(!t)return toast('Kirjuta vastus.');pbus.send('p',{t:'va',id:me.id,oid:G.cur.oid,txt:t,done:1});return}
    if(a==='fan'){pbus.send('p',{t:'fin',id:me.id,txt:$('#fan').value,done:1});return}
    actP(a,b.dataset.x?JSON.parse(b.dataset.x):null)});
  let ft;app.addEventListener('keydown',e=>{if(e.key==='Enter'){const b={va:'va',fan:'fan',stk:null}[e.target.id];if(b)$('[data-a='+b+']').click()}});
  app.addEventListener('input',e=>{if(e.target.id==='va'){const oid=G.cur.oid;clearTimeout(ft);ft=setTimeout(()=>G.cur&&G.cur.oid===oid&&G.cur.sub==='ans'&&pbus.send('p',{t:'va',id:me.id,oid,txt:e.target.value}),200)}if(e.target.id==='fan'){clearTimeout(ft);ft=setTimeout(()=>pbus.send('p',{t:'fin',id:me.id,txt:e.target.value}),300)}});
}
function buzz(){
  const c=G&&G.cur;if(!c)return;const now=performance.now();
  if(c.sub==='read'){early=now+1000;render();setTimeout(render,1020);return}
  if(c.sub!=='open'||now<early||sent===c.oid||c.out.includes(me.id))return;
  const ms=now-openAt.t,oid=c.oid;sent=oid;const s=()=>pbus.send('p',{t:'b',id:me.id,oid,ms});s();
  setTimeout(()=>{if(G.cur&&G.cur.oid===oid&&G.cur.sub==='open')s()},250);
  if(navigator.vibrate)try{navigator.vibrate(80)}catch(e){}render();
}
const B=(a,t,k,x)=>`<button data-a="${a}" class="${k||''}"${x!==undefined?` data-x="${esc(JSON.stringify(x))}"`:''}>${esc(t)}</button>`;
const pn=id=>{const p=G.pl.find(p=>p.id===id);return p?esc(p.name):'Mängija'};
const rankL=()=>`<div class="rk">${G.pl.slice().sort((a,b)=>b.score-a.score).map(p=>`<div class="${p.id===me.id?'me':''}"><span>${esc(p.name)}</span><b>${p.score}</b></div>`).join('')}</div>`;
function mini(){return`<div class="mini" style="grid-template-columns:repeat(${G.b.length},1fr)" lang="et">${G.b.map(k=>`<div>${esc(k.n)}</div>`).join('')}${[0,1,2,3,4].map(i=>G.b.map((k,j)=>k.v[i]?B('pick',k.v[i],'',[j,i]):'<button disabled aria-label="Mängitud"></button>').join('')).join('')}</div>`}
function ctl(j){const c=G.cur;if(G.ph==='q')return({read:`<div class="row">${B('open','Ava nupud kohe')}${B('show','Näita vastust','b2')}</div>`,open:B('show','Keegi ei tea, näita vastust','b2'),
    ans:j?`<div class="row">${B('right','Õige','ok')}${B('wrong','Vale','no')}</div>`:'',check:`<div class="row">${B('right','Õige','ok')}${B('wrong','Vale','no')}</div>`,
    done:B('next','Edasi')+(j?'':c.tr.filter(t=>t.txt&&c.out.includes(t.id)&&c.win!==t.id).map(t=>B('fix','Loe õigeks: '+(G.pl.find(p=>p.id===t.id)||{name:''}).name+' „'+t.txt+'“','b2',t.id)).join('')),stake:j?B('stake','Jäta panuseks '+c.v,'b2'):''})[c.sub];
  if(G.ph==='fs')return j?B('next','Ära oota teisi, edasi','b2'):'';if(G.ph==='fq')return j?B('next','Aeg läbi','b2'):'';
  if(G.ph==='fj')return`<div class="row">${B('right','Õige','ok')}${B('wrong','Vale','no')}</div>`;if(G.ph==='end')return B('again','Uus mäng');
  if(G.ph==='lobby')return B('start','Alusta mängu')+`<div class="row">${B('set',G.rounds===2?'2 vooru':'1 voor','b2','rounds')}${B('set',G.auto?'Nupud avab taimer':'Nupud avab juht','b2','auto')}</div>`;return''}
function render(){
  if(!me.role)return;let h;const J=me.role==='j';
  if(!G)h=`<div class="ph"><h1>Ühendan…</h1><p>${pbus.up()?'Ootan telekat. Kontrolli, et mäng oleks telekas lahti.':'Loon ühendust.'}</p>${B('role','Tagasi','b2')}</div>`;
  else if(J&&G.juht&&G.juht!==me.id){me.role=null;save('kv-liitus',{});return joinForm('Mängujuht on juba olemas. Liitu mängijana.')}
  else{const c=G.cur,my=G.pl.find(p=>p.id===me.id),solo=!G.juht&&!J;
    h=`<div class="ph"><div class="top"><span>${J?'Mängujuht':esc(me.name)}</span><b>${J||!my?'':my.score}</b></div>`+(Date.now()-lastS>12000?'<p class="box">Ühendus telekaga katkes. Proovin uuesti.</p>':'');
    const mine=c&&c.ans===me.id,cc=J||solo?ctl(J):'';
    if(G.ph==='lobby')h+=`<h1>${J?'Sina juhid':'Oled mängus!'}</h1><p>${J?'Alusta, kui kõik nimed on telekas näha.':solo?'Kui kõik on liitunud, vajutage „Alusta mängu“.':'Ootame, kuni mängujuht alustab.'}</p>`+(G.note?`<p class="box">${esc(G.note)}</p>`:'')+cc+B('role','Muuda nime või rolli','b2');
    else if(G.ph==='board'){const pk=G.pl.find(p=>p.id===G.pick),can=J||G.pick===me.id||(solo&&!(pk&&pk.on));h+=`<h2>${G.pick===me.id?'Sina valid küsimuse':'Valib '+pn(G.pick)}</h2>`+(can?mini():rankL())}
    else if(G.ph==='q'){
      if(c.sub==='stake')h+=mine?`<h1>Hõbevillak!</h1><p>${esc(c.cat)}. Vastad ainult sina. Panus 5 kuni ${c.max}.</p><input id="stk" type="number" inputmode="numeric" min="5" max="${c.max}" aria-label="Panus">${B('stk','Panusta')}`:`<h2>Hõbevillak: ${pn(c.ans)} valib panuse</h2>`;
      else h+=`<p>${esc(c.cat)}, ${c.v}</p><h2>${esc(c.q)}</h2>`;
      if(J&&c.sub!=='stake')h+=`<div class="box">Õige vastus<div class="ans">${esc(ansJ.st===G.st?ansJ.a:c.a||'…')}</div></div>`;else if(c.a)h+=`<div class="box ans">${esc(c.a)}</div>`;
      if(c.sub==='ans'||c.sub==='check')h+=solo&&mine&&c.sub==='ans'?`<h1>Sina vastad!</h1><input id="va" maxlength="60" autocomplete="off" autocorrect="off" enterkeyhint="send" placeholder="Kirjuta vastus siia" aria-label="Sinu vastus">${B('va','Vasta')}<p>Aega on 30 sekundit. Väike kirjaviga ei loe.</p>`:`<h1>${mine?'Vasta kõva häälega!':'Vastab '+pn(c.ans)}</h1>`;
      if(c.sub==='done')h+=`<h1>${c.win?(c.win===me.id?'Õige! +'+c.v:pn(c.win)+' sai '+c.v):'Keegi ei saanud punkte'}</h1>`;
      if(!J&&(c.sub==='read'||c.sub==='open')){const out=c.out.includes(me.id),e=performance.now()<early;
        h+=`<button id="bz" class="buzz ${out?'':e?'early':sent===c.oid?'sent':c.sub==='open'?'on':''}" ${out?'disabled':''}>${out?'Juba vastasid':e?'Liiga vara!':sent===c.oid?'Vajutatud':c.sub==='open'?'VAJUTA!':'Oota…'}</button>`}
      h+=cc}
    else if(G.ph==='fs'){const inn=G.f.ord.includes(me.id);h+=`<h1>Finaal</h1><h2>${esc(G.f.t)}</h2>`+(!J&&inn&&!G.f.st.includes(me.id)?`<p>Panusta 0 kuni ${my?my.score:0} punkti.</p><input id="stk" type="number" inputmode="numeric" min="0" aria-label="Panus">${B('fstk','Panusta')}`:`<p>${J?'Mängijad panustavad.':inn?'Panus tehtud. Ootame teisi.':'Finaalis mängivad need, kellel on üle 0 punkti.'}</p>`)+(J||!inn||G.f.st.includes(me.id)?cc:'')}
    else if(G.ph==='fq'){const inn=G.f.ord.includes(me.id);h+=`<h2>${esc(G.f.q)}</h2>`+(!J&&inn&&!G.f.dn.includes(me.id)?`<input id="fan" maxlength="60" autocomplete="off" aria-label="Sinu vastus" placeholder="Sinu vastus">${B('fan','Vastus valmis')}`:`<p>Ootame vastuseid.</p>`)+cc}
    else if(G.ph==='fj'){const id=G.f.ord[G.f.i];h+=`<p>${esc(G.f.q)}</p><div class="box ans">${esc(G.f.a)}</div><h2>${pn(id)}: ${esc(G.f.an[id]||'(vastamata)')}</h2>`+cc}
    else if(G.ph==='end'){const r=G.pl.slice().sort((a,b)=>b.score-a.score);h+=`<h1>${r[0]&&r[0].id===me.id?'Sina võitsid!':r[0]?'Võitis '+esc(r[0].name):'Mäng läbi'}</h1>`+cc}
    if((J||(solo&&!(mine&&c.sub!=='done')))&&G.ph!=='lobby'){h+=J?`<div class="row">${B('undo','Võta tagasi','b2')}${B('adjt',adjOpen?'Sulge':'Punktid ja muu','b2')}</div>`:`<p class="more">${B('adjt',adjOpen?'Sulge':'Punktid ja muu','lk')}</p>`;
      if(adjOpen)h+=`<div>${J?'':B('undo','Võta viimane tagasi','b2')}${G.pl.map(p=>`<div class="pl ${p.on?'':'off'}"><span>${esc(p.name)}</span><span>${p.score}</span>${B('adj','−10','b2',[p.id,-10])}${B('adj','+10','b2',[p.id,10])}${p.on?'<span></span>':B('kick','Eemalda','no',p.id)}</div>`).join('')}${G.ph==='board'?B('skip','Lõpeta voor','b2'):''} ${B('reset',Date.now()-askT<6000?'Kindel? Vajuta uuesti':'Alusta algusest','no')}</div>`}
    h+='</div>'}
  paint(app,'p',h);const va=$('#va');if(va&&va!==lastVa){lastVa=va;va.focus()}
}
