export const el=id=>document.getElementById(id);
export const archive=[],measurements=[];
export let state,revision,busy=false;
const url='/api/v1/journal';

export function message(text) {
  const alert = el('error');
  alert.textContent = text.trim();
  alert.hidden = !alert.textContent;
}

export async function load() {
  const response=await fetch(url,{cache:'no-store'});
  if(!response.ok) throw Error('Błąd odczytu bazy');
  const {snapshot,entries}=await response.json();
  state=JSON.parse(snapshot.document);
  revision=snapshot.revision;
  for(const entry of entries){
    const target=entry.kind==='workout'?archive:measurements;
    target.push(JSON.parse(entry.document));
  }
}

export async function save(kind=null,entry=null) {
  busy=true;
  document.querySelector('main').inert=true;
  el('sync').textContent='Zapisywanie…';
  try {
    const response=await fetch(url,{
      method:'PUT',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({revision,state,kind,entry})
    });
    if(!response.ok) throw Error();
    revision=await response.json();
    if(entry) (kind==='workout'?archive:measurements).unshift(entry);
    el('sync').textContent='Zapisano';
    message('');
  } catch {
    message('Nie potwierdzono zapisu. Sprawdź połączenie i odśwież stronę, aby wczytać stan z serwera.');
    document.querySelector('header').inert=true;
    throw Error('Save failed');
  }
  busy=false;
  document.querySelector('main').inert=false;
}

export function option(value,text) {
  return new Option(text,value);
}

export function button(text,onClick) {
  const b=document.createElement('button');
  b.type='button';
  b.textContent=text;
  b.onclick=onClick;
  return b;
}

export function uid(){
  return crypto.getRandomValues(new Uint32Array(4)).join('-');
}
