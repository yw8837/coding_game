'use client';

import {useLayoutEffect,useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,BookmarkCheck,Check,Coffee,Play,RotateCcw,X} from 'lucide-react';
import {localizedCopy,useLanguage} from '@/lib/game/i18n';
import {
 counterRequests,counterRuleLimit,runCounter,
 type CounterAction,type CounterJob,type CounterMode,type CounterOrder,type CounterRequest,type CounterRun,
} from '@/lib/game/counter-rule';
import type {DeliveredWork} from '@/lib/game/neighborhood-followthrough';
import {playGameFeedback} from './useGameFeedback';
import styles from './CounterDesk.module.css';

type Translate=(ko:string,en:string,ja:string,zh:string)=>string;
export type CounterDrafts=Partial<Record<CounterMode,string>>;
export type ManualReceipt={amount:number;request:CounterRequest;total:number|null};
type Props={
 id:CounterJob;work:DeliveredWork;last?:ManualReceipt;saved?:CounterDrafts;drafts:CounterDrafts;
 onBack:(drafts:CounterDrafts)=>void;onStore:(action:CounterAction)=>void;
};

const won=(n:number)=>'₩'+n.toLocaleString('en-US');

function issue(problem:CounterRun['problem'],tr:Translate){
 switch(problem){
  case 'delivery':return tr('전달한 가게 파일을 다시 확인해 주세요.','Check the files you delivered to this shop.','提出したファイルをもう一度確認してください。','请重新检查交付给店铺的文件。');
  case 'name':return tr('위에 표시된 변수 이름을 그대로 써 보세요. 대소문자도 구분해요.','Use the variable names shown above. Case matters.','上にある変数名を使ってください。大文字と小文字を区別します。','请使用上方的变量名，注意大小写。');
  case 'boolean':return tr('받을지 판단할 수 없어요. 두 값을 비교해서 true 또는 false로 답해 보세요.','Compare two values so the answer is true or false.','この値だけでは判定できません。2つの値を比べて true か false にしましょう。','这个值不能用于判断。请比较两个值，得到 true 或 false。');
  case 'empty':return tr('먼저 조건을 작성하세요.','Write a condition first.','まず条件を書いてください。','请先填写条件。');
  default:return tr('괄호 안에 비교식 하나만 써 보세요. if나 return은 필요 없어요.','Enter one comparison inside the brackets. Leave out if and return.','かっこの中に比較式を1つだけ書きます。if や return は不要です。','括号里只填一个比较表达式，不需要 if 或 return。');
 }
}

function task(bakery:boolean,special:boolean,tr:Translate){
 if(bakery)return special
  ?tr('선물 손님은 포장비도 내요. 빵값에 포장비를 한 번 더해도 예산 안인 주문만 받으세요.','Gift wrap costs extra. Only accept orders the guest can afford after one wrapping fee.','ギフト包装は有料です。パン代に包装料を1回足しても予算内なら受け付けます。','礼品包装要加钱。面包总价加一次包装费后仍在预算内才接单。')
  :tr('빵값이 예산 안이면 true. 계산대가 통과한 수량 중 가장 큰 걸 담아요.','Return true for every affordable tray. The counter packs the largest one that passes.','予算内の個数なら true。レジがその中で一番多い個数を選びます。','买得起就返回 true。收银台会从通过的数量中选择最多的。');
 return special
  ?tr('예약석은 비워 둬야 해요. 앉아 있는 손님과 예약석까지 세고, 세 자리에 들어오는 팀만 받으세요.','Leave reserved seats free. Count seated readers and reservations before seating a group at the three-seat table.','予約席は空けておきます。着席中の人と予約席を数え、3人席に入るグループだけを案内します。','预留座位不能占。算上已入座和预留的座位，三人桌坐得下才接待。')
  :tr('세 자리에 다 같이 앉을 수 있으면 true. 들어갈 수 있는 가장 큰 팀을 안내해요.','Return true for every group that fits at a three-seat table. The largest one gets seated.','3人席に全員座れるなら true。座れる中で一番大きいグループを案内します。','三人桌能坐下全组就返回 true。系统会安排坐得下的最大一组。');
}

function comparison(order:CounterOrder,tr:Translate){
 const {request,miss}=order;
 if(!miss)return null;
 const available=request.kind==='rolls'?request.budget:3;
 const needed=request.kind==='rolls'?(miss.total??0)+request.fee:request.taken+request.reserved+miss.amount;
 const delta=Math.abs(needed-available);
 const math=request.kind==='rolls'?
  won(miss.total??0)+(request.fee?' + '+won(request.fee)+' = '+won(needed):'')+' / '+won(available):
  [request.taken,...(request.reserved?[request.reserved]:[]),miss.amount].join(' + ')+' = '+needed+' / 3';
 const decision=miss.accepted?tr('내 코드가 통과시켰어요.','Your rule accepted it.','この条件では受け付けました。','你的条件通过了。'):tr('내 코드가 거절했어요.','Your rule turned it down.','この条件では断りました。','你的条件拒绝了。');
 const reason=request.kind==='rolls'?
  delta===0?tr('예산과 딱 맞아도 살 수 있어요.','Exact change still pays for the tray.','予算と同額でも買えます。','正好花完预算也能买。'):
   miss.accepted?tr(`${won(delta)} 부족해요.`,`The guest is ${won(delta)} short.`,`${won(delta)} 足りません。`,`还差 ${won(delta)}。`):
   tr(`사고도 ${won(delta)} 남아요.`,`They’d have ${won(delta)} left.`,`買っても ${won(delta)} 残ります。`,`买完还剩 ${won(delta)}。`):
  delta===0?tr('세 자리를 딱 채워도 돼요.','Filling the last seat is allowed.','3席すべて使っても大丈夫です。','刚好坐满也可以。'):
   miss.accepted?tr(`${delta}명이 앉을 수 없어요.`,`Short by ${delta} ${delta===1?'seat':'seats'}.`,`${delta}人分の席が足りません。`,`还差 ${delta} 个座位。`):
   tr(`앉아도 ${delta}자리 남아요.`,`${delta} ${delta===1?'seat would':'seats would'} still be free.`,`全員座っても${delta}席残ります。`,`全组坐下还剩 ${delta} 个座位。`);
 const amount=request.kind==='rolls'?
  tr(`빵 ${miss.amount}개`,`${miss.amount} ${miss.amount===1?'roll':'rolls'}`,`パン${miss.amount}個`,`${miss.amount} 个面包`):
  tr(`추가 ${miss.amount}명`,`Group of ${miss.amount}`,`追加${miss.amount}人`,`新增 ${miss.amount} 人`);
 return <><b>{amount} · {math}</b> {decision} {reason}</>;
}

function Ticket({request,row,position,tr}:{request:CounterRequest;row?:CounterOrder;position:number;tr:Translate}){
 const bakery=request.kind==='rolls',amount=row?.miss?.amount??row?.amount;
 const value=bakery?won(request.budget):tr(`착석 ${request.taken}명`,`${request.taken} seated`,`着席${request.taken}人`,`已坐 ${request.taken} 人`);
 const detail=bakery?request.fee>0?tr('포장비','Wrap','包装料','包装费')+' '+won(request.fee):null:
  request.reserved>0?tr('예약 1석','1 reserved','予約1席','预留 1 座'):null;
 return <div className={styles.ticket} data-testid="counter-ticket" data-status={!row?'ready':row.miss?'retry':'ok'}>
  <span className={styles.ticketTop}><small>0{position}</small>{row&&(row.miss?<X size={16}/>:<Check size={16}/>)}</span>
  <strong>{value}</strong>{detail&&<small>{detail}</small>}
  {amount!==undefined&&<>
   <span aria-hidden="true" className={styles.pack}>
    {Array.from({length:amount},(_,i)=>bakery?<i className="bakery-roll" key={i}/>:<Coffee key={i} size={16}/>)}
   </span>
   <small>{row?.miss?tr('판정 확인','Check rule','判定を確認','检查条件'):bakery?
    tr(`${amount}개`,`${amount} rolls`,`${amount}個`,`${amount} 个`)+' · '+won(row?.total??0):
    amount===0?tr('만석','Full','満席','满座'):tr(`+${amount}명`,`+${amount} ${amount===1?'guest':'guests'}`,`+${amount}人`,`+${amount} 人`)}</small>
  </>}
 </div>;
}

export function CounterDesk({id,work,last,saved,drafts:initial,onBack,onStore}:Props){
 const lang=useLanguage();
 const tr:Translate=(ko,en,ja,zh)=>localizedCopy(ko,en,ja,zh)[lang];
 const [mode,setMode]=useState<CounterMode>('regular');
 const [drafts,setDrafts]=useState<CounterDrafts>(()=>({...saved,...initial}));
 const [run,setRun]=useState<CounterRun|null>(null),[hint,setHint]=useState(false);
 const field=useRef<HTMLTextAreaElement>(null),notice=useRef<HTMLDivElement>(null);
 const bakery=id==='bakery-price',special=mode==='special';
 const text=drafts[mode]??'',tickets=counterRequests(id,mode);
 const bad=run?.orders.find(row=>row.miss);
 const passed=run?.orders.filter(row=>!row.miss).length??0;
 const kept=saved?.[mode]===text&&!!text;
 const restore=()=>{
  const previous=saved?.[mode];
  if(!previous)return;
  setDrafts({...drafts,[mode]:previous});
  setRun(null);
  field.current?.focus();
 };
 const switchMode=(next:CounterMode)=>{
  if(next===mode)return;
  if(next==='special'&&drafts.special===undefined)setDrafts({...drafts,special:text});
  setMode(next);setRun(null);setHint(false);
 };
 const test=()=>{
  const outcome=runCounter(work,mode,text);
  setRun(outcome);
  playGameFeedback(outcome.passed?'success':'retry');
 };
 useLayoutEffect(()=>{field.current?.focus({preventScroll:true});field.current?.scrollIntoView({block:'nearest'});},[mode]);
 useLayoutEffect(()=>{if(run)notice.current?.scrollIntoView({block:'nearest'});},[run]);
 const sample=last?.request;
 const labels=bakery?
  [['total',tr('빵값','Rolls','パン代','面包总价'),last?.total?won(last.total):''],['budget',tr('예산','Budget','予算','预算'),sample?.kind==='rolls'?won(sample.budget):''],['fee',tr('포장비','Wrap fee','包装料','包装费'),'']]:
  [['taken',tr('착석','Seated','着席','已坐'),sample?.kind==='seats'?String(sample.taken):''],['party',tr('추가 인원','New group','追加人数','新增人数'),last?String(last.amount):''],['reserved',tr('예약석','Reserved','予約席','预留座位'),'']];
 const nextLabel=bakery?tr('선물 포장','Gift wrap','ギフト包装','礼品包装'):tr('예약석','Reserved seats','予約席','预留座位');
 return <article className={styles.desk} data-testid="counter-desk" data-mode={mode}>
  <div className={styles.top}>
   <button type="button" data-testid="counter-back" onClick={()=>onBack(drafts)}><ArrowLeft size={15}/>{tr('직접 응대','Manual orders','手動に戻る','手动接待')}</button>
   <strong>{tr('다음 세 팀 자동 응대','Automate the next three','次の3組を自動で接客','自动接待接下来的三组')}</strong>
  </div>
  <div className={styles.modes}>
   {(['regular','special'] as const).map(key=><button type="button" key={key} aria-pressed={key===mode} data-testid={'counter-'+key} onClick={()=>switchMode(key)}>
    {key==='regular'?tr('기본 주문','Regular','通常','普通订单'):nextLabel}{saved?.[key]&&<BookmarkCheck size={14}/>}
   </button>)}
   {saved?.[mode]&&!kept&&<button type="button" data-testid="counter-restore" onClick={restore}>
    <RotateCcw size={14}/>{tr('보관한 조건 불러오기','Restore saved rule','保存した条件に戻す','恢复已保存的条件')}
   </button>}
  </div>
  <p>{task(bakery,special,tr)}</p>
  <div className={styles.labels}>
   {last&&!special&&<small>{tr('방금 응대','Last order','直前の注文','刚才的订单')}</small>}
   {labels.slice(0,special?3:2).map(([key,label,sample])=><span key={key}><code>{key}</code> {label}{!special&&sample?' '+sample:''}</span>)}
  </div>
  <div className={styles.input}>
   <label><code>if (</code><textarea ref={field} rows={2} wrap="soft" data-testid="counter-rule" aria-label={tr('주문을 받을 조건','Condition to accept an order','注文を受ける条件','接单条件')}
    autoComplete="off" autoCapitalize="off" spellCheck={false} value={text} maxLength={counterRuleLimit}
    onChange={e=>{setDrafts({...drafts,[mode]:e.currentTarget.value.replace(/[\r\n\t]+/g,' ')});setRun(null);}}
    onKeyDown={e=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing&&e.keyCode!==229){e.preventDefault();if(text.trim()&&!e.repeat)test();}}}/><code>)</code></label>
   <button type="button" disabled={!text.trim()} data-testid="counter-run" onClick={test}><Play size={15}/>{tr('돌리기','Run','実行','运行')}</button>
   <button type="button" aria-expanded={hint} data-testid="counter-hint" onClick={()=>setHint(!hint)}>{tr('힌트','Hint','ヒント','提示')}</button>
  </div>
  {hint&&<p className={styles.hint} data-testid="counter-example">
   {tr('놀이기구 키 제한으로 연습해 보세요. height > 120은 120cm를 거절하고, height >= 120은 받아요.','Try a ride’s height limit. At 120 cm, height > 120 is false but height >= 120 is true.','乗り物の身長制限で考えよう。身長120cmなら height > 120 は false、height >= 120 は true です。','想象游乐设施的身高限制。身高 120 厘米时，height > 120 为 false，height >= 120 为 true。')}
  </p>}
  <div className={styles.tickets}>
   {tickets.map((request,i)=><Ticket key={i} request={request} row={run?.orders[i]} position={i+1} tr={tr}/>)}
  </div>
  <div ref={notice} className={styles.outcome}>
  <p role="status" className={styles.response} data-testid="counter-result" data-status={!run?'ready':run.passed?'passed':'retry'}>
   {!run?(kept?tr('보관한 조건이에요. 실행해서 주문을 다시 확인하세요.','Your saved rule is loaded. Run it to check the orders.','保存した条件です。実行して注文を確認してください。','已载入保存的条件。运行后可检查订单。'):
    tr('각 수량을 하나씩 판정해요. 예산이나 자리가 딱 맞을 때도 생각해 보세요.','Every size gets checked. What if it fits exactly?','個数や人数ごとに判定します。ぴったりの場合も考えましょう。','会逐个检查每种数量。想想刚好合适时该怎么办。')):
    run.problem?issue(run.problem,tr):<>
     <strong>{passed} / {tickets.length}</strong>{' '}
     {bad?<span>{comparison(bad,tr)}</span>:bakery?
      tr('세 팀의 빵을 한 번에 포장했어요!','Three orders packed in one run!','一度に3組のパンを包みました！','一下子打包了三组订单！'):
      tr('세 팀 모두 자리 확인 완료!','All three groups checked in one run!','3組の席を一度に確認しました！','三组座位都核对好了！')}
    </>}
  </p>
  {run?.passed&&<div className={styles.actions}>
   <button type="button" data-testid="counter-save" disabled={kept} onClick={()=>onStore({type:'career-counter-rule',id,mode,source:text})}>
    <BookmarkCheck size={16}/>{kept?tr('보관됨','Saved','保存済み','已保存'):tr('조건 보관','Save rule','条件を保存','保存条件')}
   </button>
   {!special&&<button type="button" data-testid="counter-upgrade" onClick={()=>switchMode('special')}>{nextLabel}<ArrowRight size={15}/></button>}
  </div>}
  </div>
 </article>;
}
