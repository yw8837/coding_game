import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,act,runCommand} from './engine.ts';
import {readSave} from './save.ts';
import {hasGameProgress} from './resume-progress.ts';

test('fresh/reset saves and their restored envelopes have nothing to continue',()=>{
 const fresh=createGame();
 assert.equal(hasGameProgress(fresh),false);
 assert.equal(hasGameProgress(readSave(JSON.stringify(fresh))),false);
 fresh.notice='Workspace ready';fresh.logs.push('[system] save restored');
 assert.equal(hasGameProgress(fresh),false);
 const old=JSON.parse(JSON.stringify(createGame()));delete old.gameplay;
 assert.equal(hasGameProgress(readSave(JSON.stringify(old))),false);
});

test('continue includes early terminal work, accepted jobs and saved source before a clear',()=>{
 for(const state of [runCommand(createGame(),'help').state,runCommand(createGame(),'pwd').state,runCommand(createGame(),'echo hello > notes.txt').state,act(createGame(),{type:'accept'})]){
  assert.equal(state.completed.length,0);
  assert.equal(hasGameProgress(state),true);
  assert.equal(hasGameProgress(readSave(JSON.stringify(state))),true);
 }
 // Even an imported source-only save without terminal history must be protected.
 const edited=createGame();edited.machines.local.files['/home/dev/notes.txt']='my draft';
 assert.equal(hasGameProgress(readSave(JSON.stringify(edited))),true);
});

test('a fresh reset has no resume progress and does not mutate the earlier state',()=>{
 const started=runCommand(createGame(),'pwd').state;
 assert.equal(hasGameProgress(started),true);
 const reset=readSave(JSON.stringify(createGame()));
 assert.equal(hasGameProgress(reset),false);
 assert.equal(hasGameProgress(started),true);
});

for(const lang of ['ko','en','ja','zh'] as const){
 test('the '+lang+' stock workspace is readable and does not enable Continue',()=>{
  const path='/home/dev/welcome.txt',fresh=createGame(lang);
  const note=fresh.machines.local.files[path],server=fresh.machines.server.files[path];
  assert.ok(note.includes('Localhost Hero')&&note.includes('help'));
  assert.ok(note.includes({ko:'첫 의뢰',en:'first request',ja:'最初の依頼',zh:'第一份委托'}[lang]));
  assert.ok(server.includes('mono-server')&&server.includes('exit'));
  if(lang!=='ko')assert.doesNotMatch(note+server,/[가-힣]/);
  assert.equal(hasGameProgress(readSave(JSON.stringify(fresh))),false);
  const first=runCommand(fresh,'cat welcome.txt','full',lang);
  assert.equal(first.output,note);
  assert.equal(hasGameProgress(first.state),true);
  fresh.machines.local.files[path]='My draft · 메뉴';
  const restored=readSave(JSON.stringify(fresh));
  assert.equal(hasGameProgress(restored),true);
  assert.equal(runCommand(restored,'cat welcome.txt','full','ja').output,'My draft · 메뉴');
 });
}

test('stock pre-localization files do not unlock Continue, even after restoration',()=>{
 const path='/home/dev/welcome.txt',old=createGame();
 old.machines.local.files[path]=old.machines.server.files[path]='CODE:SHIFT 작업실에 오신 것을 환영합니다.\nhelp로 지원 명령을 확인하세요.\n';
 const restored=readSave(JSON.stringify(old));
 assert.equal(hasGameProgress(restored),false);
 assert.equal(restored.machines.local.files[path],old.machines.local.files[path]);
 delete restored.machines.server.files[path];
 assert.equal(hasGameProgress(restored),true);
});
