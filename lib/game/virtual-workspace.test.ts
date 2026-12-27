import test from 'node:test';
import assert from 'node:assert/strict';
import {act,createGame,projectFiles,runCommand,type GameState} from './engine.ts';
import {HOME,REPO_URL} from './content.ts';
import {CAREER_JOBS} from './career-content.ts';
import {careerFiles,careerRoot} from './career.ts';
import {exampleSolution} from './career-evaluation.ts';
import {RELEASE_ROOT,releaseFiles,releaseSourceMapValid} from './release.ts';
import {LAB_JOBS} from './code-lab.ts';
import {LAB_ROOT,labSourcePath} from './code-lab-terminal.ts';
import {opsJobs,opsFolder,opsStartFiles} from './ops-content.ts';
import {readSave,writeSave} from './save.ts';
import {WORKSPACE_SAVE_BUDGET_CHARS} from './save-limits.ts';
import {translate} from './translations.ts';

function cafe(){
 const s=createGame();
 s.completed=[0,1,2];s.mission=2;
 return act(s,{type:'celebrate-opening'});
}
function ready(){
 let s=cafe();
 for(const n of [1,2,3])for(const job of CAREER_JOBS.filter(job=>job.act===n).slice(0,4)){
  const id=job.id;
  s=act(s,{type:'career-accept',id});
  s=act(s,{type:'career-inspect',id});
  for(const [file,content] of Object.entries(exampleSolution(id)))s=act(s,{type:'career-edit',id,file,content});
  s=act(s,{type:'career-test',id});
  s=act(s,{type:'career-deliver',id,choice:'care'});
 }
 assert.equal(s.gameplay.career.completed.length,12);
 return s;
}
function enter(s:GameState,...commands:string[]){
 for(const command of commands){
  const result=runCommand(s,command);
  assert.equal(result.error,false,command+' '+result.output);
  s=result.state;
 }
 return s;
}
function persisted(s:GameState){
 const local=s.machines.local;
 assert.deepEqual(local.dirs.filter(dir=>Object.hasOwn(local.files,dir)),[]);
 let raw='';
 writeSave({setItem(_key,value){raw=value;}},s);
 const restored=readSave(raw);
 assert.deepEqual(restored.machines.local,local);
 return restored;
}
const id='bakery-price',accept={type:'career-accept',id} as const;
const start={type:'career-release-start',format:'webapp',language:'en',starter:'delivered'} as const;
const saved=HOME+'/saved-1';

test('workspace creation preserves existing files and directory trees at each level, across a real save',()=>{
 const bakery=cafe(),portfolio=ready();
 for(const [base,root,source,action] of [[bakery,careerRoot(id),'pricing.json',accept],[portfolio,RELEASE_ROOT,'index.html',start]] as const){
  const parent=root.slice(0,root.lastIndexOf('/'));
  for(const [commands,kept] of [
   [['echo note > '+parent],saved],
   [['mkdir -p '+parent,'echo note > '+root],saved],
   [['mkdir -p '+root,'echo note > '+root+'/'+source],saved+'/'+source],
   [['mkdir -p '+root+'/'+source,'echo note > '+root+'/'+source+'/inside'],saved+'/'+source+'/inside'],
   [['mkdir -p '+root,'echo note > '+root+'/scratch'],saved+'/scratch'],
  ] as const){
   const before=enter(base,...commands),original=JSON.stringify(before);
   const s=persisted(act(before,action));
   assert.equal(JSON.stringify(before),original);
   assert.equal(s.credits,before.credits);
   assert.equal(s.xp,before.xp);
   assert.equal(s.machines.local.files[kept],'note\n');
   assert.equal(runCommand(s,'cat '+kept).output,'note\n');
   assert.ok(s.machines.local.dirs.includes(parent)&&s.machines.local.dirs.includes(root));
   if(action.type==='career-accept')assert.deepEqual(careerFiles(s,id),CAREER_JOBS.find(j=>j.id===id)!.files);
   else assert.ok(s.gameplay.career.release.started&&releaseSourceMapValid(releaseFiles(s)));
   for(const language of ['ko','en','ja','zh'] as const){
    const message=translate(s.notice,language);
    assert.ok(message.includes('~/saved-1'));
    if(language!=='ko')assert.doesNotMatch(message,/[가-힣]/);
   }
   const reopened=persisted(act(s,action));
   assert.deepEqual(reopened.machines.local,s.machines.local);
   assert.equal(reopened.notice,'');
  }
  const empty=act(enter(base,'mkdir -p '+root),action);
  assert.equal(empty.notice,'');
  assert.equal(empty.machines.local.dirs.includes(saved),false);
 }
});

test('a conflicting cafe checkout keeps its work, terminal position, dependencies and repository together',()=>{
 const folder=careerRoot(id);
 const before=enter(cafe(),'echo old > saved-1','mkdir saved-2','git clone '+REPO_URL+' '+folder,'cd '+folder,'echo draft > note.txt',
  'sudo apt update','sudo apt install nodejs npm python3 python3-pip','pip install -r requirements.txt',
  'npm install','npm run dev','python3 server.py');
 const files=projectFiles(before);
 const result=persisted(act(before,accept));
 const next=HOME+'/saved-3';
 assert.equal(result.repo?.root,next);
 assert.deepEqual(projectFiles(result),files);
 assert.equal(result.machines.local.cwd,next);
 assert.equal(result.machines.local.frontendRoot,next);
 assert.equal(result.machines.local.backendRoot,next);
 assert.deepEqual(result.machines.local.dependencies,[next]);
 assert.deepEqual(result.machines.local.pythonDeps,[next]);
 assert.equal(result.machines.local.files[saved],'old\n');
 assert.ok(result.machines.local.dirs.includes(HOME+'/saved-2'));
 assert.equal(runCommand(result,'cat note.txt').output,'draft\n');
 assert.equal(runCommand(result,'git status').error,false);
 const restarted=enter(result,'pkill python3','python3 server.py','pkill node','npm run dev');
 assert.deepEqual(restarted.machines.local.processes,{frontend:true,backend:true});
 assert.equal(restarted.machines.local.backendRoot,next);
 assert.equal(restarted.machines.local.frontendRoot,next);
 persisted(restarted);
});

test('a folder cannot hide newly restored editor source or an optional solution file',()=>{
 const root=careerRoot(id);
 let s=enter(act(cafe(),accept),'cd '+root,'rm pricing.json','mkdir pricing.json','echo one > pricing.json/note','mkdir solution.js','echo two > solution.js/note');
 const changes=exampleSolution(id)['pricing.json'];
 s=persisted(act(s,{type:'career-edit',id,file:'pricing.json',content:changes}));
 assert.equal(s.machines.local.files[saved+'/note'],'one\n');
 assert.equal(careerFiles(s,id)['pricing.json'],changes);
 s=persisted(act(s,{type:'career-code-mode',id,mode:'javascript'}));
 assert.ok(careerFiles(s,id)['solution.js'].includes('function solve'));
 assert.equal(s.machines.local.files[HOME+'/saved-2/note'],'two\n');
 assert.equal(careerFiles(s,id)['pricing.json'],changes);
 assert.equal(s.gameplay.career.completed.length,0);
});

test('Python, SQL and the code lab preserve an existing script and move conflicting directories out of the way',()=>{
 for(const track of ['python','sql'] as const){
  const s=cafe();
  if(track==='sql'){
   const ids=opsJobs('python').slice(0,3).map(j=>j.id);
   s.gameplay.ops={accepted:ids,completed:ids,runs:{}};
  }
  const job=opsJobs(track)[0],root=opsFolder(job);
  const original=enter(s,'mkdir -p '+root+'/'+job.main,'echo safe > '+root+'/'+job.main+'/my-note');
  const taken=persisted(act(original,{type:'ops-accept',id:job.id}));
  assert.equal(taken.machines.local.files[root+'/'+job.main],opsStartFiles(job)[job.main]);
  assert.equal(taken.machines.local.files[saved+'/my-note'],'safe\n');
  const existing=enter(s,'mkdir -p '+root,'echo draft > '+root+'/'+job.main);
  const again=persisted(act(existing,{type:'ops-accept',id:job.id}));
  assert.equal(again.machines.local.files[root+'/'+job.main],'draft\n');
  assert.equal(again.notice,'');
 }
 const job=LAB_JOBS[0],path=labSourcePath(job.id);
 const original=enter(cafe(),'mkdir -p '+path,'echo safe > '+path+'/my-note');
 const s=act(original,{type:'lab-workspace',id:job.id});
 assert.match(s.notice,/~\/saved-1/);
 assert.equal(s.machines.local.files[path],job.starter);
 assert.equal(s.machines.local.files[saved+'/my-note'],'safe\n');
 assert.ok(s.machines.local.dirs.includes(LAB_ROOT));
 persisted(s);
});

test('a lab draft after a source was replaced by a folder keeps the folder and its contents',()=>{
 const job=LAB_JOBS[0],path=labSourcePath(job.id);
 const original=enter(act(cafe(),{type:'lab-workspace',id:job.id}),'rm '+path,'mkdir '+path,'echo earlier > '+path+'/note');
 const s=persisted(act(original,{type:'lab-draft',id:job.id,source:'function solve(x){return x;}'}));
 assert.equal(s.machines.local.files[saved+'/note'],'earlier\n');
 assert.equal(s.machines.local.files[path],s.gameplay.lab.drafts[job.id]);
 assert.match(s.notice,/~\/saved-1/);
});

test('a 300 character path stays reachable, the server stays untouched and old saved files are never reused',()=>{
 const root=careerRoot(id),filename='n'.repeat(299-root.length),path=root+'/'+filename;
 assert.equal(path.length,300);
 const before=enter(cafe(),'mkdir -p '+root,'echo earlier > '+path,'mkdir -p saved-1/inner','echo note > saved-1/inner/title','echo old > saved-2');
 before.machines.server.files[path]='on server';
 const result=persisted(act(before,accept));
 const newPath=HOME+'/saved-3/'+filename;
 assert.equal(result.machines.local.files[newPath],'earlier\n');
 assert.equal(runCommand(result,'cat '+newPath).output,'earlier\n');
 assert.equal(result.machines.local.files[saved+'/inner/title'],'note\n');
 assert.equal(result.machines.local.files[HOME+'/saved-2'],'old\n');
 assert.deepEqual(result.machines.server,before.machines.server);
});

test('a large pre-existing photo library survives the first release, with the larger allowance confined to a local archive',()=>{
 const base=enter(ready(),'mkdir -p '+RELEASE_ROOT,'touch '+RELEASE_ROOT+'/assets.json');
 const source=JSON.stringify({notes:'a'.repeat(100000)});
 base.machines.local.files[RELEASE_ROOT+'/assets.json']=source;
 const result=persisted(act(persisted(base),start));
 assert.equal(result.machines.local.files[saved+'/assets.json'],source);
 assert.ok(!Object.hasOwn(releaseFiles(result),'assets.json'));
 for(const path of [HOME+'/saved-0/assets.json',HOME+'/saved-1/not-assets.json',HOME+'/saved-1/sub/assets.json',HOME+'/my/assets.json']){
  const invalid=structuredClone(result);invalid.machines.local.files[path]=source;
  assert.throws(()=>readSave(JSON.stringify(invalid)));
 }
 for(const [machine,content] of [['local','a'.repeat(500001)],['server',source]] as const){
  const invalid=structuredClone(result);invalid.machines[machine].files[saved+'/assets.json']=content;
  assert.throws(()=>readSave(JSON.stringify(invalid)));
 }
});

function fillWorkspace(s:GameState){
 const files=s.machines.local.files;
 const tail=HOME+'/fill';
 files[tail]='';
 let space=WORKSPACE_SAVE_BUDGET_CHARS-JSON.stringify(s).length;
 for(let n=0;space>60000;n++){
  const name=HOME+'/extra-'+n;
  const available=space-JSON.stringify(name).length-4; // colon, two quotes and a comma
  const length=Math.min(60000,available);
  files[name]='x'.repeat(length);
  space=available-length;
 }
 files[tail]='x'.repeat(space);
 assert.equal(JSON.stringify(s).length,WORKSPACE_SAVE_BUDGET_CHARS);
}

test('a full save rejects a checkout atomically and still lets the player make space and retry',()=>{
 const root=careerRoot(id);
 const before=enter(cafe(),'mkdir -p '+root,'echo original > '+root+'/note');
 fillWorkspace(before);
 const blocked=persisted(act(persisted(before),accept));
 assert.deepEqual(blocked.machines,before.machines);
 assert.deepEqual(blocked.gameplay,before.gameplay);
 assert.match(blocked.notice,/저장 공간/);
 for(const language of ['en','ja','zh'] as const)assert.doesNotMatch(translate(blocked.notice,language),/[가-힣]/);
 const cleared=enter(blocked,'rm ~/extra-0');
 const retried=persisted(act(cleared,accept));
 assert.equal(retried.machines.local.files[saved+'/note'],'original\n');
 assert.ok(retried.gameplay.career.accepted.includes(id));
});

test('reserved progress space remains available to inspect, test and deliver when the workspace is full',()=>{
 let s=act(cafe(),accept);
 for(const [file,content] of Object.entries(exampleSolution(id)))s=act(s,{type:'career-edit',id,file,content});
 fillWorkspace(s);
 s=act(s,{type:'career-inspect',id});
 assert.ok(s.gameplay.career.inspected.includes(id));
 s=act(s,{type:'career-test',id});
 assert.equal(s.gameplay.career.proofs[id]?.passed,true);
 s=persisted(act(s,{type:'career-deliver',id,choice:'care'}));
 assert.deepEqual(s.gameplay.career.completed,[id]);
});
