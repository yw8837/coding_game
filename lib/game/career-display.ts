import {localizedCopy} from './zh.ts';
type Lang='ko'|'en'|'ja'|'zh';
const pick=(lang:Lang,ko:string,en:string,ja:string,zh?:string)=>localizedCopy(ko,en,ja,zh)[lang];
const STAMP=/^D([+-]\d+) (\d{2}:\d{2})$/,LOG_LINE=/^\d{2}:\d{2} (?:INFO|WARN|ERROR) \//;

export function careerDayLabel(day:number,lang:Lang):string {
 const n=Math.abs(day);
 return day===0?pick(lang,'같은 날','Same day','同じ日'):day===1?pick(lang,'다음 날','Next day','翌日'):day===-1?pick(lang,'전날','Previous day','前日')
  :day>0?pick(lang,`${n}일 뒤`,`${n} days later`,`${n}日後`,`${n}天后`):pick(lang,`${n}일 전`,`${n} days earlier`,`${n}日前`,`${n}天前`);
}
function lines(raw:string):string[]|null {
 try{const value:unknown=JSON.parse(raw);return Array.isArray(value)&&value.every(item=>typeof item==='string')?value:null;}catch{return null;}
}
/** Display-only wording for evaluator strings. Pass/fail always compares the raw strings, never this text. */
export function careerDisplayValue(raw:string,lang:Lang,expected?:string):string {
 const stamp=STAMP.exec(raw);
 if(stamp)return careerDayLabel(Number(stamp[1]),lang)+' '+stamp[2];
 const want=expected===undefined?null:lines(expected),got=want?.length&&want.every(line=>LOG_LINE.test(line))?lines(raw):null;
 if(want&&got)return raw===expected?pick(lang,`${got.length}줄 모두 유지`,`All ${got.length} lines kept`,`${got.length}行すべて維持`,`${got.length}行全部保留`)
  :pick(lang,`${got.length}줄 · 원본 ${want.length}줄과 다름`,`${got.length} lines · differs from the original ${want.length}`,`${got.length}行 · 元の${want.length}行と違います`,`${got.length}行 · 与原始${want.length}行不同`);
 return raw;
}

export type ReceiptUnit='won'|'min'|'s'|'km'|'MB'|'px'|'HTTP';

// Attach units only to a known result, never to a price-shaped string, a
// customer name or a count in the same job. Grading still uses the raw output.
export function receiptValue(id:string,raw:string,lang:Lang,unit?:ReceiptUnit,expected?:string):string {
 const tr=(ko:string,en:string,ja:string,zh:string)=>pick(lang,ko,en,ja,zh);
 if(raw==='true'||raw==='false'){
  const yes=raw==='true';
  let label=yes?tr('예','Yes','はい','是'):tr('아니요','No','いいえ','否');
  switch(id){
   case 'library-loans':
    label=yes?tr('대출 가능','Can borrow','貸出可','可借阅'):tr('대출 불가','Cannot borrow','貸出不可','不可借阅');
    break;
   case 'bike-hours':
    label=yes?tr('접수 가능','Open','受付中','可受理'):tr('접수 마감','Closed','受付終了','停止受理');
    break;
   case 'market-filter':
    label=yes?tr('진열 중','On display','陳列中','已上架'):tr('진열 안 함','Off display','非表示','已下架');
    break;
   case 'clinic-form':
    label=yes?tr('작동함','Works','動作する','生效'):tr('작동 안 함','Not working','動作しない','未生效');
    break;
   case 'archive-backup':
    label=yes?tr('보관','Kept','保持','保留'):tr('삭제','Removed','削除','删除');
    break;
  }
  return `${label} (${raw})`;
 }
 if(id==='delivery-fees'&&raw==='unavailable')return tr('배달 불가','Out of range','配達圏外','超出配送范围');
 if(!unit||!/^\d+$/.test(raw)||!Number.isSafeInteger(Number(raw)))return careerDisplayValue(raw,lang,expected);
 const n=Number(raw).toLocaleString('en-US');
 switch(unit){
  case 'won':return n+' ₩';
  case 'min':return tr(n+'분',n+' min',n+'分',n+' 分钟');
  case 's':return tr(n+'초',n+' s',n+'秒',n+' 秒');
  case 'HTTP':return ({'200':'200 OK','201':'201 Created','404':'404 Not Found'} as Record<string,string>)[raw]??raw;
  case 'px':return n+'px';
  default:return n+' '+unit;
 }
}
