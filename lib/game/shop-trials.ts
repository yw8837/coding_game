import {CAREER_CODE_FILE, careerCodeMode, careerExpected, runCareerCode} from './career-code.ts';
import {bakeryRule, deliveryRule, libraryRule} from './career-evaluation.ts';

export type ShopTrial =
 | {id:'bakery-price'; input:{quantity:number}}
 | {id:'library-loans'; input:{borrowed:number; requested:number; overdueDays:number}}
 | {id:'delivery-fees'; input:{km:number; total:number}};

/** The clickable examples and the live controls must describe the same input.
 * Indices follow the visible order in CAREER_SCENARIOS, not the full test suite. */
export function shopTrialForCase(id:string,index:number):ShopTrial|undefined{
 if(!Number.isInteger(index)||index<0)return;
 switch(id){
  case 'bakery-price': {
   const quantity=[6,8,1,0][index];
   if(quantity!==undefined)return {id,input:{quantity}};
   break;
  }
  case 'library-loans': {
   const pair=[[2,0],[3,0],[0,1]][index];
   if(pair)return {id,input:{borrowed:pair[0],requested:1,overdueDays:pair[1]}};
   break;
  }
  case 'delivery-fees': {
   const order=[[3,5000],[10,20000],[11,30000],[3,19999]][index];
   if(order)return {id,input:{km:order[0],total:order[1]}};
   break;
  }
 }
}

/** Read-only experiments. Only the full evaluator can issue a delivery proof. */
export function tryShop(trial:ShopTrial, files:Record<string,string>){
 const {id,input}=trial;
 try {
  if(careerCodeMode(files)==='javascript'){
   const result=runCareerCode(id,files[CAREER_CODE_FILE],JSON.stringify(input));
   if(result.error)return null;
   return {actual:result.actual,passed:result.passed};
  }
  let actual:number|boolean|string;
  switch(trial.id){
   case 'bakery-price':
    actual=bakeryRule(files).total(trial.input.quantity);
    break;
   case 'library-loans': {
    const {borrowed,requested,overdueDays}=trial.input;
    actual=libraryRule(files)(borrowed,requested,overdueDays);
    break;
   }
   case 'delivery-fees':
    actual=deliveryRule(files).fee(trial.input.km,trial.input.total);
    break;
  }
  return {actual,passed:actual===careerExpected(id,input)};
 } catch {
  return null;
 }
}
