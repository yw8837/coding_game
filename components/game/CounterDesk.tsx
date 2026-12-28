'use client';

import {useLayoutEffect,useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,BookmarkCheck,Check,Coffee,Play,RotateCcw,X} from 'lucide-react';
import {localizedCopy,useLanguage} from '@/lib/game/i18n';
import {
 counterRequests,counterRuleLimit,previewCounter,runCounter,
 type CounterAction,type CounterJob,type CounterMode,type CounterOrder,type CounterSample,type CounterRun,
} from '@/lib/game/counter-rule';
import type {DeliveredWork} from '@/lib/game/neighborhood-followthrough';
import {playGameFeedback} from './useGameFeedback';
import {CounterReports} from './CounterReports';
import styles from './CounterDesk.module.css';

type Translate=(ko:string,en:string,ja:string,zh:string)=>string;
export type CounterDrafts=Partial<Record<CounterMode,string>>;
export type ManualReceipt=CounterSample;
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

function quantity(sample:CounterSample,tr:Translate){
 const {amount}=sample;
 return sample.request.kind==='rolls'?
  tr(`빵 ${amount}개`,`${amount} ${amount===1?'roll':'rolls'}`,`パン${amount}個`,`${amount} 个面包`):
  tr(`추가 ${amount}명`,`Group of ${amount}`,`追加${amount}人`,`新增 ${amount} 人`);
}

function arithmetic({request,total,amount}:CounterSample){
 if(request.kind==='rolls'){
  const price=total??0;
  return won(price)+(request.fee?' + '+won(request.fee)+' = '+won(price+request.fee):'')+' / '+won(request.budget);
 }
 return [request.taken,...(request.reserved?[request.reserved]:[]),amount].join(' + ')+' = '+(request.taken+request.reserved+amount)+' / 3';
}

function comparison(order:CounterOrder,position:number,tr:Translate){
 const {request,miss}=order;
 if(!miss)return null;
 const available=request.kind==='rolls'?request.budget:3;
 const needed=request.kind==='rolls'?(miss.total??0)+request.fee:request.taken+request.reserved+miss.amount;
 const delta=Math.abs(needed-available);
 const decision=miss.accepted?tr('내 코드가 통과시켰어요.','Your rule accepted it.','この条件では受け付けました。','你的条件通过了。'):tr('내 코드가 거절했어요.','Your rule turned it down.','この条件では断りました。','你的条件拒绝了。');
 const reason=request.kind==='rolls'?
  delta===0?tr('예산과 딱 맞아도 살 수 있어요.','Exact change still pays for the tray.','予算と同額でも買えます。','正好花完预算也能买。'):
   miss.accepted?tr(`${won(delta)} 부족해요.`,`The guest is ${won(delta)} short.`,`${won(delta)} 足りません。`,`还差 ${won(delta)}。`):
   tr(`사고도 ${won(delta)} 남아요.`,`They’d have ${won(delta)} left.`,`買っても ${won(delta)} 残ります。`,`买完还剩 ${won(delta)}。`):
  delta===0?tr('세 자리를 딱 채워도 돼요.','Filling the last seat is allowed.','3席すべて使っても大丈夫です。','刚好坐满也可以。'):
   miss.accepted?tr(`${delta}명이 앉을 수 없어요.`,`Short by ${delta} ${delta===1?'seat':'seats'}.`,`${delta}人分の席が足りません。`,`还差 ${delta} 个座位。`):
   tr(`앉아도 ${delta}자리 남아요.`,`${delta} ${delta===1?'seat would':'seats would'} still be free.`,`全員座っても${delta}席残ります。`,`全组坐下还剩 ${delta} 个座位。`);
 const sample={request,...miss};
 return <><b>#{ticketNumber(position)} · {quantity(sample,tr)} · {arithmetic(sample)}</b> {decision} {reason}</>;
}

const batchSize=3;
const ticketNumber=(n:number)=>String(n).padStart(2,'0');

type TicketProps={
 request:CounterSample['request'];row?:CounterOrder;position:number;special:boolean;tr:Translate;
 selected:boolean;preview?:CounterSample;onInspect:()=>void;
};
function Ticket({request,row,position,special,tr,selected,preview,onInspect}:TicketProps){
 const bakery=request.kind==='rolls',amount=preview?.amount??row?.miss?.amount??row?.amount;
 const value=bakery?won(request.budget):tr(`착석 ${request.taken}명`,`${request.taken} seated`,`着席${request.taken}人`,`已坐 ${request.taken} 人`);
 const detail=bakery?tr('포장비','Wrap','包装料','包装费')+' '+won(request.fee):
  tr(`예약 ${request.reserved}석`,`${request.reserved} reserved`,`予約${request.reserved}席`,`预留 ${request.reserved} 座`);
 const inspect=tr('판정 확인','Check rule','判定を確認','检查条件');
 return <div className={styles.ticket} data-testid="counter-ticket" data-status={preview?'preview':!row?'ready':row.miss?'retry':'ok'} data-selected={selected}>
  <span className={styles.ticketTop}><small>{ticketNumber(position)}</small>{row&&(row.miss?<X size={16}/>:<Check size={16}/>)}</span>
  <strong>{value}</strong>{special&&<small data-testid="counter-extra">{detail}</small>}
  {amount!==undefined&&<>
   <span aria-hidden="true" className={styles.pack}>
    {Array.from({length:amount},(_,i)=>bakery?<i className="bakery-roll" key={i}/>:<Coffee key={i} size={16}/>)}
   </span>
   {preview?<small className={styles.trying}>{quantity(preview,tr)}</small>:row?.miss?<button type="button" className={styles.inspect} onClick={onInspect} aria-pressed={selected}
    aria-label={inspect+' '+ticketNumber(position)} data-testid={'counter-inspect-'+position}>{inspect}</button>
    :<small>{bakery?
    amount===0?tr('예산 부족','Not enough','予算不足','预算不足'):
    tr(`${amount}개`,`${amount} ${amount===1?'roll':'rolls'}`,`${amount}個`,`${amount} 个`)+' · '+won(row?.total??0):
    amount===0?tr('만석','Full','満席','满座'):tr(`+${amount}명`,`+${amount} ${amount===1?'guest':'guests'}`,`+${amount}人`,`+${amount} 人`)}</small>}
  </>}
 </div>;
}

function SampleDecision({sample,decision,tr}:{sample:ManualReceipt;decision:boolean|null;tr:Translate}){
 const label=decision===null?tr('조건 입력 중','Editing…','入力中…','编辑中…'):
  decision?tr('수락','Accept','受付','接单'):tr('거절','Decline','お断り','拒绝');
 return <output className={styles.preview} data-testid="counter-preview" data-decision={decision===null?'pending':decision?'accept':'decline'}>
  <span>{tr('미리보기','Preview','プレビュー','预览')} · {quantity(sample,tr)}</span>
  <span>{decision!==null&&<code>{String(decision)} → </code>}{label}</span>
 </output>;
}

export function CounterDesk({id,work,last,saved,drafts:initial,onBack,onStore}:Props){
 const lang=useLanguage();
 const tr:Translate=(ko,en,ja,zh)=>localizedCopy(ko,en,ja,zh)[lang];
 const [mode,setMode]=useState<CounterMode>('regular');
 const [drafts,setDrafts]=useState<CounterDrafts>(()=>({...saved,...initial}));
 const [run,setRun]=useState<CounterRun|null>(null),[hint,setHint]=useState(false);
 const [selected,selectTicket]=useState(0);
 const [reporting,setReporting]=useState(false);
 const reportButton=useRef<HTMLButtonElement>(null),fromReports=useRef(false);
 useLayoutEffect(()=>{
  if(!reporting&&fromReports.current){
   fromReports.current=false;
   reportButton.current?.focus();
  }
 },[reporting]);
 const [retry,setRetry]=useState<ManualReceipt>();
 const first=selected-selected%batchSize;
 const field=useRef<HTMLTextAreaElement>(null),notice=useRef<HTMLDivElement>(null);
 const bakery=id==='bakery-price',special=mode==='special';
 const text=drafts[mode]??'',tickets=counterRequests(id,mode);
 const firstMiss=run?.orders.findIndex(row=>row.miss)??-1;
 const shown=run?.orders[selected]?.miss?selected:-1;
 const bad=run?.orders[shown];
 const passed=run?.orders.filter(row=>!row.miss).length??0;
 const units=run?.orders.reduce((sum,row)=>sum+row.amount,0)??0;
 const browse=(start:number)=>{
  setRetry(undefined);
  const error=run?.orders.slice(start,start+batchSize).findIndex(row=>row.miss)??-1;
  selectTicket(start+Math.max(0,error));
 };
 const kept=saved?.[mode]===text&&!!text;
 const restore=()=>{
  const previous=saved?.[mode];
  if(!previous)return;
  setDrafts({...drafts,[mode]:previous});
  setRetry(undefined);
  setRun(null);
  field.current?.focus();
 };
 const switchMode=(next:CounterMode)=>{
  if(next===mode)return;
  if(next==='special'&&drafts.special===undefined)setDrafts({...drafts,special:text});
  setRetry(undefined);
  setMode(next);selectTicket(0);setRun(null);setHint(false);
 };
 const test=()=>{
  const outcome=runCounter(work,mode,text);
  const missed=outcome.orders.findIndex(row=>row.miss);
  if(missed>=0)selectTicket(missed);
  if(!outcome.problem)setRetry(undefined);
  setRun(outcome);
  playGameFeedback(outcome.passed?'success':'retry');
 };
 useLayoutEffect(()=>{field.current?.focus({preventScroll:true});field.current?.scrollIntoView({block:'nearest'});},[mode]);
 useLayoutEffect(()=>{if(run)notice.current?.scrollIntoView({block:'nearest'});},[run,shown]);
 // Editing invalidates the score immediately. Keep the exact failed quantity
 // on the counter until the player switches orders or runs the whole queue.
 const inspected=bad?.miss?{request:bad.request,...bad.miss}:retry;
 const example=inspected??(first===0&&!special&&!run?last:undefined);
 const decision=bad?.miss?.accepted??(example&&!run?previewCounter(mode,text,example):null);
 const edit=(value:string)=>{
  if(bad?.miss)setRetry({request:bad.request,...bad.miss});
  setDrafts({...drafts,[mode]:value.replace(/[\r\n\t]+/g,' ')});
  setRun(null);
 };
 const sample=example?.request;
 const labels=bakery?
  [['total',tr('빵값','Roll cost','パン代','面包总价'),example?.total?won(example.total):''],['budget',tr('예산','To spend','予算','预算'),sample?.kind==='rolls'?won(sample.budget):''],['fee',tr('포장비','Gift wrap','包装料','包装费'),sample?.kind==='rolls'?won(sample.fee):'']]:
  [['taken',tr('착석','Seated','着席','已坐'),sample?.kind==='seats'?String(sample.taken):''],['party',tr('추가 인원','New group','追加人数','新增人数'),example?String(example.amount):''],['reserved',tr('예약석','Held seats','予約席','预留座位'),sample?.kind==='seats'?String(sample.reserved):'']];
 const nextLabel=bakery?tr('선물 포장','Gift wrap','ギフト包装','礼品包装'):tr('예약석','Reserved seats','予約席','预留座位');
 if(reporting&&special&&run?.passed)return <CounterReports work={work} id={id} source={text} tr={tr}
  onBack={()=>{fromReports.current=true;setReporting(false);}}/>;
 return <article className={styles.desk} data-testid="counter-desk" data-mode={mode}>
  <div className={styles.top}>
   <button type="button" data-testid="counter-back" onClick={()=>onBack(drafts)}><ArrowLeft size={15}/>{tr('직접 응대','Manual orders','手動に戻る','手动接待')}</button>
   <strong>{tr(`오늘의 ${tickets.length}팀 자동 응대`,`Automate all ${tickets.length} orders`,`今日の${tickets.length}組を自動で接客`,`自动接待今天的 ${tickets.length} 组顾客`)}</strong>
  </div>
  <div className={styles.modes}>
   {(['regular','special'] as const).map(key=><button type="button" key={key} aria-pressed={key===mode} data-testid={'counter-'+key} onClick={()=>switchMode(key)}>
    {key==='regular'?tr('기본 주문','Regular','通常','普通订单'):nextLabel}{saved?.[key]&&<BookmarkCheck size={14}/>}
   </button>)}
  </div>
  <p>{task(bakery,special,tr)}</p>
  <div className={styles.labels} data-testid="counter-values">
   {example&&<small>{inspected?'#'+ticketNumber(selected+1):tr('직접 응대 예시','Manual example','手動の例','手动示例')}</small>}
   {labels.slice(0,special?3:2).map(([key,label,value])=><span key={key}><code>{key}</code> {label}{value?' '+value:''}</span>)}
  </div>
  <div className={styles.input}>
   <label><code>if (</code><textarea ref={field} rows={2} wrap="soft" data-testid="counter-rule" aria-label={tr('주문을 받을 조건','Condition to accept an order','注文を受ける条件','接单条件')}
    autoComplete="off" autoCapitalize="off" spellCheck={false} value={text} maxLength={counterRuleLimit}
    onChange={e=>edit(e.currentTarget.value)}
    onKeyDown={e=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing&&e.keyCode!==229){e.preventDefault();if(text.trim()&&!e.repeat)test();}}}/><code>)</code></label>
   <button type="button" disabled={!text.trim()} data-testid="counter-run" onClick={test}><Play size={15}/>{tr('전체 실행','Run all','一括実行','全部运行')}</button>
   <button type="button" aria-expanded={hint} data-testid="counter-hint" onClick={()=>setHint(!hint)}>{tr('힌트','Hint','ヒント','提示')}</button>
  </div>
  {example&&<SampleDecision sample={example} decision={decision} tr={tr}/>}
  {saved?.[mode]&&!kept&&<button type="button" className={styles.restore} data-testid="counter-restore" onClick={restore}>
    <RotateCcw size={14}/>{tr('보관한 조건 불러오기','Restore saved rule','保存した条件に戻す','恢复已保存的条件')}
   </button>}
  {hint&&<p className={styles.hint} data-testid="counter-example">
   {tr('놀이기구 키 제한으로 연습해 보세요. height > 120은 120cm를 거절하고, height >= 120은 받아요.','Try a ride’s height limit. At 120 cm, height > 120 is false but height >= 120 is true.','乗り物の身長制限で考えよう。身長120cmなら height > 120 は false、height >= 120 は true です。','想象游乐设施的身高限制。身高 120 厘米时，height > 120 为 false，height >= 120 为 true。')}
  </p>}
  <div className={styles.batches} role="group" aria-label={tr('주문표 보기','Browse orders','注文票を見る','查看订单')}>
   {tickets.map((_,i)=>{
    if(i%batchSize!==0)return null;
    const end=Math.min(i+batchSize,tickets.length);
    const checked=run?.orders.length?run.orders.slice(i,end):null;
    const missed=checked?.some(row=>row.miss);
    const status=checked?missed?tr('다시 확인','Check again','要確認','请再检查'):tr('통과','Passed','合格','通过'):'';
    const range=ticketNumber(i+1)+(end===i+1?'':'–'+ticketNumber(end));
    return <button type="button" key={i} data-testid={'counter-batch-'+(i+1)} aria-pressed={first===i}
     data-check={!checked?'ready':missed?'missed':'served'} aria-label={range+(status?' · '+status:'')}
     onClick={()=>browse(i)}>
     {range}{checked&&(missed?<X size={14} aria-hidden="true"/>:<Check size={14} aria-hidden="true"/>)}
    </button>;
   })}
  </div>
  <div className={styles.tickets}>
   {tickets.slice(first,first+batchSize).map((request,i)=><Ticket key={first+i} request={request} row={run?.orders[first+i]}
    preview={!run&&selected===first+i?retry:undefined}
    position={first+i+1} special={special} tr={tr} selected={shown===first+i} onInspect={()=>selectTicket(first+i)}/>)}
  </div>
  <div ref={notice} className={styles.outcome}>
  <p role="status" className={styles.response} data-testid="counter-result" data-status={!run?'ready':run.passed?'passed':'retry'}>
   {!run&&retry?<span data-testid="counter-recheck">
    <b>#{ticketNumber(selected+1)} · {quantity(retry,tr)} · {arithmetic(retry)}</b>
    {tr('미리보기는 이 경우만 보여 줘요. 전체 실행으로 나머지 수량과 주문도 확인하세요.',
     'This preview is for one case. Run all to check every quantity for every group.',
     'プレビューはこの1件だけです。一括実行で全組のすべての数量を確認しましょう。',
     '预览只显示这个情况。点击“全部运行”，检查每一组的所有数量。')}
   </span>:!run?(kept?tr('보관한 조건이에요. 실행해서 주문을 다시 확인하세요.','Your saved rule is loaded. Run it to check the orders.','保存した条件です。実行して注文を確認してください。','已载入保存的条件。运行后可检查订单。'):
    tr('번호를 눌러 다른 팀도 볼 수 있어요. 실행하면 모든 팀의 수량을 하나씩 검사해요.','Pick a range to see the other orders. Run checks every size for every group.','番号で他の注文も見られます。実行すると全組の数量を一つずつ確認します。','点击编号可查看其他订单。运行时会逐一检查每组的所有数量。')):
    run.problem?issue(run.problem,tr):<>
     <strong>{passed} / {tickets.length}</strong>{' '}
     {bad?<span>{comparison(bad,shown+1,tr)}</span>:firstMiss>=0?
      <button type="button" data-testid="counter-return-to-error" onClick={()=>{
       selectTicket(firstMiss);
       field.current?.focus({preventScroll:true});
      }}>
       {tr('이 묶음은 통과했어요. 다시 볼 주문','This batch passed. Revisit','この組は合格。見直す注文','这批已通过。查看错单')} #{ticketNumber(firstMiss+1)}
       <ArrowRight size={15} aria-hidden="true"/>
      </button>:bakery?
      tr(`빵 ${units}개 포장 · 예산 초과 0건`,`${units} rolls packed. No one went over budget!`,`パン${units}個を包装。予算オーバーは0件！`,`共打包 ${units} 个面包，没有一单超出预算！`):
      tr(`독자 ${units}명 안내 · 중복 배정 0건`,`${units} readers seated. No double bookings!`,`読者${units}人を案内。重複は0件！`,`共安排 ${units} 位读者入座，没有重复安排！`)}
    </>}
  </p>
  {run?.passed&&<div className={styles.actions}>
   <button type="button" data-testid="counter-save" disabled={kept} onClick={()=>onStore({type:'career-counter-rule',id,mode,source:text})}>
    <BookmarkCheck size={16}/>{kept?tr('보관됨','Saved','保存済み','已保存'):tr('조건 보관','Save rule','条件を保存','保存条件')}
   </button>
   {!special?<button type="button" data-testid="counter-upgrade" onClick={()=>switchMode('special')}>{nextLabel}<ArrowRight size={15}/></button>:
    <button type="button" ref={reportButton} data-testid="counter-reports-open" onClick={()=>setReporting(true)}>
     {tr('손님 제보 3건 조사','Investigate 3 reports','お客さんの声を3件調査','调查 3 条顾客反馈')}<ArrowRight size={15}/>
    </button>}
  </div>}
  </div>
 </article>;
}
