import {test} from 'node:test';
import assert from 'node:assert/strict';
import {act,createGame} from './engine.ts';
import {demoProgressStage,DEMO_SAMPLE_JOB} from './edition.ts';
import {exampleSolution} from './career-evaluation.ts';
import {validDemoPulse,dashboardOwnerAllowed,stageLabel} from '../demo-metrics.ts';

test('telemetry only accepts bounded stages, intervals and known fields',()=>{
 const pulse={session:'03fd149f-3c09-4cc3-baa9-5fb80acd5200',language:'ko',stage:'cafe-0-sign',seconds:15,mode:'new'};
 assert.equal(validDemoPulse(pulse),true);
 assert.equal(validDemoPulse({...pulse,language:"zh"}),true);
 assert.equal(validDemoPulse({...pulse,language:["zh"]}),false);
 for(const patch of [{stage:['title']},{stage:['bakery-repair']},{seconds:31},{seconds:-1},{seconds:Infinity},{stage:'user code'},{language:'fr'},{mode:'x'},{source:'secret source code'},{session:'guessable'}])assert.equal(validDemoPulse({...pulse,...patch}),false);
 assert.equal(validDemoPulse(null),false);
 assert.equal(stageLabel('cafe-0-sign'),'1장 · 카페 이름 고치기');
});
test('dashboard is denied without configured owner and never grants other accounts',()=>{
 assert.equal(dashboardOwnerAllowed(null,'owner@example.invalid'),false);
 assert.equal(dashboardOwnerAllowed({email:'owner@example.invalid'},undefined),false);
 assert.equal(dashboardOwnerAllowed({email:'visitor@example.invalid'},'owner@example.invalid'),false);
 assert.equal(dashboardOwnerAllowed({email:'Owner@Example.Invalid'},'owner@example.invalid'),true);
});

test('the displayed step and bakery handoff do not count as the opening ceremony',()=>{
 let state=createGame();
 const verify=(expected:string,title=false)=>{
  const stage=demoProgressStage(state,title,'size');
  assert.equal(stage,expected);
  assert.equal(validDemoPulse({session:'03fd149f-3c09-4cc3-baa9-5fb80acd5200',language:'zh',stage,seconds:1,mode:'new'}),true);
  assert.ok(!stageLabel(stage).includes('NaN'));
 };
 verify('title',true);
 verify('desktop');
 state=act(state,{type:'accept'});
 verify('cafe-0-size');
 state.completed=[0,1,2];state.mission=2;
 verify('opening');
 state=act(state,{type:'celebrate-opening'});
 verify('bakery-inbox');
 const id=DEMO_SAMPLE_JOB;
 state=act(state,{type:'career-accept',id});
 verify('bakery-inspect');
 state=act(state,{type:'career-inspect',id});
 verify('bakery-repair');
 for(const [file,content] of Object.entries(exampleSolution(id)))state=act(state,{type:'career-edit',id,file,content});
 state=act(state,{type:'career-test',id});
 verify('bakery-repair');
 state=act(state,{type:'career-deliver',id,choice:'care'});
 verify('complete');
 verify('title',true);
});
