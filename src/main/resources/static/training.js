export const total = (rows, value) => rows.reduce((acc,row)=>acc+value(row),0);
export const reps = item => total(item.sets, s=>s.count);
export const volume = item => total(item.sets, s=>s.count*s.kg*item.weights*(item.sides?2:1));
export const work = item => total(item.sets, s=>s.ms);
export const rest = item => total(item.sets, s=>s.rest);
export const complete = item => item.skipped || item.sets.length >= item.goal;

export function increase(item, previous) {
  if (!item.weights || !previous || previous.sets.length < item.goal) return false;
  return previous.sets.every(s=>s.kg===item.kg && s.count>=item.threshold);
}

export function startSession(plan, variant, date, archive, now) {
  const occurrences = new Map();
  const items = variant.items.map(definition=>{
    const occurrence = occurrences.get(definition.id) ?? 0;
    occurrences.set(definition.id, occurrence + 1);
    const previous = lastResult(archive,definition.id,occurrence);
    const kg = previous?.sets.at(-1)?.kg ?? 0;
    return {...definition, occurrence, sets:[], kg};
  });
  return {planId:plan.id, name:plan.name, variant:variant.name, date, items,
          index:0, started:now, pausedMs:0, phase:'ready'};
}

export function lastResult(archive,id,occurrence=0) {
  for (const workout of archive) {
    const row=workout.items.find(x=>x.id===id && (x.occurrence ?? 0)===occurrence && x.sets.length);
    if(row) return row;
  }
}

export function begin(session,kg,now) {
  const item=session.items[session.index];
  if(session.phase!=='ready'||complete(item)||session.pausedAt) throw Error('Seria niedostępna');
  if(item.weights && !(kg>0 && kg<=999)) throw Error('Podaj ciężar hantli');
  item.kg=item.weights?kg:0;
  session.start=now;
  session.gap=session.last===session.index?Math.max(0,now-session.end):0;
  session.phase='running';
}

export function stop(session,now) {
  if(session.phase!=='running') throw Error('Brak aktywnej serii');
  session.end=now;
  session.phase='result';
  if(session.items[session.index].timed) record(session,0);
}

export function record(session,count) {
  const item=session.items[session.index];
  if(session.phase!=='result'||!Number.isInteger(count)||count<0||count>9999)
    throw Error('Sprawdź liczbę powtórzeń');
  item.sets.push({kg:item.kg,count,ms:Math.max(0,session.end-session.start),rest:session.gap});
  session.last=session.index;
  session.phase='ready';
}

export function pause(session,now) {
  if(session.phase!=='ready') return;
  if(!session.pausedAt) session.pausedAt=now;
  else {
    const delta=now-session.pausedAt;
    session.pausedMs+=delta;
    if(session.end) session.end+=delta;
    delete session.pausedAt;
  }
}

export function energy(ms,weight,met=3.5) {
  return weight ? Math.round(ms*weight*met/3600000) : null;
}
