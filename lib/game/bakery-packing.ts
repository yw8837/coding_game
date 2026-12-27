import {careerCodeMode} from './career-code.ts';
import {bakeryRule} from './career-evaluation.ts';
import {localizedCopy} from './zh.ts';

export type BreadPacking={size:number;boxes:number;singles:number};

export function packingSummary({boxes,singles}:BreadPacking){
 return localizedCopy(
  `${boxes}상자 · 낱개 ${singles}개`,
  `${boxes} ${boxes===1?'box':'boxes'} · ${singles} ${singles===1?'single':'singles'}`,
  `${boxes}箱 · 単品${singles}個`,
  `${boxes}盒 · 散装${singles}个`,
 );
}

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
