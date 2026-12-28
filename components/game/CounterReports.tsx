'use client';

import {useLayoutEffect,useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,Check,Coffee,MessageCircle,Play} from 'lucide-react';
import type {CounterJob,CounterSample} from '@/lib/game/counter-rule';
import type {DeliveredWork} from '@/lib/game/neighborhood-followthrough';
import {counterReport,reportCount,reportsPerShift,tryCounterReport,type ReportTest} from '@/lib/game/counter-reports';
import {reportClue,reportLine,type TranslateReport} from './counter-report-copy';
import {playGameFeedback} from './useGameFeedback';
import styles from './CounterDesk.module.css';

type Props={
 id:CounterJob;work:DeliveredWork;source:string;tr:TranslateReport;
 onBack:()=>void;
};

const won=(value:number)=>'₩'+value.toLocaleString('en-US');

// Both decisions come from the game's interpreter. Show the actual inputs
// alongside each verdict without running any player text in the page.
function withValues(rule:string,{request,amount,total}:CounterSample){
 const inputs:Record<string,number>=request.kind==='rolls'
  ?{total:total!,budget:request.budget,fee:request.fee}
  :{party:amount,taken:request.taken,reserved:request.reserved};
 return rule.replace(/\b(?:party|taken|reserved|total|budget|fee)\b/g,name=>String(inputs[name]??name));
}

function bill({request,amount,total}:CounterSample,tr:TranslateReport){
 if(request.kind==='rolls')return tr(`빵 ${amount}개`,`${amount} ${amount===1?'roll':'rolls'}`,`パン${amount}個`,`${amount} 个面包`)+
  ' · '+won(total!)+' + '+won(request.fee)+' = '+won(total!+request.fee)+' / '+won(request.budget);
 return [request.taken,request.reserved,amount].join(' + ')+' = '+(request.taken+request.reserved+amount)+' / 3';
}

export function CounterReports({id,work,source,tr,onBack}:Props){
 const [index,setIndex]=useState(0);
 const [ticket,setTicket]=useState(0);
 const [text,setText]=useState('');
 const [result,setResult]=useState<ReportTest|null>(null);
 const [hint,setHint]=useState(false);
 const [retried,setRetried]=useState(false);
 const [firsts,setFirsts]=useState(0);
 const [records,setRecords]=useState<Record<number,number>>({});
 const field=useRef<HTMLInputElement>(null);
 const next=useRef<HTMLButtonElement>(null);
 const outcome=useRef<HTMLDivElement>(null);
 const report=counterReport(id,index)!;
 const bakery=id==='bakery-price';
 const shift=Math.floor(index/reportsPerShift);
 const round=index%reportsPerShift+1;
 const found=!!result?.found;
 const complete=found&&round===reportsPerShift;
 const amount=Number(text);
 const valid=/^[1-9]$/.test(text)&&amount<=(bakery?8:4);
 const order=report.tickets[ticket];
 const label=tr('첫 시도 성공','First try','一発成功','一次成功');
 useLayoutEffect(()=>{
  field.current?.focus({preventScroll:true});
  field.current?.closest('article')?.scrollIntoView({block:'nearest'});
  field.current?.scrollIntoView({block:'nearest'});
 },[index]);
 useLayoutEffect(()=>{
  if(!result)return;
  if(found)next.current?.focus({preventScroll:true});
  else field.current?.select();
  outcome.current?.scrollIntoView({block:'nearest'});
 },[result,found]);
 const test=()=>{
  if(!valid||result)return;
  const check=tryCounterReport(work,source,index,order.number,amount);
  if(!check)return;
  setResult(check);
  if(!check.found)setRetried(true);
  else if(!retried)setFirsts(firsts+1);
  playGameFeedback(check.found?round===reportsPerShift?'success':'eval-pass':'eval-pulse');
 };
 const advance=()=>{
  if(!found)return;
  if(complete){
   setRecords({...records,[shift]:Math.max(records[shift]??0,firsts)});
   setFirsts(0);
  }
  setIndex((index+1)%reportCount);
  setTicket(0);setText('');setResult(null);setHint(false);setRetried(false);
 };
 const decide=(accept:boolean)=>accept?tr('수락','Accept','受け付け','接受'):tr('거절','Decline','お断り','拒绝');
 return <article className={styles.desk+' '+styles.reports} data-testid="counter-reports" data-mode="reports" data-report={report.id}>
  <div className={styles.top}>
   <button type="button" data-testid="reports-back" onClick={onBack}>
    <ArrowLeft size={15}/>{tr('내 조건으로','Back to my rule','自分の条件に戻る','返回我的条件')}
   </button>
   <strong>{tr(`손님 제보 · ${shift+1}차`,`Guest reports · Set ${shift+1}`,`お客さんの声 · 第${shift+1}弾`,`顾客反馈 · 第 ${shift+1} 组`)} {round} / {reportsPerShift}</strong>
  </div>
  <div className={styles.message}>
   <MessageCircle size={20} aria-hidden="true"/>
   <strong>{reportLine(bakery,report.id,tr)}</strong>
  </div>
  <div className={styles.suspect}>
   {tr('이전 코드','Old rule','以前の条件','旧条件')} <code>{report.suspect}</code>
  </div>
  <div className={styles.yourRule}>{tr('내 코드','My rule','自分の条件','我的条件')} <code>{source}</code></div>
  <p>{tr('주문표와 수량을 바꿔 두 코드의 판단이 달라지는 경우를 찾으세요.',
   'Pick a ticket. Find a quantity that makes the old rule disagree with yours.',
   '伝票を選び、自分の条件と以前の条件で判定が変わる数量を探しましょう。',
   '选一张票，输入数量，找出旧条件和你的代码判断不同的情况。')}</p>
  <div className={styles.tickets} role="group" aria-label={tr('제보에 쓰인 표','Tickets to test','調べる伝票','待测票据')}>
   {report.tickets.map(({number,request},i)=>
    <button type="button" key={number} aria-pressed={i===ticket} disabled={found} data-testid={'report-ticket-'+number}
     className={styles.slip} onClick={()=>{
      if(i!==ticket){setTicket(i);setResult(null);}
      field.current?.focus();
     }}>
     <span>#{String(number).padStart(2,'0')} {ticket===i&&<Check size={14} aria-hidden="true"/>}</span>
     {request.kind==='rolls'?<>
      <b>{tr('예산','Budget','予算','预算')} {won(request.budget)}</b>
      <span>{tr('포장비','Wrap','包装料','包装费')} {won(request.fee)}</span>
     </>:<>
      <b>{tr('착석','Seated','着席','已坐')} {request.taken}</b>
      <span>{tr('예약석','Held','予約席','预留')} {request.reserved}</span>
     </>}
    </button>)}
  </div>
  <div className={styles.tariff}>{bakery?
   tr('한 상자 6개 ₩10,000 · 낱개 ₩1,800','Box of 6 ₩10,000 · Single ₩1,800','6個の箱 ₩10,000 · 単品 ₩1,800','每盒 6 个 ₩10,000 · 每个 ₩1,800'):
   tr('세 자리 중 예약석은 비워 두세요.','Keep reserved seats free at a table for three.','3人席の予約席は空けておきます。','三人桌要留出预订的座位。')}</div>
  <div className={styles.input}>
   <label>#{String(order.number).padStart(2,'0')} {bakery?tr('빵 개수','Rolls','パンの個数','面包数量'):tr('추가 인원','New guests','追加人数','新增人数')} (1–{bakery?8:4})
    <input ref={field} value={text} inputMode="numeric" autoComplete="off" data-testid="report-amount"
     disabled={found} maxLength={8} aria-invalid={!!text&&!valid}
     onChange={e=>{setText(e.currentTarget.value);setResult(null);}}
     onKeyDown={e=>{
      if(e.key==='Enter'&&!e.nativeEvent.isComposing&&e.keyCode!==229){
       e.preventDefault();
       if(!e.repeat)test();
      }
     }}/>
   </label>
   <button type="button" disabled={!valid||!!result} data-testid="report-compare" onClick={test}>
    <Play size={15}/>{tr('비교하기','Compare','比較する','比较')}
   </button>
   <button type="button" aria-expanded={hint} data-testid="report-hint" onClick={()=>setHint(!hint)}>
    {tr('힌트','Hint','ヒント','提示')}
   </button>
  </div>
  {hint&&<p className={styles.hint}>{reportClue(bakery,report.id,tr)}</p>}
  <div ref={outcome} className={styles.proof} role="status" aria-atomic="true" data-testid="report-proof"
    data-status={found?'found':result?'same':'ready'}>
   {result&&<>
    <div className={styles.math}>
     <span className={styles.pack} aria-hidden="true">
      {Array.from({length:result.sample.amount},(_,i)=>bakery?<i className="bakery-roll" key={i}/>:<Coffee key={i} size={15}/>)}
     </span>
     {bill(result.sample,tr)}
    </div>
    <div className={styles.verdict}>
     <span>{tr('이전 코드','Old rule','以前の条件','旧条件')}</span>
     <code>{withValues(report.suspect,result.sample)}</code><b>{decide(result.suspect)}</b>
     <span>{tr('내 코드','My rule','自分の条件','我的条件')}</span>
     <code>{withValues(source,result.sample)}</code><b>{decide(result.mine)}</b>
    </div>
    {found?<strong className={styles.stamp}><Check size={18}/>{tr('제보 재현 성공','Bug reproduced','再現成功','成功复现')}</strong>:
     <span>{tr('둘 다 같은 판단이에요. 수량이나 표를 바꿔 보세요.','Both rules agree. Try another quantity or ticket.','同じ判定です。数量や伝票を変えてみましょう。','结果相同。换个数量或另一张票试试。')}</span>}
   </>}
   {text&&!valid&&<span>{tr('범위 안의 정수를 입력하세요.','Enter a whole number in range.','範囲内の整数を入力してください。','请输入范围内的整数。')}</span>}
   {complete&&<b data-testid="report-score">{label} {firsts} / {reportsPerShift}
    {records[shift]!==undefined&&<> · {tr('이전 최고','Previous best','過去最高','此前最佳')} {records[shift]} / {reportsPerShift}</>}
   </b>}
   {found&&<button ref={next} type="button" data-testid="report-next"
    onClick={e=>{if(e.detail<=1)advance();}}
    onKeyDown={e=>{if(e.repeat&&(e.key==='Enter'||e.key===' '))e.preventDefault();}}>
    {!complete?tr('다음 제보','Next report','次の報告','下一条反馈'):
     index+1===reportCount?tr('첫 세 건 재도전','Retry the first set','最初の3件に再挑戦','重试第一组'):
      tr('다른 제보 세 건','Three new reports','別の3件へ','再看三条新反馈')}
    <ArrowRight size={15}/>
   </button>}
  </div>
 </article>;
}
