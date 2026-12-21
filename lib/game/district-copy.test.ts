import test from 'node:test';
import assert from 'node:assert/strict';
import {CAREER_JOBS} from './career-content.ts';
import {districtGoal} from './district-copy.ts';

test('a locked district points to the nearest reachable goal and distinguishes optional work',()=>{
 const first=CAREER_JOBS.filter(job=>job.act===1).map(job=>job.id);
 const second=CAREER_JOBS.filter(job=>job.act===2).map(job=>job.id);
 const third=CAREER_JOBS.filter(job=>job.act===3).map(job=>job.id);
 for(const lang of ['ko','en','ja','zh'] as const){
  const start=districtGoal([],1)[lang];
  assert.ok(start.includes('6')&&start.includes('4')&&start.includes('2'));
  const locked=districtGoal(first.slice(0,3),3)[lang];
  assert.ok(locked.includes('1')&&locked.includes('2')&&!locked.includes('3'));
  assert.ok(districtGoal([...first,...second.slice(0,2)],3)[lang].includes('2'));
  assert.ok(districtGoal([...first,...second,...third.slice(0,3)],3)[lang].includes('1'));
  assert.ok(districtGoal(first.slice(0,4),1)[lang].includes('2'));
  assert.doesNotMatch(districtGoal(first,1)[lang],/0|undefined/);
  if(lang!=='ko')assert.doesNotMatch(start+locked,/[가-힣]/u);
 }
 assert.equal(districtGoal(first.slice(0,3),1).en,'Help any 1 of the 3 remaining clients to open District 2.');
 assert.match(districtGoal(first.slice(0,5),1).en,/last job still pays/);
 assert.match(districtGoal([...first,...second],3).ja,/自分の作品/);
});
