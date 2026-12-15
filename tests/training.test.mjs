import test from 'node:test';
import assert from 'node:assert/strict';
import {catalog} from '../src/main/resources/static/catalog.js';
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

import {illustration} from '../src/main/resources/static/figure.js';
test('each movement has a static pose and finite animation coordinates',()=>{
  for(const item of catalog) {
    for(const p of [0,.5,1]) assert.doesNotMatch(illustration(item,p),/NaN|undefined/);
    if(!item.timed) assert.notEqual(illustration(item,0),illustration(item,1),item.id);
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
