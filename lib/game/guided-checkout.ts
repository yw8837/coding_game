import {calculateTotal,checkoutStartSource,projectFiles,type Action,type GameState} from './engine.ts';
import {knownCounterOrder} from './cafe-calculation.ts';
import {CAFE_TICKET} from './coach-display.ts';
import {PRACTICE_CUSTOMERS} from './customers.ts';
import {lessonFacts} from './lesson.ts';

export type CafeCalculationIssue='multiply-sign'|'missing-return'|'closing-bracket'|'unknown-value'|'invalid-number'|'syntax';

/** The counter and the customer receipts evaluate the same saved or draft source. */
export function cafeOrderResult(source:string,price:number,quantity:number):{value:number|null;issue:CafeCalculationIssue|null;token?:string}{
 try{
  const value=calculateTotal(source,price,quantity);
  return Number.isFinite(value)&&value>=0?{value,issue:null}:{value:null,issue:'invalid-number'};
 }catch(error){
  const message=error instanceof Error?error.message:'';
  const code=source.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/[^\n]*/g,'');
  if(/[×✕]/.test(code))return {value:null,issue:'multiply-sign'};
  if(message.includes('return으로'))return {value:null,issue:'missing-return'};
  if(message.includes('닫는 괄호'))return {value:null,issue:'closing-bracket'};
  if(message.includes('유효한 숫자'))return {value:null,issue:'invalid-number'};
  const token=/^정의되지 않은 값: (.+)$/.exec(message)?.[1];
  if(token&&token!=='빈 표현식')return {value:null,issue:'unknown-value',token};
  return {value:null,issue:'syntax'};
 }
}

/** Test two receipts on the same revision. An invalid result is not zero. */
export function counterComparison(source:string,price:number,cups:number,change:'cups'|'price'){
 const index=PRACTICE_CUSTOMERS.findIndex(item=>item.price===price);
 if((index<0||!Number.isInteger(cups)||cups<0||cups>6)&&!knownCounterOrder(price,cups))return null;
 const nextPrice=change==='cups'?price:PRACTICE_CUSTOMERS[(index+1)%PRACTICE_CUSTOMERS.length].price;
 const nextCups=change==='price'?cups:cups>=6?cups-1:cups+1;
 const charged=cafeOrderResult(source,price,cups).value;
 const next=cafeOrderResult(source,nextPrice,nextCups).value;
 if(charged===null||next===null)return null;
 return {price:nextPrice,cups:nextCups,charged,next,delta:next-charged,expected:nextPrice*nextCups-price*cups};
}

/** Preview the report, then the player's published fix. Only the server issues an order ID. */
export function cafeHandoffTicket(mission:number,{repo,orders}:Pick<GameState,'repo'|'orders'>){
 if(mission===2)return {kind:'kitchen',order:orders.at(-1)} as const;
 const charge=(source:string)=>cafeOrderResult(source,CAFE_TICKET.price,CAFE_TICKET.quantity).value;
 const reported=repo?charge(checkoutStartSource(repo)):null;
 if(mission===0)return {kind:'report',total:reported} as const;
 return {kind:'checkout',previous:reported,total:charge(repo?.deployed.files['app.js']??'')} as const;
}

export function cafeCustomerChecks(source:string){
 return PRACTICE_CUSTOMERS.map((order,index)=>{
  const result=cafeOrderResult(source,order.price,order.quantity),expected=order.price*order.quantity;
  return {...order,index,...result,expected,passed:result.value===expected};
 });
}

/** Only guided UI calls this after a real manual order. Existing engine actions
 * retain their ordering, validation, save format and reward boundaries. */
export function guidedRemainingOrders(state:GameState):Extract<Action,{type:'serve-customer'}>[]{
 const served=state.gameplay.servedCustomers;
 if(state.mission!==1||served<1||served>=PRACTICE_CUSTOMERS.length||!lessonFacts(state).rule)return [];
 const checks=cafeCustomerChecks(projectFiles(state)['app.js']??'');
 if(!checks.every(check=>check.passed))return [];
 return checks.slice(served).map(check=>({type:'serve-customer',customer:check.index,quantity:check.quantity}));
}
