/** Small read-only traces for the customer's screen. Never serialized or used as a proof. */
export type ClientCounter =
 | {kind:'florist-stock';buckets:{stock:number;reserved:number}[]}
 | {kind:'bike-hours';lastEntry:number;closes:number}
 | {kind:'contacts-clean';to:string[]|null}
 | {kind:'market-filter';products:{name:string;stock:number;fresh:boolean;offered:boolean}[]}
 | {kind:'school-sort';scores:number[]}
 | {kind:'bookstore-invoice';receipts:{subtotal:number;discount:number;taxBase:number;tax:number;total:number}[]}
 | {kind:'archive-backup';copies:{name:string;daysOld:number;sizeMB:number;kept:boolean|null}[]}
 | {kind:'festival-report';sales:{booth:string;quantity:number;unit:number;status:string}[]};

/** Find the first spelling that still needs work, even if a different signup
 * for the same person is already clean. Counting recipients is a separate check. */
export function observedAddress(emails:readonly unknown[],canonical:string):string{
 let found=false;
 for(const address of emails){
  if(typeof address!=='string'||address.trim().toLowerCase()!==canonical)continue;
  if(address!==canonical)return address;
  found=true;
 }
 return found?canonical:'missing';
}

export function archiveCounter(
 rows:Record<string,string>[],
 keep:unknown[]|null,
):ClientCounter {
 return {kind:'archive-backup',copies:rows.map(r=>({
  name:r.name,daysOld:Number(r.daysOld),sizeMB:Number(r.sizeMB),kept:keep?keep.includes(r.name):null,
 }))};
}

export function festivalCounter(rows:Record<string,string>[]):ClientCounter {
 return {kind:'festival-report',sales:rows.map(r=>({
  booth:r.booth,quantity:Number(r.quantity),unit:Number(r.unit),status:r.status,
 }))};
}
