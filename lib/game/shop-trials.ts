import {CAREER_CODE_FILE, careerCodeMode, careerExpected, runCareerCode} from './career-code.ts';
import {bakeryRule, deliveryRule, libraryRule} from './career-evaluation.ts';

export type ShopTrial =
 | {id:'bakery-price'; input:{quantity:number}}
 | {id:'library-loans'; input:{borrowed:number; requested:number; overdueDays:number}}
 | {id:'delivery-fees'; input:{km:number; total:number}};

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
