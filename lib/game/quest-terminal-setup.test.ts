import test from 'node:test';
import assert from 'node:assert/strict';
import {act,createGame,runCommand} from './engine.ts';
import {currentTask} from './workflow.ts';
import {questGuidance,terminalSetupTask} from './quest-guidance.ts';

const accepted=()=>act(act(act(createGame(),{type:'read-message',id:'welcome'}),{type:'accept'}),{type:'discover',what:'repo'});

test('the direct terminal follows commands actually completed and keeps examples out of the input',()=>{
 let state=accepted();
 const tasks=['git clone https://cathub.dev/mono/menu-site.git','cd menu-site','sudo apt update','sudo apt install nodejs npm','npm install','npm run dev'];
 const titles=new Set<string>();
 for(const command of tasks){
  const task=currentTask(state);
  assert.equal(task.app,'computer');
  const before=JSON.stringify(state);
  for(const lang of ['ko','en','ja','zh'] as const){
   const active=terminalSetupTask(state,task,['computer','terminal'],lang);
   assert.equal(active.app,'terminal');
   assert.equal(active.exampleCommand,command);
   assert.equal(active.command,undefined,'no automatic insert action');
   assert.equal(active.title.includes(command),false);
   assert.equal(questGuidance(active,false,['terminal']).showAction,false);
   if(lang!=='ko')assert.doesNotMatch(active.title+active.detail,/[가-힣]/);
   if(lang==='en')titles.add(active.title);
  }
  assert.equal(terminalSetupTask(state,task,['terminal','computer'],'en'),task);
  assert.equal(terminalSetupTask(state,task,[],'en'),task);
  assert.equal(JSON.stringify(state),before);
  state=runCommand(state,command).state;
 }
 assert.equal(titles.size,tasks.length);
 const inspect=currentTask(state);
 assert.equal(inspect.id,'inspect');
 assert.equal(terminalSetupTask(state,inspect,['terminal'],'ja'),inspect);
 assert.deepEqual(state.completed,[]);
});

test('custom clone paths, errors and out of order preparation stay recoverable',()=>{
 let state=accepted();
 const inTerminal=()=>terminalSetupTask(state,currentTask(state),['terminal'],'en');
 state=runCommand(state,'sudo apt update').state;
 state=runCommand(state,'git clone https://cathub.dev/mono/menu-site.git "Side Street"').state;
 assert.match(inTerminal().title,/Side Street/);
 state=runCommand(state,'cd nowhere').state;
 assert.equal(inTerminal().exampleCommand,'cd "/home/dev/Side Street"');
 state=runCommand(state,'cd "Side Street"').state;
 assert.equal(inTerminal().exampleCommand,'sudo apt install nodejs npm');
 state=runCommand(state,'sudo apt install nodejs npm').state;
 assert.equal(inTerminal().exampleCommand,'npm install');
 assert.equal(state.credits,accepted().credits);
});
