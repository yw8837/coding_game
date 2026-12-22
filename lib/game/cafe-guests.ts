import {careerExpected} from './career-code.ts';
import {runCafeReturn,type DeliveredWork} from './neighborhood-followthrough.ts';

// Three small requests on each side of the box/table boundary. The guest knows
// their budget or table, never the player's implementation or saved draft.
export const CAFE_GUESTS=3;
export type GuestRequest={kind:'rolls';budget:number;max:8}|{kind:'seats';occupied:number;max:4};
type Decision='room'|'over'|'served'|'mismatch'|'unavailable';
export type GuestResult={decision:Decision;actual:number|boolean|null;remaining:number|null};

export function guestRequest(id:string,round:number):GuestRequest|null{
 if(!Number.isInteger(round)||round<0||round>=CAFE_GUESTS)return null;
 if(id==='bakery-price')return {kind:'rolls',budget:[10500,12200,9400][round],max:8};
 if(id==='library-loans')return {kind:'seats',occupied:[2,0,1][round],max:4};
 return null;
}

/** A customer wants the largest order they can afford, or a full table.
 * Check the next unit against the published contract, never against a
 * potentially faulty price returned by the player's own program. */
export function serveGuest(work:DeliveredWork,round:number,amount:number):GuestResult{
 const request=guestRequest(work.job.id,round);
 const invalid:GuestResult={decision:'unavailable',actual:null,remaining:null};
 if(!request||!Number.isInteger(amount)||amount<1||amount>request.max)return invalid;
 const occupied=request.kind==='seats'?request.occupied:0;
 const actual=runCafeReturn(work,amount,occupied);
 if(actual===null)return invalid;
 const mismatch:GuestResult={decision:'mismatch',actual,remaining:null};
 if(request.kind==='seats'){
  const expected=careerExpected(work.job.id,{borrowed:occupied,requested:amount,overdueDays:0});
  if(expected!==actual)return mismatch;
  const remaining=3-occupied-amount;
  return {actual,remaining,decision:!actual?'over':remaining>0?'room':'served'};
 }
 if(typeof actual!=='number'||careerExpected(work.job.id,{quantity:amount})!==actual)return mismatch;
 const remaining=request.budget-actual;
 const next=careerExpected(work.job.id,{quantity:amount+1});
 const fits=amount<request.max&&typeof next==='number'&&next<=request.budget;
 return {actual,remaining,decision:remaining<0?'over':fits?'room':'served'};
}
