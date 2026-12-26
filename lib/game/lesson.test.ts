import {MISSIONS} from './content.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import {assist} from './assisted.ts';
import {editCafeFixture} from '../../tests/fixtures/edit-cafe.ts';
import {createGame,act,sourceHash,projectFiles} from './engine.ts';
import {lessonFacts,resumeLesson} from './lesson.ts';
import {COACH_COPY,coachRepair,type CoachStage} from './coach.ts';
import {localizedCopy} from './zh.ts';
import {PRACTICE_CUSTOMERS} from './customers.ts';
import {readSave} from './save.ts';
import {translate} from './translations.ts';
import {gameMessages} from './gameplay.ts';

test('guided repair resumes the first unfinished step and rejects stale or incomplete evidence',()=>{
 let s=assist(createGame(),'prepare');
 assert.equal(resumeLesson(s),'sign');
 assert.deepEqual(gameMessages(s).map(m=>m.id),['welcome']);
 s=editCafeFixture(s,'title-cafe');assert.equal(resumeLesson(readSave(JSON.stringify(s))),'size');
 s=editCafeFixture(s,'width-fit');assert.equal(resumeLesson(s),'trial');
 s=act(s,{type:'test-result',hash:sourceHash(projectFiles(s)),checks:[{name:'incomplete',passed:true}]});
 assert.equal(lessonFacts(s).trial,false);
 s=act(s,{type:'test-result',hash:sourceHash(projectFiles(s)),checks:[0,1,2].map(i=>({name:String(i),passed:true}))});
 assert.equal(resumeLesson(s),'deliver');
 s=editCafeFixture(s,'width-wide');assert.equal(resumeLesson(s),'size');assert.equal(lessonFacts(s).trial,false);
});
test('serving is persistent, checks the real rule and amount, and ignores repeated guest IDs',()=>{
 let s=assist(createGame(),'prepare');s.mission=1;s.completed=[0];
 s=editCafeFixture(s,'add');const credits=s.credits;
 assert.equal(resumeLesson(s),'rule');
 s=act(s,{type:'serve-customer',customer:0,quantity:2});assert.equal(s.gameplay.servedCustomers,0);
 s=editCafeFixture(s,'multiply');assert.equal(resumeLesson(s),'serve');
 s=act(s,{type:'serve-customer',customer:0,quantity:1});assert.equal(s.gameplay.servedCustomers,0);assert.equal(s.credits,credits);
 for(const [i,customer] of PRACTICE_CUSTOMERS.entries()){
  s=act(s,{type:'serve-customer',customer:i,quantity:customer.quantity});assert.equal(s.gameplay.servedCustomers,i+1);
  s=readSave(JSON.stringify(s));
  s=act(s,{type:'serve-customer',customer:i,quantity:customer.quantity});assert.equal(s.gameplay.servedCustomers,i+1);
 }
 assert.equal(resumeLesson(s),'trial');assert.equal(s.credits,credits);
 const old=JSON.parse(JSON.stringify(s));delete old.gameplay.servedCustomers;assert.equal(readSave(JSON.stringify(old)).gameplay.servedCustomers,0);
 const fresh=createGame();assert.equal(act(fresh,{type:'serve-customer',customer:0,quantity:2}).gameplay.servedCustomers,0);
});
test('the actual repair titles, goals, hints and customer requests have all four languages',()=>{
 for(const stage of Object.keys(COACH_COPY) as CoachStage[]){
  const repair=coachRepair(stage);
  const copy=[localizedCopy(...COACH_COPY[stage])];
  if(repair)copy.push(localizedCopy(...repair.goal),localizedCopy(...repair.hints[0]),localizedCopy(...repair.hints[1]));
  for(const line of copy){
   assert.ok(line.ko.trim());
   for(const lang of ['en','ja','zh'] as const){
    assert.ok(line[lang].trim(),stage+' '+lang);
    assert.doesNotMatch(line[lang],/[가-힣]/,stage+' '+lang);
   }
   assert.match(line.zh,/\p{Script=Han}/u,stage+' '+line.zh);
  }
 }
 for(const {request} of PRACTICE_CUSTOMERS){
  for(const lang of ['en','ja','zh'] as const){
   const label=translate(request,lang);
   assert.notEqual(label,request,lang+': '+request);
   assert.doesNotMatch(label,/[가-힣]/);
   if(lang==='zh')assert.match(label,/\p{Script=Han}/u);
  }
 }
});

test('the coach only infers a plain menu width from an active, unambiguous declaration',()=>{
 const s=assist(createGame(),'prepare');
 const starter=projectFiles(s)['style.css'];
 const edited=(value:string)=>act(s,{type:'edit',path:'style.css',content:starter.replace('width: 960px',value)});
 for(const value of [
  'width: 960px; /* width: 100%; */',
  'width: 960px; min-width: 100%',
  'width: 960px; --width: 100%',
  'width: 960px; max-width: 100%',
  'width: 100%; width: 960px',
  'width: 100%bogus',
 ])assert.equal(lessonFacts(edited(value)).size,false,value);
 const overridden=edited('width: 100%; } .menu-grid { width: 960px');
 assert.equal(lessonFacts(overridden).size,false);
 const fit=edited('width: 100%');
 assert.equal(lessonFacts(fit).size,true);
 assert.equal(lessonFacts(edited('WIDTH : /* fit */ 100%')).size,true);
 const checks=MISSIONS[0].checkNames.map((name,index)=>({name,passed:index!==1}));
 const failed=act(fit,{type:'test-result',hash:sourceHash(projectFiles(fit)),checks});
 assert.equal(lessonFacts(failed).size,false);
 assert.equal(resumeLesson(failed),'size');
});

test('fresh layout proof advances alternate HTML and CSS implementations and remains compatible with saved progress',()=>{
 let s=assist(createGame(),'prepare');s.gameplay.inspected.push(0);
 const files=projectFiles(s);
 s=act(s,{type:'edit',path:'index.html',content:files['index.html'].replace('<h1>우리 동네 카페</h1>','<h1><span>Mono Cafe</span></h1>')});
 s=act(s,{type:'edit',path:'style.css',content:files['style.css'].replace('width: 960px','width: calc(100% - 0px)')});
 assert.equal(lessonFacts(s).trial,false);
 s=act(s,{type:'test-result',hash:sourceHash(projectFiles(s)),checks:[{name:'title',passed:true}]});
 assert.equal(lessonFacts(s).size,false);
 const checks=['title','phone','desktop'].map(name=>({name,passed:true}));
 s=act(s,{type:'test-result',hash:sourceHash(projectFiles(s)),checks});
 assert.equal(lessonFacts(s).sign,true);assert.equal(lessonFacts(s).size,true);assert.equal(resumeLesson(s),'deliver');
 s=readSave(JSON.stringify(s));assert.equal(resumeLesson(s),'deliver');
 s=act(s,{type:'edit',path:'style.css',content:projectFiles(s)['style.css'].replace('calc(100% - 0px)','960px')});
 assert.equal(lessonFacts(s).trial,false);assert.equal(lessonFacts(s).size,false);
});

test('the phone repair can be proven before the cafe name, and a later edit invalidates its proof',()=>{
 let state=assist(createGame(),'prepare');
 const css=projectFiles(state)['style.css'].replace('width: 960px','width: calc(100% - 0px)');
 state=act(state,{type:'edit',path:'style.css',content:css});
 const checks=MISSIONS[0].checkNames.map((name,index)=>({name,passed:index!==0}));
 state=act(state,{type:'test-result',hash:sourceHash(projectFiles(state)),checks});
 assert.equal(lessonFacts(state).size,true);
 assert.equal(lessonFacts(state).sign,false);
 assert.equal(lessonFacts(state).trial,false);
 state=act(state,{type:'edit',path:'style.css',content:css.replace('calc(100% - 0px)','1200px')});
 assert.equal(lessonFacts(state).size,false);
});
