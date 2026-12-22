import assert from 'node:assert/strict';
import {test} from 'node:test';
import {CAREER_JOBS} from './career-content.ts';
import {evaluateCareer,exampleSolution} from './career-evaluation.ts';
import {learningChanges} from './learning-display.ts';
import {receiptValue} from './career-display.ts';

test('a tracked empty ticket does not hide the effect on a real box of bread',()=>{
 const job=CAREER_JOBS.find(item=>item.id==='bakery-price')!;
 const old=evaluateCareer(job.id,job.files).checks;
 const current=evaluateCareer(job.id,exampleSolution(job.id)).checks;
 const rows=learningChanges(old,current,current[0]);
 assert.equal(rows.length,2);
 assert.equal(rows[0].changed,false);
 assert.equal(rows[0].current.actual,'0');
 assert.equal(rows[1].changed,true);
 assert.equal(rows[1].current.actual,'10000');
 assert.equal(receiptValue(job.id,rows[1].current.actual,'ja',rows[1].current.unit),'10,000 ₩');
 assert.deepEqual(learningChanges(old,current,current[2]).map(row=>row.current.actual),['13600','10000']);
 assert.deepEqual(learningChanges(old,current).map(row=>row.current.actual),['10000','13600']);
});

test('learners see actual matching cases only, even if a check is added or reordered',()=>{
 for(const job of CAREER_JOBS){
  const old=evaluateCareer(job.id,job.files).checks;
  const now=evaluateCareer(job.id,exampleSolution(job.id)).checks;
  assert.deepEqual(learningChanges(old,[]),[]);
  assert.deepEqual(learningChanges([],now,now[0]),[]);
  assert.deepEqual(learningChanges(now,now),[]);
  const rows=learningChanges([...old].reverse(),now,now.at(-1));
  assert.ok(rows.length<=2);
  assert.equal(new Set(rows.map(row=>row.current.name.en)).size,rows.length);
  for(const {old:before,current,changed} of rows){
   assert.deepEqual(before.name,current.name);
   assert.equal(changed,before.actual!==current.actual);
  }
  if(now.some(check=>old.some(previous=>previous.name.en===check.name.en&&previous.actual!==check.actual))){
   assert.ok(rows.some(row=>row.changed),job.id);
  }
 }
});

test('a transit case stays summarized in highlights, including when the old log is shorter',()=>{
 const logs=JSON.stringify(['09:21 INFO /one','09:26 WARN /two']);
 assert.equal(receiptValue('transit-logs',logs,'en',undefined,logs),'All 2 lines kept');
 assert.doesNotMatch(receiptValue('transit-logs','[]','en',undefined,logs),/\[|INFO/);
});
