import assert from 'node:assert/strict';
import test from 'node:test';
import {CAREER_JOBS} from './career-content.ts';
import {LAB_JOBS,LAB_IDS,evaluateLab} from './code-lab.ts';
import {runCode} from './code-lab-runtime.ts';
import {LAB_EXPERIMENTS,LAB_LETTERS,experimentSource,labFollowUp} from './lab-neighbors.ts';

test('all twelve lab assignments come from distinct local clients with four-language replies',()=>{
 assert.deepEqual(Object.keys(LAB_LETTERS),[...LAB_IDS]);
 assert.equal(new Set(Object.values(LAB_LETTERS).map(letter=>letter.delivery)).size,12);
 for(const job of LAB_JOBS){
  const letter=LAB_LETTERS[job.id];
  assert.ok(CAREER_JOBS.some(customer=>customer.id===letter.delivery));
  assert.equal(labFollowUp(letter.delivery),job.id);
  assert.equal(job.story,letter.story);
  for(const text of [letter.story,letter.reply]){
   assert.match(text.ko,/[가-힣]/);
   assert.match(text.en,/[A-Za-z]/);
   assert.match(text.ja,/[ぁ-んァ-ン]/);
   assert.match(text.zh,/[一-鿿]/);
   assert.doesNotMatch(text.ja+text.zh+text.en,/[가-힣]/);
  }
 }
 assert.equal(labFollowUp('unrelated'),undefined);
});

test('every hint runs in a different context and cannot solve the live job by copying',()=>{
 for(const job of LAB_JOBS){
  const source=experimentSource(job.id);
  const outcomes=LAB_EXPERIMENTS[job.id].inputs.map(input=>runCode(source,input));
  for(const result of outcomes)assert.equal(result.error,null,job.id+' example '+JSON.stringify(result.error));
  assert.notDeepEqual(outcomes[0].value,outcomes[1].value,job.id);
  for(const seed of [1,2,9999]){
   assert.equal(evaluateLab(job.id,source,seed)?.passed,false,job.id+' example');
   assert.equal(evaluateLab(job.id,job.starter,seed)?.passed,false,job.id+' original');
   assert.equal(evaluateLab(job.id,job.solution,seed)?.passed,true,job.id+' solution');
  }
 }
});
