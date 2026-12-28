import test from 'node:test';
import assert from 'node:assert/strict';
import {act,createGame,type GameState} from './engine.ts';
import {CAREER_JOBS} from './career-content.ts';
import {careerRoot} from './career.ts';
import {exampleSolution} from './career-evaluation.ts';
import {cafeReturns,deliveredWork,runCafeReturn,deliveredStartFiles} from './neighborhood-followthrough.ts';
import {CAFE_GUESTS,CAFE_SHIFTS,guestRequest,serveGuest,startGuestShift,chooseGuestAmount,checkGuestOrder,nextGuest} from './cafe-guests.ts';
import {authoredStartFiles,validateAuthoredRelease,buildAuthoredHtml} from './release-authored.ts';
import {authoredRepairTarget} from './release-guidance.ts';
import {evaluateRelease,releaseFiles,releaseFresh,releasePublishedFresh} from './release.ts';
import {readSave} from './save.ts';

function opened(){const state=createGame();state.completed=[0,1,2];state.mission=2;return act(state,{type:'celebrate-opening'});}
function delivered(state:GameState,id:string,source?:string,choice='care'){
 state=act(state,{type:'career-accept',id});state=act(state,{type:'career-inspect',id});
 if(source){state=act(state,{type:'career-code-mode',id,mode:'javascript'});state=act(state,{type:'career-edit',id,file:'solution.js',content:source});}
 else for(const [file,content] of Object.entries(exampleSolution(id)))state=act(state,{type:'career-edit',id,file,content});
 state=act(state,{type:'career-test',id});return act(state,{type:'career-deliver',id,choice});
}
function ready(){let state=opened();for(const actNumber of [1,2,3])for(const job of CAREER_JOBS.filter(job=>job.act===actNumber).slice(0,4))state=delivered(state,job.id);return state;}

test('café visits reuse delivered repairs, compare the limit, and have no save/reward/progression effects',()=>{
 let state=opened();assert.deepEqual(cafeReturns(state),[]);
 state=delivered(state,'bakery-price');state=delivered(state,'library-loans');
 state=readSave(JSON.stringify(state));const before=JSON.stringify(state),[bakery,library]=cafeReturns(state);
 assert.equal(runCafeReturn(bakery,6),10000);assert.equal(runCafeReturn(bakery,8),13600);assert.equal(runCafeReturn(bakery,3),5400);
 assert.equal(runCafeReturn(library,1),true);assert.equal(runCafeReturn(library,2),false);
 assert.equal(runCafeReturn(bakery,NaN),null);assert.equal(runCafeReturn(bakery,0),null);assert.equal(runCafeReturn(library,9),null);
 assert.equal(JSON.stringify(state),before);
 assert.deepEqual(cafeReturns(delivered(delivered(opened(),'library-loans'),'bakery-price')).map(work=>work.job.id),['library-loans','bakery-price']);
});

test('unsubmitted or damaged work cannot supply a café rule or starter, and JavaScript deliveries use the bounded interpreter',()=>{
 let state=act(opened(),{type:'career-accept',id:'bakery-price'});
 for(const [file,content] of Object.entries(exampleSolution('bakery-price')))state=act(state,{type:'career-edit',id:'bakery-price',file,content});
 assert.deepEqual(deliveredWork(state),[]);
 state=delivered(opened(),'bakery-price','function solve(input) { return Math.floor(input.quantity / 6) * 10000 + input.quantity % 6 * 1800; }');
 assert.equal(runCafeReturn(cafeReturns(state)[0],8),13600);
 state=delivered(state,'library-loans','function solve(input) { return input.borrowed + input.requested <= 3 && input.overdueDays === 0; }');
 assert.equal(runCafeReturn(cafeReturns(state)[1],1),true);assert.equal(runCafeReturn(cafeReturns(state)[1],2),false);
 state.machines.local.files[careerRoot('bakery-price')+'/solution.js']='function solve(input) { return globalThis.process.exit(); }';
 assert.deepEqual(cafeReturns(state).map(work=>work.job.id),['library-loans']);
});

test('delivered work supplies real results but never writes the player’s introduction',()=>{
 const state=delivered(delivered(opened(),'bakery-price'),'library-loans'),before=JSON.stringify(state);
 for(const language of ['ko','en','ja','zh'] as const)for(const format of ['website','webapp'] as const){
  const files=deliveredStartFiles(state,format,language),project=JSON.parse(files['project.json']);
  assert.equal(project.format,format);assert.equal(project.language,language);assert.equal(project.items.length,2);
  assert.equal(project.items[0].name,CAREER_JOBS[0].title[language]);assert.match(project.items[0].detail,/10,000 ₩/);
  assert.equal(validateAuthoredRelease(files,format).valid,false,'the player must supply a title');
  const startTitle={ko:'내 프로젝트',en:'My project',ja:'私のプロジェクト',zh:'我的项目'}[language];
  files['index.html']=files['index.html'].replaceAll(startTitle,'My neighborhood notebook');
  const draft=evaluateRelease(files,true,format);
  assert.equal(draft.passed,false,'a renamed default list is not a finished project');
  assert.equal(project.description,'');
  const repair=authoredRepairTarget(draft,files,'title');
  assert.equal(repair.file,format==='website'?'index.html':'project.json');
  assert.equal(repair.start,repair.end);
  const source=files[repair.file];
  assert.equal(source.slice(0,repair.start).endsWith(format==='website'?'<p>':'"description": "'),true);
  const note='What changed for our neighbors & their shops?';
  files[repair.file]=source.slice(0,repair.start)+(format==='website'?note.replace('&','&amp;'):note)+source.slice(repair.end);
  assert.equal(validateAuthoredRelease(files,format).valid,true);
  const html=buildAuthoredHtml(files,language);
  assert.match(html,/What changed for our neighbors &amp; their shops\?/);
  assert.doesNotMatch(html,/Make these descriptions|내용을 내 말로|説明を自分の言葉|请用自己的话/);
  if(format==='website'){assert.ok(html.includes(CAREER_JOBS[0].title[language]));assert.match(html,/10,000 ₩/);}
  else{assert.match(html,/data-app="items"/);assert.match(html,/10,000 ₩/);assert.match(html,/authored-app-data/);}
 }
 assert.equal(JSON.stringify(state),before);
});

test('CR-10 title, navigation and the delivery list alone never publish a website',()=>{
 const state=delivered(opened(),'bakery-price');
 for(const language of ['ko','en','ja','zh'] as const){
  const files=deliveredStartFiles(state,'website',language);
  const source=files['index.html'].replace(/<h1>.*?<\/h1>/,'<h1>Night</h1>');
  for(const fragment of [
   '<h1>Night</h1>', '<h2><em>Projects</em></h2>', '<nav><a href="#home">Home</a></nav>',
   '<h3>Works</h3><p>&nbsp;&#8203;</p>', '<a href="#shop">Next</a>',
  ]){
   files['index.html']=source.replace('<p></p>',fragment);
   const draft=evaluateRelease(files,true,'website');
   assert.equal(draft.passed,false,fragment);
   assert.equal(draft.preview.authored?.storyIssue,'body',fragment);
   assert.throws(()=>buildAuthoredHtml(files,language));
   assert.ok(buildAuthoredHtml(files,language,undefined,undefined,{draft:true}).includes('Night'));
  }
  for(const note of ['<p>月</p>','<section><strong>Hi!</strong></section>','<blockquote>My first order.</blockquote>']){
   files['index.html']=source.replace('<p></p>',note);
   assert.equal(evaluateRelease(files,true,'website').passed,true,note);
   assert.ok(buildAuthoredHtml(files,language).includes(note));
  }
 }
});

test('every portfolio entry tells the selected client’s story and shows one human-readable outcome',()=>{
 for(const option of ['care','craft']){
  let state=opened();
  for(const job of CAREER_JOBS)state=delivered(state,job.id,undefined,option);
  state=readSave(JSON.stringify(state));
  const saved=JSON.stringify(state);
  for(const language of ['ko','en','ja','zh'] as const)for(const act of [1,2,3]){
   const group=CAREER_JOBS.filter(job=>job.act===act);
   const files=deliveredStartFiles(state,'webapp',language,group.map(job=>job.id))!;
   const draft=validateAuthoredRelease(files);
   assert.ok(draft.projectValid);
   assert.equal(draft.product.items.length,6);
   for(const [i,job] of group.entries()){
    const row=draft.product.items[i];
    const reply=job.choices.find(c=>c.id===option)!.reply[language];
    assert.equal(row.name,job.title[language]);
    assert.ok(job.client[language].startsWith(row.category)&&row.category.length>0);
    assert.ok(row.detail.includes(reply),job.id+' '+language+' '+option);
    assert.match(row.detail,/^.+ → .+ · /);
    assert.doesNotMatch(row.detail,/\b(?:true|false)\b|@example|Varied input|\{"|\/arrivals/i);
    if(job.id==='festival-report')assert.match(row.detail,/18,000 ₩/);
   }
  }
  assert.equal(JSON.stringify(state),saved);
 }
});

test('a JavaScript delivery shows the same price and a missing choice never invents a client reply',()=>{
 const state=delivered(opened(),'bakery-price','function solve(input) { const n=input.quantity; return Math.floor(n/6)*10000+n%6*1800; }');
 const item=(s:GameState)=>validateAuthoredRelease(deliveredStartFiles(s,'website','en')).product.items[0];
 assert.deepEqual(item(state),item(delivered(opened(),'bakery-price')));
 delete state.gameplay.career.choices['bakery-price'];
 assert.equal(item(state).detail,'6 rolls total → 10,000 ₩');
});

test('blank/custom stays unchanged and empty delivered history falls back to the same blank files',()=>{
 const state=opened();for(const format of ['website','webapp'] as const)assert.deepEqual(deliveredStartFiles(state,format,'en'),authoredStartFiles(format,'en'));
 const started=act(ready(),{type:'career-release-start',format:'website',language:'en'});
 assert.deepEqual(releaseFiles(started),authoredStartFiles('website','en'));
});

test('optional starter creation is atomic and never overwrites started, edited or published work',()=>{
 let state=act(ready(),{type:'career-release-start',format:'webapp',language:'zh',starter:'delivered'});
 assert.equal(JSON.parse(releaseFiles(state)['project.json']).items.length,12);
 const before=JSON.stringify(state.machines.local.files);
 state=act(state,{type:'career-release-start',format:'website',language:'en',starter:'delivered'});assert.equal(JSON.stringify(state.machines.local.files),before);
 const html=releaseFiles(state)['index.html'].replaceAll('我的项目','My own notebook');
 state=act(state,{type:'career-release-edit',file:'index.html',content:html});
 state=act(state,{type:'career-release-test'});assert.equal(releaseFresh(state),false);
 const project=JSON.parse(releaseFiles(state)['project.json']);
 project.description='看看街坊们常用的工具。';
 state=act(state,{type:'career-release-edit',file:'project.json',content:JSON.stringify(project)});
 state=act(state,{type:'career-release-test'});assert.equal(releaseFresh(state),true);
 state=act(state,{type:'career-release-build'});state=act(state,{type:'career-release-publish'});assert.equal(releasePublishedFresh(state),true);
 state=readSave(JSON.stringify(state));const released=JSON.stringify(releaseFiles(state));
 state=act(state,{type:'career-release-start',format:'website',starter:'delivered'});assert.equal(JSON.stringify(releaseFiles(state)),released);
});

test('CR-10 all districts appear in a full starter, and the player can curate and order a smaller selection',()=>{
 let state=ready();
 for(const job of CAREER_JOBS)if(!state.gameplay.career.completed.includes(job.id))state=delivered(state,job.id);
 assert.equal(state.gameplay.career.completed.length,18);
 const template=JSON.parse(deliveredStartFiles(state,'webapp','en')['project.json']);
 assert.equal(template.items.length,12);
 for(const act of [1,2,3]){
  const group=CAREER_JOBS.filter(j=>j.act===act);
  assert.equal(group.filter(j=>template.items.some((item:{name:string})=>item.name===j.title.en)).length,4);
 }
 const selectedJobs=['festival-report','bakery-price','museum-layout'];
 const start={type:'career-release-start',format:'website',language:'en',starter:'delivered'} as const;
 const own=act(state,{...start,selectedJobs});
 const files=releaseFiles(own);
 const selected=JSON.parse(files['project.json']);
 assert.deepEqual(selected.items.map((item:{name:string})=>item.name),selectedJobs.map(id=>CAREER_JOBS.find(job=>job.id===id)?.title.en));
 const restored=readSave(JSON.stringify(own));
 assert.equal(restored.gameplay.career.release.started,true);
 assert.deepEqual(releaseFiles(restored),files);
 assert.deepEqual(releaseFiles(act(restored,{...start,selectedJobs:['bakery-price']})),files);
 for(const invalid of [[],['unknown'],['bakery-price','bakery-price'],CAREER_JOBS.slice(0,13).map(j=>j.id)]){
  const bad=act(state,{...start,selectedJobs:invalid});
  assert.equal(bad.gameplay.career.release.started,false);
  assert.deepEqual(releaseFiles(bad),{});
  assert.deepEqual(bad.machines.local.dirs,state.machines.local.dirs);
 }
 const route=ready();
 const unearned=act(route,{...start,selectedJobs:['festival-report']});
 assert.equal(unearned.gameplay.career.release.started,false);
 delete state.machines.local.files[careerRoot('bakery-price')+'/pricing.json'];
 assert.equal(act(state,{...start,selectedJobs}).gameplay.career.release.started,false);
});

test('café guests can be served with configuration and alternative JS, without automatic rewards',()=>{
 for(const js of [false,true]){
  let state=delivered(opened(),'bakery-price',js?'function solve(input) { const n = input.quantity; return (n - n % 6) / 6 * 10000 + (n % 6) * 1800; }':undefined);
  state=delivered(state,'library-loans',js?'function solve(input) { return input.overdueDays === 0 && input.requested <= 3 - input.borrowed; }':undefined);
  const before=JSON.stringify(state);
  const works=cafeReturns(state);
  assert.equal(works.length,2);
  for(const [index,work] of works.entries()){
   assert.equal(guestRequest(work.job.id,-1),null);
   assert.equal(guestRequest(work.job.id,CAFE_GUESTS),null);
   for(let round=0;round<CAFE_GUESTS;round++){
    const request=guestRequest(work.job.id,round)!;
    const goal=(index===0?[6,7,5]:[1,3,2])[round];
    for(const count of [0,NaN,1.1,request.max+1]){
     assert.equal(serveGuest(work,round,count).decision,'unavailable');
    }
    for(let n=1;n<=request.max;n++){
     const result=serveGuest(work,round,n);
     assert.equal(result.decision,n===goal?'served':n>goal?'over':'room');
     const price=[0,1800,3600,5400,7200,9000,10000,11800,13600][n];
     assert.equal(result.actual,index===0?price:n<=goal);
     assert.equal(result.remaining,index===0?[10500,12200,9400][round]-price:goal-n);
    }
   }
  }
  assert.equal(JSON.stringify(state),before);
 }
});

test('damaged deliveries, impossible tables and non-clients cannot earn a guest reaction',()=>{
 const work=cafeReturns(delivered(opened(),'bakery-price'))[0];
 assert.equal(guestRequest('clinic-form',0),null);
 assert.equal(guestRequest('bakery-price',1.5),null);
 assert.equal(runCafeReturn(work,4,4),null);
 assert.equal(serveGuest({...work,files:{}},0,6).decision,'unavailable');
 assert.equal(serveGuest(work,Infinity,4).decision,'unavailable');
});


test('return shifts rotate budgets and table limits, including exact change, on both kinds of delivery',()=>{
 const sale=[[6,7,5],[8,5,4],[4,6,7],[5,8,6],[7,4,5],[5,6,8]];
 const seats=[[1,3,2],[2,1,3],[3,2,1],[1,2,3],[2,3,1],[3,1,2]];
 assert.equal(CAFE_SHIFTS,sale.length);
 for(const js of [false,true]){
  let state=delivered(opened(),'bakery-price',js?'function solve(input) { const q=input.quantity; return Math.floor(q/6)*10000+(q%6)*1800; }':undefined);
  state=delivered(state,'library-loans',js?'function solve(input) { return input.borrowed+input.requested<=3 && input.overdueDays===0; }':undefined);
  const saved=JSON.stringify(state);
  for(const [index,work] of cafeReturns(state).entries()){
   const goals=index===0?sale:seats;
   let turn=startGuestShift();
   for(const [shift,group] of goals.entries()){
    assert.notDeepEqual(group,goals[(shift+1)%goals.length]);
    for(const [round,goal] of group.entries()){
     const request=guestRequest(work.job.id,round,shift)!;
     assert.equal(turn.shift,shift);
     assert.equal(turn.round,round);
     assert.equal(turn.amount,0);
     assert.equal(turn.firstTries,round);
     assert.equal(turn.result,null);
     assert.equal(checkGuestOrder(work,turn),turn);
     assert.equal(nextGuest(turn),turn);
     for(let count=1;count<=request.max;count++){
      const target=serveGuest(work,round,count,shift);
      assert.equal(target.decision,count===goal?'served':count>goal?'over':'room');
     }
     const preview=chooseGuestAmount(turn,1);
     turn=checkGuestOrder(work,chooseGuestAmount(preview,goal));
     assert.equal(turn.result?.decision,'served');
     assert.equal(turn.firstTries,round+1);
     const served=group.slice(0,round+1);
     assert.equal(turn.servedUnits,served.reduce((sum,n)=>sum+n,0));
     assert.equal(turn.savedWon,index===0?800*served.filter(n=>n>=6).length:0);
     assert.equal(checkGuestOrder(work,turn),turn);
     assert.equal(chooseGuestAmount(turn,goal+1),turn);
     turn=nextGuest(turn);
    }
   }
   assert.deepEqual(turn,startGuestShift());
   for(const bad of [NaN,Infinity,-1,0.5,Number.MAX_SAFE_INTEGER+1]){
    assert.equal(guestRequest(work.job.id,0,bad),null);
    assert.equal(serveGuest(work,0,1,bad).decision,'unavailable');
   }
  }
  assert.equal(JSON.stringify(state),saved);
 }
});

test('repeated checks do not add points or skip a guest, and a corrected order still advances',()=>{
 const state=delivered(opened(),'bakery-price');
 const before=JSON.stringify(state);
 const [work]=deliveredWork(state,['bakery-price']);
 let turn=startGuestShift();
 for(const count of [4,5,7,8,6]){
  const selected=chooseGuestAmount(turn,count);
  assert.equal(selected.result,null);
  turn=checkGuestOrder(work,selected);
  assert.equal(turn.firstTries,0);
  assert.equal(checkGuestOrder(work,turn),turn);
  if(count!==6){
   assert.equal(nextGuest(turn),turn);
   assert.equal(turn.servedUnits,0);
   assert.equal(turn.savedWon,0);
  }
 }
 assert.equal(turn.result?.decision,'served');
 turn=checkGuestOrder(work,chooseGuestAmount(nextGuest(turn),7));
 assert.equal(turn.firstTries,1);
 turn=checkGuestOrder(work,chooseGuestAmount(nextGuest(turn),5));
 assert.equal(turn.firstTries,2);
 assert.equal(turn.servedUnits,18);
 assert.equal(turn.savedWon,1600);
 assert.deepEqual(nextGuest(turn),startGuestShift(1));
 assert.equal(JSON.stringify(state),before);
});
