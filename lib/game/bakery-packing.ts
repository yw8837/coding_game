import {careerCodeMode} from './career-code.ts';
import {bakeryRule} from './career-evaluation.ts';

export type BreadPacking={size:number;boxes:number;singles:number};

/** A visual explanation of configuration, never an inference about authored JavaScript. */
export function bakeryPacking(files:Record<string,string>,quantity:number){
 const divide=(size:number):BreadPacking=>({size,boxes:Math.floor(quantity/size),singles:quantity%size});
 const target=divide(6);
 try{
  if(careerCodeMode(files)==='javascript')return {source:'javascript' as const,target,current:null};
  const rule=bakeryRule(files);
  return {source:'config' as const,target,current:{...divide(rule.size),boxPrice:rule.pack,total:rule.total(quantity)}};
 }catch{
  return {source:'unavailable' as const,target,current:null};
 }
}
