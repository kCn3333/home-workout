import {dragHandle,reorderSession} from './reorder.js';
import {label,setupIcons} from './icons.js';
import {el,load,save,state,busy,archive,measurements,message,button} from './store.js';
import {active,edit,calendar,setupPlans} from './plans.js';
import {createPlayer,thumbnail} from './figure.js';
import * as training from './training.js';
import {fmt,tiles,report,setupStats} from './statistics.js';

const screens={home:'dash',work:'train',plans:'plansTab',stats:'statsTab'};
const selected=()=>state.session.items[state.session.index];
let stopped=matchMedia('(prefers-reduced-motion: reduce)').matches;
let player, displayedItem;

function show(page){
  if(page==='work'&&!state.session)page='home';
  if(page==='home'&&!active())page='plans';
  for(const [section,tab] of Object.entries(screens)){
    el(section).hidden=section!==page;
    el(tab).classList.toggle('on',section===page);
  }
  player?.destroy();
  player=displayedItem=null;
  if(page==='plans')edit();
  if(page==='home')calendar();
  if(page==='stats')report();
  if(page==='work')render();
  window.scrollTo(0,0);
}

function tick(){
  const session=state?.session;
  if(!session||el('work').hidden)return;
  const running=session.phase==='running';
  const rest=session.phase==='result'||session.last===session.index;
  const start=running?session.start:rest?session.end:0;
  el('clock').textContent=fmt(start?(session.pausedAt||Date.now())-start:0);
}
function animate(){
  const item=selected(), session=state.session;
  if(item!==displayedItem){
    player?.destroy();
    player=createPlayer(el('figure'),item);
    displayedItem=item;
  }
  const locked=!player.available || session.pausedAt || item.timed || training.complete(item) ||
    session.phase==='result' || (session.phase==='ready' && session.last===session.index);
  el('play').disabled=!!locked;
  if(locked)el('play').textContent=!player.available?'Brak animacji':item.timed?'Pozycja':'Wstrzymano';
  else if(stopped)label(el('play'),'play','Odtwórz');
  else label(el('play'),'pause','Pauza');
  if(locked || stopped)player.pause();
  else player.play();
}

function render(){
  const s=state.session,x=selected(),n=x.sets.length;
  const previous=training.lastResult(archive,x.id,x.occurrence);
  const ready=s.phase==='ready',result=s.phase==='result',done=training.complete(x);
  const locked=!ready||!!s.pausedAt;
  el('sessionName').textContent=s.name+' / '+s.variant;
  el('round').textContent=done?(x.skipped?'Pominięto':'Ukończono'):'Seria '+(n+1)+' / '+x.goal;
  el('title').textContent=x.name;
  el('muscle').textContent=x.muscle;
  el('tip').textContent=x.tip;
  el('pause').disabled=!ready;
  label(el('pause'), s.pausedAt ? 'play' : 'pause', s.pausedAt ? 'Wznów' : 'Pauza');
  el('skip').disabled=locked||done;
  el('finish').disabled=locked;
  el('clock').hidden=done;
  el('label').textContent=s.pausedAt?'Pauza':done?'Podsumowanie':!ready&&!result?
    'Czas serii'+(x.weights?' · '+x.kg+' kg':''):result||s.last===s.index?'Odpoczynek':'Gotowy do startu';
  el('history').hidden=!!n||!previous||!ready;
  const describe=row=>x.timed?fmt(row.ms):row.count+(x.weights?' × '+row.kg+' kg':' powt.');
  if(previous)el('prevSet').textContent='Ostatnio · '+previous.sets.map(describe).join(' / ');
  el('field').hidden=done||(!result&&(!ready||!x.weights));
  el('fieldlabel').textContent=result?(x.sides?'Powtórzenia na stronę':'Powtórzenia'):'Jedna hantla (kg)';
  const input=el('amount');
  Object.assign(input,{value:result?'':x.kg||'',min:result?0:0.01,max:result?9999:999,
    step:result?1:'any',placeholder:'—',inputMode:result?'numeric':'decimal'});
  input.setAttribute('aria-label',el('fieldlabel').textContent);
  input.oninput=()=>{el('note').hidden=result||!training.increase({...x,kg:+input.value},previous)};
  el('note').title='Próg '+x.goal+' × '+x.threshold+' · możesz zwiększyć ciężar';
  input.oninput();
  el('action').disabled=!!s.pausedAt;
  el('action').classList.toggle('stop',s.phase==='running');
  const primary = el('action');
  if (done && s.items.every(training.complete)) label(primary, 'flag', 'Zakończ trening');
  else if (done) label(primary, 'chevrons-right', 'Następne ćwiczenie');
  else if (ready) label(primary, 'play', 'Rozpocznij serię');
  else if (result) label(primary, 'check', 'Zapisz wynik');
  else label(primary, 'square', 'Zakończ serię');
  el('clock').classList.toggle('active',s.phase==='running');
  el('recap').hidden=!done;
  if(done){
    const rests=x.sets.filter(r=>r.rest>0);
    const metric=x.timed?training.work:x.weights?training.volume:training.reps;
    const change=previous?metric(x)-metric(previous):0;
    el('recap').innerHTML=tiles([
      ['Czas serii',fmt(training.work(x))],
      [x.timed?'Najdłuższa':x.sides?'Powt. / strona':'Powtórzenia',x.timed?fmt(Math.max(0,...x.sets.map(r=>r.ms))):training.reps(x)],
      ['Śr. przerwa',rests.length?fmt(training.rest(x)/rests.length):'—'],
      ['Serie',n+' / '+x.goal],['Objętość',x.weights?training.volume(x).toFixed(1)+' kg':'—'],
      ['Zmiana',previous?(change>0?'+':'')+(x.timed?Math.round(change/1000)+' s':x.weights?change.toFixed(1)+' kg':change+' powt.'):'—']
    ]);
  }
  el('results').replaceChildren();
  for(let i=0;i<x.goal;i++){
    const row=x.sets[i],prior=previous?.sets[i];
    const tile=button('',()=>correct(row,x));
    tile.className='set'+(i===n?' selected':'');
    tile.disabled=!row||locked;
    tile.innerHTML='<small>Seria '+(i+1)+'</small><br><b></b><br><span class="muted"></span>';
    tile.querySelector('b').textContent=row?describe(row):'—';
    tile.querySelector('span').textContent=row?fmt(row.ms)+(row.rest?' · '+fmt(row.rest):''):prior?'Było '+describe(prior):'';
    el('results').append(tile);
  }
  el('items').replaceChildren();
  el('status').textContent=training.total(s.items,y=>y.sets.length)+' / '+training.total(s.items,y=>y.goal)+' serii';
  s.items.forEach((y,i)=>{
    const b=button('',()=>select(i));
    b.className=i===s.index?'current':'';
    b.disabled=locked;
    b.innerHTML='<div><small></small><b></b></div>';
    const image=thumbnail(y);
    image.className='thumb';
    b.prepend(image);
    b.querySelector('small').textContent=(y.skipped?'Pominięto':training.complete(y)?'✓ ':i===s.index?'Wybrane · ':'')+y.sets.length+'/'+y.goal;
    b.querySelector('b').textContent=y.name;
    const card = document.createElement('div');
    card.className = 'session-card';
    const handle = dragHandle(card, y.name, async to => {
      if (busy || s.phase !== 'ready' || s.pausedAt) return;
      reorderSession(s, i, to);
      await save();
      render();
    });
    handle.disabled = locked || s.items.length < 2;
    card.append(handle,b);
    el('items').append(card);
  });
  tick();animate();
  if(result)input.focus();
}
async function correct(row,x){
  const value=prompt(x.timed?'Czas w sekundach':'Powtórzenia',x.timed?row.ms/1000:row.count);
  if(!value?.trim()||!Number.isFinite(+value)||+value<0||(!x.timed&&!Number.isInteger(+value)))return;
  const kg=x.weights?prompt('Jedna hantla (kg)',row.kg):0;
  if(x.weights&&!(+kg>0&&+kg<=999))return;
  if(x.timed)row.ms=Math.round(+value*1000);
  else row.count=+value;
  row.kg=+kg;
  await save();render();
}
async function select(i){
  if(state.session.phase!=='ready'||busy)return;
  state.session.index=i;
  await save();render();window.scrollTo(0,0);
}
async function finish(){
  const s=state.session;
  if(s.phase!=='ready'||s.pausedAt||busy)return;
  if(!s.items.some(x=>x.sets.length)){
    if(!confirm('Anulować pusty trening?'))return;
    state.session=null;await save();show('home');return;
  }
  if(!s.items.every(training.complete)&&!confirm('Zakończyć z niewykonanymi seriami?'))return;
  const plan=active();
  plan.next=(plan.variants.findIndex(v=>v.name===s.variant)+1)%plan.variants.length;
  plan.done.push(s.date);
  state.session=null;
  const at=Date.now();
  await save('workout',{...s,at,weight:measurements[0]?.values[0]??null,elapsed:Math.max(0,at-s.started-s.pausedMs)});
  show('stats');
}
async function action(){
  if(busy)return;
  const s=state.session,a=el('amount');
  if(training.complete(selected())){
    const index=s.items.findIndex(y=>!training.complete(y));
    return index<0?finish():select(index);
  }
  if(!el('field').hidden&&!a.reportValidity())return;
  if(s.phase==='ready')training.begin(s,+a.value,Date.now());
  else if(s.phase==='running')training.stop(s,Date.now());
  else training.record(s,+a.value);
  await save();render();
}

function setupWorkout(){
  el('action').onclick=action;
  el('play').onclick=()=>{stopped=!stopped;animate()};
  el('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
  document.onfullscreenchange = () => {
    if (document.fullscreenElement) label(el('full'), 'minimize', 'Wyjdź z pełnego ekranu');
    else label(el('full'), 'maximize', 'Pełny ekran');
  };
  el('pause').onclick=async()=>{training.pause(state.session,Date.now());await save();render()};
  el('finish').onclick=finish;
  el('skip').onclick=async()=>{selected().skipped=true;await save();render()};
  for(const [id,d] of [['plus',1],['minus',-1]])el(id).onclick=()=>{
    const a=el('amount');
    a.value=Math.max(0,+a.value+d*(state.session.phase==='result'?1:0.5));
    a.oninput();
  };
  document.onkeydown=e=>{
    if(el('work').hidden||busy||e.repeat)return;
    if((e.code==='Space'&&!['BUTTON','INPUT','SUMMARY'].includes(e.target.tagName))||
       (e.key==='Enter'&&e.target===el('amount'))){
      e.preventDefault();el('action').click();
    }
  };
  setInterval(tick,200);
}

try{
  setupIcons();
  await load();
  setupPlans(show);setupStats();setupWorkout();
  for(const [section,tab] of Object.entries(screens))el(tab).onclick=()=>{if(!busy)show(section)};
  show(state.session?'work':'home');
  document.querySelector('main').hidden=false;
}catch(error){
  console.error(error);
  message('Nie udało się otworzyć dziennika. Sprawdź połączenie z serwerem.');
}
