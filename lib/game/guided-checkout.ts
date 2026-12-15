import {calculateTotal,projectFiles,type Action,type GameState} from './engine.ts';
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
