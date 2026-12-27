import {localizedCopy as text} from './zh.ts';
import type {OpsCopy,OpsJob,OpsScene} from './ops-content.ts';
import {runPython} from './py-runtime.ts';
import {executeSql,formatSqlCell} from './sql-engine.ts';

// These are the two additional fixtures already checked on delivery. A
// replay cannot create a file, submit a check, or mutate a player's save.
export const OPS_REPLAYS:Record<OpsScene,readonly [OpsCopy,OpsCopy]>={
 receipt:[
  text('베이글 5개','Five bagels','ベーグル5個','五个贝果'),
  text('수량 0개','Zero quantity','数量ゼロ','数量为零')
 ],
 shelf:[
  text('딱 5송이','Exactly five','残り5本','刚好五枝'),
  text('재고 소진','Out of stock','在庫ゼロ','库存清零')
 ],
 contacts:[
  text('공백과 대문자','Spaces and capitals','空白と大文字','空格和大写'),
  text('중복 신청','Repeat signups','重複申込','重复报名')
 ],
 chart:[
  text('호떡의 역전','Hotteok rally','ホットクの逆転','糖饼反超'),
  text('핫도그 3건','Three corn dog sales','ハットグ3件','三笔热狗订单')
 ],
 notices:[
  text('7일과 8일','Day 7 vs 8','7日と8日','第七天和第八天'),
  text('40일 연체','40 days overdue','40日延滞','逾期四十天')
 ],
 menu:[
  text('플랫화이트 품절','No flat whites','フラットホワイト完売','澳白售罄'),
  text('두 메뉴 품절','Two sold out','2品が完売','两款售罄')
 ],
 flyer:[
  text('바나나 품절','No bananas','バナナ完売','香蕉售罄'),
  text('딱 3,000원','Exactly ₩3,000','ちょうど3,000ウォン','刚好 3,000 韩元')
 ],
 podium:[
  text('과학 99점','99 in science','理科99点','科学 99 分'),
  text('영어 100점','100 in English','英語100点','英语 100 分')
 ],
 queue:[
  text('대기 3명','Three waiting','待ち3人','三人等候'),
  text('같은 우선순위','Tied priorities','同じ優先度','优先级相同')
 ],
 dashboard:[
  text('반복 주문','Repeat orders','追加注文','重复订单'),
  text('딱 50,000원','Exactly ₩50,000','ちょうど50,000ウォン','刚好 50,000 韩元')
 ],
};

export function opsSceneJob(job:OpsJob,verified:boolean,index:number):OpsJob{
 if(!verified||!Number.isInteger(index)||index<=0||index>=job.data.length)return job;
 return withFixture(job,index);
}

function withFixture(job:OpsJob,index:number):OpsJob{
 // The side panels (stock, contacts, patient status) must see the exact same
 // data as the code and the before/after comparison.
 const sample={...job};
 sample.data=job.data.slice(index,index+1);
 return sample;
}

export type Outcome={ok:boolean;lines:string[];columns:string[];rows:string[][];error:string|null};

export function outcome(job:OpsJob,source:string):Outcome{
 try{
  if(job.track==='python'){
   const run=runPython(source,{files:job.data[0],filename:job.main}),lines=run.stdout.split('\n').map(line=>line.replace(/\s+$/,''));
   while(lines.length&&lines.at(-1)==='')lines.pop();
   const error=run.error?`${run.error.type}: ${run.error.message}${run.error.line?` (line ${run.error.line})`:''}`:null;
   return {ok:run.ok,lines,columns:[],rows:[],error};
  }
  const result=executeSql(job.data[0],source),last=result.results.filter(item=>item.columns.length).at(-1);
  const rows=last?last.rows.map(row=>row.map(formatSqlCell)):[];
  return {ok:result.ok,lines:rows.map(row=>row.join(' | ')),columns:last?.columns??[],rows,error:result.ok?null:result.error};
 }catch(error){return {ok:false,lines:[],columns:[],rows:[],error:error instanceof Error?error.message:String(error)};}
}
export function sameResult(job:OpsJob,actual:Outcome,goal:Outcome){
 return actual.ok&&goal.ok&&firstDifference(job,actual,goal)===null;
}

// On a partial pass, only describe the first mismatch for the submitted file.
// The other customers, their data and the reference code stay off the screen.
export function firstMissedCase(job:OpsJob,source:string|undefined){
 if(source===undefined)return null;
 for(let index=1;index<job.data.length;index++){
  const sample=withFixture(job,index);
  const actual=outcome(sample,source);
  if(!actual.ok)return {index,error:actual.error,gap:null};
  const expected=outcome(sample,job.reference);
  if(!expected.ok)return null;
  const gap=firstDifference(job,actual,expected);
  if(gap)return {index,error:null,gap};
 }
 return null;
}

// Grading uses position, regardless of the player's SQL aliases. For partial
// queries with extra/missing columns we can still identify a named column.
export function column(out:Outcome,names:readonly string[],fallback=-1,expectedWidth?:number){
 if(out.columns.length===expectedWidth&&fallback>=0&&fallback<out.columns.length)return fallback;
 const index=out.columns.findIndex(name=>names.includes(name.toLowerCase()));
 return index>=0?index:fallback>=0&&fallback<out.columns.length?fallback:-1;
}

// A menu has one slot per drink. Raw results preserve duplicates and extras.
export function menuFitsBoard(rows:readonly string[][],nameAt:number,names:ReadonlySet<string>){
 const listed=rows.map(row=>row[nameAt]);
 return listed.length>0&&listed.every(name=>names.has(name))&&new Set(listed).size===rows.length;
}

// When order is not part of the contract, compare multisets so reordered rows,
// repeated rows and omissions are described consistently with grading.
export function firstDifference(job:OpsJob,actual:Outcome,goal:Outcome){
 if(!actual.ok||!goal.ok)return null;
 const expected=[...goal.lines],received=[...actual.lines];
 if(job.track==='sql'&&actual.columns.length!==goal.columns.length){
  return {expected:goal.columns.join(' | '),received:actual.columns.join(' | ')};
 }
 if(job.track==='sql'&&!job.ordered){
  for(let i=received.length-1;i>=0;i--){
   const found=expected.indexOf(received[i]);
   if(found!==-1){expected.splice(found,1);received.splice(i,1);}
  }
 }
 const length=Math.max(received.length,expected.length);
 for(let i=0;i<length;i++)if(received[i]!==expected[i]){
  return {expected:expected[i]??null,received:received[i]??null};
 }
 return null;
}
