import {label} from './icons.js';
import {el,state,archive,save,option,button,uid} from './store.js';
import {catalog} from './catalog.js';
import {dateKey,plusDays,scheduled,nextDate,move} from './schedule.js';
import {illustration} from './figure.js';
import {startSession} from './training.js';

export const active=()=>state.plans.find(p=>p.id===state.active);
export const library=()=>[...catalog,...state.custom];
let draft,variantIndex=0,selected=dateKey(),month=selected.slice(0,7)+'-01';
const definition=id=>({...library().find(x=>x.id===id),goal:3,threshold:15});

function newPlan(){
  return {
    id:uid(),name:'FBW',start:dateKey(),time:'18:00',lead:30,notify:false,
    days:[],interval:2,done:[],added:[],excluded:[],next:0,
    variants:[
      {name:'A',items:['squat','press','row','curl','plank'].map(definition)},
      {name:'B',items:['dead','push','raise','hammer','fly'].map(definition)}
    ]
  };
}

function drawRoutine(){
  el('variants').replaceChildren(...draft.variants.map((v,i)=>option(i,'Zestaw '+v.name)));
  el('variants').value=variantIndex;
  const items=draft.variants[variantIndex].items;
  el('routine').replaceChildren();
  items.forEach((item,i)=>{
    const row=document.createElement('div');
    row.className='line';
    row.textContent=item.name;
    const actions=document.createElement('div');
    actions.className='row';
    function field(name,key,max){
      const label=document.createElement('label');
      label.textContent=name+' ';
      const input=document.createElement('input');
      Object.assign(input,{type:'number',min:1,max,value:item[key],required:true});
      input.onchange=()=>{
        item[key]=input.checkValidity()?+input.value:item[key];
        input.value=item[key];
      };
      label.append(input);
      actions.append(label);
    }
    field('Serie','goal',20);
    if(item.weights) field('Próg ↑','threshold',200);
    function swap(index){
      if(items[index]){
        [items[i],items[index]]=[items[index],items[i]];
        drawRoutine();
      }
    }
    actions.append(button('↑',()=>swap(i-1)),button('↓',()=>swap(i+1)),
      button('Usuń',()=>{items.splice(i,1);drawRoutine()}));
    row.append(actions);
    el('routine').append(row);
  });
  drawLibrary();
}

function drawLibrary(){
  const target=el('library');
  target.replaceChildren();
  const items=draft.variants[variantIndex].items;
  for(const item of library()){
    const text=item.name+' '+item.muscle;
    if(!text.toLowerCase().includes(el('search').value.toLowerCase())) continue;
    const added=items.some(x=>x.id===item.id);
    const b=button('',()=>{items.push(definition(item.id));drawRoutine()});
    b.className='exercise';
    b.disabled=added;
    b.innerHTML=illustration(item)+'<span><b></b><br><span class="muted"></span></span><i>'+(added?'✓':'+')+'</i>';
    b.querySelector('b').textContent=item.name;
    b.querySelector('.muted').textContent=item.muscle;
    b.title=item.tip;
    target.append(b);
  }
}

export function edit(plan=active()){
  draft=plan?structuredClone(plan):newPlan();
  variantIndex=0;
  const choices=state.plans.map(p=>option(p.id,p.name));
  if(!state.plans.some(p=>p.id===draft.id)) choices.push(option(draft.id,'Nowy plan'));
  el('planPick').replaceChildren(...choices);
  el('planPick').value=draft.id;
  for(const key of ['name','start','time','interval','lead']) el(key).value=draft[key];
  el('notify').checked=draft.notify;
  el('days').replaceChildren();
  ['Pn','Wt','Śr','Cz','Pt','So','Nd'].forEach((text,i)=>{
    const label=document.createElement('label');
    label.textContent=text;
    const box=document.createElement('input');
    const day=(i+1)%7;
    Object.assign(box,{type:'checkbox',checked:draft.days.includes(day),value:day});
    label.append(box);
    el('days').append(label);
  });
  drawRoutine();
}

function completedDates(plan){
  return new Set(archive.filter(x=>x.planId===plan.id).map(x=>x.date));
}

export function calendar(){
  const plan=active();
  if(!plan)return;
  const done=completedDates(plan);
  el('planTitle').textContent=plan.name;
  el('month').textContent=new Date(month).toLocaleDateString('pl',{month:'long',year:'numeric',timeZone:'UTC'});
  const week=el('week');
  week.innerHTML='Pn Wt Śr Cz Pt So Nd'.split(' ').map(x=>'<small>'+x+'</small>').join('')+
    '<i></i>'.repeat((new Date(month).getUTCDay()+6)%7);
  for(let day=month;day.slice(0,7)===month.slice(0,7);day=plusDays(day,1)){
    const key=day;
    const b=button(Number(day.slice(-2)),()=>{selected=key;calendar()});
    b.classList.toggle('planned',scheduled(plan,day));
    b.classList.toggle('today',day===dateKey());
    b.classList.toggle('chosen',day===selected);
    b.classList.toggle('done',done.has(day));
    week.append(b);
  }
  const next=nextDate(plan,dateKey(),done);
  el('dateText').textContent=new Date(selected).toLocaleDateString('pl',{dateStyle:'full',timeZone:'UTC'});
  el('variant').replaceChildren(...plan.variants.map((v,i)=>option(i,'Zestaw '+v.name)));
  el('variant').value=plan.next;
  el('variant').onchange=()=>{
    const list=el('list');
    list.replaceChildren();
    for(const x of plan.variants[+el('variant').value].items){
      const row=document.createElement('div');
      row.className='exercise';
      row.innerHTML=illustration(x)+'<span></span><b>'+x.goal+' ×</b>';
      row.querySelector('span').textContent=x.name;
      list.append(row);
    }
  };
  el('variant').onchange();
  label(el('go'), 'play', state.session ? 'Wznów trening' : 'Rozpocznij dzisiaj');
  el('go').hidden=!state.session&&selected!==dateKey();
  el('move').hidden=!!state.session||selected<dateKey()||scheduled(plan,selected)||!next;
  label(el('move'), 'calendar-clock', 'Przenieś tutaj trening z ' + next);
  el('move').onclick=async()=>{move(plan,next,selected);await save();calendar()};
  el('omit').hidden=!!state.session||done.has(selected)||!scheduled(plan,selected);
  el('omit').onclick=async()=>{
    plan.added=plan.added.filter(x=>x!==selected);
    plan.excluded.push(selected);
    await save();calendar();
  };
}

export function setupPlans(show){
  el('search').oninput=drawLibrary;
  el('create').onclick=()=>edit(null);
  el('duplicate').onclick=()=>edit({...structuredClone(draft),id:uid(),name:el('name').value+' (kopia)',next:0,done:[],added:[],excluded:[]});
  el('planPick').onchange=e=>edit(state.plans.find(p=>p.id===e.target.value));
  el('variants').onchange=e=>{variantIndex=+e.target.value;drawRoutine()};
  el('addVariant').onclick=()=>{
    const name=prompt('Nazwa zestawu',String.fromCharCode(65+draft.variants.length))?.trim();
    if(!name||draft.variants.some(v=>v.name===name))return;
    variantIndex=draft.variants.push({name,items:[]})-1;drawRoutine();
  };
  el('deleteVariant').onclick=()=>{
    if(draft.variants.length<2||!confirm('Usunąć ten zestaw z planu?'))return;
    draft.variants.splice(variantIndex,1);variantIndex=0;drawRoutine();
  };
  el('customForm').onsubmit=async e=>{
    e.preventDefault();
    state.custom.push({id:uid(),name:el('customName').value,muscle:el('customMuscle').value,
      tip:el('customTip').value,timed:el('type').value==='time',weights:+el('type').value||0});
    await save();e.target.reset();el('search').value='';drawLibrary();el('library').scrollTop=el('library').scrollHeight;
  };
  el('editor').onsubmit=async e=>{
    e.preventDefault();
    if(state.session)return alert('Najpierw zakończ rozpoczęty trening.');
    if(draft.variants.some(v=>!v.items.length))return alert('Dodaj ćwiczenia do każdego zestawu.');
    for(const k of ['name','start','time'])draft[k]=el(k).value;
    for(const k of ['interval','lead'])draft[k]=+el(k).value;
    draft.notify=el('notify').checked;
    draft.days=[...el('days').querySelectorAll(':checked')].map(b=>+b.value);
    draft.next%=draft.variants.length;
    state.plans=state.plans.filter(p=>p.id!==draft.id).concat(draft);
    state.active=draft.id;
    await save();show('home');
  };
  for(const [id,n] of [['prev',-1],['next',1]])el(id).onclick=()=>{
    const date=new Date(month);
    date.setUTCMonth(date.getUTCMonth()+n);
    month=date.toISOString().slice(0,10);calendar();
  };
  el('go').onclick=async()=>{
    if(!state.session){
      const plan=active();
      state.session=startSession(plan,plan.variants[+el('variant').value],dateKey(),archive,Date.now());
      await save();
    }
    show('work');
  };
}
