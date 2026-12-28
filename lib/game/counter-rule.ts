import {runCode} from './code-lab-runtime.ts';
import {evaluateCareer} from './career-evaluation.ts';
import {tryShop} from './shop-trials.ts';
import type {CafeReturnKind,DeliveredWork} from './neighborhood-followthrough.ts';

export const counterJobs=['bakery-price','library-loans'] as const satisfies readonly CafeReturnKind[];
export type CounterJob=typeof counterJobs[number];
export type CounterMode='regular'|'special';
export type CounterRules=Partial<Record<CounterJob,Partial<Record<CounterMode,string>>>>;
export type CounterAction={type:'career-counter-rule';id:CounterJob;mode:CounterMode;source:string};
export const counterRuleLimit=100;
export type CounterRequest={kind:'rolls';budget:number;fee:number}|{kind:'seats';taken:number;reserved:number};
export type CounterSample={request:CounterRequest;amount:number;total:number|null};
export type CounterMiss={amount:number;total:number|null;accepted:boolean};
export type CounterOrder=CounterSample&{miss:CounterMiss|null};
type CounterIssue='delivery'|'empty'|'syntax'|'name'|'boolean';
export type CounterRun={orders:CounterOrder[];problem:CounterIssue|null;passed:boolean};

const rolls=(budget:number,fee=0):CounterRequest=>({kind:'rolls',budget,fee});
const seats=(taken:number,reserved=0):CounterRequest=>({kind:'seats',taken,reserved});

// The first three tickets teach the rule. Keep the whole queue open to inspection:
// even a one-won shortage matters, wrapping prices vary and a table can be full.
export function counterRequests(id:CounterJob,mode:CounterMode):CounterRequest[]{
 if(id==='bakery-price')return mode==='regular'?[
  rolls(13600),rolls(10900),rolls(9600),
  rolls(1799),rolls(1800),rolls(3599),
  rolls(3600),rolls(5400),rolls(7200),
  rolls(9999),rolls(10000),rolls(11800),
 ]:[
  rolls(10000,500),rolls(10500,500),rolls(11800),
  rolls(2300,700),rolls(2100,300),rolls(4599,1000),
  rolls(4300,700),rolls(5700,300),rolls(8200,1000),
  rolls(10699,700),rolls(12500,700),rolls(14600,1000),
 ];
 // Exhaust every legal occupancy of the three-seat table.
 return mode==='regular'?[seats(2),seats(0),seats(1),seats(3)]:[
  seats(0,1),seats(2),seats(2,1),
  seats(0,2),seats(1,1),seats(1,2),
  seats(0),seats(1),seats(3),seats(0,3),
 ];
}

export function isCounterJob(id:string):id is CounterJob{
 return counterJobs.some(item=>item===id);
}

export function quoteCounter(work:DeliveredWork,request:CounterRequest,amount:number){
 if(!isCounterJob(work.job.id)||(work.job.id==='bakery-price')!==(request.kind==='rolls'))return null;
 if(request.kind==='rolls'){
  const sale=tryShop({id:'bakery-price',input:{quantity:amount}},work.files);
  if(!sale?.passed||typeof sale.actual!=='number')return null;
  return {total:sale.actual,allowed:sale.actual+request.fee<=request.budget};
 }
 const borrowed=request.taken+request.reserved;
 const booking=tryShop({id:'library-loans',input:{borrowed,requested:amount,overdueDays:0}},work.files);
 if(!booking?.passed||typeof booking.actual!=='boolean')return null;
 return {total:null,allowed:booking.actual};
}

// Use the same expression and variable bindings for a single example and a full run.
// Previewing never re-runs the delivered files or gives a verdict on the other orders.
function condition(id:CounterJob,mode:CounterMode,source:string){
 const fail=(problem:CounterIssue)=>({problem});
 if(typeof source!=='string'||!source.trim())return fail('empty');
 if(source.length>counterRuleLimit||/[^a-zA-Z0-9_ .+*/%!?():&|=<>-]|\/[/*]/.test(source))return fail('syntax');
 const extra=mode==='special';
 const bindings=id==='bakery-price'?['total','budget',...(extra?['fee']:[])]:['party','taken',...(extra?['reserved']:[])];
 const program='function solve(input){'+bindings.map(name=>'const '+name+' = input.'+name+';').join('')+'return ('+source+');}';
 const decide=({request,amount,total}:CounterSample)=>{
  if((request.kind==='rolls')!==(id==='bakery-price'))return null;
  const input:Record<string,number>={};
  if(request.kind==='rolls'){
   if(total===null)return null;
   input.budget=request.budget;input.total=total;
   if(extra)input.fee=request.fee;
  }else{
   input.taken=request.taken;input.party=amount;
   if(extra)input.reserved=request.reserved;
  }
  return runCode(program,input);
 };
 return {decide};
}

export function previewCounter(mode:CounterMode,source:string,sample:CounterSample):boolean|null{
 const parsed=condition(sample.request.kind==='rolls'?'bakery-price':'library-loans',mode,source);
 if('problem' in parsed)return null;
 const answer=parsed.decide(sample);
 return typeof answer?.value==='boolean'&&!answer.error?answer.value:null;
}

/** Players decide which options are allowed. The counter picks the largest.
 * Validate every option against their actual delivery, even if a lucky filter
 * would happen to pack the largest tray. Only the bounded game interpreter runs. */
export function runCounter(work:DeliveredWork,mode:CounterMode,source:string):CounterRun{
 const fail=(problem:CounterIssue):CounterRun=>({orders:[],passed:false,problem});
 const id=work.job.id;
 if(!isCounterJob(id)||!['regular','special'].includes(mode))return fail('delivery');
 const parsed=condition(id,mode,source);
 if('problem' in parsed)return fail(parsed.problem);
 if(!evaluateCareer(id,work.files).passed)return fail('delivery');
 const orders:CounterOrder[]=[];
 for(const request of counterRequests(id,mode)){
  const order:CounterOrder={request,amount:0,total:request.kind==='rolls'?0:null,miss:null};
  for(let amount=request.kind==='rolls'?8:4;amount>=1;amount--){
   const price=quoteCounter(work,request,amount);
   if(!price)return fail('delivery');
   const answer=parsed.decide({request,amount,total:price.total});
   if(!answer)return fail('delivery');
   if(answer.error)return fail(answer.error.message.startsWith('Unknown variable')?'name':'syntax');
   if(typeof answer.value!=='boolean')return fail('boolean');
   if(answer.value!==price.allowed&&!order.miss){
    order.miss={amount,total:price.total,accepted:answer.value};
   }
   if(answer.value&&order.amount===0){
    order.amount=amount;
    if(request.kind==='rolls')order.total=price.total!+request.fee;
   }
  }
  orders.push(order);
 }
 return {orders,passed:orders.every(row=>!row.miss),problem:null};
}
