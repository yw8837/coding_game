import test from 'node:test';
import assert from 'node:assert/strict';
import {act,createGame,runCommand} from './engine.ts';
import {runSetupStep,setupReadiness} from './setup.ts';
import {coachStage} from './coach.ts';
import {exploreCommands,friendlyCommand,nextCoachCommand,setupMilestones,COACH_LESSONS} from './terminal-coach.ts';
import {prepareWorkspace} from './assisted.ts';
import {terminalCompletionsAtCursor} from './terminal-input.ts';

test('a player can type the whole cafe setup, one coached command at a time',()=>{
 let s=act(createGame(),{type:'accept'});const typed:string[]=[];
 for(let i=0;i<12;i++){
  const next=nextCoachCommand(s);if(!next)break;
  for(const lang of ['ko','en','ja','zh'] as const)assert.ok(next.lesson[lang].length>10);
  typed.push(next.command);const result=runCommand(s,next.command);assert.equal(result.error,false,next.command+' → '+result.output);s=result.state;
 }
 assert.deepEqual(typed,['git clone https://cathub.dev/mono/menu-site.git','cd menu-site','sudo apt update','sudo apt install nodejs npm','npm install','npm run dev']);
 assert.equal(setupReadiness(s).ready,true);assert.equal(nextCoachCommand(s),null);assert.equal(coachStage(s),'inspect');
 assert.ok(setupMilestones(s).every(m=>m.done));
});

test('the next command agrees with the clone receipt even before installing Node',()=>{
 for(const lang of ['ko','en','ja','zh'] as const){
  const accepted=act(createGame(),{type:'accept'});
  const cloned=runCommand(accepted,'git clone https://cathub.dev/mono/menu-site.git','full',lang);
  assert.equal(cloned.error,false);
  const enter=nextCoachCommand(cloned.state)!;
  assert.equal(enter.command,'cd menu-site');
  assert.ok(cloned.output.includes("Cloning into 'menu-site'"),lang+' clone output: '+cloned.output);
  assert.equal(cloned.output.includes(enter.command),false,'the next command stays in the optional hint');
  assert.equal(cloned.state.machines.local.cwd,accepted.machines.local.cwd);
  const inside=runCommand(cloned.state,enter.command,'full',lang).state;
  assert.equal(nextCoachCommand(inside)?.command,'sudo apt update');
 }
});

test('custom clone receipts name the whole destination and the suggested command enters that same folder',()=>{
 for(const destination of ['Side Street','work/Corner Shop','work/Alley','../Cafe']){
  const state=act(createGame(),{type:'accept'});
  const cloned=runCommand(state,'git clone https://cathub.dev/mono/menu-site.git "'+destination+'"');
  assert.equal(cloned.error,false);
  assert.ok(cloned.output.includes("Cloning into '"+destination+"'"));
  const enter=nextCoachCommand(cloned.state)!;
  assert.equal(enter.concept,'cd');
  assert.equal(cloned.output.includes(enter.command),false);
  const inside=runCommand(cloned.state,enter.command);
  assert.equal(inside.error,false);
  assert.equal(inside.state.machines.local.cwd,cloned.state.repo?.root);
 }
});

test('the coach resumes from wherever the player wandered off to',()=>{
 let s=act(createGame(),{type:'accept'});
 for(const line of ['git clone https://cathub.dev/mono/menu-site.git','sudo apt update','sudo apt install nodejs npm','mkdir notes','cd notes'])s=runCommand(s,line).state;
 assert.equal(nextCoachCommand(s)?.command,'cd ~/menu-site');assert.equal(nextCoachCommand(s)?.concept,'cd');
 assert.deepEqual(setupMilestones(s).map(m=>m.done),[true,true,false,false]);
 assert.equal(friendlyCommand(s,'cd "/home/dev"'),'cd ~');assert.equal(friendlyCommand(s,'cd "/home/dev/my folder"'),'cd "/home/dev/my folder"');
 assert.equal(Object.keys(COACH_LESSONS).length,8);
});

test('folder hints, Tab and automated preparation agree when the clone has punctuation in its name',()=>{
 for(const name of ["Jiwoo's",'Jiwoo "Cafe"','Jiwoo & Min','Jiwoo;01','Jiwoo\\draft','Jiwoo>shop']){
  const state=act(createGame(),{type:'accept'});
  const raw='"'+name.replace(/["\\]/g,letter=>'\\'+letter)+'"';
  const cloned=runCommand(state,'git clone https://cathub.dev/mono/menu-site.git '+raw);
  assert.equal(cloned.error,false);
  const home=cloned.state.repo!.root;
  const completion=terminalCompletionsAtCursor(cloned.state,'cd Jiw',6);
  assert.ok(completion.length>0,name);
  const choices=[nextCoachCommand(cloned.state)!.command,...completion.map(option=>option.value)];
  for(const command of choices){
   const enter=runCommand(cloned.state,command);
   assert.equal(enter.error,false,command);
   assert.equal(enter.state.machines.local.cwd,home,command);
  }
  const prepared=runSetupStep(cloned.state,'prepare');
  assert.equal(prepared.readiness.prepared,true,name+' '+prepared.output);
 }
});

test('every suggested exploration command is valid where the coach shows it',()=>{
 let s=prepareWorkspace(act(createGame(),{type:'accept'}));
 s=act(s,{type:'inspect-preview',mobile:true,quantity:0});
 assert.equal(coachStage(s),'sign');
 for(const line of exploreCommands(s,'sign')){const r=runCommand(s,line);assert.equal(r.error,false,line+' → '+r.output);}
 assert.equal(runCommand(s,'grep -n "<h1" index.html').output.includes('<h1'),true);
 const away=runCommand(s,'cd ~').state;
 assert.equal(exploreCommands(away,'size')[0],'cd menu-site');
 assert.deepEqual(exploreCommands(s,'prepare'),[]);
});
