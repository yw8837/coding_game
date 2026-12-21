import test from 'node:test';
import assert from 'node:assert/strict';
import {act,apiRequest,createGame,missionSteps,projectFiles,runCommand} from './engine.ts';
import {REPO_URL} from './content.ts';
import {taskSelection,type Task} from './workflow.ts';
import {lessonFacts} from './lesson.ts';

for(const language of ['ko','en','ja','zh'] as const){
 test(`checkout and server milestones follow working code in ${language}, not a particular starter file`,()=>{
  let s=runCommand(createGame(),'git clone '+REPO_URL,'full',language).state;
  s.completed=[0];
  s=act(s,{type:'next-mission'});
  const flags=()=>missionSteps(s).map(step=>step.done);
  assert.equal(s.mission,1);
  assert.equal(flags()[0],false);
  const source=projectFiles(s)['app.js'];
  for(const [expr,works] of [['13500',false],['quantity * price',true],['price * quantity',true],['price + quantity',false]] as const){
   s=act(s,{type:'edit',path:'app.js',content:source.replace('price + quantity',expr)});
   assert.equal(flags()[0],works);
   assert.equal(lessonFacts(s).rule,works);
  }
  s.completed=[0,1];s=act(s,{type:'next-mission'});
  assert.deepEqual(flags().slice(0,4),[false,false,false,false]);
  const pathOnly=projectFiles(s)['server.py'].replace('"/menu"','"/api/menu"');
  s=act(s,{type:'edit',path:'server.py',content:pathOnly});
  assert.equal(flags()[0],false);
  const repaired=pathOnly.replace('False','True');
  s=act(s,{type:'edit',path:'server.py',content:repaired});
  assert.deepEqual(flags().slice(0,4),[true,false,false,false]);
  for(const cmd of ['cd menu-site','git add .','git commit -m kitchen','git push']){
   const r=runCommand(s,cmd,'full',language);assert.equal(r.error,false,r.output);s=r.state;
  }
  assert.deepEqual(flags().slice(0,4),[true,true,false,false]);
  s.serverReady=true;
  s.machines.server.processes.backend=true;s.machines.server.backendSource=repaired;
  s=apiRequest(s,'GET','/api/menu','').state;
  s=apiRequest(s,'POST','/api/orders','{"item":"coffee","quantity":1}').state;
  assert.deepEqual(flags().slice(0,4),[true,true,true,true]);
  s=act(s,{type:'edit',path:'server.py',content:repaired+'\n# changed'});
  assert.deepEqual(flags().slice(0,4),[true,false,false,false]);
  assert.equal(s.orders.length,1);
 });
}

test('manual editor targets inline Python settings in preference to shadowed declarations',()=>{
 const source='MENU_PATH = "/api/menu"\nSAVE_ORDERS = True\n@app.route("/old", methods=["GET"])\n    if False:';
 for(const [find,token] of [['route','/old'],['keep','False']] as const){
  const task:Task={id:find,phase:2,title:'',detail:'',app:'editor',find};
  const selected=taskSelection(task,source);
  assert.ok(selected);
  assert.equal(source.slice(...selected),token);
 }
});
