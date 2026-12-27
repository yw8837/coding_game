import test from 'node:test';
import assert from 'node:assert/strict';
import {bakeryPacking,packingSummary} from './bakery-packing.ts';
import {CAREER_JOBS} from './career-content.ts';
import {tryShop} from './shop-trials.ts';

const files=CAREER_JOBS.find(job=>job.id==='bakery-price')!.files;

test('retry summaries count the configured boxes and singles for the selected guest',()=>{
 const config={'pricing.json':JSON.stringify({unitPrice:1800,packSize:4,packPrice:10800})};
 const {current}=bakeryPacking(config,6);
 assert.ok(current);
 assert.equal(current.total,14400);
 const summary=packingSummary(current);
 assert.equal(summary.ko,'1상자 · 낱개 2개');
 assert.equal(summary.ja,'1箱 · 単品2個');
 assert.equal(summary.zh,'1盒 · 散装2个');
 assert.equal(summary.en,'1 box · 2 singles');
 assert.equal(packingSummary(bakeryPacking(config,9).current!).en,'2 boxes · 1 single');
});

test('packing shows the actual configuration against the six-roll request without editing it',()=>{
 const before=JSON.stringify(files);
 const model=bakeryPacking(files,6);
 assert.deepEqual(model.target,{size:6,boxes:1,singles:0});
 assert.deepEqual(model.current,{size:5,boxes:1,singles:1,boxPrice:10800,total:12600});
 assert.equal(model.current?.total,tryShop({id:'bakery-price',input:{quantity:6}},files)?.actual);
 assert.equal(JSON.stringify(files),before);
});

test('every visible quantity conserves bread at all accepted configuration sizes',()=>{
 for(let size=1;size<=100;size++)for(let quantity=0;quantity<=24;quantity++){
  const config={'pricing.json':JSON.stringify({unitPrice:1800,packSize:size,packPrice:9500})};
  const {current,target}=bakeryPacking(config,quantity);
  assert.ok(current);
  for(const packing of [current,target]){
   assert.equal(packing.boxes*packing.size+packing.singles,quantity);
   assert.ok(packing.singles>=0&&packing.singles<packing.size);
  }
  assert.equal(current.total,tryShop({id:'bakery-price',input:{quantity}},config)?.actual);
 }
});

test('packing follows edits including price-only edits and zero quantity',()=>{
 const config={'pricing.json':'{"unitPrice":1800,"packSize":6,"packPrice":9500}'};
 assert.deepEqual(bakeryPacking(config,8).current,{size:6,boxes:1,singles:2,boxPrice:9500,total:13100});
 assert.deepEqual(bakeryPacking(config,0).current,{size:6,boxes:0,singles:0,boxPrice:9500,total:0});
});

test('JavaScript receives a request illustration, never a guessed packing of its returned number',()=>{
 const source={'solution.js':'function solve(input) { return 123; }'};
 const model=bakeryPacking({...files,...source},13);
 assert.equal(model.source,'javascript');
 assert.equal(model.current,null);
 assert.deepEqual(model.target,{size:6,boxes:2,singles:1});
 assert.equal(tryShop({id:'bakery-price',input:{quantity:13}},source)?.actual,123);
 assert.equal(bakeryPacking({...source,'solution.js':'function solve(input) { while(true) {} }'},13).current,null);
});

test('invalid configuration cannot fabricate a current packing',()=>{
 const invalidFiles:Record<string,string>[]=[
  {},
  {'pricing.json':'{'},
  {'pricing.json':'{"unitPrice":1800,"packSize":0,"packPrice":10000}'},
  {...files,'solution-mode.json':'{"mode":"wrong"}'},
 ];
 for(const config of invalidFiles){
  const model=bakeryPacking(config,6);
  assert.equal(model.source,'unavailable');assert.equal(model.current,null);
  assert.deepEqual(model.target,{size:6,boxes:1,singles:0});
 }
});
