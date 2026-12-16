import test from 'node:test';
import assert from 'node:assert/strict';
import {catalog,muscleGroups} from '../src/main/resources/static/catalog.js';
import * as t from '../src/main/resources/static/training.js';

function session(id) {
  const item={...catalog.find(x=>x.id===id),goal:3,threshold:15};
  return t.startSession({id:1},{items:[item]},'2026-12-15',[],100);
}

test('30 different movements',()=>{
  assert.equal(new Set(catalog.map(x=>x.id)).size,30);
});
test('rest starts before input and excludes manual pause',()=>{
  const s=session('row');
  t.begin(s,10,1000);
  t.stop(s,31000);
  t.record(s,12);
  t.pause(s,41000);
  t.pause(s,51000);
  t.begin(s,12,101000);
  t.stop(s,131000);
  t.record(s,8);
  assert.equal(t.volume(s.items[0]),432);
  assert.equal(t.rest(s.items[0]),60000);
  assert.equal(t.work(s.items[0]),60000);
  assert.throws(()=>t.record(s,8));
});
test('plank ends without repetitions',()=>{
  const s=session('plank');
  t.begin(s,0,500); t.stop(s,60500);
  assert.equal(t.work(s.items[0]),60000);
  assert.equal(s.phase,'ready');
});
test('push-ups do not add weight volume',()=>{
  const s=session('push');
  t.begin(s,0,500);t.stop(s,2000);t.record(s,8);
  assert.equal(t.volume(s.items[0]),0);
  assert.equal(t.reps(s.items[0]),8);
});
test('increase only at same load after complete 3x15',()=>{
  const item=session('curl').items[0];
  item.kg=10;
  const previous={sets:Array(3).fill({count:15,kg:10})};
  assert.ok(t.increase(item,previous));
  item.kg=11;
  assert.ok(!t.increase(item,previous));
});
test('calories require body mass',()=>{
  assert.equal(t.energy(2700000,80),210);
  assert.equal(t.energy(2700000,null),null);
});

import {renderer} from '../src/main/resources/static/motion/render.js';
import {pose,views} from '../src/main/resources/static/motion/pose.js';
import {sub,length} from '../src/main/resources/static/motion/geometry.js';

test('joint constraints preserve limb lengths throughout every repetition',()=>{
  for(const {id} of catalog) {
    assert.ok(views[id],id);
    for(let i=0;i<=20;i++) {
      const body=pose(id,i/20);
      const check=(a,b,cm)=>assert.ok(Math.abs(length(sub(a,b))-cm)<.05,id+' at '+i);
      for(const {base,elbow,hand} of body.arms) {
        check(base,elbow,31);
        check(elbow,hand,33);
      }
      for(const {socket,knee,ankle} of body.legs) {
        check(socket,knee,43);
        check(knee,ankle,42);
      }
    }
  }
});

test('each exercise renders and only static holds stay still',()=>{
  const draw=renderer(120);
  for(const item of catalog) {
    const start=draw(item,0).slice();
    const end=draw(item,1);
    assert.ok(start.some(Boolean) && end.some(Boolean),item.id);
    assert.equal(start.every((v,i)=>v===end[i]),!!item.timed,item.id);
  }
});

import {scheduled,nextDate,move} from '../src/main/resources/static/schedule.js';
test('move one date across DST without shifting the rotation',()=>{
  const plan={days:[],start:'2026-03-27',interval:2,added:[],excluded:[]};
  move(plan,'2026-03-29','2026-03-28');
  assert.ok(!scheduled(plan,'2026-03-29'));
  assert.ok(scheduled(plan,'2026-03-28'));
  assert.equal(nextDate(plan,'2026-03-28',new Set(['2026-03-28'])),'2026-03-31');
});

test('repeated exercises keep independent previous weights',()=>{
  const curl=catalog.find(x=>x.id==='curl');
  const history=[{items:[
    {id:'curl',sets:[{kg:12}]},
    {id:'curl',occurrence:1,sets:[{kg:8}]}
  ]}];
  const workout=t.startSession({id:1},{items:[curl,curl]},'2026-12-15',history,100);
  assert.deepEqual(workout.items.map(x=>x.kg),[12,8]);
});

import {reorderSession} from '../src/main/resources/static/reorder.js';
test('reordering a session keeps the active exercise, results and rest timer together',()=>{
  const completed = {id:'row',sets:[{kg:10,count:12}]};
  const current = {id:'curl',sets:[]};
  const session = {items:[completed,current,{id:'press'}],index:1,last:0,end:5000};
  reorderSession(session,0,2);
  assert.equal(session.items[session.index],current);
  assert.equal(session.items[session.last],completed);
  assert.equal(session.end,5000);
  assert.equal(session.items[2].sets[0].count,12);
});

test('group by primary muscle without changing the order of the input',()=>{
  const items=[...catalog,{name:'Arnoldki',muscle:'barki, triceps'}];
  const before=items.slice();
  const groups=new Map(muscleGroups(items));
  assert.deepEqual([...groups.keys()],['Barki','Biceps','Brzuch','Klatka piersiowa','Łydki','Plecy','Pośladki','Triceps','Uda']);
  assert.equal(groups.get('Barki')[0].name,'Arnoldki');
  assert.equal(groups.get('Barki').length,6);
  assert.equal(new Set([...groups.values()].flat()).size,items.length);
  assert.deepEqual(items,before);
  assert.deepEqual(muscleGroups(items,' biceps ').map(([group])=>group),['Biceps','Plecy']);
});
