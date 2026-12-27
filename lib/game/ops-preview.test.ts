import assert from 'node:assert/strict';
import test from 'node:test';
import {OPS_JOBS,opsJob} from './ops-content.ts';
import {OPS_REPLAYS,opsSceneJob,outcome,sameResult,firstDifference,column,firstMissedCase,menuFitsBoard} from './ops-preview.ts';

test('the two client replays use exactly the tested data, without rewriting the job',()=>{
 for(const job of OPS_JOBS){
  const snapshot=JSON.stringify(job),cases=new Set();
  const labels=OPS_REPLAYS[job.scene];
  assert.equal(labels.length,job.data.length-1,job.id);
  for(const lang of ['ko','en','ja','zh'] as const){
   assert.ok(labels.every(label=>label[lang].trim()));
   assert.notEqual(labels[0][lang],labels[1][lang]);
  }
  for(const index of [-1,0,0.5,NaN,3])assert.equal(opsSceneJob(job,true,index),job);
  for(const index of [0,1,2]){
   assert.equal(opsSceneJob(job,false,index),job,'unverified code only sees the original data');
   const example=opsSceneJob(job,true,index);
   assert.equal(example.data[0],job.data[index]);
   const goal=outcome(example,example.reference);
   assert.equal(goal.ok,true,job.id);
   cases.add(JSON.stringify(goal.lines));
   assert.equal(sameResult(example,goal,goal),true);
   const starter=outcome(example,example.files[job.main]);
   assert.equal(sameResult(example,starter,goal),false,job.id+' #'+index);
  }
  assert.equal(cases.size,3);
  assert.equal(JSON.stringify(job),snapshot);
 }
});

test('receipt feedback identifies the first wrong line, including a missing or extra line',()=>{
 const job=opsJob('bakery-receipts')!,goal=outcome(job,job.reference);
 const wrong=outcome(job,job.files[job.main]);
 assert.deepEqual(firstDifference(job,wrong,goal),{expected:'Croissant x3 = 10,500',received:'Croissant x3 = 3,503'});
 const short={...goal,lines:goal.lines.slice(0,-1)};
 assert.deepEqual(firstDifference(job,short,goal),{expected:goal.lines.at(-1),received:null});
 assert.deepEqual(firstDifference(job,goal,short),{expected:null,received:goal.lines.at(-1)});
 const error=outcome(job,'print(1 / 0)');
 assert.equal(sameResult(job,error,goal),false);
 assert.equal(firstDifference(job,error,goal),null,'runtime errors have their own explanation');
});

test('unordered SQL scenes accept aliases and row permutations, but label extra and missing items',()=>{
 const job=opsJob('cafe-menu')!,goal=outcome(job,job.reference);
 const actual=outcome(job,'SELECT name AS drink, price AS cost FROM menu WHERE 1 = available ORDER BY name DESC;');
 assert.equal(sameResult(job,actual,goal),true);
 assert.equal(column(actual,['price'],1),1);
 const wrong=outcome(job,job.files[job.main]);
 assert.equal(column(wrong,['price'],1),-1);
 assert.deepEqual(firstDifference(job,wrong,goal),{expected:'name | price',received:'name'});
 const duplicate={...actual,lines:[...actual.lines,actual.lines[0]]};
 assert.deepEqual(firstDifference(job,duplicate,goal),{expected:null,received:actual.lines[0]});
 assert.equal(firstDifference(job,actual,goal),null);
 assert.equal(sameResult(opsJob('school-top')!,{...goal,lines:[...goal.lines].reverse()},goal),false);
});

test('feedback points to the first missed customer without giving away the other checks',()=>{
 const receipts=opsJob('bakery-receipts')!;
 const wrong=receipts.reference.replace("int(row['qty'])","max(1, int(row['qty']))");
 assert.equal(sameResult(receipts,outcome(receipts,wrong),outcome(receipts,receipts.reference)),true);
 const missed=firstMissedCase(receipts,wrong);
 assert.deepEqual(missed,{index:2,error:null,gap:{expected:'Croissant x0 = 0',received:'Croissant x0 = 3,500'}});
 assert.equal(firstMissedCase(receipts,receipts.reference),null);
 assert.equal(firstMissedCase(receipts,undefined),null);
 const menu=opsJob('cafe-menu')!;
 const tooExpensive='SELECT name, price FROM menu WHERE price >= 3500 AND available = 1;';
 assert.equal(sameResult(menu,outcome(menu,tooExpensive),outcome(menu,menu.reference)),true);
 assert.deepEqual(firstMissedCase(menu,tooExpensive),{index:1,error:null,gap:{expected:'Scone | 3200',received:null}});
 const crash=receipts.reference.replace("int(row['qty'])","int(row['qty']) + 0 // int(row['qty'])");
 const failure=firstMissedCase(receipts,crash);
 assert.equal(failure?.index,2);
 assert.match(failure?.error??'',/ZeroDivisionError/);
 assert.equal(failure?.gap,null);
});

test('a café menu never hides duplicate orders or drops items with an unfamiliar name',()=>{
 const menu=opsJob('cafe-menu')!;
 const actual=outcome(menu,'SELECT name AS price, price AS name FROM menu WHERE available = 1;');
 const names=new Set(actual.rows.map(row=>row[0]));
 assert.equal(sameResult(menu,actual,outcome(menu,menu.reference)),true);
 assert.equal(column(actual,['name'],0,2),0);
 assert.equal(column(actual,['price'],1,2),1);
 assert.equal(menuFitsBoard(actual.rows,0,names),true);
 assert.equal(menuFitsBoard([...actual.rows,actual.rows[0]],0,names),false);
 assert.equal(menuFitsBoard([...actual.rows,['Mystery','300']],0,names),false);
 assert.equal(menuFitsBoard([],0,names),false);
});
