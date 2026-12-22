import type {GameState} from './engine.ts';
import type {Localized} from './career-content.ts';
import {LAB_JOBS} from './code-lab.ts';
import {labFollowUp,LAB_LETTERS} from './lab-neighbors.ts';
import {opsJobUnlocked} from './ops.ts';
import {opsJob} from './ops-content.ts';
import type {WorkContext} from './work-context.ts';

// The map, the lab and the two terminal tracks use different identifiers.
// Match a real client story explicitly. Similar filenames are not a link.
const requests:ReadonlyMap<string,readonly string[]>=new Map([
 ['bakery-price',['bakery-receipts']],
 ['library-loans',['library-overdue']],
 ['florist-stock',['florist-restock']],
 ['contacts-clean',['club-contacts']],
 ['festival-report',['festival-tally','festival-sales']],
 ['market-filter',['market-deals']],
 ['school-sort',['school-top']],
 ['clinic-form',['clinic-queue']],
]);
export type ClientRequest={
 context:WorkContext;
 title:Localized;
 app:'python'|'sql'|'challenges';
 status:'new'|'in-progress'|'completed';
 thanks:Localized;
};

/** Offer one relevant job at a time. Never accept, prefill, equip or award from this view. */
export function clientRequest(state:GameState,delivery:string):ClientRequest|null {
 const {career,ops,lab,openingCelebrated}=state.gameplay;
 if(!openingCelebrated||!career.completed.includes(delivery))return null;
 const choices:ClientRequest[]=[];
 for(const id of requests.get(delivery)??[]){
  const job=opsJob(id);
  if(!job||!opsJobUnlocked(state,job))continue;
  const status=ops?.completed.includes(id)?'completed':ops?.accepted.includes(id)?'in-progress':'new';
  choices.push({context:{kind:'ops',id},app:job.track,status,title:job.title,thanks:job.thanks});
 }
 const id=labFollowUp(delivery);
 const job=id&&LAB_JOBS.find(item=>item.id===id);
 if(id&&job){
  const worked=lab?.workspaces.includes(id)||Object.hasOwn(lab?.drafts??{},id)||!!lab?.proofs[id];
  const status=lab?.completed.includes(id)?'completed':worked?'in-progress':'new';
  choices.push({context:{kind:'lab',id},app:'challenges',status,title:job.title,thanks:LAB_LETTERS[id].reply});
 }
 return choices.find(x=>x.status==='in-progress')??choices.find(x=>x.status==='new')??choices[0]??null;
}
