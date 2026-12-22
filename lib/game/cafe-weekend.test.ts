import assert from 'node:assert/strict';
import test from 'node:test';
import {act,createGame} from './engine.ts';
import {readSave,writeSave} from './save.ts';
import {
 DAY_RUSH_IDS,NIGHT_RUSH_IDS,recordRush,runRush,rushBest,rushOpen,stampEarned,tryRushMove,
 type RushBook,type Ticket,
} from './cafe-rush.ts';
import {WEEKEND_LIMIT,WEEKEND_SHIFTS,weekendShifts} from './cafe-weekend.ts';

/** Independent tick simulation. A minute of brewing and a minute on the bike
 * can pass at the same time. No production clock or scoring rule is reused. */
function cost(queue:readonly Ticket[],solo:boolean){
 let minute=0,brewing=0,courier=0,wait=0;
 for(const order of queue){
  brewing+=order.cups;
  while(minute<brewing||(solo&&courier>0)){
   minute++;
   courier=Math.max(0,courier-1);
  }
  const arrives=minute+order.walk;
  if(arrives>order.due)return Infinity;
  courier=order.walk*2;
  wait+=arrives;
 }
 return wait;
}
function permutations(items:readonly Ticket[]):Ticket[][]{
 return items.length===0?[[]]:items.flatMap(item=>
  permutations(items.filter(other=>other!==item)).map(tail=>[item,...tail]));
}

test('weekend requires an observable change of strategy but permits nineteen distinct winning schedules',()=>{
 let same=0,ways=[0],unconstrained=0;
 for(const [day,night] of [[weekendShifts['sat-day'],weekendShifts['sat-night']],[weekendShifts['sun-day'],weekendShifts['sun-night']]]){
  assert.deepEqual(day.tickets,night.tickets);
  assert.equal(day.solo,false);
  assert.equal(night.solo,true);
  const schedules=permutations(day.tickets);
  const mornings=schedules.map(q=>cost(q,false)),evenings=schedules.map(q=>cost(q,true));
  assert.equal(Math.min(...mornings),day.target);
  assert.equal(Math.min(...evenings),night.target);
  same+=Math.min(...mornings.map((m,i)=>m+evenings[i]));
  unconstrained+=day.target+night.target;
  ways=ways.flatMap(n=>mornings.flatMap(a=>evenings.map(b=>n+a+b))).filter(Number.isFinite);
 }
 assert.equal(same,129);
 assert.equal(unconstrained,121);
 assert.equal(WEEKEND_LIMIT,124);
 assert.equal(ways.filter(total=>total<=WEEKEND_LIMIT).length,19);
 assert.ok(same>WEEKEND_LIMIT);
});

const best='solo ? walk : cups';
const first='solo ? due : cups';

test('timeliness, the weekend total and the optional record are different milestones',()=>{
 const late=runRush('weekend','cups').run!;
 assert.equal(late.count,14);
 assert.equal(late.onTime,10);
 const almost=runRush('weekend','walk').run!;
 assert.equal(almost.onTime,14);
 assert.equal(almost.wait,129);
 assert.equal(almost.passed,false);
 assert.equal(almost.perfect,false);
 const clear=runRush('weekend',first).run!;
 assert.equal(clear.wait,124);
 assert.equal(clear.passed,true);
 assert.equal(clear.perfect,false);
 assert.deepEqual(clear.shifts.map(s=>s.id),WEEKEND_SHIFTS);
 for(const [source,expected] of [[best,121],['solo ? walk : 2 * cups + walk',122],['cups + (solo ? 2 : 0) * walk',121]] as const){
  const run=runRush('weekend',source).run!;
  assert.equal(run.passed,true);
  assert.equal(run.wait,expected);
  assert.equal(run.perfect,expected===121);
  for(const shift of run.shifts){
   const trial=tryRushMove(shift,shift.served[0].stop,1);
   const simulated=cost(trial.served,weekendShifts[shift.id as keyof typeof weekendShifts].solo);
   assert.equal(trial.onTime===trial.served.length?trial.wait:Infinity,simulated);
  }
 }
 assert.equal(runRush('weekend','solo').problem,'number');
 assert.equal(runRush('weekend','Solo ? 0 : cups').problem,'name');
 assert.equal(runRush('weekend','solo ? 1 / 0 : cups').problem,'number');
 assert.equal(runRush('bus',best).problem,'name','ordinary shifts keep their original scope');
});

test('weekend records require night delivery, survive replay and cannot replace campaign rewards',()=>{
 const initial=createGame();
 initial.completed=[0,1,2];initial.mission=2;
 let state=act(initial,{type:'celebrate-opening'});
 const play=(source:string)=>({type:'career-rush' as const,id:'weekend' as const,source});
 let book:RushBook={};
 assert.equal(recordRush(book,'weekend',best),book);
 for(const id of DAY_RUSH_IDS)book=recordRush(book,id,'due - walk')!;
 assert.equal(rushOpen(book,'weekend'),false);
 for(const id of NIGHT_RUSH_IDS)book=recordRush(book,id,'due + cups + 2 * walk')!;
 assert.equal(rushOpen(book,'weekend'),true);
 state.gameplay.career.rush=book;
 const before=state;
 const loaded=()=>{
  let raw='';
  writeSave({setItem:(_k,value)=>{raw=value;}},state);
  return readSave(raw);
 };
 state=loaded();
 assert.equal(state.gameplay.career.rush!.weekend,undefined);
 assert.equal(act(state,play(best),'demo').gameplay.career.rush!.weekend,undefined);
 state=act(state,play('walk'));
 assert.equal(stampEarned(state.gameplay.career.rush,'weekend'),false);
 state=act(state,play(first));
 assert.equal(rushBest(state.gameplay.career.rush,'weekend')?.wait,124);
 state=act(act(act(state,play(best)),play('0')),play('badName'));
 state=loaded();
 const saved=state.gameplay.career.rush!;
 assert.deepEqual(saved.weekend,{last:'0',best});
 assert.equal(stampEarned(saved,'weekend'),true);
 assert.equal(rushBest(saved,'weekend')?.wait,121);
 assert.equal(state.xp,before.xp);
 assert.equal(state.credits,before.credits);
 assert.deepEqual(state.gameplay.career.completed,before.gameplay.career.completed);
 assert.deepEqual(state.completed,before.completed);
 delete saved.gallery;
 assert.equal(stampEarned(saved,'weekend'),false);
 assert.equal(rushOpen(saved,'weekend'),false);
});
