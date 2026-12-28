import {
 counterRequests, isCounterJob, previewCounter, quoteCounter,
 type CounterJob, type CounterSample,
} from './counter-rule.ts';
import type {DeliveredWork} from './neighborhood-followthrough.ts';

// Each report reuses actual orders the player has just processed. Ticket numbers
// are the ones printed on the counter, not a new set of invented customer data.
const reports = [
 {id:'strict',      rolls:[2,1,5],   seats:[1,3,7],   bakery:'total + fee < budget',     library:'party + taken + reserved < 3'},
 {id:'missing',     rolls:[3,10,6],  seats:[2,4,5],   bakery:'total <= budget',           library:'party + taken <= 3'},
 {id:'onlyExact',   rolls:[1,4,6],   seats:[1,4,7],   bakery:'total + fee === budget',   library:'party + taken + reserved === 3'},
 {id:'twice',       rolls:[9,12,3],  seats:[1,4,2],   bakery:'total + fee * 2 <= budget',library:'party + taken + reserved * 2 <= 3'},
 {id:'fixed',       rolls:[2,4,8],   seats:[6,10,5],  bakery:'total + 500 <= budget',    library:'party + taken + 1 <= 3'},
 {id:'oneMore',     rolls:[6,5,10],  seats:[8,7,6],   bakery:'total + fee <= budget + 1',library:'party + taken + reserved <= 4'},
] as const;

export const reportsPerShift = 3;
export const reportCount = reports.length;
export type ReportId = typeof reports[number]['id'];

export function counterReport(id:CounterJob,index:number){
 const report=reports[index];
 if(!isCounterJob(id)||!Number.isInteger(index)||!report)return null;
 const bakery=id==='bakery-price',queue=counterRequests(id,'special');
 return {
  id:report.id, suspect:bakery?report.bakery:report.library,
  tickets:(bakery?report.rolls:report.seats).map(number=>({number,request:queue[number-1]})),
 };
}

export type CounterReport=NonNullable<ReturnType<typeof counterReport>>;
export type ReportTest={sample:CounterSample;mine:boolean;suspect:boolean;found:boolean};

/** Test an order chosen by the player, not their choice of words. A mismatch
 * only counts if their own rule agrees with the delivered shop's actual quote.
 * There are no game actions, writes or progression rewards in this exercise. */
export function tryCounterReport(work:DeliveredWork,source:string,index:number,ticket:number,amount:number):ReportTest|null{
 const id=work.job.id;
 if(!isCounterJob(id)||!Number.isInteger(amount)||amount<1||amount>(id==='bakery-price'?8:4))return null;
 const report=counterReport(id,index);
 const request=report?.tickets.find(item=>item.number===ticket)?.request;
 if(!report||!request)return null;
 const quote=quoteCounter(work,request,amount);
 if(!quote)return null;
 const sample={amount,request,total:quote.total};
 const mine=previewCounter('special',source,sample);
 const suspect=previewCounter('special',report.suspect,sample);
 if(mine===null||mine!==quote.allowed||suspect===null)return null;
 return {sample,mine,suspect,found:mine!==suspect};
}
