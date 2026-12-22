import test from 'node:test';
import assert from 'node:assert/strict';
import {act,createGame} from './engine.ts';
import {effectiveLoadout} from './progression.ts';
import {readSave,writeSave} from './save.ts';
import {DAY_RUSH_IDS,RUSH_RULE_LIMIT,SHIFTS,tryRushMove,runRush,rushBest,rushOpen,rushFocus,rushRecord,recordRush,type RushId,type Ticket,type RushBook} from './cafe-rush.ts';

const gold='due - walk - (cups === 1 ? 3 : 0)';

test('independent exhaustive schedules prove all waits are attainable, non-unique and minimal',()=>{
 for(const id of DAY_RUSH_IDS){
  if(id==='day')continue;
  const shift=SHIFTS[id];
  const waits:number[]=[];
  const enumerate=(pending:readonly Ticket[],t:number,sum:number)=>{
   if(!pending.length){waits.push(sum);return;}
   for(const ticket of pending){
    const ready=t+ticket.cups;
    if(ready+ticket.walk<=ticket.due)enumerate(pending.filter(el=>el!==ticket),ready,sum+ready+ticket.walk);
   }
  };
  enumerate(shift.tickets,0,0);
  assert.ok(waits.length>1,id+' has several valid queues');
  assert.equal(Math.min(...waits),shift.target,id);
  assert.ok(Math.max(...waits)>shift.target,id+' can be improved after a clear');
 }
});

test('the receipt rail uses stable ties, actual brew times and concurrent handoffs',()=>{
 const baseline=runRush('bus','0').run!;
 assert.deepEqual(baseline.shifts[0].served.map(x=>x.stop),['bookshop','bus','flowers']);
 assert.deepEqual(baseline.shifts[0].served.map(x=>x.arrival),[3,4,6]);
 assert.equal(baseline.onTime,2);
 const rain=runRush('rain','due - walk').run!;
 assert.equal(rain.onTime,4);
 assert.equal(rain.wait,29);
 assert.equal(rain.perfect,false);
 assert.deepEqual(rain.shifts[0].served.map(x=>x.arrival),[9,6,6,8]);
 assert.deepEqual(rain.shifts[0].served.map(x=>x.start),[0,3,5,6]);
 assert.equal(runRush('rain','due - walk + 2 * cups').run?.perfect,true);
});

test('the ticket in focus follows a late stop, an on-time rescue and the biggest time saving',()=>{
 const first=runRush('bus','0').run!.shifts[0];
 const served=runRush('bus','cups').run!.shifts[0];
 assert.equal(rushFocus(first).ticket.stop,'bus');
 const bus=rushFocus(served,first);
 assert.equal(bus.ticket.stop,'bus');
 assert.equal(bus.position,1);
 assert.equal(bus.before?.arrival,4);
 assert.equal(bus.ticket.arrival,1);
 assert.equal(bus.rescued,true);
 const late=runRush('rain','cups').run!.shifts[0];
 const saved=runRush('rain','due - walk').run!.shifts[0];
 const faster=runRush('rain',gold).run!.shifts[0];
 assert.equal(rushFocus(late,first).ticket.stop,'clinic');
 assert.equal(rushFocus(late,first).before,undefined,'never compare the same stop across shifts');
 assert.equal(rushFocus(saved,late).rescued,true);
 assert.equal(rushFocus(faster,saved).ticket.stop,'bakery');
 const other=rushFocus(faster,saved,'flowers');
 assert.equal(other.ticket.stop,'flowers');
 assert.equal(other.position,3);
 assert.equal(other.before?.arrival,6);
 assert.equal(other.ticket.arrival,7);
 assert.equal(other.rescued,false);
 assert.equal(rushFocus(faster,saved,'bookshop').ticket.stop,'bakery');
});

test('record messages only celebrate a first clear or a strictly better successful run',()=>{
 const rain=runRush('rain','due - walk').run!,fast=runRush('rain',gold).run!,late=runRush('rain','cups').run!;
 assert.equal(rushRecord(late),null);
 assert.equal(rushRecord(late,fast),null,'a shorter wait with a late delivery is not a record');
 assert.deepEqual(rushRecord(rain),{first:true,saved:0});
 assert.deepEqual(rushRecord(fast,rain),{first:false,saved:1});
 assert.equal(rushRecord(rain,rain),null);
 assert.equal(rushRecord(rain,fast),null);
 assert.deepEqual(rushRecord(runRush('day',gold).run!,runRush('day','due - walk').run!),{first:false,saved:2});
});

test('observing and replaying cannot clear a shift, several different rules can',()=>{
 for(const id of DAY_RUSH_IDS){
  for(const same of ['0','1','42','cups - cups','due / due'])assert.equal(runRush(id,same).run?.passed,false,id+' constant '+same);
  for(const rule of ['due - walk','(due - walk) / 2',gold]){
   const result=runRush(id,rule);
   assert.equal(result.problem,null,rule);
   assert.ok(result.run?.passed,id+' '+rule);
  }
  assert.equal(runRush(id,gold).run?.perfect,true,id);
 }
 assert.equal(runRush('bus','cups').run?.passed,true);
 assert.equal(runRush('rain','cups').run?.passed,false);
 assert.equal(runRush('rain','due').run?.passed,false);
 assert.equal(runRush('day',gold).run?.count,13);
 assert.equal(runRush('day',gold).run?.wait,95);
});

test('bad expressions explain a retry and never replace the saved record',()=>{
 const old=recordRush({},'bus','cups');
 for(const bad of ['','  ','x','cups +','1/0','cups < due','return 0;','cups // due','"hi"','1'.repeat(RUSH_RULE_LIMIT+1)]){
  assert.ok(runRush('bus',bad).problem,bad);
  assert.deepEqual(recordRush(old,'bus',bad),old);
 }
 assert.equal(runRush('bus','cupps').problem,'name');
 assert.equal(runRush('bus','cups +').problem,'syntax');
 assert.equal(runRush('bus','true').problem,'number');
 assert.equal(runRush('bus','0').problem,null);
 assert.equal(rushBest({bus:{last:'0',best:'0'}},'bus'),null);
 assert.equal(recordRush(undefined,'bad' as RushId,'cups'),undefined);
});

test('a clean shift unlocks a stamp, faster code beats it, and a retry cannot erase it',()=>{
 let book:RushBook={};
 assert.equal(rushOpen(book,'day'),false);
 assert.equal(recordRush(book,'day',gold),book);
 book=recordRush(book,'bus','due - cups')!;
 assert.equal(rushBest(book,'bus')?.wait,11);
 book=recordRush(book,'bus','cups')!;
 book=recordRush(book,'bus','0')!;
 assert.deepEqual(book.bus,{last:'0',best:'cups'});
 assert.equal(rushBest(book,'bus')?.wait,10);
 book=recordRush(book,'rain','due - walk')!;
 book=recordRush(book,'festival','due - walk')!;
 assert.equal(rushOpen(book,'day'),true);
 assert.equal(rushBest(recordRush(book,'day',gold),'day')?.perfect,true);
});

test('opening, full-edition and save boundaries protect the main story and rewards',()=>{
 const request={type:'career-rush' as const,id:'bus' as const,source:'cups'};
 const fresh=createGame();
 assert.equal(act(fresh,request).gameplay.career.rush,undefined);
 assert.deepEqual(readSave(JSON.stringify(fresh)).gameplay.career,fresh.gameplay.career);
 fresh.completed=[0,1,2];fresh.mission=2;
 const opened=act(fresh,{type:'celebrate-opening'});
 assert.equal(act(opened,request,'demo').gameplay.career.rush,undefined);
 const result=act(act(opened,request),request);
 assert.deepEqual(result.completed,opened.completed);
 assert.deepEqual(result.gameplay.career.completed,[]);
 assert.equal(result.credits,opened.credits);assert.equal(result.xp,opened.xp);
 assert.equal(result.gameplay.career.rush?.bus?.best,'cups');
 let raw='';
 writeSave({setItem:(_key,value)=>{raw=value;}},result);
 assert.equal(rushBest(readSave(raw).gameplay.career.rush,'bus')?.perfect,true);
 const corrupt=JSON.parse(raw);
 corrupt.gameplay.career.rush.bus.last='0'.repeat(RUSH_RULE_LIMIT+1);
 assert.throws(()=>readSave(JSON.stringify(corrupt)));
 corrupt.gameplay.career.rush={bogus:{last:'0'}};
 assert.throws(()=>readSave(JSON.stringify(corrupt)));
});

test('the two optional records require real solutions and never replace a chosen track or leak into the demo',()=>{
 const game=createGame();
 game.completed=[0,1,2];game.mission=2;game.xp=10000;
 const song=(id:string)=>({type:'equip-loadout' as const,slot:'bgm' as const,id});
 const rush=(id:RushId,source='due - walk')=>({type:'career-rush' as const,id,source});
 let s=act(act(game,{type:'celebrate-opening'}),song('synthwave'));
 const track=()=>effectiveLoadout(s).bgm;
 assert.equal(track(),'synthwave');
 s=act(act(s,rush('bus','0')),song('window-seat'));
 assert.equal(track(),'synthwave');
 s=act(s,rush('rain'));
 assert.equal(track(),'synthwave');
 assert.equal(effectiveLoadout(act(s,song('window-seat'),'demo')).bgm,'synthwave');
 s=act(s,song('window-seat'));
 assert.equal(track(),'window-seat');
 assert.equal(effectiveLoadout(s,'demo').bgm,'lofi');
 s=act(s,song('last-stop'));
 assert.equal(track(),'window-seat');
 s=act(act(s,rush('bus')),rush('festival'));
 s=act(s,song('last-stop'));
 assert.equal(track(),'window-seat');
 s=act(act(s,rush('day')),song('last-stop'));
 assert.equal(track(),'last-stop');
 s=act(s,rush('day','0'));
 let raw='';
 writeSave({setItem:(_key,value)=>{raw=value;}},s);
 s=readSave(raw);
 assert.equal(track(),'last-stop');
 s.gameplay.career.rush!.day!.best='0';
 assert.equal(track(),'lofi','score flags or bad saved expressions grant no music');
 s.gameplay.career.rush!.day!.best=gold;
 assert.equal(track(),'last-stop');
 delete s.gameplay.career.rush!.rain;
 assert.equal(track(),'lofi','one forged day cannot skip its prerequisite shifts');
});

test('moving a paper ticket cannot issue a stamp, clear the real bus, or replace the code',()=>{
 const book=recordRush({},'bus','0');
 const live=runRush('bus',book!.bus!.last).run!;
 const before=JSON.stringify({book,live});
 const original=live.shifts[0];
 const trial=tryRushMove(original,'bus',-1);
 assert.notEqual(trial,original);
 assert.equal(trial.onTime,3);
 assert.equal(trial.wait,11);
 assert.deepEqual(trial.served.map(t=>[t.stop,t.arrival]),[['bus',1],['bookshop',4],['flowers',6]]);
 assert.deepEqual(tryRushMove(trial,'bus',1),original);
 assert.equal(tryRushMove(trial,'bus',-1),trial);
 assert.equal(tryRushMove(trial,'flowers',1),trial);
 assert.equal(tryRushMove(trial,'clinic',1),trial);
 assert.equal(JSON.stringify({book,live}),before);
 assert.equal(rushBest(book,'bus'),null);
 assert.equal(live.passed,false);
 assert.equal(runRush('bus','cups').run?.perfect,true);
});

test('rehearsing a new order reproduces real schedules including a returning courier',()=>{
 for(const key of Object.keys(SHIFTS) as (keyof typeof SHIFTS)[]){
  const before=runRush(key,'0').run!.shifts[0];
  for(const formula of ['cups','due - walk','walk + cups','due + cups + 2*walk']){
   const live=runRush(key,formula).run!.shifts[0];
   let trial=before;
   for(const [i,ticket] of live.served.entries()){
    const from=trial.served.findIndex(row=>row.stop===ticket.stop);
    for(let step=from;step>i;step--)trial=tryRushMove(trial,ticket.stop,-1);
   }
   assert.deepEqual(trial.served,live.served.map(row=>({...row,score:0})));
   assert.equal(trial.onTime,live.onTime);
   assert.equal(trial.wait,live.wait);
  }
 }
});
