import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,runCommand,type GameState} from './engine.ts';
import {HOME,PROJECT,REPO_URL} from './content.ts';
import {readSave} from './save.ts';
import {guidedSetupCommand,runSetupStep} from './setup.ts';
import {nextCoachCommand} from './terminal-coach.ts';
import {terminalPathTip} from './terminal-path-tip.ts';
import {translateTerminalOutput} from './terminal-translations.ts';

function run(game:GameState,...lines:string[]){
 for(const line of lines){
  const result=runCommand(game,line);
  assert.equal(result.error,false,line+' → '+result.output);
  game=result.state;
 }
 return game;
}

function refused(game:GameState,line:string,reason:RegExp){
 const result=runCommand(game,line);
 assert.equal(result.error,true,line);
 assert.match(result.output,reason);
 assert.deepEqual(result.state.machines,game.machines);
 assert.deepEqual(result.state.repo,game.repo);
 assert.deepEqual(result.state.completed,game.completed);
 assert.equal(result.state.credits,game.credits);
 assert.equal(result.state.xp,game.xp);
 return result.state;
}

const clone='git clone '+REPO_URL;

test('touch on an existing folder does not leave a ghost file behind after save and rmdir',()=>{
 for(const edition of ['demo','full'] as const){
  let state=createGame();
  for(const line of ['mkdir "새 메모"','touch "새 메모"','touch "./새 메모/"','touch .']){
   const result=runCommand(state,line,edition);
   assert.equal(result.error,false,result.output);
   state=result.state;
  }
  assert.equal(Object.hasOwn(state.machines.local.files,HOME+'/새 메모'),false);
  assert.equal(Object.hasOwn(state.machines.local.files,HOME),false);
  const after=runCommand(readSave(JSON.stringify(state)),'rmdir "새 메모/"',edition);
  assert.equal(after.error,false);
  assert.doesNotMatch(runCommand(after.state,'ls').output,/새 메모/);
 }
});

test('an old name collision is repaired on explicit directory removal without deleting the file',()=>{
 for(const line of ['rmdir order','rm -r order/']){
  const legacy=run(createGame(),'mkdir order');
  legacy.machines.local.files[HOME+'/order']='saved receipt';
  const loaded=readSave(JSON.stringify(legacy)),result=runCommand(loaded,line);
  assert.equal(result.error,false);
  assert.equal(runCommand(result.state,'cat order').output,'saved receipt');
  assert.ok(!result.state.machines.local.dirs.includes(HOME+'/order'));
  assert.ok(loaded.machines.local.dirs.includes(HOME+'/order'));
  const notes=['ko','ja','en','zh'] as const;
  assert.equal(new Set(notes.map(lang=>translateTerminalOutput(line,result.output,lang))).size,4);
  assert.equal(runCommand(readSave(JSON.stringify(result.state)),'cat order').output,'saved receipt');
 }
});

test('mkdir refuses a file or file ancestor and cannot partially create a batch',()=>{
 const initial=run(createGame(),'echo keep > note');
 for(const cmd of ['mkdir note','mkdir -p note','mkdir fresh note'])refused(initial,cmd,/File exists/);
 for(const cmd of ['mkdir note/sub','mkdir -p scratch note/sub','touch note/sub','cd note'])refused(initial,cmd,/Not a directory/);
 const after=run(initial,'touch note','mkdir parent parent/sub','mkdir -p parent/sub/deep parent/sub');
 assert.equal(runCommand(after,'cat note').output,'keep\n');
 assert.equal(new Set(after.machines.local.dirs).size,after.machines.local.dirs.length);
 assert.equal(runCommand(after,'cd parent/sub/deep').error,false);
});

test('a failed copy or move preserves the source, including a directory at the final target',()=>{
 const state=run(createGame(),'echo milk > sign','mkdir -p files/sign');
 for(const command of ['cp','mv']){
  refused(state,command+' sign files',/Is a directory/);
  refused(state,command+' sign missing/',/Not a directory/);
  refused(state,command+' sign/ spare',/Not a directory/);
  refused(state,command+' sign sign/nested',/Not a directory/);
  refused(state,command+' files backup',/Is a directory/);
 }
 const after=run(state,'rmdir files/sign','cp sign files/','mv files/sign files/saved','touch files/saved');
 assert.equal(runCommand(after,'cat files/saved').output,'milk\n');
 assert.equal(runCommand(after,'cat sign').output,'milk\n');
});

test('git clone accepts an existing empty directory and creates the parents of a custom one',()=>{
 const folder=run(createGame(),'mkdir menu-site',clone);
 assert.equal(folder.repo?.root,PROJECT);
 assert.equal(folder.machines.local.dirs.filter(p=>p===PROJECT).length,1);
 const nested=run(createGame(),clone+' "my jobs/today/menu"','cd "my jobs/today/menu"','cd ..','cd ..');
 assert.equal(nested.machines.local.cwd,HOME+'/my jobs');
 assert.equal(runCommand(nested,'ls').output,'today/');
 const fromHere=run(createGame(),'mkdir empty','cd empty',clone+' .');
 assert.equal(fromHere.repo?.root,HOME+'/empty');
 const file=run(createGame(),'echo held > menu-site');
 refused(file,clone,/destination path/);
 refused(file,clone+' menu-site/inside',/Not a directory/);
});

test('after an occupied clone the next hint uses a free name and setup follows it to preview',()=>{
 for(const blocker of [['mkdir menu-site','echo keep > menu-site/.draft'],['echo keep > menu-site']]){
  const state=run(createGame(),...blocker,'mkdir menu-site-2','touch menu-site-3');
  const failed=refused(state,clone,/destination path/);
  const command=clone+' menu-site-4';
  assert.equal(guidedSetupCommand(failed),command);
  const hint=nextCoachCommand(failed)!;
  assert.equal(hint.command,command);
  for(const lang of ['en','ko','ja','zh'] as const)assert.match(hint.lesson[lang],/menu-site-4/);
  const copied=runSetupStep(failed,'copy');
  assert.deepEqual(copied.commands,[command]);
  assert.equal(copied.state.repo?.root,PROJECT+'-4');
  assert.equal(nextCoachCommand(copied.state)?.command,'cd menu-site-4');
  const prepared=runSetupStep(copied.state,'prepare'),started=runSetupStep(prepared.state,'preview');
  assert.equal(started.readiness.ready,true);
  assert.equal(started.state.machines.local.files[blocker.length===2?PROJECT+'/.draft':PROJECT],'keep\n');
  assert.equal(started.state.credits,state.credits);
  assert.equal(started.state.xp,state.xp);
 }
});

test('localized path tips are for the most recent failure, never the contents of a player file',()=>{
 const start=run(createGame(),'mkdir notes','touch notes/.hidden');
 const checks=[
  ['rmdir notes',/not empty/,/ls -la/],['cd oops',/No such file/,/pwd/],
  ['cd welcome.txt',/Not a directory/,/cat/],['mkdir welcome.txt',/File exists/,/ls -l/],
  ['rm notes',/Is a directory/,/rmdir/],['rmdir .',/not empty/,/ls -la/],
 ] as const;
 for(const [cmd,error,pattern] of checks){
  const failed=refused(start,cmd,error);
  const tips=(['ko','ja','zh','en'] as const).map(lang=>terminalPathTip(failed,lang));
  assert.equal(new Set(tips).size,4);
  for(const tip of tips)assert.match(tip!,pattern);
  assert.equal(terminalPathTip(run(failed,'pwd'),'ja'),null);
  failed.machine='server';
  assert.equal(terminalPathTip(failed,'zh'),null);
 }
 assert.equal(terminalPathTip(run(start,'echo "rmdir: notes: Directory not empty"'),'en'),null);
});

test('after cloning with spaces, the folder hint actually gets back to the project',()=>{
 const state=run(createGame(),clone+' "day one"');
 const failed=refused(state,'git status',/not a git repository/);
 const hint=terminalPathTip(failed,'ja')!;
 const command=hint.slice(hint.indexOf('cd '));
 assert.equal(command,'cd "'+HOME+'/day one"');
 const returned=run(failed,command,'git status');
 assert.equal(returned.machines.local.cwd,state.repo!.root);
 assert.equal(terminalPathTip(returned,'ja'),null);
});
