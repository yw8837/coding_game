import test from 'node:test';
import assert from 'node:assert/strict';
import {act,checkoutStartSource,createGame,dirtyFiles,projectFiles,runCodeChecks,runCommand,sourceHash,type GameState} from './engine.ts';
import {currentTask} from './workflow.ts';
import {readSave,writeSave} from './save.ts';
import {assist} from './assisted.ts';
import {editCafeFixture} from '../../tests/fixtures/edit-cafe.ts';
import type {Language} from './translations.ts';

function delivered(language:Language='ko'){
 let s=assist(createGame(),'prepare','full',language);
 s=editCafeFixture(editCafeFixture(s,'title-cafe'),'width-fit');
 s=act(s,{type:'test-result',hash:sourceHash(projectFiles(s)),checks:[0,1,2].map(i=>({name:'browser fixture '+i,passed:true}))});
 s=assist(s,'publish');
 assert.deepEqual(s.completed,[0]);
 s.discovered.repo=true;
 return s;
}

function saved(s:GameState){
 let raw='';
 writeSave({setItem:(_key,text)=>{raw=text;}},s);
 return readSave(raw);
}

function command(s:GameState,cmd:string){
 const result=runCommand(s,cmd);
 assert.equal(result.error,false,result.output);
 return result.state;
}

for(const language of ['ja','en','zh','ko'] as const){
 test(language+' checkout starts from the incoming revision, so both repairs create a real diff and need a new push',()=>{
  const before=delivered(language);
  const client=saved(act(before,{type:'next-mission'}));
  const repo=client.repo!;
  assert.deepEqual(repo.deployed,before.repo!.deployed);
  assert.deepEqual(repo.merged,before.repo!.merged);
  assert.notEqual(repo.remote.id,repo.deployed.id);
  assert.equal(repo.remote.files['app.js'],checkoutStartSource(repo));
  assert.deepEqual(repo.commits.at(-1),repo.remote);
  assert.deepEqual(dirtyFiles(client),[]);
  assert.equal(client.tests,null);
  assert.equal(repo.pr,null);
  assert.deepEqual([client.credits,client.xp],[before.credits,before.xp]);
  assert.deepEqual(act(client,{type:'next-mission'}),client);
  assert.match(runCommand(client,'git log').output,/checkout/i);
  assert.equal(runCommand(client,'git diff').output,'(변경 없음)');
  const lines=repo.remote.files['app.js'];
  for(const expr of ['price * quantity','quantity * price']){
   const read=act(client,{type:'read-message',id:'chapter-two'});
   let s=act(read,{type:'inspect-preview',mobile:false,quantity:3});
   assert.equal(currentTask(s).id,'rule');
   s=act(s,{type:'edit',path:'app.js',content:lines.replace('price + quantity',expr)});
   assert.deepEqual(dirtyFiles(s),['app.js']);
   assert.match(runCommand(s,'git diff').output,/price \+ quantity/);
   s=act(s,{type:'test-result',hash:sourceHash(projectFiles(s)),checks:runCodeChecks(s)});
   // A green local test must not approve the uncorrected commit in CatHub.
   s=act(s,{type:'open-pr'});
   assert.equal(s.repo!.pr!.status,'changes-requested');
   for(const task of ['stage','commit','push']){
    const next=currentTask(s);
    assert.equal(next.id,task);
    s=saved(command(s,next.command!));
    assert.equal(s.repo!.deployed.id,repo.deployed.id);
    assert.equal(s.credits,before.credits);
   }
   assert.equal(currentTask(s).id,'review');
   assert.equal(s.repo!.remote.files['app.js'],lines.replace('price + quantity',expr));
   assert.notEqual(s.repo!.remote.id,repo.remote.id);
   s=act(s,{type:'open-pr'});
   assert.equal(s.repo!.pr!.status,'approved');
   s=act(act(s,{type:'merge-pr'}),{type:'deploy'});
   assert.deepEqual(saved(s).completed,[0,1]);
   assert.equal(s.credits,before.credits+500);
   assert.equal(act(s,{type:'deploy'}).credits,s.credits);
  }
 });
}

test('incoming checkout preserves staged and working edits including missing files, and never pushes local work',()=>{
 const original=delivered();
 const staged=command(act(original,{type:'edit',path:'app.js',content:'// my saved edit'}),'git add app.js');
 const draft=act(staged,{type:'edit',path:'app.js',content:'// changed since staging'});
 const localCommit=command(staged,'git commit -m "Do not publish this"');
 const removed=command(original,'rm app.js');
 for(const pending of [draft,staged,removed,localCommit]){
  const next=saved(act(pending,{type:'next-mission'}));
  assert.equal(next.mission,1);
  assert.deepEqual(projectFiles(next),projectFiles(pending));
  assert.deepEqual(next.repo!.staged,pending.repo!.staged);
  assert.deepEqual(next.repo!.deployed,pending.repo!.deployed);
  if(pending===localCommit){
   assert.deepEqual(next.repo!.remote,pending.repo!.remote);
   assert.deepEqual(next.repo!.commits,pending.repo!.commits);
  }
 }
 const unrelated=command(act(original,{type:'edit',path:'README.md',content:'My private notes'}),'git add README.md');
 const next=saved(act(unrelated,{type:'next-mission'}));
 assert.equal(projectFiles(next)['README.md'],'My private notes');
 assert.deepEqual(next.repo!.staged,unrelated.repo!.staged);
 assert.deepEqual(next.repo!.remote.files['README.md'],original.repo!.remote.files['README.md']);
 assert.equal(projectFiles(next)['app.js'],checkoutStartSource(next.repo!));
});

for(const language of ['ko','en','ja','zh'] as const){
 test(language+' unrelated commits do not skip the broken receipt or publish private files',()=>{
  const base=delivered(language);
  let pending=act(base,{type:'edit',path:'README.md',content:'Notes before the next order'});
  pending=command(command(pending,'git add README.md'),'git commit -m notes');
  for(const before of [pending,command(pending,'git push')]){
   const start=saved(act(before,{type:'next-mission'}));
   const repo=start.repo!;
   assert.deepEqual(repo.remote,before.repo!.remote);
   assert.deepEqual(repo.deployed,before.repo!.deployed);
   assert.deepEqual(repo.commits.slice(0,-1),before.repo!.commits);
   assert.equal(projectFiles(start)['README.md'],'Notes before the next order');
   assert.equal(projectFiles(start)['app.js'],checkoutStartSource(repo));
   assert.deepEqual(dirtyFiles(start),[]);
   const read=act(start,{type:'read-message',id:'chapter-two'});
   const observed=act(read,{type:'inspect-preview',mobile:false,quantity:3});
   assert.equal(currentTask(observed).id,'rule');
   const checked=act(observed,{type:'test-result',hash:sourceHash(projectFiles(observed)),checks:runCodeChecks(observed)});
   assert.ok(checked.tests!.checks.some(check=>!check.passed));
   assert.deepEqual(assist(checked,'publish').completed,[0]);
   const fixed=editCafeFixture(checked,'multiply');
   assert.deepEqual(dirtyFiles(fixed),['app.js']);
   const tested=act(fixed,{type:'test-result',hash:sourceHash(projectFiles(fixed)),checks:runCodeChecks(fixed)});
   // A matching price formula on last chapter's remote is not this repair.
   assert.equal(act(tested,{type:'open-pr'}).repo!.pr?.status,'changes-requested');
   const committed=command(command(tested,'git add app.js'),'git commit -m receipt');
   assert.equal(act(committed,{type:'open-pr'}).repo!.pr?.status,'changes-requested');
   assert.deepEqual(saved(assist(committed,'publish')).completed,[0,1]);
  }
 });
}

test('an older checkout save with no separate incoming revision can still finish and keeps its exact source',()=>{
 const first=delivered();
 first.mission=1;
 first.repo!.pr=null;
 first.tests=null;
 first.machines.local.files[first.repo!.root+'/app.js']=checkoutStartSource(first.repo!);
 const old=saved(first);
 const fixed=editCafeFixture(old,'multiply');
 assert.deepEqual(dirtyFiles(fixed),[]);
 const tested=act(fixed,{type:'test-result',hash:sourceHash(projectFiles(fixed)),checks:runCodeChecks(fixed)});
 assert.deepEqual(saved(assist(tested,'publish')).completed,[0,1]);
});

test('an incoming revision beyond the workspace budget cannot leave an oversized save',()=>{
 const before=delivered();
 before.repo!.pr=null;
 const padding=4_089_995-JSON.stringify(before).length;
 before.logs.push('x'.repeat(padding));
 const next=act(saved(before),{type:'next-mission'});
 assert.equal(next.mission,0);
 assert.ok(next.notice);
 assert.deepEqual(next.repo,before.repo);
 assert.deepEqual(projectFiles(next),projectFiles(before));
 assert.deepEqual(saved(next).completed,[0]);
});

test('a new push cannot deploy an older merged checkout or use its proof for a different file',()=>{
 let s=act(delivered(),{type:'next-mission'});
 s=editCafeFixture(s,'multiply');
 s=act(s,{type:'test-result',hash:sourceHash(projectFiles(s)),checks:runCodeChecks(s)});
 for(const cmd of ['git add .','git commit -m first','git push'])s=command(s,cmd);
 s=act(act(s,{type:'open-pr'}),{type:'merge-pr'});
 assert.equal(s.repo!.pr?.status,'merged');
 const live=s.repo!.deployed;
 s=act(s,{type:'edit',path:'app.js',content:'function calculateTotal(price, quantity) { return 13500; }'});
 for(const cmd of ['git add .','git commit -m later','git push'])s=command(s,cmd);
 const retry=act(s,{type:'deploy'});
 assert.deepEqual(retry.repo!.deployed,live);
 assert.deepEqual(retry.completed,[0]);
 assert.equal(retry.credits,s.credits);
 assert.equal(act(retry,{type:'open-pr'}).repo!.pr?.status,'changes-requested');
});
