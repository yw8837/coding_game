import assert from 'node:assert/strict';
import test from 'node:test';
import {createGame,act,type GameState} from './engine.ts';
import {exampleSolution} from './career-evaluation.ts';
import {CAREER_JOBS} from './career-content.ts';
import {authoredStartFiles,buildAuthoredHtml,validateAuthoredRelease,AUTHORED_RUNTIME} from './release-authored.ts';
import {parseReleaseProduct,RELEASE_PROJECT_SOURCE} from './release-product.ts';
import {applyListRules,listTools,validListRules,withListRules} from './project-list.ts';
import {deliveredStartFiles} from './neighborhood-followthrough.ts';
import {releaseFiles,releaseFresh,releasePublishedFresh,evaluateRelease} from './release.ts';
import {buildStudioExport} from './studio-export.ts';
import {readSave} from './save.ts';
import {studioRequests} from './studio-requests.ts';
import {authoredRepairFile} from './release-guidance.ts';

const items=[
 {name:'Bus 12',category:'Night',detail:'late'},
 {name:'Trolley',category:'Day',detail:'not-for-this-catalog'},
 {name:'Bus 2',category:'Night',detail:'express'},
 {name:'BUS 2',category:'Night',detail:'duplicate'}
];
function filesFor(format:'website'|'webapp',listRules:unknown){
 const files=authoredStartFiles(format,'en');
 files['index.html']='<main><h1>Night buses</h1><p>How to get home.</p>'+
  (format==='website'?'<section data-app="catalog"></section>':'<section data-app="items"></section><section data-app="inquiry"></section>')+'</main>';
 files['project.json']=JSON.stringify({...JSON.parse(files['project.json']),items,description:'Routes',listRules});
 return files;
}
test('CR-10 list rules are earned from jobs and do not mutate a published source list',()=>{
 assert.deepEqual(listTools([]),[]);
 assert.deepEqual(listTools(['school-sort','unknown','school-sort']),['name']);
 assert.deepEqual(new Set(listTools(['contacts-clean','market-filter','school-sort','transit-logs','archive-backup','festival-report'])),new Set(['name','category','uniqueNames','onlyCategory','last']));
 const old=JSON.stringify(items);
 assert.deepEqual(applyListRules(items,{sortBy:'name',onlyCategory:'Night'},'en').map(i=>i.detail),['express','duplicate','late']);
 assert.deepEqual(applyListRules(items,{uniqueNames:true,last:2},'en').map(i=>i.detail),['not-for-this-catalog','express']);
 assert.deepEqual(applyListRules(items,{onlyCategory:'Night',last:2},'en').map(i=>i.detail),['express','duplicate']);
 assert.equal(applyListRules(items,{sortBy:'category'},'en')[0].category,'Day');
 assert.equal(JSON.stringify(items),old);
});

test('CR-10 generated list cards cannot pass a studio request for a personally written FAQ',()=>{
 const files=filesFor('website',{last:1});
 const released=evaluateRelease(files,true);
 const draft=evaluateRelease(filesFor('website',{last:3}),true);
 assert.equal(released.passed,true);assert.equal(draft.passed,true);
 assert.equal(studioRequests(released,draft,true,2).find(r=>r.id==='faq')?.stage,'open');
 files['index.html']=files['index.html'].replace('</main>','<details><summary>Where do I wait?</summary><p>Platform 4 by the river.</p></details></main>');
 assert.equal(studioRequests(released,evaluateRelease(files,true),true,2).find(r=>r.id==='faq')?.stage,'saved');
});
test('CR-10 legacy contracts reject extra keys and authored rules are opt-in and bounded',()=>{
 const legacy=JSON.parse(RELEASE_PROJECT_SOURCE);
 assert.equal(parseReleaseProduct(RELEASE_PROJECT_SOURCE).valid,true);
 assert.equal(parseReleaseProduct(JSON.stringify({...legacy,listRules:{sortBy:'name'}})).valid,false);
 for(const bad of [null,[],{},1,true,{sortBy:1},{sortBy:'detail'},{sortBy:['name']},{uniqueNames:false},{onlyCategory:''},{onlyCategory:' '},{onlyCategory:3},{onlyCategory:'a'.repeat(33)},{onlyCategory:'a\nb'},{last:0},{last:13},{last:1.5},{last:'3'},{unknown:'foo'},{uniqueNames:true,sortBy:'name',last:1},JSON.parse('{"__proto__":"bad"}')]){
  assert.equal(validListRules(bad),false,JSON.stringify(bad));
  const files=filesFor('webapp',bad);
  assert.equal(evaluateRelease(files,true).passed,false);
  assert.throws(()=>buildStudioExport(files,'en'));
 }
 const files=filesFor('webapp',{onlyCategory:'Missing'});
 assert.equal(authoredRepairFile(evaluateRelease(files,true),'title'),'project.json');
 assert.equal(evaluateRelease(files,true).passed,false,'never silently release an empty list');
 assert.equal(validateAuthoredRelease(files).product.items.length,0);
 assert.equal(withListRules('{',{sortBy:'name'}),null);
 assert.equal(withListRules(RELEASE_PROJECT_SOURCE,{sortBy:'name'}),null);
 const clear=withListRules(files['project.json'],{});
 assert.ok(clear);
 assert.ok(!Object.hasOwn(JSON.parse(clear),'listRules'));
 assert.deepEqual(JSON.parse(clear).items,items);
 assert.equal(evaluateRelease({...files,'project.json':clear},true).passed,true);
});
test('CR-10 website and web app preview, evaluation, and portable HTML agree without copying hidden rows or changing the runtime',()=>{
 for(const format of ['website','webapp'] as const)for(const lang of ['ko','ja','en','zh'] as const){
  const files=filesFor(format,{onlyCategory:'Night',sortBy:'name'});
  const result=evaluateRelease(files,true);
  assert.equal(result.passed,true);
  assert.deepEqual(result.preview.product.items.map(i=>i.detail),['express','duplicate','late']);
  const preview=buildAuthoredHtml(files,lang,'0000000000000000',undefined,{draft:true,srcDoc:true});
  const exported=buildStudioExport(files,lang);
  for(const html of [preview,exported]){
   assert.ok(html.includes('Bus 12')&&html.indexOf('Bus 2')<html.indexOf('Bus 12'));
   assert.ok(!html.includes('not-for-this-catalog'));
   if(format==='website'){assert.match(html,/<details><summary>Bus 2<\/summary>/);assert.doesNotMatch(html,/<script/);}
   else assert.ok(html.includes(AUTHORED_RUNTIME));
  }
  assert.deepEqual(JSON.parse(files['project.json']).items,items);
 }
});
test('CR-10 a catalogue uses canonical, escaped text and an explicit slot, never a silent extra section',()=>{
 const files=filesFor('website',{last:1});
 const project=JSON.parse(files['project.json']);
 project.items[3].detail='<script>not code</script> $& $1 $\'';
 files['project.json']=JSON.stringify(project);
 const compiled=buildStudioExport(files,'en');
 assert.ok(compiled.includes('&lt;script&gt;not code&lt;/script&gt; $&amp; $1'));
 assert.equal(compiled.split('data-app="catalog"').length,2);
 assert.doesNotMatch(compiled,/<script/);
 files['index.html']='<h1>Short list</h1><p>Use the train.</p>';
 assert.equal(authoredRepairFile(evaluateRelease(files,true),'title'),'index.html');
 assert.equal(evaluateRelease(files,true).passed,false);
 const normal=withListRules(files['project.json'],{});
 assert.ok(normal);
 assert.equal(evaluateRelease({...files,'project.json':normal},true).passed,true);
});
function ready(){
 let state:GameState=createGame();state.completed=[0,1,2];state.mission=2;state=act(state,{type:'celebrate-opening'});
 for(const district of [1,2,3])for(const job of CAREER_JOBS.filter(j=>j.act===district).slice(0,4)){
  const id=job.id;
  state=act(state,{type:'career-accept',id});state=act(state,{type:'career-inspect',id});
  for(const [file,content] of Object.entries(exampleSolution(id)))state=act(state,{type:'career-edit',id,file,content});
  state=act(state,{type:'career-test',id});state=act(state,{type:'career-deliver',id,choice:'care'});
 }
 return state;
}
test('CR-10 changing a rule requires rechecking, survives save/reload and exports the same selection',()=>{
 const start=ready();
 for(const format of ['website','webapp'] as const){
  let s=act(start,{type:'career-release-start',format,language:'en',starter:'delivered'});
  const source=deliveredStartFiles(start,format,'en');
  assert.deepEqual(releaseFiles(s),source);
  s=act(s,{type:'career-release-edit',file:'index.html',content:source['index.html'].replaceAll('My project','My district')});
  s=act(s,{type:'career-release-test'});
  assert.equal(releaseFresh(s),false,'changing the title is only the first edit');
  if(format==='website'){
   const page=releaseFiles(s)['index.html'].replace('<p></p>','<p>Places I helped.</p>');
   s=act(s,{type:'career-release-edit',file:'index.html',content:page});
  }else{
   const project={...JSON.parse(source['project.json']),description:'Places I helped.'};
   s=act(s,{type:'career-release-edit',file:'project.json',content:JSON.stringify(project)});
  }
  s=act(s,{type:'career-release-test'});
  assert.equal(releaseFresh(s),true);
  const revised=withListRules(releaseFiles(s)['project.json'],{last:2,sortBy:'name'});
  assert.ok(revised);
  s=act(s,{type:'career-release-edit',file:'project.json',content:revised});
  assert.equal(releaseFresh(s),false);
  assert.equal(JSON.parse(releaseFiles(s)['project.json']).items.length,12);
  s=act(s,{type:'career-release-test'});s=act(s,{type:'career-release-build'});s=act(s,{type:'career-release-publish'});
  assert.equal(releasePublishedFresh(s),true);
  const loaded=readSave(JSON.stringify(s));
  assert.ok(loaded);
  assert.equal(releasePublishedFresh(loaded),true);
  assert.equal(evaluateRelease(releaseFiles(loaded),true).preview.product.items.length,2);
  assert.equal(buildStudioExport(releaseFiles(loaded),'en'),buildStudioExport(releaseFiles(s),'en'));
 }
});
