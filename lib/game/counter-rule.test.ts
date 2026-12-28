import assert from 'node:assert/strict';
import test from 'node:test';
import {act,createGame} from './engine.ts';
import {exampleSolution} from './career-evaluation.ts';
import {cafeReturns} from './neighborhood-followthrough.ts';
import {counterRuleLimit,previewCounter,runCounter,type CounterJob,type CounterMode} from './counter-rule.ts';
import {readSave} from './save.ts';
import {counterReport,reportCount,reportsPerShift,tryCounterReport} from './counter-reports.ts';

function counter(id:CounterJob,js?:string){
 let s=createGame();
 s.completed=[0,1,2];s.mission=2;
 s=act(s,{type:'celebrate-opening'});
 s=act(s,{type:'career-accept',id});
 s=act(s,{type:'career-inspect',id});
 if(js){
  s=act(s,{type:'career-code-mode',id,mode:'javascript'});
  s=act(s,{type:'career-edit',id,file:'solution.js',content:js});
 }else{
  for(const [file,content] of Object.entries(exampleSolution(id)))s=act(s,{type:'career-edit',id,file,content});
 }
 s=act(s,{type:'career-test',id});
 s=act(s,{type:'career-deliver',id,choice:'care'});
 const [work]=cafeReturns(s);
 assert.equal(work.job.id,id);
 return {s,work};
}

test('bakery counter compares every tray, accepts equivalent conditions, and uses the delivered discount',()=>{
 for(const js of [undefined,'function solve(input){return Math.floor(input.quantity / 6) * 10000 + input.quantity % 6 * 1800;}']){
  const {work}=counter('bakery-price',js);
  for(const source of ['total <= budget','budget - total >= 0','!(total > budget)']){
   const result=runCounter(work,'regular',source);
   assert.equal(result.problem,null);
   assert.equal(result.passed,true);
   assert.deepEqual(result.orders.map(row=>row.amount),[8,6,5,0,1,1,2,3,4,5,6,7]);
   assert.deepEqual(result.orders.map(row=>row.total),[13600,10000,9000,0,1800,1800,3600,5400,7200,9000,10000,11800]);
  }
  const strict=runCounter(work,'regular','total < budget');
  assert.equal(strict.passed,false);
  assert.deepEqual(strict.orders[0].miss,{amount:8,total:13600,accepted:false});
  assert.equal(runCounter(work,'regular','total === budget').passed,false);
  assert.equal(runCounter(work,'special','total <= budget').passed,false);
  const gift=runCounter(work,'special','budget >= total + fee');
  assert.equal(gift.passed,true);
  assert.deepEqual(gift.orders.map(row=>row.amount),[5,6,7,0,1,1,2,3,4,5,7,8]);
  assert.deepEqual(gift.orders.map(row=>row.total),[9500,10500,11800,0,2100,2800,4300,5700,8200,9700,12500,14600]);
 }
});

test('book club counter counts occupied and reserved seats, including a full table',()=>{
 for(const js of [undefined,'function solve(input){return input.overdueDays===0 && input.requested+input.borrowed<=3;}']){
  const {work}=counter('library-loans',js);
  for(const source of ['party + taken <= 3','3 - taken >= party']){
   const result=runCounter(work,'regular',source);
   assert.equal(result.passed,true);
   assert.deepEqual(result.orders.map(row=>row.amount),[1,3,2,0]);
  }
  assert.equal(runCounter(work,'regular','party <= 3').passed,false);
  assert.equal(runCounter(work,'special','party + taken <= 3').passed,false);
  const event=runCounter(work,'special','party <= 3 - taken - reserved');
  assert.equal(event.passed,true);
  assert.deepEqual(event.orders.map(row=>row.amount),[2,1,0,1,1,0,3,2,0,0]);
  const tables=event.orders.map(({request})=>{
   assert.equal(request.kind,'seats');
   return request.taken+':'+request.reserved;
  });
  assert.equal(new Set(tables).size,10,'all ten valid ways to split occupied and reserved seats');
 }
});

test('a rule that only works on the opening tickets points to a later counterexample and cannot be stored',()=>{
 for(const [id,mode,source] of [
  ['bakery-price','regular','total <= budget + 99'],
  ['bakery-price','special','total + (fee ? 500 : 0) <= budget'],
  ['bakery-price','special','total + fee <= budget + 199'],
  ['library-loans','regular','taken === 0 ? party <= 3 : taken === 1 ? party <= 2 : party <= 1'],
  ['library-loans','special','party + taken + (reserved ? 1 : 0) <= 3'],
 ] as const){
  const {work,s}=counter(id);
  const result=runCounter(work,mode,source);
  assert.equal(result.problem,null);
  assert.equal(result.orders.slice(0,3).every(row=>!row.miss),true);
  assert.equal(result.passed,false,source);
  assert.ok(result.orders.findIndex(row=>row.miss)>=3,source);
  assert.equal(act(s,{type:'career-counter-rule',id,mode,source}).gameplay.career.counterRules,undefined);
 }
 const {work}=counter('bakery-price');
 const fourth=runCounter(work,'regular','total <= budget + 99').orders[3];
 assert.deepEqual(fourth.request,{kind:'rolls',budget:1799,fee:0});
 assert.deepEqual(fourth.miss,{amount:1,total:1800,accepted:true});
});

test('a counter must classify smaller options too and rejects empty, non-boolean and bad rules',()=>{
 const {work}=counter('bakery-price');
 const onlyBiggest=runCounter(work,'regular','total === 13600 || total === 10000 || total === 9000');
 assert.equal(onlyBiggest.passed,false);
 assert.equal(onlyBiggest.orders[0].amount,8);
 assert.ok(onlyBiggest.orders[0].miss);
 for(const text of ['true','false','1','budget','total <> budget','total = budget','+','a'.repeat(counterRuleLimit+1),'/* skip */true','total; return true',' ']){
  assert.equal(runCounter(work,'regular',text).passed,false,text);
 }
 assert.equal(runCounter(work,'regular','money >= total').problem,'name');
 assert.equal(runCounter(work,'regular','total - budget').problem,'boolean');
 assert.equal(runCounter(work,'regular','').problem,'empty');
 assert.equal(runCounter(work,'regular','fee === 0').problem,'name');
 assert.equal(runCounter({...work,files:{}},'regular','total <= budget').problem,'delivery');
 assert.equal(runCounter(work,'other' as CounterMode,'total <= budget').passed,false);
});

test('report shifts reproduce six different bugs with real bakery and book club tickets and multiple solutions',()=>{
 assert.equal(reportCount,2*reportsPerShift);
 for(const id of ['bakery-price','library-loans'] as const){
  const {s,work}=counter(id);
  const before=JSON.stringify({s,work});
  const rolls=id==='bakery-price';
  const source=rolls?'budget - fee >= total':'party <= 3 - (reserved + taken)';
  const played=runCounter(work,'special',source);
  assert.ok(played.passed);
  const bugs=new Set<string>();
  const winningByPosition=new Map<string,number>();
  for(let index=0;index<reportCount;index++){
   const report=counterReport(id,index);
   assert.ok(report);
   bugs.add(report.id);
   const reproductions=new Set<number>();
   const misses=runCounter(work,'special',report.suspect);
   assert.equal(misses.problem,null);
   assert.equal(misses.passed,false);
   for(const {number,request} of report.tickets){
    assert.deepEqual(request,played.orders[number-1].request);
    let differs=false;
    for(let amount=1;amount<=(rolls?8:4);amount++){
     const result=tryCounterReport(work,source,index,number,amount);
     assert.ok(result);
     assert.equal(result.sample.amount,amount);
     assert.equal(result.mine,amount<=played.orders[number-1].amount);
     assert.equal(result.found,result.mine!==result.suspect);
     if(result.found){
      reproductions.add(number);
      differs=true;
      const slot=report.tickets.findIndex(item=>item.number===number)+':'+amount;
      winningByPosition.set(slot,(winningByPosition.get(slot)??0)+1);
     }
    }
    assert.equal(differs,!!misses.orders[number-1].miss);
   }
   assert.ok(reproductions.size>=2,id+' '+report.id);
  }
  assert.equal(bugs.size,reportCount);
  // Repeating a single position and quantity must fail on at least four reports.
  assert.ok(Math.max(...winningByPosition.values())<=2);
  assert.equal(JSON.stringify({s,work}),before);
 }
});

test('a counter report cannot be completed with a blank, out-of-range or mismatched order',()=>{
 const {work}=counter('bakery-price','function solve(input){return Math.floor(input.quantity / 6) * 10000 + input.quantity % 6 * 1800;}');
 const rule='total + fee <= budget';
 for(const [round,number,amount] of [[-1,2,6],[reportCount,2,6],[.1,2,6],[0,3,7],[0,999,1],[0,2,0],[0,2,-1],[0,2,9],[0,2,NaN],[0,2,1.5]]){
  assert.equal(tryCounterReport(work,rule,round,number,amount),null);
 }
 for(const source of ['','notAName','false','total + fee','total + fee < budget']){
  assert.equal(tryCounterReport(work,source,0,2,6),null);
 }
 const normal=tryCounterReport(work,rule,0,2,5);
 assert.equal(normal?.found,false);
 const boundary=tryCounterReport(work,rule,0,2,6);
 assert.deepEqual(boundary,{sample:{amount:6,request:{kind:'rolls',budget:10500,fee:500},total:10000},mine:true,suspect:false,found:true});
 assert.equal(tryCounterReport({...work,files:{}},rule,0,2,6),null);
});

test('preview uses the selected tray, not the previous sale, and never passes a whole queue',()=>{
 const {work}=counter('bakery-price');
 const strict=runCounter(work,'regular','total < budget');
 const {request,miss}=strict.orders[0];
 assert.ok(miss);
 const receipt={request,...miss};
 assert.equal(previewCounter('regular','total < budget',receipt),false);
 assert.equal(previewCounter('regular','total <= budget',receipt),true);
 assert.equal(previewCounter('regular','total === budget',receipt),true);
 assert.equal(runCounter(work,'regular','total === budget').passed,false);
 for(const source of ['','total <','budget','other < 3','fee > 0','a'.repeat(counterRuleLimit+1),'total=0','true; return false']){
  assert.equal(previewCounter('regular',source,receipt),null,source);
 }
 assert.equal(previewCounter('regular','total <= budget',{...receipt,total:null}),null);
});

test('a single counter decision stays in sync with failed quantities, fees and reserved seats',()=>{
 for(const [job,mode,wrong,right] of [
  ['bakery-price','regular','total <= budget + 99','!(total > budget)'],
  ['bakery-price','special','total <= budget','total + fee <= budget'],
  ['library-loans','regular','party <= 3','taken + party <= 3'],
  ['library-loans','special','taken + party <= 3','3 - reserved - taken >= party'],
 ] as const){
  const {work}=counter(job);
  const failed=runCounter(work,mode,wrong).orders.filter(row=>row.miss);
  assert.ok(failed.length>0);
  for(const {request,miss} of failed){
   assert.ok(miss);
   const sample={request,...miss};
   assert.equal(previewCounter(mode,wrong,sample),miss.accepted);
   assert.equal(previewCounter(mode,right,sample),!miss.accepted);
  }
  assert.equal(runCounter(work,mode,right).passed,true);
 }
});

test('only a passing, deliberately saved rule survives reload and it never gives career credit',()=>{
 for(const id of ['bakery-price','library-loans'] as const){
  const {s}=counter(id);
  const source=id==='bakery-price'?'budget >= total':'party + taken <= 3';
  const save={type:'career-counter-rule',id,mode:'regular',source} as const;
  assert.equal(act(s,{...save,source:'true'}).gameplay.career.counterRules,undefined);
  assert.equal(act(s,{...save,mode:'special'}).gameplay.career.counterRules,undefined);
  assert.equal(act(createGame(),save).gameplay.career.counterRules,undefined);
  const saved=act(s,save);
  assert.deepEqual(saved.gameplay.career.counterRules,{[id]:{regular:source}});
  const replay=act(saved,{...save,source:'false'});
  assert.deepEqual(replay.gameplay.career.counterRules,saved.gameplay.career.counterRules);
  const restored=readSave(JSON.stringify(replay));
  assert.deepEqual(restored.gameplay.career.counterRules,saved.gameplay.career.counterRules);
  assert.deepEqual(restored.machines.local.files,s.machines.local.files);
  assert.deepEqual(restored.gameplay.career.completed,s.gameplay.career.completed);
  assert.equal(restored.credits,s.credits);
  assert.equal(restored.xp,s.xp);
  const demo=act(s,save,'demo');
  assert.deepEqual(demo.gameplay.career.counterRules,id==='bakery-price'?saved.gameplay.career.counterRules:undefined);
  const invalid=structuredClone(saved);
  invalid.gameplay.career.counterRules![id]!.regular='x'.repeat(counterRuleLimit+1);
  assert.throws(()=>readSave(JSON.stringify(invalid)));
  const legacy=readSave(JSON.stringify(s));
  assert.equal(legacy.gameplay.career.counterRules,undefined);
 }
});
