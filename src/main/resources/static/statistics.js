import {el,archive,measurements,option,save} from './store.js';
import {library} from './plans.js';
import {total,rest,work,volume,reps,energy} from './training.js';
import {dateKey} from './schedule.js';

const fields=['Masa','Wzrost','Talia','Klatka','Ramię','Udo','Biodra','Łydka'];
const unit=i=>+i?'cm':'kg';
const date=ms=>new Date(ms).toLocaleString('pl',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Warsaw'});
const num=value=>value.toLocaleString('pl',{maximumFractionDigits:2});
export const fmt=ms=>[Math.floor(ms/60000),Math.floor(ms/1000)%60].map(n=>String(n).padStart(2,'0')).join(':');
export const tiles=pairs=>pairs.map(([label,value])=>'<div><span>'+label+'</span><b>'+value+'</b></div>').join('');

function plot(){
  const target=el('chart');
  target.replaceChildren();
  const id=el('pick').value;
  const rows=[];
  for(const workout of archive){
    const matches=workout.items.filter(item=>item.id===id&&item.sets.length);
    if(!matches.length)continue;
    const x={...matches[0],sets:matches.flatMap(item=>item.sets)};
    const value=x.timed?work(x):x.weights?volume(x):reps(x);
    rows.push({at:workout.at,x,value});
  }
  const max=Math.max(1,...rows.map(r=>r.value));
  for(const {at,x,value} of rows){
    const bar=document.createElement('div');
    bar.className='bar';
    const result=x.timed?fmt(value):num(value)+(x.weights?' kg':' powt.');
    const sets=x.sets.map(s=>x.timed?fmt(s.ms):s.count+(x.weights?' × '+num(s.kg)+' kg':'')).join(' · ');
    bar.innerHTML='<div class="row"><span>'+date(at)+'</span><b>'+result+'</b></div>'+
      '<div class="track"><div style="width:'+100*value/max+'%;background:var(--g)"></div></div><span class="muted"></span>';
    bar.querySelector('.muted').textContent=sets;
    target.append(bar);
  }
  el('chartNote').textContent=rows.length?'':'Brak zapisanych wyników';
}

function history(){
  const target=el('archive');
  target.replaceChildren();
  for(const workout of archive){
    const details=document.createElement('details');
    const summary=document.createElement('summary');
    summary.textContent=[date(workout.at),workout.name,workout.variant,fmt(workout.elapsed),
      num(total(workout.items,volume))+' kg',workout.weight?'≈ '+energy(workout.elapsed,workout.weight)+' kcal':''].join(' · ');
    details.append(summary);
    for(const x of workout.items){
      const row=document.createElement('p');
      row.className='muted';
      row.textContent=x.name+' · '+x.sets.map(s=>x.timed?fmt(s.ms):s.count+(x.weights?' × '+num(s.kg)+' kg':' powt.')+' ('+fmt(s.ms)+')').join(' / ')+(x.skipped?' · pominięto':'');
      details.append(row);
    }
    target.append(details);
  }
  if(!archive.length)target.textContent='Brak zakończonych treningów';
}

function measurementsLog(){
  const i=+el('metric').value;
  const rows=measurements.filter(m=>m.values[i]!=null);
  const target=el('measureLog');
  target.replaceChildren();
  rows.forEach((m,j)=>{
    const row=document.createElement('div');
    row.className='row line';
    const delta=m.values[i]-rows[j+1]?.values[i];
    row.textContent=date(m.at)+' · '+num(m.values[i])+' '+unit(i)+(j+1<rows.length?'  ('+(delta>0?'+':'')+num(delta)+')':'');
    target.append(row);
  });
  if(!rows.length)target.textContent='Brak pomiarów';
}

export function report(){
  const runs=archive.filter(a=>a.date===dateKey());
  const all=runs.flatMap(a=>a.items);
  const kcal=met=>runs.length&&runs.every(a=>a.weight)?'≈ '+total(runs,a=>energy(a.elapsed,a.weight,met)):'—';
  el('progress').textContent=total(all,x=>x.sets.length)+' serii';
  el('totals').innerHTML=tiles([
    ['Czas treningów',fmt(total(runs,r=>r.elapsed))],['Czas serii',fmt(total(all,work))],
    ['Przerwy w ćwiczeniach',fmt(total(all,rest))],['Objętość',num(total(all,volume))+' kg'],
    ['Powtórzenia¹',total(all,reps)],['Treningi',runs.length],
    ['Kcal ogółem',kcal(3.5)],['Kcal aktywne',kcal(2.5)]
  ])+'<span class="muted" style="grid-column:1/-1">¹ Jednostronne liczone na stronę. Dane po zakończeniu treningu.</span>';
  const items=library();
  el('pick').replaceChildren(...items.map(x=>option(x.id,x.name)));
  const last=archive[0]?.items.find(x=>x.sets.length);
  if(last)el('pick').value=last.id;
  plot();history();measurementsLog();
}

export function setupStats(){
  fields.forEach((name,i)=>{
    const label=document.createElement('label');
    label.textContent=name+' ('+unit(i)+')';
    const input=document.createElement('input');
    Object.assign(input,{id:'m'+i,type:'number',step:0.1,inputMode:'decimal',min:0.1,max:999,required:i===0,
      value:measurements[0]?.values[i]??''});
    label.append(input);
    el('inputs').append(label);
    el('metric').append(option(i,name));
  });
  el('metric').onchange=measurementsLog;
  el('pick').onchange=plot;
  el('form').onsubmit=async e=>{
    e.preventDefault();
    const values=fields.map((_,i)=>+el('m'+i).value||null);
    await save('measurement',{at:Date.now(),values});
    measurementsLog();
    el('saved').textContent='Zapisano · '+date(measurements[0].at);
  };
  el('form').oninput=()=>el('saved').textContent='';
}
