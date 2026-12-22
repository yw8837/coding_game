import {L,type Localized} from './career-content.ts';
import {careerCheckCopy} from './career-check-copy.ts';
import type {ClientCounter} from './career-counter.ts';

export type Product={name:string;stock:number;fresh:boolean};
export type Score={name:string;score:number};
export type InvoiceItem={quantity:number;unit:number};
export type Invoice=Extract<ClientCounter,{kind:'bookstore-invoice'}>['receipts'][number];
export type ShopCheck={name:Localized;expected:unknown;actual:unknown;unit?:'won'};
type Scene={counter?:ClientCounter;cases:ShopCheck[]};

function check(ko:string,en:string,ja:string,expected:unknown,actual:unknown):ShopCheck{
 return {name:careerCheckCopy(ko,en,ja),expected,actual};
}

// Keep scene indices identical in configuration and JavaScript modes. Customer
// interactions, saved evidence and the guided coach refer to them by position.
export function marketScene(products:Product[],selection:string[]|string,intact:boolean):Scene{
 const selected=typeof selection==='string'?[]:selection;
 const cases=['apple','carrot','bread'].map(name=>
  check(name+' 판매 가능',name+' available',name+'販売可能',name,
   typeof selection==='string'?selection:selected.includes(name)?name:'missing'));
 cases.push(check('판매 상품 수','Available item count','販売商品数',3,typeof selection==='string'?selection:selected.length));
 cases.push(check('원본 상품 기록 유지','Keep original product records','元の商品記録を維持',true,intact));
 for(const name of ['milk','candy']){
  cases.push({name:L(name+' 진열 중',name+' on display',name+'を陳列中',name+'正在上架'),expected:false,
   actual:typeof selection==='string'?selection:selected.includes(name)});
 }
 if(typeof selection==='string')return {cases};
 return {cases,counter:{kind:'market-filter',products:products.map(p=>({...p,offered:selected.includes(p.name)}))}};
}

export function schoolScene(rows:Score[],ranking:string[]|string,tie:string[]|string,intact:boolean):Scene{
 const cases=['Mina','Jo','Ari'].map((name,i)=>
  check('순위 '+(i+1),'Rank '+(i+1),'順位'+(i+1),name,typeof ranking==='string'?ranking:ranking[i]??'missing'));
 cases.push(check('80점 동점 순서','Tie at 80','80点同点の順番','Ari,Zed',typeof tie==='string'?tie:tie.join(',')));
 cases.push(check('원본 이름과 점수 유지','Keep original names and scores','元の名前と点数を維持',true,intact));
 if(typeof ranking==='string')return {cases};
 const points=ranking.slice(0,3).map(name=>rows.find(r=>r.name===name)?.score);
 if(points.length!==3||!points.every((score):score is number=>score!==undefined))return {cases};
 return {cases,counter:{kind:'school-sort',scores:points}};
}

export function invoiceScene(receipts:(Invoice|string)[],rate:number|string,intact:boolean):Scene{
 const field=(index:number,key:keyof Invoice)=>{
  const row=receipts[index];
  return typeof row==='string'?row:row[key];
 };
 const money=(...args:Parameters<typeof check>):ShopCheck=>({...check(...args),unit:'won'});
 const cases=[
  money('상품 소계','Item subtotal','商品小計',17600,field(0,'subtotal')),
  money('할인 금액','Discount amount','割引額',2000,field(0,'discount')),
  money('최종 청구','Final invoice','最終請求',17160,field(0,'total')),
  money('15,000원 경계 청구','Invoice at 15,000 boundary','15,000境界の請求',14300,field(1,'total')),
  money('0개 청구','Empty invoice','0個の請求',0,field(2,'total')),
  money('14,999원 할인 없음','No discount at 14,999','14,999では割引なし',0,field(3,'discount')),
  check('세율 10%','Tax rate 10%','税率10%',0.1,rate),
  check('원본 상품 수량과 단가 유지','Keep original quantities and unit prices','元の数量と単価を維持',true,intact),
 ];
 if(!receipts.every((r):r is Invoice=>typeof r!=='string'))return {cases};
 return {cases,counter:{kind:'bookstore-invoice',receipts}};
}
