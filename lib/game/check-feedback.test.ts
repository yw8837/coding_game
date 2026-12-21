import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,runCommand,projectFiles,sourceHash} from './engine.ts';
import {failedMissionChecks} from './check-feedback.ts';
import {readSave} from './save.ts';
import {lessonFacts} from './lesson.ts';
import {MISSIONS} from './content.ts';

function prepared(){
 let state=createGame();
 state=runCommand(state,'git clone https://cathub.dev/mono/menu-site').state;
 state.tests={mission:0,hash:sourceHash(projectFiles(state)),checks:[
  {name:'Heading',passed:false,detail:'Repair h1'},
  {name:'Mobile',passed:false,detail:'360px / 984px'},
  {name:'Desktop',passed:true},
 ]};
 return state;
}

test('failed checks retain the explanation and point to the actual HTML or CSS file',()=>{
 const state=prepared();
 assert.deepEqual(failedMissionChecks(state),[
  {name:'Heading',passed:false,detail:'Repair h1',index:0,file:'index.html'},
  {name:'Mobile',passed:false,detail:'360px / 984px',index:1,file:'style.css'},
 ]);
 state.tests!.checks[2].passed=false;
 assert.equal(failedMissionChecks(state)[2].file,'style.css');
});

test('a player resuming the old 360px challenge keeps the tested result and sees the new criteria',()=>{
 const state=prepared();
 const saved=state.tests!;
 saved.checks[1].name='360px에서 메뉴를 숨김 없이 표시';
 saved.checks[2].name='PC에서도 메뉴 3개 표시';
 for(const phonePassed of [false,true]){
  saved.checks[1].passed=phonePassed;
  const resumed=readSave(JSON.stringify(state));
  assert.equal(resumed.tests!.hash,saved.hash);
  assert.deepEqual(resumed.tests!.checks.slice(1).map(c=>c.name),MISSIONS[0].checkNames.slice(1));
  assert.equal(lessonFacts(resumed).size,phonePassed);
  assert.equal(lessonFacts(resumed).trial,false);
  assert.equal(resumed.tests!.checks[0].name,'Heading');
  assert.equal(resumed.tests!.checks[1].detail,'360px / 984px');
  assert.deepEqual(resumed.completed,[]);
 }
});

test('a menu-first repair leads with its own failing checks without changing test evidence',()=>{
 const state=prepared();
 state.tests!.checks[2].passed=false;
 const evidence=JSON.stringify(state.tests);
 assert.deepEqual(failedMissionChecks(state,'style.css').map(c=>c.index),[1,2,0]);
 assert.deepEqual(failedMissionChecks(state,'index.html').map(c=>c.index),[0,1,2]);
 assert.deepEqual(failedMissionChecks(state,'other').map(c=>c.index),[0,1,2]);
 assert.deepEqual(failedMissionChecks(state).map(c=>c.index),[0,1,2]);
 assert.equal(JSON.stringify(state.tests),evidence);
});

test('editing a file invalidates old failure instructions until another check',()=>{
 const state=prepared();
 state.machines.local.files[state.repo!.root+'/style.css']+='\n/* edited */';
 assert.deepEqual(failedMissionChecks(state),[]);
});

test('a previous mission cannot display failure instructions for the current mission',()=>{
 const state=prepared();
 state.mission=1;
 assert.deepEqual(failedMissionChecks(state),[]);
 state.tests!.mission=1;
 assert.equal(failedMissionChecks(state)[0].file,'app.js');
 state.mission=2;state.tests!.mission=2;
 assert.equal(failedMissionChecks(state)[0].file,'server.py');
});
