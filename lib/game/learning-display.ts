import type {CareerCheck} from './career-evaluation.ts';
import {CAREER_SCENARIOS} from './career-playground.ts';

/** Reuse only observations that are visible at this customer's counter.
 * Match names explicitly so a file error or a missing case cannot relabel
 * another check. Keep the target, pass flag and grading hints out of the UI. */
export function clueObservations(jobId:string,checks:readonly CareerCheck[],names:readonly string[]){
 const cases=CAREER_SCENARIOS[jobId]?.cases;
 if(!cases)return [];
 const visible=cases.map(index=>checks[index]);
 return names.flatMap(name=>{
  const current=visible.find(row=>row?.name.en===name);
  return current?[current]:[];
 });
}

/** Show the changed source lines rather than implying a draft has been saved. */
export function changedSource(before:string,after:string):string {
 const oldLines=before.split('\n'),newLines=after.split('\n');let start=0,end=newLines.length,oldEnd=oldLines.length;
 while(start<oldLines.length&&start<newLines.length&&oldLines[start]===newLines[start])start++;
 while(end>start&&oldEnd>start&&oldLines[oldEnd-1]===newLines[end-1]){end--;oldEnd--;}
 const lines=newLines.slice(start,end);return ((lines.length?lines.slice(0,8).join('\n'):'')+(lines.length>8?'\n…':'')).slice(0,1600);
}

/** Keep the selected case as context, but an unchanged control can't be the only
 * visible outcome when another customer's result actually changed. A free-form
 * trial is displayed separately. Compare by case identity, never table order. */
export function learningChanges(before:readonly CareerCheck[],after:readonly CareerCheck[],tracked?:CareerCheck){
 const identity=(row:CareerCheck)=>JSON.stringify(row.name);
 const previous=new Map(before.map(row=>[identity(row),row]));
 const pairs=after.flatMap(current=>{
  const old=previous.get(identity(current));
  return old?[{old,current,changed:old.actual!==current.actual}]:[];
 });
 const selected=tracked&&pairs.find(pair=>identity(pair.current)===identity(tracked));
 const changed=pairs.filter(pair=>pair.changed&&pair!==selected);
 return selected?[selected,...changed.slice(0,1)]:changed.slice(0,2);
}

/** Choose a real customer who still needs help. Only use cases already
 * available on the counter. Never leak a hidden grading check into a hint. */
export function retryCustomer(jobId:string,before:readonly CareerCheck[],after:readonly CareerCheck[],focus?:number){
 const cases=CAREER_SCENARIOS[jobId]?.cases;
 if(!cases)return;
 const failures=cases.flatMap((checkIndex,index)=>{
  const current=after[checkIndex];
  if(!current||current.passed||current.name.en==='File format')return [];
  const old=before.find(item=>item.name.en===current.name.en);
  return old?[{index,old,current,changed:old.actual!==current.actual}]:[];
 });
 const pinned=failures.find(item=>item.index===focus);
 return pinned?.changed?pinned:failures.find(item=>item.changed)??pinned??failures[0];
}
