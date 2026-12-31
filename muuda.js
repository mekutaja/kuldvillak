'use strict';
// Küsimuste muutmine. Salvestab sellesse seadmesse; saab saata telekasse või kopeerida GitHubi.
function startEdit(){
  let p;const st=()=>{save('kv-pakk',packText(p));save('kv-pakk-v',2)},clean=s=>s.replace(/[|\n]/g,'/');
  const draw=()=>{app.innerHTML=`<div class="ed"><h1>Muuda küsimusi</h1><p>Muudatused salvestuvad kohe sellesse seadmesse. Mängu pääseb teema, milles on 5 küsimust.</p>
  <div class="tools"><button data-e="add">Lisa teema</button><button class="b2" data-e="tv">Ava mäng</button><button class="b2" data-e="copy">Kopeeri GitHubi jaoks</button><button class="b2" data-e="orig">Taasta algsed</button></div>
  <div class="tools"><input id="rc" maxlength="5" placeholder="Mängu kood" aria-label="Mängu kood telekast" autocapitalize="characters"><button data-e="send">Saada telekasse</button></div>
  ${p.cats.map((c,i)=>`<section><div class="hd"><input data-c="${i}" value="${esc(c.n)}" aria-label="Teema nimi" placeholder="Teema nimi"><select data-w="${i}" aria-label="Kas teema on mängus">${[['','Juhuslik'],['+','Kindlasti'],['-','Väljas']].map(o=>`<option value="${o[0]}"${o[0]===c.w?' selected':''}>${o[1]}</option>`).join('')}</select></div>
  ${[0,1,2,3,4].map(k=>{const x=c.qs[k]||{q:'',a:''};return`<div class="qa"><b>${(k+1)*10}</b><input data-q="${i},${k},q" value="${esc(x.q)}" placeholder="Küsimus" aria-label="Küsimus"><input data-q="${i},${k},a" value="${esc(x.a)}" placeholder="Vastus" aria-label="Vastus"></div>`}).join('')}<button class="b2" data-e="del" data-i="${i}">Kustuta teema</button></section>`).join('')}
  <h2>Finaali küsimused</h2>${p.fin.map((f,i)=>`<section>${['t','q','a'].map(k=>`<input data-f="${i},${k}" value="${esc(f[k])}" style="margin-bottom:6px" aria-label="${{t:'Teema',q:'Küsimus',a:'Vastus'}[k]}" placeholder="${{t:'Teema',q:'Küsimus',a:'Vastus'}[k]}">`).join('')}</section>`).join('')}<button class="b2" data-e="addf">Lisa finaali küsimus</button></div>`};
  app.addEventListener('input',e=>{const d=e.target.dataset,v=clean(e.target.value);
    if(d.c)p.cats[d.c].n=v;else if(d.w!==undefined)p.cats[d.w].w=v;
    else if(d.q){const[i,k,f]=d.q.split(',');const qs=p.cats[i].qs;while(qs.length<=k)qs.push({q:'',a:''});qs[k][f]=v}
    else if(d.f){const[i,k]=d.f.split(',');p.fin[i][k]=v}else return;st()});
  app.addEventListener('click',e=>{const b=e.target.closest('[data-e]');if(!b)return;const a=b.dataset.e;
    if(a==='add'){p.cats.unshift({n:'Uus teema',w:'+',qs:[]});st();draw()}
    if(a==='addf'){p.fin.push({t:'',q:'',a:''});draw()}
    if(a==='del'||a==='orig'){if(b.dataset.s!=='1'){b.dataset.s='1';b.textContent='Kindel? Vajuta uuesti';return}
      if(a==='del'){p.cats.splice(b.dataset.i,1);st();draw()}else{try{localStorage.removeItem('kv-pakk')}catch(e){}origText().then(t=>{p=parsePack(t);draw();toast('Algsed küsimused on tagasi.')})}}
    if(a==='tv')location.hash='tv';
    if(a==='copy')navigator.clipboard.writeText(packText(p)).then(()=>toast('Kopeeritud. Kleebi GitHubis faili kysimused.txt.'),()=>toast('Kopeerimine ei õnnestunud.'));
    if(a==='send'){const r=$('#rc').value.trim().toUpperCase();if(!/^[A-Z]{5}$/.test(r))return toast('Kirjuta telekast 5-täheline kood.');
      const id=rid(12);let done=false;const s=()=>{if(!done)bb.send('p',{t:'pack',id,txt:packText(p)})};
      const bb=Bus(r,['s'],m=>{if(m.to===id&&!done){done=true;toast(m.ack?'Telekas sai küsimused kätte!':'Telekas ei võtnud vastu. Mäng ei tohi käia ja vaja on vähemalt 6 täis teemat.');setTimeout(()=>bb.end(),300)}},s);
      toast('Saadan…');setTimeout(()=>{if(!done){done=true;bb.end();toast('Telekas ei vastanud. Kontrolli koodi.')}},12000)}});
  getPack().then(x=>{p=x;draw()}).catch(()=>toast('Küsimusi ei õnnestunud laadida.'));
}
