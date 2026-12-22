import type {CareerCheck} from './career-evaluation.ts';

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
