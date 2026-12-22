import {runCode} from './code-lab-runtime.ts';
import {isWeekendShift,weekendShifts,WEEKEND_LIMIT,WEEKEND_SHIFTS,type WeekendShift} from './cafe-weekend.ts';

export const DAY_RUSH_IDS=['bus','rain','festival','day'] as const;
export const NIGHT_RUSH_IDS=['last-bus','gallery','night-clinic','night'] as const;
export const RUSH_IDS=[...DAY_RUSH_IDS,...NIGHT_RUSH_IDS,'weekend'] as const;
export type RushId=typeof RUSH_IDS[number];
type RegularShift=Exclude<RushId,'day'|'night'|'weekend'>;
export type ShiftId=RegularShift|WeekendShift;
export const RUSH_RULE_LIMIT=160;
export type RushBook=Partial<Record<RushId,{last:string;best?:string}>>;
export type Stop='bookshop'|'bus'|'flowers'|'clinic'|'museum'|'bakery';
export type Ticket={stop:Stop;cups:number;due:number;walk:number};
export type Served=Ticket&{score:number;start:number;ready:number;departure:number;arrival:number;onTime:boolean};
export type ShiftResult={id:ShiftId;served:Served[];wait:number;onTime:number;target:number};
export type RushRun={shifts:ShiftResult[];onTime:number;count:number;wait:number;target:number;passed:boolean;perfect:boolean};
export type RushProblem='empty'|'syntax'|'name'|'number'|'unsupported';
export type RushResult={run:RushRun;problem:null}|{run:null;problem:RushProblem};

const ticket=(stop:Stop,cups:number,due:number,walk=0):Ticket=>({stop,cups,due,walk});
/** All tickets arrive together. Each cup takes one minute at the counter.
 * By day neighbors deliver in parallel. At night a single courier makes round trips. */
export const SHIFTS:Record<RegularShift,{tickets:readonly Ticket[];target:number}>={
 bus:{target:10,tickets:[
  ticket('bookshop',3,7),ticket('bus',1,3),ticket('flowers',2,6),
 ]},
 rain:{target:28,tickets:[
  ticket('flowers',2,7,1),ticket('clinic',3,9,6),ticket('bakery',1,7),ticket('museum',2,10),
 ]},
 festival:{target:57,tickets:[
  ticket('museum',3,10,1),ticket('clinic',2,8,3),ticket('flowers',1,8,1),
  ticket('bookshop',4,15,4),ticket('bus',2,16,2),ticket('bakery',1,12,8),
 ]},
 'last-bus':{target:25,tickets:[
  ticket('bookshop',3,16,4),ticket('clinic',4,12,3),ticket('bus',1,16,1),
 ]},
 gallery:{target:36,tickets:[
  ticket('flowers',2,16,4),ticket('museum',2,8,2),ticket('bakery',3,16,1),ticket('bookshop',4,12,1),
 ]},
 'night-clinic':{target:45,tickets:[
  ticket('flowers',1,14,1),ticket('bakery',2,12,2),ticket('clinic',4,10,2),
  ticket('bookshop',2,26,4),ticket('museum',3,13,1),
 ]},
};

export function shiftPlan(id:ShiftId){
 return isWeekendShift(id)?weekendShifts[id]:SHIFTS[id];
}

export function nightShift(id:RushId|ShiftId):boolean{
 return isWeekendShift(id)?weekendShifts[id].solo:NIGHT_RUSH_IDS.some(key=>key===id);
}

export function shiftIds(id:'day'|'night'):RegularShift[];
export function shiftIds(id:RushId):ShiftId[];
export function shiftIds(id:RushId):ShiftId[]{
 if(id==='weekend')return [...WEEKEND_SHIFTS];
 if(id==='day')return ['bus','rain','festival'];
 if(id==='night')return ['last-bus','gallery','night-clinic'];
 return [id];
}

type RankedTicket=Ticket&{score:number};

/** One clock for real runs and private order experiments. */
function dispatchShift(key:ShiftId,tickets:readonly RankedTicket[]):ShiftResult{
 let ready=0,courierBack=0;
 const singleCourier=nightShift(key);
 const served=tickets.map(item=>{
  const start=ready;
  ready+=item.cups;
  // Brewing and delivery run independently. Only the rider has to return.
  const departure=singleCourier?Math.max(ready,courierBack):ready;
  const arrival=departure+item.walk;
  if(singleCourier)courierBack=arrival+item.walk;
  return {...item,start,ready,departure,arrival,onTime:arrival<=item.due};
 });
 return {id:key,served,onTime:served.filter(x=>x.onTime).length,
  wait:served.reduce((n,x)=>n+x.arrival,0),target:shiftPlan(key).target};
}

/** An experimental order only changes the board. It is never a saved rule
 * and cannot be submitted to the campaign action that issues a stamp. */
export function tryRushMove(result:ShiftResult,stop:Stop,direction:-1|1):ShiftResult{
 const index=result.served.findIndex(item=>item.stop===stop);
 const next=index+direction;
 if(index<0||next<0||next>=result.served.length||Math.abs(direction)!==1)return result;
 const queue=result.served.slice();
 [queue[index],queue[next]]=[queue[next],queue[index]];
 return dispatchShift(result.id,queue);
}

/** One editable expression, evaluated only in the existing bounded teaching interpreter. */
export function runRush(id:RushId,source:string):RushResult{
 const error=(problem:RushProblem):RushResult=>({run:null,problem});
 if(!RUSH_IDS.includes(id)||typeof source!=='string'||source.length>RUSH_RULE_LIMIT)return error('unsupported');
 if(!source.trim())return error('empty');
 if(/[^a-zA-Z0-9_ .,+*/%!?():&|=<>-]|\/[/*]/.test(source))return error('syntax');
 const program=`function solve(input) {
  const cups = input.cups;
  const due = input.due;
  const walk = input.walk;
  ${id==='weekend'?'const solo = input.solo;':''}
  return (${source});
 }`;
 const shifts:ShiftResult[]=[];
 let count=0,onTime=0,wait=0,target=0;
 for(const key of shiftIds(id)){
  const shift=shiftPlan(key);
  const ranked:RankedTicket[]=[];
  for(const ticket of shift.tickets){
   const {cups,due,walk}=ticket;
   const answer=runCode(program,id==='weekend'?{cups,due,walk,solo:nightShift(key)}:{cups,due,walk});
   if(answer.error){
    if(answer.error.kind==='syntax')return error('syntax');
    if(answer.error.message.startsWith('Unknown variable'))return error('name');
    if(answer.error.kind==='unsupported'||answer.error.kind==='budget')return error('unsupported');
    return error('number');
   }
   if(typeof answer.value!=='number'||!Number.isFinite(answer.value))return error('number');
   ranked.push({...ticket,score:answer.value});
  }
  // Stable sort preserves the order on the ticket rail for equal scores.
  const result=dispatchShift(key,ranked.sort((a,b)=>a.score-b.score));
  const {served}=result;
  shifts.push(result);
  count+=served.length;onTime+=result.onTime;wait+=result.wait;target+=result.target;
 }
 // Any working expression qualifies. No text match or mandatory operator.
 const passed=onTime===count&&(id!=='weekend'||wait<=WEEKEND_LIMIT);
 return {problem:null,run:{shifts,onTime,count,wait,target,passed,perfect:passed&&wait===target}};
}

/** The selected rail is one shift. The record above it counts every shift.
 * Do not propose optimizing a run until every deadline has been met. */
export function rushOpportunity(run:RushRun,shift:ShiftResult){
 return {
  overall:run.passed?run.wait-run.target:null,
  local:shift.onTime===shift.served.length?shift.wait-shift.target:null,
  missing:run.shifts.find(s=>s.onTime<s.served.length)?.id??null,
 };
}

/** A stop has one ticket per shift. Compare by stop, never by a row that can move. */
export function rushFocus(result:ShiftResult,previous?:ShiftResult,picked?:Stop){
 const tickets=result.served.map((ticket,index)=>{
  const before=previous?.id===result.id?previous.served.find(order=>order.stop===ticket.stop):undefined;
  return {ticket,before,position:index+1,rescued:before?.onTime===false&&ticket.onTime,
   saved:before?before.arrival-ticket.arrival:0};
 });
 return tickets.find(row=>row.ticket.stop===picked)
  ??tickets.find(row=>!row.ticket.onTime)
  ??tickets.find(row=>row.rescued)
  ??tickets.reduce((best,row)=>row.saved>best.saved?row:best);
}

/** Compare a successful attempt with the standing record before the run.
 * The change from the previous attempt alone is never a personal best. */
export function rushRecord(run:RushRun,standing?:RushRun|null){
 if(!run.passed)return null;
 if(!standing?.passed)return {first:true,saved:0};
 return run.wait<standing.wait?{first:false,saved:standing.wait-run.wait}:null;
}

export function rushBest(book:RushBook|undefined,id:RushId):RushRun|null{
 const rule=book?.[id]?.best;
 if(!rule)return null;
 const result=runRush(id,rule).run;
 return result?.passed?result:null;
}

/** The player can change themes while typing. Cache only one immutable verdict per shift,
 * keyed on its exact saved expression, so typing does not replay thirteen orders per render. */
const verdicts=new Map<RushId,{source:string;passed:boolean}>();
export function stampEarned(book:RushBook|undefined,id:RushId):boolean{
 const source=book?.[id]?.best;
 if(!source||source.length>RUSH_RULE_LIMIT)return false;
 if(!rushOpen(book,id))return false;
 const previous=verdicts.get(id);
 if(previous?.source===source)return previous.passed;
 const passed=!!rushBest(book,id);
 verdicts.set(id,{source,passed});
 return passed;
}

export function rushOpen(book:RushBook|undefined,id:RushId):boolean{
 if(!RUSH_IDS.includes(id))return false;
 if(id==='weekend')return stampEarned(book,'night');
 if(id==='day'||id==='night')return shiftIds(id).every(key=>stampEarned(book,key));
 return !nightShift(id)||stampEarned(book,'day');
}

/** Keep the tested rule separately from the best so a retry can never erase a record.
 * Store only the rule. A saved score or a client-supplied pass flag cannot grant a stamp. */
export function recordRush(book:RushBook|undefined,id:RushId,source:string):RushBook|undefined{
 if(!RUSH_IDS.includes(id)||!rushOpen(book,id))return book;
 const run=runRush(id,source).run;
 if(!run)return book;
 const previous=rushBest(book,id);
 const best=run.passed&&(!previous||run.wait<previous.wait)?source:book?.[id]?.best;
 return {...book,[id]:{last:source,...(best?{best}:{})}};
}
