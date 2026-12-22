import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGame} from './engine.ts';
import {createLab,LAB_JOBS} from './code-lab.ts';
import {CAREER_JOBS} from './career-content.ts';
import {LAB_LETTERS} from './lab-neighbors.ts';
import {clientRequest} from './client-request.ts';
import {PYTHON_JOBS,SQL_JOBS} from './ops-content.ts';
import {createOps,opsJobUnlocked} from './ops.ts';

function sample(){
 const s=createGame();
 s.gameplay.openingCelebrated=true;
 s.gameplay.career.completed=CAREER_JOBS.map(job=>job.id);
 s.gameplay.ops=createOps();
 s.gameplay.lab=createLab();
 return s;
}

test('the next invitation belongs to the client and never takes over the story or lab',()=>{
 const s=sample();
 s.gameplay.openingCelebrated=false;
 assert.equal(clientRequest(s,'bakery-price'),null);
 s.gameplay.openingCelebrated=true;
 s.gameplay.career.completed=[];
 assert.equal(clientRequest(s,'bakery-price'),null);
 s.gameplay.career.completed.push('bakery-price');
 const before=JSON.stringify(s),invite=clientRequest(s,'bakery-price')!;
 assert.deepEqual(invite.context,{kind:'ops',id:'bakery-receipts'});
 assert.equal(invite.app,'python');
 assert.equal(invite.status,'new');
 assert.equal(clientRequest(s,'library-loans'),null);
 assert.equal(JSON.stringify(s),before);
 s.gameplay.lab!.drafts.receipt='function solve(input) {\n}';
 assert.equal(clientRequest(s,'bakery-price')!.context.id,'receipt');
 assert.equal(clientRequest(s,'bakery-price')!.status,'in-progress');
 s.gameplay.lab!.completed.push('receipt');
 assert.equal(clientRequest(s,'bakery-price')!.app,'python');
 s.gameplay.ops!.accepted.push('bakery-receipts');
 assert.equal(clientRequest(s,'bakery-price')!.status,'in-progress');
 s.gameplay.ops!.completed.push('bakery-receipts');
 const done=clientRequest(s,'bakery-price')!;
 assert.equal(done.status,'completed');
 assert.equal(done.thanks.ko,PYTHON_JOBS[0].thanks.ko);
});

test('all twelve JS follow-ups are reachable including when a matching Python job is done',()=>{
 for(const job of LAB_JOBS){
  const s=sample();
  s.gameplay.ops!.completed=[...PYTHON_JOBS,...SQL_JOBS].map(job=>job.id);
  const offer=clientRequest(s,LAB_LETTERS[job.id].delivery)!;
  assert.equal(offer.app,'challenges');
  assert.equal(offer.context.id,job.id);
  assert.equal(offer.title,job.title);
  assert.equal(offer.status,'new');
 }
});

test('Python and SQL invitations respect real prerequisites, and only completed work earns thanks',()=>{
 const s=sample();
 assert.equal(clientRequest(s,'library-loans'),null);
 assert.equal(clientRequest(s,'clinic-form'),null);
 assert.equal(clientRequest(s,'market-filter')!.app,'challenges');
 const seen=new Set<string>();
 for(const job of [...PYTHON_JOBS,...SQL_JOBS]){
  for(const location of CAREER_JOBS){
   const link=clientRequest(s,location.id);
   if(!link)continue;
   for(const lang of ['ko','en','ja','zh'] as const){
    for(const copy of [link.title[lang],link.thanks[lang]]){
     assert.ok(copy.trim());
     if(lang!=='ko')assert.doesNotMatch(copy,/[가-힣]/);
    }
   }
   if(link.context.kind!=='ops')continue;
   const linked=[...PYTHON_JOBS,...SQL_JOBS].find(j=>j.id===link.context.id)!;
   assert.ok(opsJobUnlocked(s,linked));
   assert.equal(link.app,linked.track);
   assert.equal(link.status==='completed',s.gameplay.ops!.completed.includes(linked.id));
   if(link.status==='new')seen.add(linked.id);
  }
  s.gameplay.ops!.accepted.push(job.id);
  s.gameplay.ops!.completed.push(job.id);
 }
 // The café's menu is a prologue client, not an unrelated neighborhood job.
 assert.deepEqual([...seen].sort(),[...PYTHON_JOBS,...SQL_JOBS].map(job=>job.id).filter(id=>id!=='cafe-menu').sort());
 assert.equal(clientRequest(s,'unknown'),null);
 assert.equal(clientRequest(s,'museum-layout'),null);
});
