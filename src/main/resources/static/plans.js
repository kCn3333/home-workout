import {dragHandle,moveItem} from './reorder.js';
import {preview} from './preview.js';
import {label} from './icons.js';
import {el,state,archive,save,option,button,uid} from './store.js';
import {catalog,muscleGroups} from './catalog.js';
import {dateKey,plusDays,scheduled,nextDate,move} from './schedule.js';
import {thumbnail} from './figure.js';
import {startSession} from './training.js';

export const active=()=>state.plans.find(p=>p.id===state.active);
const library=()=>[...catalog,...state.custom];
let draft,variantIndex=0,selected=dateKey(),month=selected.slice(0,7)+'-01';
const definition=id=>({...library().find(x=>x.id===id),goal:3,threshold:15});

function newPlan(){
  return {
    id:uid(),name:'',start:dateKey(),time:'18:00',lead:30,notify:false,
    days:[],interval:2,done:[],added:[],excluded:[],next:0,
    variants:[{name:'1',items:[definition()]}]
  };
}

function addRow() {
  const items = draft.variants[variantIndex].items;
  items.push(definition());
  drawRoutine();
  el('routine').lastElementChild.querySelector('select').focus();
}

export function exerciseOptions() {
  const options = document.createDocumentFragment();
  for (const [name, exercises] of muscleGroups(library())) {
    const group = document.createElement('optgroup');
    group.label = name;
    for (const exercise of exercises) group.append(option(exercise.id, exercise.name));
    options.append(group);
  }
  return options;
}

function exerciseSelector(items, index, options) {
  const item = items[index];
  const select = document.createElement('select');
  select.required = true;
  select.setAttribute('aria-label', 'Ćwiczenie ' + (index + 1));
  select.append(option('', 'Wybierz ćwiczenie'));
  select.append(options.cloneNode(true));
  select.value = item.id || '';
  select.onchange = () => {
    items[index] = {...definition(select.value), goal:item.goal, threshold:item.threshold};
    drawRoutine();
    el('routine').children[index].querySelector('select').focus();
  };
  return select;
}

function drawRoutine(){
  const variants = draft.variants;
  el('variants').replaceChildren(...variants.map((v,i)=>option(i,'Zestaw '+v.name)));
  el('variants').value=variantIndex;
  const empty = !variants.length;
  el('variants').hidden = empty;
  el('deleteVariant').hidden = empty;
  el('addExercise').hidden = empty;
  el('editor').querySelector('[type=submit]').disabled = empty;
  el('routine').replaceChildren();
  if (empty) {
    el('routine').textContent = 'Dodaj zestaw, aby ułożyć trening.';
    el('library').inert = true;
    el('library').replaceChildren();
    return;
  }
  el('library').inert = false;
  const items = variants[variantIndex].items;
  const options = exerciseOptions();
  items.forEach((item,i)=>{
    const row=document.createElement('div');
    row.className='line';
    const number = document.createElement('span');
    number.textContent = i + 1;
    const handle = dragHandle(row, item.name || 'Ćwiczenie '+(i+1), moveTo);
    handle.disabled = items.length < 2;
    row.append(handle, number, exerciseSelector(items,i,options));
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
    function moveTo(index){
      if(items[index]){
        moveItem(items,i,index);
        drawRoutine();
      }
    }
    const up = button('↑',()=>moveTo(i-1));
    const down = button('↓',()=>moveTo(i+1));
    up.disabled = i === 0;
    down.disabled = i === items.length - 1;
    up.setAttribute('aria-label', 'Przesuń w górę');
    down.setAttribute('aria-label', 'Przesuń w dół');
    const remove = button('Usuń',()=>{
      items.splice(i,1);
      drawRoutine();
    });
    actions.append(up,down,remove);
    row.append(actions);
    el('routine').append(row);
  });
  drawLibrary();
}

function drawLibrary(){
  const target=el('library');
  target.replaceChildren();
  if (!draft.variants.length) return;
  const items=draft.variants[variantIndex].items;
  for (const [name, exercises] of muscleGroups(library(),el('search').value)) {
    const heading = document.createElement('h3');
    heading.textContent = name;
    target.append(heading);
    for (const item of exercises) target.append(libraryRow(item,items));
  }
}

function libraryRow(item,items) {
  const row = document.createElement('div');
  row.dataset.exercise = item.id;
  row.className = 'library-row';
  const b = button('', () => preview(item));
  b.setAttribute('aria-haspopup','dialog');
  const add = button('',()=>{
    const empty = items.findIndex(row=>!row.id);
    if (empty === -1) items.push(definition(item.id));
    else items[empty] = {...definition(item.id), goal:items[empty].goal};
    drawRoutine();
  });
  add.className = 'add-to-routine';
  add.setAttribute('aria-label','Dodaj: '+item.name);
  label(add,'plus','');
  b.className='exercise';
  b.innerHTML='<span><b></b><br><span class="muted"></span></span>';
  b.prepend(thumbnail(item));
  b.querySelector('b').textContent=item.name;
  b.querySelector('.muted').textContent=item.muscle;
  row.append(b,add);
  return row;
}

export function edit(plan=active()){
  draft=plan?structuredClone(plan):newPlan();
  variantIndex=0;
  const choices=state.plans.map(p=>option(p.id,p.name));
  const saved = state.plans.some(p=>p.id===draft.id);
  if (!saved) choices.push(option(draft.id,'Nowy plan'));
  el('deletePlan').hidden = !saved;
  el('duplicate').hidden = !saved;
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
      const row=button('',()=>preview(x));
      row.setAttribute('aria-haspopup','dialog');
      row.className='exercise';
      row.innerHTML='<span></span><b>'+x.goal+' ×</b>';
      row.prepend(thumbnail(x));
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
  el('search').oninput=()=>{
    drawLibrary();
    el('library').scrollTop=0;
  };
  el('create').onclick=()=>{
    edit(null);
    el('name').focus();
  };
  el('deletePlan').onclick=async()=>{
    const plan = state.plans.find(p=>p.id===draft.id);
    if (!plan) return;
    if (state.session?.planId===plan.id) return alert('Najpierw zakończ rozpoczęty trening.');
    if (!confirm('Usunąć plan „'+plan.name+'”? Historia treningów zostanie zachowana.')) return;
    state.plans = state.plans.filter(p=>p.id!==plan.id);
    if (state.active===plan.id) state.active=null;
    await save();
    edit(active() || state.plans[0] || null);
  };
  el('addExercise').onclick=addRow;
  el('duplicate').onclick=()=>edit({...structuredClone(draft),id:uid(),name:el('name').value+' (kopia)',next:0,done:[],added:[],excluded:[]});
  el('planPick').onchange=e=>edit(state.plans.find(p=>p.id===e.target.value));
  el('variants').onchange=e=>{variantIndex=+e.target.value;drawRoutine()};
  el('addVariant').onclick=()=>{
    const variants = draft.variants;
    let number = 1;
    while (variants.some(v=>v.name===String(number))) number++;
    const name=prompt('Nazwa zestawu', String(number))?.trim();
    if (!name) return;
    if (variants.some(v=>v.name===name)) return alert('Ta nazwa jest już zajęta.');
    variantIndex=variants.push({name,items:[definition()]})-1;
    drawRoutine();
  };
  el('deleteVariant').onclick=()=>{
    const variants=draft.variants;
    if (!confirm('Usunąć zestaw „'+variants[variantIndex].name+'” z edytowanego planu?')) return;
    variants.splice(variantIndex,1);
    // Keep the next scheduled variant when removing a preceding one.
    if (variantIndex < draft.next) draft.next--;
    if (draft.next >= variants.length) draft.next=0;
    variantIndex=Math.max(0, Math.min(variantIndex,variants.length-1));
    drawRoutine();
  };
  el('customForm').onsubmit=async e=>{
    e.preventDefault();
    const id=uid();
    state.custom.push({id,name:el('customName').value,muscle:el('customMuscle').value,
      tip:el('customTip').value,timed:el('type').value==='time',weights:+el('type').value||0});
    await save();e.target.reset();el('search').value='';drawRoutine();
    el('library').querySelector('[data-exercise="'+id+'"]')?.scrollIntoView({block:'center'});
  };
  el('editor').onsubmit=async e=>{
    e.preventDefault();
    if(state.session)return alert('Najpierw zakończ rozpoczęty trening.');
    if (!draft.variants.length) return;
    const invalid = draft.variants.findIndex(v=>!v.items.length || v.items.some(item=>!item.id));
    if (invalid !== -1) {
      variantIndex=invalid;
      drawRoutine();
      if (!draft.variants[invalid].items.length) addRow();
      el('editor').reportValidity();
      return;
    }
    el('name').value=el('name').value.trim();
    if (!el('name').reportValidity()) return;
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
