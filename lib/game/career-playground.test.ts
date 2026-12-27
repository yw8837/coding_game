import test from 'node:test';
import assert from 'node:assert/strict';
import {CAREER_JOBS} from './career-content.ts';
import {customerNotes} from './career-customer-notes.ts';
import {exampleSolution} from './career-evaluation.ts';
import {CAREER_SCENARIOS,careerScenarios,caseTrial,inspectionState} from './career-playground.ts';
import {tryShop,shopTrialForCase,type ShopTrial} from './shop-trials.ts';

test('each client describes an incident in four languages without pasting the contract or solution',()=>{
 assert.deepEqual(Object.keys(customerNotes).sort(),CAREER_JOBS.map(job=>job.id).sort());
 for(const job of CAREER_JOBS){
  const note=customerNotes[job.id];
  for(const lang of ['ko','en','ja','zh'] as const){
   assert.ok(note[lang].trim().length>10,job.id+' '+lang);
   assert.notEqual(note[lang],job.request[lang]);
   assert.notEqual(note[lang],job.brief[lang]);
   assert.doesNotMatch(note[lang],/[{}<>]|\.json|"\w+"\s*:/);
   if(lang!=='ko')assert.doesNotMatch(note[lang],/[가-힣]/);
  }
  assert.match(note.zh,/\p{Script=Han}/u);
  assert.match(note.ja,/\p{Script=Hiragana}/u);
 }
});

test('all eighteen client scenes expose real failing starter cases and working delivered cases',()=>{
 assert.equal(Object.keys(CAREER_SCENARIOS).length,18);
 for(const job of CAREER_JOBS){
  const before=JSON.stringify(job.files),broken=careerScenarios(job.id,job.files)!;
  assert.ok(broken.cases.some(check=>!check.passed),job.id+' exposes the original problem');
  assert.equal(JSON.stringify(job.files),before,'trying a scene cannot edit source');
  const fixed=careerScenarios(job.id,exampleSolution(job.id))!;
  assert.ok(fixed.cases.length>=3);assert.ok(fixed.cases.every(check=>check.passed),job.id);
  assert.equal(fixed.unavailable,false);
  for(const lang of ['ko','en','ja','zh'] as const){assert.ok(fixed.title[lang]);assert.ok(fixed.action[lang]);}
 }
});
test('selecting a recorded case reproduces that exact customer in the adjustable counter',()=>{
 for(const id of ['bakery-price','library-loans','delivery-fees']){
  const job=CAREER_JOBS.find(item=>item.id===id)!;
  for(const files of [job.files,exampleSolution(id)]){
   const scene=careerScenarios(id,files)!;
   scene.cases.forEach((check,i)=>{
    const trial=shopTrialForCase(id,i)!;
    const result=tryShop(trial,files);
    assert.equal(String(result?.actual),check.actual,id+' case '+i);
    assert.equal(result?.passed,check.passed);
   });
   assert.equal(shopTrialForCase(id,scene.cases.length),undefined);
   assert.equal(shopTrialForCase(id,-1),undefined);
  }
 }
 assert.equal(shopTrialForCase('other',0),undefined);
});

test('free counter trials expose boundaries without changing files or granting proof',()=>{
 const cases:[ShopTrial,number|boolean|string][]=[
  [{id:'bakery-price',input:{quantity:5}},9000],
  [{id:'bakery-price',input:{quantity:13}},21800],
  [{id:'library-loans',input:{borrowed:1,requested:2,overdueDays:0}},true],
  [{id:'library-loans',input:{borrowed:0,requested:1,overdueDays:1}},false],
  [{id:'delivery-fees',input:{km:10,total:20000}},0],
  [{id:'delivery-fees',input:{km:10.5,total:40000}},'unavailable'],
 ];
 for(const [trial,actual] of cases){
  const files=CAREER_JOBS.find(job=>job.id===trial.id)!.files;
  const before=JSON.stringify(files);
  assert.equal(tryShop(trial,files)?.passed,false);
  assert.equal(JSON.stringify(files),before);
  assert.deepEqual(tryShop(trial,exampleSolution(trial.id)),{actual,passed:true});
  assert.equal(tryShop(trial,{}),null);
 }
 const order:ShopTrial={id:'bakery-price',input:{quantity:13}};
 const js={'solution.js':'function solve(input) { return input.quantity * 1800; }'};
 assert.deepEqual(tryShop(order,js),{actual:23400,passed:false});
 js['solution.js']='function solve(input) { return Math.floor(input.quantity/6)*10000 + input.quantity%6*1800; }';
 assert.deepEqual(tryShop(order,js),{actual:21800,passed:true});
 js['solution.js']='function solve(input) { while(true) {} }';
 assert.equal(tryShop(order,js),null);
});
test('malformed source shows a file error rather than a fabricated successful client result',()=>{
 for(const job of CAREER_JOBS){const scene=careerScenarios(job.id,{})!;assert.equal(scene.unavailable,true);assert.equal(scene.cases.length,1);assert.equal(scene.cases[0].passed,false);}
 assert.equal(careerScenarios('unknown',{}),null);
});
test('a correct bakery case cannot imply the whole job passed and changed source changes the real result',()=>{
 const job=CAREER_JOBS[0],files={...job.files};
 const before=careerScenarios(job.id,files)!;
 assert.ok(before.cases.some(check=>check.passed));assert.ok(before.cases.some(check=>!check.passed));
 files['pricing.json']=JSON.stringify({unitPrice:1800,packSize:6,packPrice:9500});
 assert.equal(careerScenarios(job.id,files)!.cases[0].actual,'9500');
 assert.equal(careerScenarios(job.id,files)!.cases[0].passed,false);
});

test('guided inspection needs an observed mismatch and guards every source revision',()=>{
 for(const job of CAREER_JOBS){
  const source=JSON.stringify(job.files),scene=careerScenarios(job.id,job.files)!;
  const index=scene.cases.findIndex(item=>!item.passed);
  const run=caseTrial(scene,source,index)!;
  assert.equal(inspectionState(scene,source,index,null),'choose',job.id);
  assert.equal(inspectionState(scene,source,index,run),'found',job.id);
  assert.equal(inspectionState(scene,source+' ',index,run),'choose',job.id);
  assert.equal(inspectionState(scene,source,(index+1)%scene.cases.length,run),'choose',job.id);
  assert.equal(inspectionState(scene,source,index,{...run,actual:'unrelated'}),'choose',job.id);
  const control=scene.cases.findIndex(item=>item.passed);
  if(control>=0)assert.equal(inspectionState(scene,source,control,caseTrial(scene,source,control)),'compare',job.id);
  assert.equal(JSON.stringify(job.files),source);
 }
});

test('fixes made elsewhere and unreadable files never require introducing a new failure',()=>{
 for(const job of CAREER_JOBS){
  const files=exampleSolution(job.id),fixed=careerScenarios(job.id,files)!;
  assert.equal(inspectionState(fixed,JSON.stringify(files),0,null),'clear',job.id);
  const invalid=careerScenarios(job.id,{})!;
  assert.equal(inspectionState(invalid,'{}',0,null),'repair',job.id);
  assert.equal(caseTrial(invalid,'{}',0),null,job.id);
 }
});
