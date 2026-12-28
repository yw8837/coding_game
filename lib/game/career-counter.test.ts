import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {CAREER_JOBS} from './career-content.ts';
import {careerScenarios} from './career-playground.ts';
import {exampleSolution} from './career-evaluation.ts';
import {CAREER_CODE_FILE} from './career-code.ts';
import {customerOutcome} from './career-display.ts';

test('a clean duplicate cannot hide a malformed address in either editor',()=>{
 const id='contacts-clean';
 const source=CAREER_JOBS.find(job=>job.id===id)!.files;
 const view=(files:Record<string,string>)=>careerScenarios(id,files)!.cases;
 const script=(body:string)=>view({...source,[CAREER_CODE_FILE]:'function solve(input) { '+body+' }'});
 for(const cases of [
  view(source),
  view({...source,'contacts.csv':source['contacts.csv'].replace('Luna, LUNA@example.test \nLuna again,luna@example.test','Luna again,luna@example.test\nLuna, LUNA@example.test ')}),
  script('return input.emails;'),
  script('return ["luna@example.test", "jun@example.test", " LUNA@example.test "];'),
 ]){
  assert.equal(cases[0].passed,false);
  assert.equal(cases[0].actual,' LUNA@example.test ');
  assert.equal(cases[1].passed,true);
  for(const lang of ['ko','en','ja','zh'] as const){
   assert.equal(customerOutcome(id,cases[0],cases[0].actual,lang),'␣LUNA@example.test␣');
  }
 }
 const config=JSON.parse(source['clean.json']);
 const configure=(settings:object)=>view({...source,'clean.json':JSON.stringify({...config,...settings})});
 assert.equal(configure({trim:true})[0].actual,'LUNA@example.test');
 assert.equal(configure({lowercase:true})[0].actual,' luna@example.test ');
 const normalized=configure({trim:true,lowercase:true});
 assert.equal(normalized[0].passed,true);
 assert.equal(normalized[2].passed,false);
 assert.equal(script('return ["jun@example.test"];')[0].actual,'missing');
 assert.equal(script('return [0, null];')[0].passed,false);
 assert.equal(script('return ["luna@example.test", " JUN@example.test "];')[1].passed,false);
});

test('Windows and demo load the same global game styles in the same order',()=>{
 const styles=(file:string)=>{
  const source=readFileSync(new URL(file,import.meta.url),'utf8');
  return [...source.matchAll(/^import\s+['"](?:\.\.\/\.\.\/app\/|\.\/)([^'"]+\.css)['"]/gm)].map(match=>match[1]);
 };
 const web=styles('../../app/layout.tsx');
 assert.ok(web.includes('neighborhood-counter.css'));
 assert.deepEqual(styles('../../desktop/client/entry.tsx'),web);
});

function play(id:string,fixed=false,overrides:Record<string,string>={}){
 const job=CAREER_JOBS.find(item=>item.id===id)!;
 const files={...(fixed?exampleSolution(id):job.files),...overrides};
 const before=structuredClone(files);
 const scene=careerScenarios(id,files)!;
 assert.deepEqual(files,before);
 return scene;
}

test('counter evidence follows the same client checks for all eight jobs and never survives invalid input',()=>{
 for(const id of ['florist-stock','bike-hours','contacts-clean','market-filter','school-sort','bookstore-invoice','archive-backup','festival-report']){
  const starter=play(id),fixed=play(id,true);
  assert.equal(starter.counter?.kind,id);
  assert.equal(fixed.counter?.kind,id);
  assert.ok(starter.cases.some(check=>!check.passed));
  assert.ok(fixed.cases.every(check=>check.passed));
  assert.notDeepEqual(starter.cases.map(check=>check.actual),fixed.cases.map(check=>check.actual),id);
  assert.equal(careerScenarios(id,{})?.counter,undefined);
 }
});

test('flower stock, bike drop-offs and ranked scores are grounded in the current file, including edits',()=>{
 const flower=play('florist-stock',true,{'inventory.csv':'stock,name,reserved\n12,rose,4\n8,tulip,1\n3,lily,3'});
 assert.equal(flower.counter?.kind,'florist-stock');
 assert.deepEqual(flower.counter.buckets.map(x=>[x.stock,x.reserved]),[[12,4],[8,1],[3,3]]);
 assert.deepEqual(flower.cases.map(c=>c.actual),['8','7','0']);
 const bike=play('bike-hours');
 assert.equal(bike.counter?.kind,'bike-hours');
 assert.equal(bike.counter.lastEntry,18);
 assert.deepEqual(bike.cases.map(c=>c.actual),['false','true','true','true']);
 const ranks=play('school-sort');
 assert.equal(ranks.counter?.kind,'school-sort');
 assert.deepEqual(ranks.counter.scores,[80,90,95]);
 assert.deepEqual(ranks.cases.map(c=>c.actual),['Ari','Jo','Mina','Ari,Zed']);
});

test('the market distinguishes out-of-stock and stale items, even with the same total',()=>{
 const offers=(operator:string,requireFresh:boolean)=>{
  const scene=play('market-filter',false,{'filter.json':JSON.stringify({field:'stock',operator,value:0,requireFresh})});
  assert.equal(scene.counter?.kind,'market-filter');
  const offered=scene.counter.products.filter(item=>item.offered).map(item=>item.name);
  assert.equal(String(offered.length),scene.cases[3].actual);
  assert.deepEqual(scene.cases.slice(4).map(check=>check.actual),['milk','candy'].map(name=>String(offered.includes(name))));
  return offered;
 };
 assert.deepEqual(offers('>=',true),['apple','carrot','bread','milk']);
 assert.deepEqual(offers('>',false),['apple','carrot','bread','candy']);
 assert.deepEqual(offers('>',true),['apple','carrot','bread']);
});

test('bookshop exposes which amount was taxed without changing the delivery rules',()=>{
 const before=play('bookstore-invoice',false,{'invoice.json':JSON.stringify({discountMin:15000,discount:2000,taxRate:0.1,discountBeforeTax:false})});
 const after=play('bookstore-invoice',true);
 assert.equal(before.counter?.kind,'bookstore-invoice');
 assert.equal(after.counter?.kind,'bookstore-invoice');
 assert.deepEqual(before.counter.receipts.map(row=>row.tax),[1760,1500,0,1499]);
 assert.deepEqual(after.counter.receipts.map(row=>row.tax),[1560,1300,0,1499]);
 assert.deepEqual(after.cases.map(c=>c.actual),['17160','14300','0','0']);
 for(const [i,row] of after.counter.receipts.entries()){
  assert.equal(row.total,row.subtotal-row.discount+row.tax);
  assert.equal(after.cases[i].actual,String(i===3?row.discount:row.total));
 }
});

test('mail, archive and festival show actual script output, even for a wrong but runnable rule',()=>{
 const run=(id:string,body:string)=>play(id,false,{[CAREER_CODE_FILE]:'function solve(input) { '+body+' }'});
 const inbox=run('contacts-clean','return input.emails;');
 assert.equal(inbox.counter?.kind,'contacts-clean');
 assert.deepEqual(inbox.counter.to,[' LUNA@example.test ','luna@example.test','jun@example.test','']);
 assert.equal(inbox.cases[2].actual,'4');
 const good=play('contacts-clean',true);
 assert.equal(good.counter?.kind,'contacts-clean');
 assert.deepEqual(good.counter.to,['luna@example.test','jun@example.test']);
 const copies=run('archive-backup','return {keep:["weekly"],totalMB:14};');
 assert.equal(copies.counter?.kind,'archive-backup');
 assert.deepEqual(copies.counter.copies.map(c=>c.kept),[false,false,true,false]);
 assert.equal(copies.cases[1].actual,'true');
 assert.equal(copies.cases[3].actual,'14');
 const sales=run('festival-report','return {totals:{bread:1000,craft:20},paidCount:1};');
 assert.equal(sales.counter?.kind,'festival-report');
 assert.deepEqual(sales.counter.sales.map(row=>row.status),['paid','paid','refunded','paid','pending']);
 assert.deepEqual(sales.cases.map(c=>c.actual),['1000','20','1020','1']);
 const broken=run('contacts-clean','return 17;');
 assert.equal(broken.counter?.kind,'contacts-clean');
 assert.equal(broken.counter.to,null);
});
