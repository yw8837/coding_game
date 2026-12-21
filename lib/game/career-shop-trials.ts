import {CAREER_JOBS} from './career-content.ts';
import type {CodeValue} from './code-lab-runtime.ts';
import {readCareerCsv,sameRecords,csvNumber} from './career-csv.ts';
import {marketScene,schoolScene,invoiceScene,type InvoiceItem} from './career-shop-scenes.ts';
import {isInvoice,validShopInput,type ShopId} from './career-shop-code.ts';

function names(value:CodeValue):string[]|string{
 if(Array.isArray(value)&&value.every((name):name is string=>typeof name==='string'))return value;
 return typeof value==='string'?'! '+value:'expected string[]';
}

export function shopTrials(id:ShopId,files:Record<string,string>,execute:(input:CodeValue)=>CodeValue){
 const job=CAREER_JOBS.find(job=>job.id===id)!;
 const table=(path:string,columns:string[],numbers:string[])=>{
  const rows=readCareerCsv(files[path],columns);
  const intact=sameRecords(rows,readCareerCsv(job.files[path],columns),columns,numbers);
  return {rows,intact};
 };
 // Replay the real customer document as well as the alternate orders. A static
 // answer can look plausible on the counter but cannot pass the full contract.
 const cases:CodeValue[]=[];
 const trial=(input:Record<string,CodeValue>)=>{
  if(!validShopInput(id,input))throw new Error('Check the source rows against the input contract.');
  cases.push(input);
  return execute(input);
 };
 if(id==='market-filter'){
  const {rows,intact}=table('products.csv',['name','stock','fresh'],['stock']);
  const products=rows.map(row=>{
   if(!['true','false'].includes(row.fresh))throw new Error('Expected a boolean freshness flag.');
   return {name:row.name,stock:csvNumber(row.stock),fresh:row.fresh==='true'};
  });
  const scene=marketScene(products,names(trial({products})),intact);
  cases.push({products:[]},{products:[{name:'candy',stock:2,fresh:true},{name:'milk',stock:1,fresh:true}]});
  for(const stock of [0,1,2,999])for(const fresh of [true,false]){
   cases.push({products:[{name:'oats',stock,fresh},{name:'apple',stock:0,fresh:true},{name:'beans',stock:2,fresh:true}]});
  }
  cases.push({products:Array.from({length:20},(_,i)=>({name:'crop'+String.fromCharCode(97+i),fresh:i%3!==2,stock:i%4}))});
  return {scene,cases};
 }
 if(id==='school-sort'){
  const {rows,intact}=table('scores.csv',['name','score'],['score']);
  const scores=rows.map(row=>({name:row.name,score:csvNumber(row.score)}));
  const ranking=names(trial({scores}));
  const tie=names(trial({scores:[{name:'Zed',score:80},{name:'Ari',score:80}]}));
  const scene=schoolScene(scores,ranking,tie,intact);
  cases.push({scores:[]},{scores:[{name:'Kim',score:0}]});
  for(const score of [0,9,90,100]){
   cases.push({scores:[{name:'Bo',score},{name:'Ana',score},{name:'Lee',score:90},{name:'Ann',score:score===9?100:9}]});
  }
  cases.push({scores:Array.from({length:12},(_,i)=>({name:String.fromCharCode(76-i)+'an',score:i%5*20}))});
  return {scene,cases};
 }
 const {rows,intact}=table('items.csv',['item','quantity','unit'],['quantity','unit']);
 const items=rows.map(row=>({quantity:csvNumber(row.quantity),unit:csvNumber(row.unit)}));
 const bill=(order:InvoiceItem[])=>{
  const output=trial({items:order});
  return isInvoice(output)?output:typeof output==='string'?'! '+output:'expected invoice';
 };
 const single=(unit:number)=>[{quantity:1,unit}];
 const receipts=[bill(items),bill(single(15000)),bill([]),bill(single(14999))];
 const sample=bill(single(1000));
 const scene=invoiceScene(receipts,typeof sample==='string'?sample:sample.tax/1000,intact);
 for(const unit of [0,1,5,9,10,15001,15009,15110,99999]){
  cases.push({items:single(unit)});
 }
 cases.push({items:[{unit:5000,quantity:3},{unit:19000,quantity:0}]},
  {items:[{unit:2741,quantity:2},{unit:3174,quantity:3}]},
  {items:Array.from({length:12},()=>({unit:100000,quantity:100}))});
 return {scene,cases};
}
