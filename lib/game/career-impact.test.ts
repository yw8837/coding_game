import test from 'node:test';
import assert from 'node:assert/strict';
import {act,createGame,type GameState} from './engine.ts';
import {CAREER_JOBS} from './career-content.ts';
import {evaluateCareer,exampleSolution} from './career-evaluation.ts';
import {careerImpact} from './career-impact.ts';
import {receiptValue} from './career-display.ts';
import {careerFiles,careerHash,careerRoot} from './career.ts';
import {readSave} from './save.ts';

function afterCafe():GameState {const state=createGame();state.completed=[0,1,2];state.gameplay.openingCelebrated=true;return state;}
function solve(state:GameState,id:string):GameState {
 state=act(state,{type:'career-accept',id});state=act(state,{type:'career-inspect',id});
 for(const [file,content] of Object.entries(exampleSolution(id)))state=act(state,{type:'career-edit',id,file,content});
 return act(state,{type:'career-test',id});
}
function deliver(state:GameState,id:string):GameState {return act(solve(state,id),{type:'career-deliver',id,choice:'care'});}

test('fresh impact shows actual changed output and separates originally matching checks',()=>{
 const state=solve(afterCafe(),'bakery-price'),model=careerImpact(state,'bakery-price')!;
 assert.equal(model.phase,'passed');assert.equal(model.hash,careerHash(careerFiles(state,'bakery-price')));
 assert.deepEqual(model.rows.map(row=>[row.label.en,row.before,row.after]),[
  ['6 rolls total','12600','10000'],['8 rolls total','16200','13600'],
  ['Rolls in one box','5','6'],['Price of one box','10800','10000'],
  ['Five singles below a full box','10800','9000'],['Ten rolls total','21600','17200']]);
 assert.equal(model.unchanged,3);assert.equal(model.additional,0);
 const before=JSON.stringify(state);careerImpact(state,'bakery-price');assert.equal(JSON.stringify(state),before);
});

test('failed, stale, unsaved, uninspected and unknown jobs never show a passing impact',()=>{
 let state=act(afterCafe(),{type:'career-accept',id:'bakery-price'});
 state=act(state,{type:'career-inspect',id:'bakery-price'});state=act(state,{type:'career-test',id:'bakery-price'});
 assert.equal(careerImpact(state,'bakery-price'),null);
 state=solve(state,'bakery-price');assert.equal(careerImpact(state,'bakery-price',true),null);
 assert.equal(careerImpact(state,'missing'),null);
 const uninspected=structuredClone(state);uninspected.gameplay.career.inspected=[];
 assert.equal(careerImpact(uninspected,'bakery-price'),null);
 state.machines.local.files[careerRoot('bakery-price')+'/pricing.json']+=' ';
 assert.equal(evaluateCareer('bakery-price',careerFiles(state,'bakery-price')).passed,true);
 assert.equal(careerImpact(state,'bakery-price'),null);
});

test('JavaScript added checks have no invented baseline and shared checks keep their own identity',()=>{
 let state=solve(afterCafe(),'bakery-price');state=act(state,{type:'career-code-mode',id:'bakery-price',mode:'javascript'});
 state=act(state,{type:'career-edit',id:'bakery-price',file:'solution.js',content:'function solve(input) { return Math.floor(input.quantity / 6) * 10000 + input.quantity % 6 * 1800; }'});
 state=act(state,{type:'career-test',id:'bakery-price'});
 const model=careerImpact(state,'bakery-price')!;
 assert.deepEqual(model.rows.map(row=>[row.label.en,row.before,row.after]),[['6 rolls total','12600','10000'],['8 rolls total','16200','13600']]);
 assert.deepEqual(model.rows.map(row=>row.unit),['won','won']);
 assert.equal(model.unchanged,3);assert.equal(model.additional,15);
});

test('recorded delivery and reload preserve the fixed reward without paying it again',()=>{
 const state=solve(afterCafe(),'bakery-price'),job=CAREER_JOBS.find(job=>job.id==='bakery-price')!;
 const delivered=act(state,{type:'career-deliver',id:job.id,choice:'care'});
 assert.equal(delivered.credits-state.credits,job.credits);assert.equal(delivered.xp-state.xp,job.xp);
 const loaded=readSave(JSON.stringify(delivered)),before=JSON.stringify(loaded),model=careerImpact(loaded,job.id)!;
 assert.equal(model.phase,'delivered');assert.equal(model.credits,job.credits);assert.equal(model.xp,job.xp);
 assert.equal(careerImpact(state,job.id)!.reply,null);
 assert.deepEqual(model.reply,job.choices.find(choice=>choice.id==='care')?.reply);
 const alternate=act(state,{type:'career-deliver',id:job.id,choice:'craft'});
 assert.deepEqual(careerImpact(alternate,job.id)?.reply,job.choices.find(choice=>choice.id==='craft')?.reply);
 assert.notDeepEqual(careerImpact(alternate,job.id)?.reply,model.reply);
 assert.equal(JSON.stringify(loaded),before);
 const repeated=act(loaded,{type:'career-deliver',id:job.id,choice:'craft'});
 assert.equal(repeated.credits,loaded.credits);assert.equal(repeated.xp,loaded.xp);
 assert.deepEqual(careerImpact(repeated,job.id),model);
});

test('four chosen jobs unlock the next district and optional jobs do not inflate route progress',()=>{
 let state=afterCafe();const first=CAREER_JOBS.filter(job=>job.act===1);
 for(const job of first.slice(0,3))state=deliver(state,job.id);
 let model=careerImpact(state,first[2].id)!;
 assert.equal(model.districtCompleted,3);assert.equal(model.districtTotal,6);assert.equal(model.nextDistrict,null);
 assert.deepEqual([model.earned,model.extra],[3,0]);
 state=deliver(state,first[3].id);model=careerImpact(state,first[3].id)!;
 assert.equal(model.districtCompleted,4);assert.equal(model.districtTarget,4);assert.equal(model.nextDistrict,2);assert.equal(model.routeCompleted,4);
 assert.deepEqual([model.earned,model.extra],[4,0]);
 state=deliver(state,first[4].id);model=careerImpact(state,first[4].id)!;
 assert.equal(model.districtCompleted,5);assert.equal(model.routeCompleted,4);assert.equal(model.releaseReady,false);
 assert.deepEqual([model.earned,model.extra],[4,1]);
 for(const actNumber of [2,3])for(const job of CAREER_JOBS.filter(job=>job.act===actNumber).slice(0,actNumber===3?3:4))state=deliver(state,job.id);
 const final=CAREER_JOBS.filter(job=>job.act===3)[3];state=solve(state,final.id);
 assert.equal(careerImpact(state,first[0].id)?.nextDistrict,3);
 assert.equal(careerImpact(state,final.id)!.releaseReady,false);assert.equal(careerImpact(state,final.id)!.routeCompleted,11);
 state=act(state,{type:'career-deliver',id:final.id,choice:'craft'});model=careerImpact(state,final.id)!;
 assert.equal(model.releaseReady,true);assert.equal(model.routeCompleted,12);assert.equal(model.districtCompleted,4);
 assert.equal(careerImpact(state,first[0].id)?.nextDistrict,null);
 assert.equal(careerImpact(state,first[0].id)?.releaseReady,true);
});

test('delivery receipts keep their units and explain decisions without changing the raw result',()=>{
 let state=afterCafe();
 const checked=new Map<string,string[]>();
 for(const job of CAREER_JOBS){
  state=deliver(state,job.id);
  const model=careerImpact(state,job.id)!;
  const describe=(lang:'ko'|'ja'|'zh'|'en')=>model.rows.map(row=>
   [row.before,row.after].map(raw=>receiptValue(job.id,raw,lang,row.unit)).join(' → '));
  for(const lang of ['en','ja','zh'] as const){
   for(const label of describe(lang))assert.doesNotMatch(label,/[가-힣]|undefined/);
  }
  checked.set(job.id,describe('ko'));
  if(job.id==='library-loans')assert.match(describe('ja')[0],/貸出不可 \(false\) → 貸出可 \(true\)/);
  if(job.id==='bike-hours')assert.match(describe('zh')[0],/可受理 \(true\) → 停止受理 \(false\)/);
 }
 assert.deepEqual(checked.get('bakery-price')!.slice(0,3),['12,600 ₩ → 10,000 ₩','16,200 ₩ → 13,600 ₩','5 → 6']);
 assert.ok(checked.get('delivery-fees')!.includes('5,000 ₩ → 0 ₩'));
 assert.ok(checked.get('delivery-fees')!.includes('0 ₩ → 배달 불가'));
 assert.ok(checked.get('delivery-fees')!.includes('20 km → 10 km'));
 assert.ok(checked.get('workshop-slots')!.includes('15분 → 0분'));
 assert.ok(checked.get('museum-layout')!.includes('932px → 320px'));
 assert.ok(checked.get('bookstore-invoice')!.includes('19,360 ₩ → 17,160 ₩'));
 assert.ok(checked.get('community-api')!.includes('404 Not Found → 200 OK'));
 assert.ok(checked.get('community-api')!.includes('0 → 1'));
 assert.ok(checked.get('photo-cache')!.includes('86,400초 → 0초'));
 assert.ok(checked.get('archive-backup')!.includes('25 MB → 39 MB'));
 assert.ok(checked.get('tutor-timezone')!.includes('같은 날 23:00 → 다음 날 08:00'));
 assert.ok(checked.get('festival-report')!.includes('5 → 3'));
});
