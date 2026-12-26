import {careerExpected} from './career-code.ts';
import {runCafeReturn,type DeliveredWork} from './neighborhood-followthrough.ts';

// Each return visit has a different sequence of targets. Each bakery day crosses
// the six-roll discount, while the library rotates all six seating orders.
const shifts=[
 {budgets:[10500,12200,9400],occupied:[2,0,1]},
 {budgets:[13600,9600,7400],occupied:[1,2,0]},
 {budgets:[8400,11600,11800],occupied:[0,1,2]},
 {budgets:[9900,13900,10800],occupied:[2,1,0]},
 {budgets:[12500,7500,9200],occupied:[1,0,2]},
 {budgets:[9800,10000,13700],occupied:[0,2,1]},
] as const;
export const CAFE_GUESTS=shifts[0].budgets.length;
export const CAFE_SHIFTS=shifts.length;
export type GuestRequest={kind:'rolls';budget:number;max:8}|{kind:'seats';occupied:number;max:4};
type Decision='room'|'over'|'served'|'mismatch'|'unavailable';
export type GuestResult={decision:Decision;actual:number|boolean|null;remaining:number|null};

export function guestRequest(id:string,round:number,shift=0):GuestRequest|null{
 if(!Number.isInteger(round)||round<0||round>=CAFE_GUESTS||!Number.isSafeInteger(shift)||shift<0)return null;
 const {budgets,occupied}=shifts[shift%CAFE_SHIFTS];
 if(id==='bakery-price')return {kind:'rolls',budget:budgets[round],max:8};
 if(id==='library-loans')return {kind:'seats',occupied:occupied[round],max:4};
 return null;
}

/** A customer wants the largest order they can afford, or a full table.
 * Check the next unit against the published contract, never against a
 * potentially faulty price returned by the player's own program. */
export function serveGuest(work:DeliveredWork,round:number,amount:number,shift=0):GuestResult{
 const request=guestRequest(work.job.id,round,shift);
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


// Session-only. Misses cost no credits. Changing a selection before checking
// is free, but changing it afterwards cannot turn a retry into a first try.
export function startGuestShift(shift=0){
 return {shift,round:0,firstTries:0,servedUnits:0,savedWon:0,attempted:false,amount:0,result:null as GuestResult|null};
}
export type GuestShift=ReturnType<typeof startGuestShift>;

export function chooseGuestAmount(turn:GuestShift,amount:number):GuestShift{
 if(turn.result?.decision==='served'||turn.amount===amount)return turn;
 return {...turn,amount,result:null};
}

export function checkGuestOrder(work:DeliveredWork,turn:GuestShift):GuestShift{
 if(turn.result||!turn.amount)return turn;
 const result=serveGuest(work,turn.round,turn.amount,turn.shift);
 if(result.decision!=='served')return {...turn,attempted:true,result};
 // Compare with buying every roll individually. The paid amount comes from
 // the player's verified delivery. Neither retries nor seat bookings save money.
 const unit=work.job.id==='bakery-price'?careerExpected(work.job.id,{quantity:1}):null;
 const saving=typeof unit==='number'&&typeof result.actual==='number'?turn.amount*unit-result.actual:0;
 return {...turn,attempted:true,result,firstTries:turn.firstTries+Number(!turn.attempted),
  servedUnits:turn.servedUnits+turn.amount,savedWon:turn.savedWon+saving};
}

export function nextGuest(turn:GuestShift):GuestShift{
 if(turn.result?.decision!=='served')return turn;
 if(turn.round===CAFE_GUESTS-1)return startGuestShift((turn.shift+1)%CAFE_SHIFTS);
 return {...startGuestShift(turn.shift),round:turn.round+1,firstTries:turn.firstTries,servedUnits:turn.servedUnits,savedWon:turn.savedWon};
}
