import test from 'node:test';
import assert from 'node:assert/strict';
import {CAREER_JOBS} from './career-content.ts';
import {careerActCount,careerRouteCount,careerRouteReady,careerPriorActsReady,careerEndingFor,districtProgress,nextDistrict} from './career-progress.ts';
import {act,createGame,type GameState} from './engine.ts';
import {careerNext} from './career.ts';
import {mapLead,freePlayGoal} from './free-play.ts';
import {DAY_RUSH_IDS,NIGHT_RUSH_IDS} from './cafe-rush.ts';
import {careerTags} from './career-tags.ts';
import {exampleSolution} from './career-evaluation.ts';
import {RELEASE_EXAMPLE,releaseUnlocked} from './release.ts';
import {readSave} from './save.ts';
import {currentTask} from './workflow.ts';

function opened(){const s=createGame();s.completed=[0,1,2];s.mission=2;return act(s,{type:'celebrate-opening'});}
function deliver(s:GameState,id:string,choice='care'){
 s=act(act(s,{type:'career-accept',id}),{type:'career-inspect',id});
 for(const [file,content] of Object.entries(exampleSolution(id)))s=act(s,{type:'career-edit',id,file,content});
 return act(act(s,{type:'career-test',id}),{type:'career-deliver',id,choice});
}
test('the map varies the work, leaves choices open and resumes the active file',()=>{
 let s=opened();
 const route:string[]=[];
 for(let i=0;i<12;i++){
  const c=s.gameplay.career,before=structuredClone(c);
  assert.equal(freePlayGoal(c),null);
  const next=mapLead(c)!;
  assert.ok(next);
  assert.equal(next.act,Math.floor(i/4)+1);
  assert.deepEqual(c,before);
  route.push(next.id);
  s=deliver(s,next.id);
 }
 assert.equal(new Set(route).size,12);
 for(const id of ['bakery-price','clinic-form','museum-layout','transit-logs','festival-report'])assert.ok(route.includes(id),id);
 assert.equal(new Set(CAREER_JOBS.filter(job=>route.includes(job.id)).map(job=>careerTags(job).track)).size,4);
 assert.equal(releaseUnlocked(s),true);
 const active=act(opened(),{type:'career-accept',id:'bike-hours'});
 assert.equal(mapLead(active.gameplay.career)?.id,'bike-hours');
 assert.equal(mapLead(active.gameplay.career,3)?.act,3); // A named district can be previewed.
 assert.equal(mapLead(active.gameplay.career)?.id,'bike-hours');
 assert.deepEqual(active.gameplay.career.accepted,['bike-hours']);
});

test('any four distinct contracts per district advance; extra early contracts cannot skip another district',()=>{
 const selected=CAREER_JOBS.filter((_,index)=>index%6>=2).map(job=>job.id);
 assert.equal(careerRouteReady(selected),true);assert.equal(careerRouteCount(selected),12);
 assert.equal(careerActCount([...selected,...selected],1),4);
 assert.equal(careerPriorActsReady(selected.filter(id=>CAREER_JOBS.find(j=>j.id===id)!.act!==2),3),false);
 const wrong=CAREER_JOBS.filter((_,index)=>index<12).map(job=>job.id);
 assert.equal(careerRouteReady(wrong),false);assert.equal(careerRouteCount(wrong),8);
});

test('the district meter separates four story jobs, optional deliveries and the first actual gate',()=>{
 const ids=CAREER_JOBS.map(job=>job.id);
 const order=[2,5,3,0,4,1,7,9,8,10,11,6,17,14,12,13,15,16].map(index=>ids[index]);
 for(let step=0;step<=order.length;step++){
  const completed=order.slice(0,step);
  const current=step<4?1:step<10?2:step<16?3:null;
  assert.equal(nextDistrict(completed),current);
  let progress=0,extras=0;
  for(const district of [1,2,3] as const){
   const status=districtProgress(completed,district);
   assert.equal(status.total,6);
   assert.equal(status.target,4);
   assert.equal(status.earned+status.needed,status.target);
   assert.equal(status.earned+status.extra,careerActCount(completed,district));
   assert.equal(status.blockedBy,current&&current<district?current:null);
   assert.equal(!status.blockedBy,careerPriorActsReady(completed,district));
   progress+=status.earned;
   extras+=status.extra;
  }
  assert.equal(progress,careerRouteCount(completed));
  assert.equal(progress+extras,step);
 }
 assert.deepEqual(districtProgress(['invalid',...order,...order],1),districtProgress(order,1));
});
test('choosing a district never assigns the first listed client and extra jobs cannot pay down the next district',()=>{
 let s=opened();
 const rows=CAREER_JOBS.filter(job=>job.act===1);
 const see=(district:number,remaining:number)=>{
  const task=currentTask(s);
  assert.equal(task.id,'career-next');
  assert.equal(task.app,'career');
  for(const lang of ['ko','en','ja','zh'] as const){
   assert.ok(task.localized?.title[lang].includes(String(district)));
   assert.ok(task.localized?.objective?.[lang].includes(String(remaining)));
   assert.ok(task.localized?.detail[lang].length);
   assert.notEqual(task.localized?.detail[lang],careerNext(s)?.brief[lang]);
  }
  assert.doesNotMatch(task.localized!.objective!.ja,/[가-힣]/);
  assert.doesNotMatch(task.localized!.objective!.zh,/[가-힣]/);
 };
 see(1,4);
 assert.deepEqual(s.gameplay.career.accepted,[]);
 for(const [i,job] of rows.slice().reverse().entries()){
  s=act(s,{type:'career-accept',id:job.id});
  assert.equal(currentTask(s).id,'career-inspect');
  s=deliver(s,job.id);
  if(i<3)see(1,3-i);
  else see(2,4);
 }
 assert.equal(currentTask(opened(),'demo').id,'demo-sample-accept');
});

test('a chosen 12-contract route publishes, saves, and keeps its ending when optional work is completed later',()=>{
 let s=opened();const selected=CAREER_JOBS.filter((_,index)=>index%6<4);
 for(const [index,job] of selected.entries())s=readSave(JSON.stringify(deliver(s,job.id,index<8?'care':'craft')));
 assert.equal(s.gameplay.career.completed.length,12);assert.equal(releaseUnlocked(s),true);
 assert.equal(currentTask(s).id,'release-start');
 s=act(s,{type:'career-release-start'});
 for(const [file,content] of Object.entries(RELEASE_EXAMPLE))s=act(s,{type:'career-release-edit',file,content});
 for(const type of ['career-release-test','career-release-build','career-release-publish','career-ending'] as const)s=act(s,{type});
 assert.equal(s.gameplay.career.ending,'community');assert.equal(s.gameplay.career.endingJobs.length,12);
 const premature=structuredClone(s);premature.gameplay.career.release={formatRevision:2,started:false,proof:null,build:null,published:null};assert.throws(()=>readSave(JSON.stringify(premature)));
 const frozen=[...s.gameplay.career.endingJobs];
 const firstExtra=mapLead(s.gameplay.career)!;
 assert.equal(firstExtra.id,'clinic-form');
 assert.equal(freePlayGoal(s.gameplay.career)?.view,'map');
 for(const lang of ['ko','en','ja','zh'] as const){
  const task=currentTask(s);
  assert.equal(task.id,'career-finished');
  assert.ok(task.localized?.objective?.[lang].includes(firstExtra.client[lang]));
  assert.ok(task.localized?.objective?.[lang].includes('6'));
  if(lang!=='ko')assert.doesNotMatch(task.localized!.detail[lang],/[가-힣]/);
 }
 for(const job of CAREER_JOBS.filter(job=>!selected.includes(job))){
  s=act(s,{type:'career-accept',id:job.id});assert.equal(currentTask(s).id,'career-inspect');
  s=readSave(JSON.stringify(deliver(s,job.id,'craft')));
 }
 assert.equal(careerEndingFor(s.gameplay.career.completed,s.gameplay.career.choices),'balanced');
 assert.equal(s.gameplay.career.ending,'community');assert.deepEqual(s.gameplay.career.endingJobs,frozen);
 assert.equal(s.gameplay.career.completed.length,18);
 const {xp,credits}=s;
 assert.equal(mapLead(s.gameplay.career),null);
 assert.equal(freePlayGoal(s.gameplay.career)?.view,'rush');
 assert.ok(currentTask(s).localized?.objective?.en.includes('First bus'));
 for(const id of DAY_RUSH_IDS)s=act(s,{type:'career-rush',id,source:'due - walk'});
 assert.ok(currentTask(s).localized?.objective?.en.includes('Last bus'));
 for(const id of NIGHT_RUSH_IDS)s=act(s,{type:'career-rush',id,source:'due + cups + 2 * walk'});
 assert.ok(currentTask(s).localized?.objective?.en.includes('Weekend gigs'));
 s=act(s,{type:'career-rush',id:'weekend',source:'walk'});
 assert.equal(freePlayGoal(s.gameplay.career)?.view,'rush');
 s=readSave(JSON.stringify(act(s,{type:'career-rush',id:'weekend',source:'solo ? walk : cups'})));
 assert.equal(freePlayGoal(s.gameplay.career)?.view,'release');
 assert.equal(s.gameplay.career.ending,'community');
 assert.deepEqual(s.gameplay.career.endingJobs,frozen);
 assert.deepEqual([s.xp,s.credits],[xp,credits]);
});
test('next suggestion advances to the next unlocked district without hiding earlier optional jobs',()=>{
 let s=opened();for(const job of CAREER_JOBS.slice(0,4))s=deliver(s,job.id);
 assert.equal(careerNext(s)?.act,2);
 const optional=CAREER_JOBS[5];s=act(s,{type:'career-accept',id:optional.id});
 assert.equal(s.gameplay.career.active,optional.id);
});
