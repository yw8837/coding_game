import test from 'node:test';
import assert from 'node:assert/strict';
import {act,createGame} from './engine.ts';
import {effectiveLoadout} from './progression.ts';
import {readSave,writeSave} from './save.ts';
import {
 DAY_RUSH_IDS,NIGHT_RUSH_IDS,SHIFTS,runRush,rushOpportunity,rushBest,rushOpen,recordRush,stampEarned,shiftIds,
 type RushBook,type RushId,type Ticket,
} from './cafe-rush.ts';

const dayRule='due - walk';
const quick='cups + due + walk';
const alternate='due + cups + 2 * walk';

test('a combined run reports the current shift and full run separately, with no victory prompt for a partial pass',()=>{
 const clear=runRush('night','2 * cups + 2 * due + walk').run!;
 assert.equal(clear.wait,124);
 const part=rushOpportunity(clear,clear.shifts[0]);
 assert.equal(part.local,9);
 assert.equal(part.overall,18);
 assert.equal(part.missing,null);
 assert.equal(clear.shifts.reduce((n,shift)=>n+(rushOpportunity(clear,shift).local??0),0),part.overall);
 const retry=runRush('night','walk').run!;
 assert.ok(!retry.passed);
 const underTest=rushOpportunity(retry,retry.shifts[0]);
 assert.equal(underTest.missing,'gallery');
 assert.equal(underTest.overall,null);
 assert.equal(rushOpportunity(retry,retry.shifts[1]).local,null);
 const best=runRush('night',alternate).run!;
 assert.deepEqual(rushOpportunity(best,best.shifts[2]),{overall:0,local:0,missing:null});
});

test('the lone rider must return, while the counter can already start another order',()=>{
 const trial=runRush('last-bus',dayRule).run!;
 assert.equal(trial.onTime,2);
 assert.deepEqual(trial.shifts[0].served.map(x=>[x.stop,x.ready,x.departure,x.arrival]),[
  ['clinic',4,4,7],['bookshop',7,10,14],['bus',8,18,19],
 ]);
 assert.equal(trial.shifts[0].served[2].due,16);
 assert.equal(runRush('last-bus','walk').run!.wait,25);
 assert.equal(runRush('last-bus','walk').run!.passed,true);
 assert.equal(runRush('gallery','walk').run!.passed,false);
 assert.equal(runRush('gallery','cups + walk').run!.passed,true);
 assert.equal(runRush('night-clinic','cups + walk').run!.passed,false);
 const daylight=runRush('day',dayRule).run!;
 assert.equal(daylight.count,13);
 assert.equal(daylight.wait,97);
 assert.ok(daylight.shifts.every(row=>row.served.every(t=>t.departure===t.ready)));
});

test('an independent minute-by-minute courier simulation finds multiple feasible queues in each night scene',()=>{
 const schedule=(items:Ticket[])=>{
  let nextDrink=0,nextRide=0,wait=0;
  for(const item of items){
   nextDrink+=item.cups;
   while(nextRide<nextDrink)nextRide++;
   for(let n=0;n<item.walk;n++)nextRide++;
   if(nextRide>item.due)return null;
   wait+=nextRide;
   for(let n=0;n<item.walk;n++)nextRide++;
  }
  return wait;
 };
 const checks=shiftIds('night').map(key=>{
  const times:number[]=[];
  const visit=(made:Ticket[],remaining:readonly Ticket[])=>{
   if(!remaining.length){
    const elapsed=schedule(made);
    if(elapsed!==null)times.push(elapsed);
    return;
   }
   for(const pick of remaining)visit([...made,pick],remaining.filter(item=>item!==pick));
  };
  visit([],SHIFTS[key].tickets);
  assert.equal(Math.min(...times),SHIFTS[key].target);
  assert.ok(Math.max(...times)>SHIFTS[key].target);
  return times.length;
 });
 assert.deepEqual(checks,[2,4,4]);
});

test('real night orders carry new constraints but accept different strategies',()=>{
 for(const id of NIGHT_RUSH_IDS){
  for(const unchanged of ['0','12','cups - cups','due - walk','due - walk - (cups === 1 ? 3 : 0)']){
   assert.equal(runRush(id,unchanged).run?.passed,false,id+' '+unchanged);
  }
  assert.equal(runRush(id,quick).run?.perfect,true);
  assert.equal(runRush(id,alternate).run?.perfect,true);
 }
 for(const expr of ['cups','due','walk','cups + walk','due + walk'])assert.equal(runRush('night',expr).run?.passed,false);
 const night=runRush('night',quick).run!;
 assert.equal(night.count,12);
 assert.equal(night.onTime,12);
 assert.equal(night.wait,106);
 const clear=runRush('night','2 * cups + 2 * due + walk').run!;
 assert.equal(clear.passed,true);
 assert.equal(clear.wait,124);
 assert.equal(clear.perfect,false);
});

test('a returning player can keep all day stamps, earn the evening scene and replay without changing story rewards',()=>{
 let book:RushBook={};
 for(const id of NIGHT_RUSH_IDS)assert.equal(recordRush(book,id,quick),book);
 for(const id of DAY_RUSH_IDS)book=recordRush(book,id,dayRule)!;
 const started=createGame();
 started.mission=2;
 started.completed=[0,1,2];
 let state=act(started,{type:'celebrate-opening'});
 state.gameplay.career.rush=book;
 const loaded=()=>{
  let value='';
  writeSave({setItem:(_key,v)=>{value=v;}},state);
  return readSave(value);
 };
 state=loaded();
 const before=state;
 const equip={type:'equip-loadout' as const,slot:'theme' as const,id:'afterhours'};
 const play=(id:RushId,source=quick)=>({type:'career-rush' as const,id,source});
 assert.equal(rushOpen(book,'night'),false);
 assert.equal(rushOpen(book,'last-bus'),true);
 assert.equal(effectiveLoadout(act(state,equip)).theme,'default');
 assert.equal(stampEarned({...book,night:{last:quick,best:quick}},'night'),false);
 assert.equal(act(state,play('last-bus'),'demo').gameplay.career.rush?.['last-bus'],undefined);
 for(const id of shiftIds('night'))state=act(state,play(id));
 assert.equal(effectiveLoadout(act(state,equip)).theme,'default');
 state=act(state,play('night',alternate));
 assert.equal(effectiveLoadout(state).theme,'default','no surprise equipment changes');
 state=act(state,equip);
 state=act(state,play('night','0'));
 state=loaded();
 assert.equal(effectiveLoadout(state).theme,'afterhours');
 assert.equal(effectiveLoadout(state,'demo').theme,'default');
 assert.equal(state.gameplay.career.rush!.night!.last,'0');
 assert.equal(rushBest(state.gameplay.career.rush,'night')!.wait,106);
 assert.equal(state.gameplay.career.rush!.day!.best,dayRule);
 assert.equal(state.credits,before.credits);
 assert.equal(state.xp,before.xp);
 assert.deepEqual(state.gameplay.career.completed,before.gameplay.career.completed);
 delete state.gameplay.career.rush!.rain;
 assert.equal(effectiveLoadout(state).theme,'default','forged night stamps cannot bypass day shifts');
});
