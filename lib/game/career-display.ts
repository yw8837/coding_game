import {formatCheckValue} from './career-format-copy.ts';
import {localizedCopy} from './zh.ts';
import type {Localized} from './career-content.ts';
import type {CareerCheck} from './career-evaluation.ts';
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
/** Keep outer whitespace visible on both the mail desk and its test receipt. */
export function visibleAddress(address:string):string{
 return address.trim()?address.replace(/^\s+|\s+$/g,spaces=>'␣'.repeat(spaces.length)):'∅';
}

/** Display-only wording for evaluator strings. Pass/fail always compares the raw strings, never this text. */
export function careerDisplayValue(raw:string,lang:Lang,expected?:string):string {
 if((expected==='luna@example.test'||expected==='jun@example.test')&&raw.trim().toLowerCase()===expected)return visibleAddress(raw);
 const report=formatCheckValue(raw,lang,expected);
 if(report!==undefined)return report;
 const stamp=STAMP.exec(raw);
 if(stamp)return careerDayLabel(Number(stamp[1]),lang)+' '+stamp[2];
 const want=expected===undefined?null:lines(expected),got=want?.length&&want.every(line=>LOG_LINE.test(line))?lines(raw):null;
 if(want&&got)return raw===expected?pick(lang,`${got.length}줄 모두 유지`,`All ${got.length} lines kept`,`${got.length}行すべて維持`,`${got.length}行全部保留`)
  :pick(lang,`${got.length}줄 · 원본 ${want.length}줄과 다름`,`${got.length} lines · differs from the original ${want.length}`,`${got.length}行 · 元の${want.length}行と違います`,`${got.length}行 · 与原始${want.length}行不同`);
 return raw;
}

export type ReceiptUnit='won'|'min'|'s'|'km'|'MB'|'px'|'HTTP';

// Customer-facing labels for cases whose diagnostic names contain data keys.
// Leave file contents, check identities and the detailed test report intact.
const customerLabels=new Map<string,Localized>([
 ['rose available',localizedCopy('판매할 장미','Roses for sale','販売用のバラ','可售玫瑰')],
 ['tulip available',localizedCopy('판매할 튤립','Tulips for sale','販売用のチューリップ','可售郁金香')],
 ['lily available',localizedCopy('판매할 백합','Lilies for sale','販売用のユリ','可售百合')],
 ['apple available',localizedCopy('사과','Apples','りんご','苹果')],
 ['carrot available',localizedCopy('당근','Carrots','ニンジン','胡萝卜')],
 ['bread available',localizedCopy('빵','Bread','パン','面包')],
 ['milk on display',localizedCopy('우유','Milk','牛乳','牛奶')],
 ['candy on display',localizedCopy('사탕','Candy','キャンディ','糖果')],
 ['bread money received',localizedCopy('빵집 매출','Bakery sales','パン屋の売上','面包店销售额')],
 ['craft money received',localizedCopy('공방 매출','Craft sales','工房の売上','手工坊销售额')],
 // Name the two receipts without grading the coupon policy in the picker.
 ['Invoice at 15,000 boundary',localizedCopy('15,000원 주문 청구액','Bill for a 15,000 order','15,000ウォンの注文の請求額','15,000 韩元订单的应付金额')],
 ['No discount at 14,999',localizedCopy('14,999원 주문 할인액','Discount on a 14,999 order','14,999ウォンの注文の割引額','14,999 韩元订单的优惠金额')],
 ['Keep today copy',localizedCopy('오늘 사본','Today’s copy','今日のコピー','今天的备份')],
 ['Keep seven-day copy',localizedCopy('7일 전 사본','7-day-old copy','7日前のコピー','7天前的备份')],
 ['Keep eight-day copy',localizedCopy('8일 전 사본','8-day-old copy','8日前のコピー','8天前的备份')],
]);

export function customerCaseName(name:Localized,lang:Lang):string{
 return (customerLabels.get(name.en)??name)[lang];
}

// The customer sees what happened. The detailed test receipt also shows the
// raw boolean so the player can connect that behavior with the program.
function booleanOutcome(id:string,yes:boolean,lang:Lang):string {
  const tr=(ko:string,en:string,ja:string,zh:string)=>pick(lang,ko,en,ja,zh);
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
  return label;
}

// The diagnostic identity is shared by the configuration and code evaluators.
// Reordering the displayed cases must not change the meaning of a boolean.
function checkOutcome(id:string,identity:string,yes:boolean,lang:Lang){
 const tr=(ko:string,en:string,ja:string,zh:string)=>pick(lang,ko,en,ja,zh);
 switch(identity){
  case 'Label links to name input':
   return yes?tr('커서 이동','Cursor moves','カーソル移動','光标移动'):tr('커서 그대로','No focus','移動しない','光标不动');
  case 'Reject empty name':
   return yes?tr('빈칸 차단','Blank blocked','空欄を拒否','拦截空值'):tr('빈칸 허용','Blank allowed','空欄を許可','允许留空');
  case 'Booking submits':
   return yes?tr('예약 전송','Booking sent','予約を送信','预约已发送'):tr('전송 안 됨','Not sent','未送信','未发送');
  case 'Contains blank address':
   return yes?tr('빈 주소 포함','Blank included','空欄あり','含空地址'):tr('빈 주소 제외','Blank skipped','空欄なし','已跳过空地址');
  case 'B follows A':
  case 'C follows B':
   return yes?tr('순서 맞음','In order','順番どおり','顺序正确'):tr('순서 어긋남','Out of order','順番が違う','顺序有误');
  case 'Separate users':
   return yes?tr('계정별 구분','Separate albums','個別表示','按账号分开'):tr('계정 구분 없음','Shared album','共通表示','未区分账号');
  default:return booleanOutcome(id,yes,lang);
 }
}

export function customerOutcome(id:string,check:CareerCheck,raw:string,lang:Lang):string {
 const {expected,unit}=check;
 if(raw==='true'||raw==='false'){
  if(expected!=='true'&&expected!=='false')return raw;
  return checkOutcome(id,check.name.en,raw==='true',lang);
 }
 if(id==='market-filter'&&expected===raw&&['apple','carrot','bread'].includes(raw))
  return booleanOutcome(id,true,lang);
 if(raw==='missing')return pick(lang,'목록에 없음','Not in list','一覧にありません','不在列表中');
 if(!unit&&/^-?\d+$/.test(raw)&&Number.isSafeInteger(Number(raw)))return Number(raw).toLocaleString(lang);
 return receiptValue(id,raw,lang,unit,expected);
}

// Attach units only to a known result, never to a price-shaped string, a
// customer name or a count in the same job. Grading still uses the raw output.
export function receiptValue(id:string,raw:string,lang:Lang,unit?:ReceiptUnit,expected?:string):string {
 const tr=(ko:string,en:string,ja:string,zh:string)=>pick(lang,ko,en,ja,zh);
 if(raw==='true'||raw==='false')return `${booleanOutcome(id,raw==='true',lang)} (${raw})`;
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
