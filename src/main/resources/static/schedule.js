const dayMs=86400000;
export function dateKey(date=new Date()) {
  return new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(date);
}

export function plusDays(date,days) {
  return new Date(Date.parse(date)+days*dayMs).toISOString().slice(0,10);
}

export function scheduled(plan,date) {
  if(plan.added.includes(date)) return true;
  if(date<plan.start||plan.excluded.includes(date)) return false;
  if(plan.days.length) return plan.days.includes(new Date(date).getUTCDay());
  return (Date.parse(date)-Date.parse(plan.start))%(plan.interval*dayMs)===0;
}

export function nextDate(plan,today,completed) {
  for(let day=today<plan.start?plan.start:today,i=0;i<366;i++,day=plusDays(day,1)){
    if(scheduled(plan,day)&&!completed.has(day)) return day;
  }
}

export function move(plan,from,to) {
  plan.added=plan.added.filter(day=>day!==from);
  if(from) plan.excluded.push(from);
  plan.added.push(to);
}
