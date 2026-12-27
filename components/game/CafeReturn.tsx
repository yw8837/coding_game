'use client';
import {useLayoutEffect,useMemo,useRef,useState} from 'react';
import {ArrowRight,Check,Coffee,Users,Wallet} from 'lucide-react';
import {localizedCopy,useLanguage} from '@/lib/game/i18n';
import {cafeReturns,type DeliveredWork} from '@/lib/game/neighborhood-followthrough';
import {CAFE_GUESTS,guestRequest,checkGuestOrder,chooseGuestAmount,nextGuest,startGuestShift,type GuestRequest,type GuestResult} from '@/lib/game/cafe-guests';
import {sourceHash,type GameState} from '@/lib/game/engine';
import {CounterDesk,type CounterDrafts,type ManualReceipt} from './CounterDesk';
import {counterRequests,isCounterJob,type CounterAction,type CounterRules} from '@/lib/game/counter-rule';
import {playGameFeedback} from './useGameFeedback';
import '@/app/bakery-packing.css';
import './neighborhood-followthrough.css';
import styles from './CafeReturn.module.css';

const won=(value:number)=>'₩'+value.toLocaleString('en-US');
type Tr=(ko:string,en:string,ja:string,zh:string)=>string;

function guestLine(request:GuestRequest,round:number,tr:Tr){
 if(request.kind==='rolls'){
  return [
   tr('아침 연습 끝난 친구들에게 나눠 주려고요. 이 돈으로 최대한 많이 주세요!','Practice just ended. How many rolls can I take back for the team?','朝練が終わった仲間に配りたいんです。予算内でできるだけたくさんください！','晨练结束了，想给队友们分面包。预算内能买多少就买多少！'),
   tr('막차 기사님들 간식이에요. 상자에 낱개를 더해도 돼요. 최대한 많이 부탁해요.','Snacks for the night drivers. Mix boxes and singles to get as many as you can.','終バスの運転手さんたちに差し入れです。箱と単品を組み合わせて、買えるだけください。','给末班车司机们的夜宵。可以整盒加散装，尽量多买一些。'),
   tr('독서 모임 간식비를 모아 왔어요. 예산 안에서 최대 몇 개까지 될까요?','The book club pooled its snack money. How many rolls will it buy?','読書会のおやつ代を集めました。この予算でいくつ買えますか？','这是读书会凑的点心钱。最多能买几个？'),
  ][round];
 }
 return [
  tr('앞 팀이 떠났어요. 다음 독서 모임으로 테이블을 꽉 채워 주세요.','The first group just left. Seat a full book club at this table.','前のグループが帰りました。次の読書会で満席にしてください。','上一组离开了。请安排下一组读者坐满这桌。'),
  tr('작가님이 먼저 도착했어요. 남은 자리에 독자를 최대한 많이 안내해 주세요.','The author got here early. Seat as many readers as will fit.','作家さんが先に来ました。残りの席に入れるだけ読者を案内してください。','作者先到了。剩下的位置能坐几位读者就安排几位。'),
  tr('낭독회가 곧 시작해요. 창가 테이블의 빈자리를 모두 채워 주세요.','The reading starts soon. Fill every open seat at the window table.','朗読会が始まります。窓際のテーブルの空席を全部埋めてください。','朗读会就要开始了。请把窗边的空位都安排好。'),
 ][request.occupied];
}

function receipt(request:GuestRequest,result:GuestResult,amount:number,tr:Tr){
 if(result.decision==='unavailable')return tr('전달한 파일에서 결과를 읽을 수 없어요.','Could not read a result from the delivered files.','提出したファイルの結果を読み取れません。','无法从交付的文件读取结果。');
 if(result.decision==='mismatch')return tr('내 코드의 결과가 손님과 약속한 규칙과 달라요.','Your code returned a different result from the promised rule.','コードの結果が約束したルールと違います。','代码结果与约定的规则不符。');
 const rest=Math.abs(result.remaining??0);
 if(request.kind==='rolls'&&typeof result.actual==='number'){
  const total=won(result.actual);
  if(result.decision==='over')return tr(`${total} · ${won(rest)} 부족해요. 한 개 줄여 볼까요?`,`${total} · ${won(rest)} over budget. Try a smaller order.`,`${total} · ${won(rest)}足りません。少し減らしてみよう。`,`${total} · 还差 ${won(rest)}。试着少点一些。`);
  if(result.decision==='room')return tr(`${total} · ${won(rest)} 남아요. 한 개 더 담을 수 있어요.`,`${total} · ${won(rest)} left. There’s room for more.`,`${total} · 残り${won(rest)}。まだ買えそうです。`,`${total} · 还剩 ${won(rest)}。还能再买。`);
  return tr(`빵 ${amount}개 포장 완료 · ${total} · 거스름돈 ${won(rest)}`,`${amount} rolls packed · ${total} · ${won(rest)} change`,`パン${amount}個をお渡ししました · ${total} · お釣り${won(rest)}`,`已打包 ${amount} 个面包 · ${total} · 找零 ${won(rest)}`);
 }
 if(request.kind!=='seats')return '';
 const used=request.occupied+amount;
 const tally=`${request.occupied} + ${amount} = ${used}`;
 return tally+' · '+(result.decision==='over'
  ?tr(`예약 거절. ${rest}명이 앉을 자리가 없어요.`,`Booking declined. Short by ${rest} ${rest===1?'seat':'seats'}.`,`予約不可。席が${rest}人分足りません。`,`无法预订。还缺 ${rest} 个座位。`)
  :result.decision==='room'
   ?tr(`예약 가능. ${rest}명이 더 앉을 수 있어요.`,`Booking accepted. Room for ${rest} more.`,`予約可能。あと${rest}人座れます。`,`可以预订。还能坐 ${rest} 人。`)
   :tr('세 자리가 다 찼어요. 독서 모임 시작!','Full table. Let the reading begin!','3席が埋まりました。読書会の始まりです！','三人桌坐满了。读书会开始！'));
}

/** The illustration is the guest's intended order. The receipt comes from actual player code. */
function VisitCounter({request,amount,result}:{request:GuestRequest;amount:number;result:GuestResult|null}){
 const rolls=(n:number)=>Array.from({length:n},(_,i)=><i className="bakery-roll" key={i}/>);
 return <div className={styles.counter} data-served={result?.decision==='served'} aria-hidden="true">
  {request.kind==='rolls'?<div key={amount} className={styles.tray}>
   {amount>=6&&<div className={styles.box}>{rolls(6)}</div>}
   {amount%6>0&&<div className={styles.singles}>{rolls(amount%6)}</div>}
   {!amount&&<span className={styles.paper}><Coffee size={28}/></span>}
  </div>:<div className={styles.table}>
   {Array.from({length:3},(_,i)=><span key={i} data-seat={i<request.occupied?'taken':i>=request.occupied+amount?'empty':result?.actual===true?'arrived':'asked'}>
    {i<request.occupied+amount&&<Coffee size={19} strokeWidth={2.4}/>}
   </span>)}
   {request.occupied+amount>3&&<b>+{request.occupied+amount-3}</b>}
  </div>}
 </div>;
}

type CounterProps={book?:CounterRules;onStore:(action:CounterAction)=>void};
export function CafeGuestVisit({work,tr,book,onStore}:{work:DeliveredWork;tr:Tr}&CounterProps){
 const lang=useLanguage();
 const [turn,setTurn]=useState(()=>startGuestShift());
 const {round,shift,amount,result,firstTries,servedUnits,savedWon}=turn;
 const [previousScore,setPreviousScore]=useState<number|null>(null);
 const [desk,setDesk]=useState(false),[last,setLast]=useState<ManualReceipt>();
 const [drafts,setDrafts]=useState<CounterDrafts>({});
 const auto=useRef<HTMLButtonElement>(null),returning=useRef(false);
 useLayoutEffect(()=>{
  if(!desk&&returning.current){returning.current=false;auto.current?.focus();}
 },[desk]);
 const select=useRef<HTMLSelectElement>(null);
 const refocus=useRef(false);
 useLayoutEffect(()=>{
  if(!refocus.current)return;
  refocus.current=false;
  select.current?.focus();
 },[round,shift]);
 const id=work.job.id,request=guestRequest(id,round,shift);
 if(!request||!isCounterJob(id))return null;
 const saved=book?.[id];
 const orders=counterRequests(id,'regular').length;
 if(desk)return <CounterDesk id={id} work={work} saved={saved} last={last} drafts={drafts} onStore={onStore}
  onBack={items=>{setDrafts(items);returning.current=true;setDesk(false);}}/>;
 const bakery=request.kind==='rolls',served=result?.decision==='served';
 const done=served&&round===CAFE_GUESTS-1;
 const serve=()=>{
  const checked=checkGuestOrder(work,turn);
  if(checked===turn)return;
  setTurn(checked);
  const success=checked.result?.decision==='served';
  if(success)setLast({
   amount,request:request.kind==='rolls'?{kind:'rolls',budget:request.budget,fee:0}:
    {kind:'seats',taken:request.occupied,reserved:0},
   total:typeof checked.result?.actual==='number'?checked.result.actual:null,
  });
  else select.current?.focus();
  playGameFeedback(success?'success':'eval-pulse');
 };
 const move=()=>{
  if(done)setPreviousScore(firstTries);
  refocus.current=true;
  setTurn(nextGuest);
 };
 return <article className={styles.visit} data-shift={shift} data-testid="cafe-return-visit">
  <header>
   <span>{tr('오늘의 손님','Today’s guests','今日のお客さん','今日顾客')} <b>{round+1} / {CAFE_GUESTS}</b></span>
   <span className={styles.record} data-testid="cafe-return-score" data-perfect={firstTries===CAFE_GUESTS}>
    {tr('첫 시도 성공','First try','一発成功','一次成功')} <b>{firstTries} / {CAFE_GUESTS}</b>
    {previousScore!==null&&<small data-testid="cafe-return-previous"> · {tr('직전','Last','前回','上轮')} {previousScore} / {CAFE_GUESTS}</small>}
   </span>
   <strong>{request.kind==='rolls'?<><Wallet size={17}/>{won(request.budget)}</>:<><Users size={17}/>{request.occupied} / 3 {tr('착석','seated','着席','已入座')}</>}</strong>
  </header>
  <p className={styles.line}>{guestLine(request,round,tr)}</p>
  <div className={styles.order}>
   <VisitCounter request={request} amount={amount} result={result}/>
   <div className={styles.controls}>
    <small>{bakery?tr('한 상자 6개 ₩10,000 · 낱개 ₩1,800','Box of 6 ₩10,000 · Single ₩1,800','6個の箱 ₩10,000 · 単品 ₩1,800','每盒 6 个 ₩10,000 · 每个 ₩1,800')
     :tr('3인용 테이블 · 연체일 0일','Three seats · No overdue books','3人用テーブル · 延滞なし','三人桌 · 无逾期')}</small>
    <div>
     <label>{bakery?tr('빵 개수','Rolls','パンの個数','面包数量'):tr('추가 인원','New guests','追加人数','新增人数')}
      <select ref={select} data-testid="cafe-return-amount" value={amount} disabled={served} onChange={event=>setTurn(chooseGuestAmount(turn,Number(event.target.value)))}>
       <option disabled value={0}>—</option>
       {Array.from({length:request.max},(_,i)=><option key={i} value={i+1}>{i+1}</option>)}
      </select>
     </label>
     {served?<button type="button" className="primary-button" data-testid="cafe-return-next"
      onClick={event=>{if(event.detail<=1)move();}}
      onKeyDown={event=>{if(event.repeat&&(event.key==='Enter'||event.key===' '))event.preventDefault();}}>
      {done?tr('새 주문 받기','New orders','新しい注文へ','接新订单'):tr('다음 손님','Next guest','次のお客さん','下一位顾客')} <ArrowRight size={16} aria-hidden="true"/>
     </button>:<button type="button" className="primary-button" data-testid="cafe-return-run" disabled={amount===0||!!result} onClick={serve}>
      {bakery?tr('계산하기','Check total','会計する','结算'):tr('예약하기','Book seats','予約する','预订')}
     </button>}
    </div>
   </div>
  </div>
  <div className={styles.receipt} role="status" aria-atomic="true" data-testid="cafe-return-result" data-decision={result?.decision} data-outcome={result?.actual===undefined||result.actual===null?undefined:String(result.actual)}>
   {served&&<Check size={17} aria-hidden="true"/>}
   <span>{result?receipt(request,result,amount,tr):bakery?
    tr('수량을 고르면 내 코드로 계산할 수 있어요.','Choose a quantity to run your pricing rule.','個数を選んで自分のコードで計算しよう。','选择数量，用你写的规则结算。')
    :tr('인원을 고르면 도서관에서 고친 한도 규칙을 써요.','Choose a group to try the limit you fixed at the library.','人数を選んで図書館で直した上限ルールを使おう。','选择人数，试用你在图书馆修好的上限规则。')}
    {done&&<b data-testid="cafe-return-done">
     <span data-testid="cafe-return-impact">{bakery
      ?tr(`빵 ${servedUnits}개 · 낱개로 살 때보다 ${won(savedWon)} 절약`,
       `${servedUnits} rolls · ${won(savedWon)} saved over buying singles`,
       `パン計${servedUnits}個 · 単品で買うより${won(savedWon)}お得`,
       `共 ${servedUnits} 个面包 · 比单买省了 ${won(savedWon)}`)
      :tr(`독자 ${servedUnits}명과 세 번의 만석!`,`${servedUnits} readers joined. Three full tables!`,
       `読者${servedUnits}人が参加、3回とも満席！`,`新来了 ${servedUnits} 位读者，三场都满座！`)}</span>
     {' '}{firstTries===CAFE_GUESTS
      ?tr('세 팀 모두 한 번에 성공!','Three perfect orders!','3組とも一発成功！','三组都一次成功！')
      :previousScore!==null&&firstTries>previousScore
       ?tr('직전보다 더 많이 맞혔어요!','You beat your last round!','前回の記録を更新！','超过上一轮了！')
       :tr('세 팀 모두 완료!','All three groups served!','3組とも完了！','三组都完成了！')}
     {' '}{bakery
      ?tr('새 예산에 도전해 볼까요?','Try new budgets?','新しい予算で挑戦する？','试试新的预算？')
      :tr('다른 자리로 다시 해 볼까요?','Try another seating plan?','別の席順で挑戦する？','换个座次再试试？')}
    </b>}
   </span>
  </div>
  {!(last||saved)&&<div className={styles.auto}><small>
   {tr('한 팀을 응대하면 직접 쓴 조건으로 여러 팀을 받을 수 있어요.','Serve one group to try writing a rule for the whole queue.','1組を接客すると、自分で書いた条件でまとめて接客できます。','接待一组后，就能自己写条件，一次处理多组订单。')}
  </small></div>}
  {(last||saved)&&<div className={styles.auto}>
   <button type="button" ref={auto} data-testid="counter-open" onClick={()=>setDesk(true)}>
    {saved?tr('내 자동 응대 규칙','My saved rules','保存した条件','我的自动接单条件'):
     tr(`한 줄로 ${orders}팀 응대하기`,`Serve ${orders} groups with one rule`,`1行で${orders}組を接客`,`用一行代码接待 ${orders} 组顾客`)}
    <ArrowRight size={15} aria-hidden="true"/>
   </button>
  </div>}
  <footer><span>{work.job.client[lang]}</span>
   <code>{Object.keys(work.files).filter(file=>!file.startsWith('.')).join(' · ')}</code>
  </footer>
 </article>;
}

export function CafeReturn({state,onBack,initialJob,onStore}:{state:GameState;onBack:()=>void;initialJob?:string;onStore:CounterProps['onStore']}){
 const lang=useLanguage(),tr:Tr=(ko,en,ja,zh)=>localizedCopy(ko,en,ja,zh)[lang];
 const works=useMemo(()=>cafeReturns(state),[state]);
 const [selected,setSelected]=useState(()=>works.find(item=>item.job.id===initialJob)?.job.id??works[0]?.job.id??'');
 const work=works.find(item=>item.job.id===selected)??works[0];
 return <section className={'cafe-return '+styles.scene} data-testid="cafe-return">
  <div className={styles.heading}>
   <h2><Coffee size={21} aria-hidden="true"/> {tr('모노 카페','Mono Cafe','モノカフェ','莫诺咖啡馆')}</h2>
   <button type="button" className="outline-button" data-testid="cafe-return-skip" onClick={onBack}>
    {tr('동네 지도로','Back to map','地図に戻る','返回地图')}<ArrowRight size={15} aria-hidden="true"/>
   </button>
  </div>
  <div className={styles.tabs} role="group" aria-label={tr('카페에서 해 볼 일','Things to try at the café','カフェで試すこと','在咖啡馆体验')}>
   {works.map(({job})=><button key={job.id} type="button" className="outline-button" data-testid={'cafe-return-'+job.id} aria-pressed={work?.job.id===job.id} onClick={()=>setSelected(job.id)}>
    {job.id==='bakery-price'?tr('빵 포장','Bread orders','パンの持ち帰り','面包打包'):tr('독서 모임','Book club','読書会','读书会')}
   </button>)}
  </div>
  {work?<CafeGuestVisit key={work.job.id+sourceHash(work.files)} work={work} tr={tr} book={state.gameplay.career.counterRules} onStore={onStore}/>:<p>
   {tr('먼저 빵집이나 도서관에 수정한 파일을 전달하세요.','Deliver a repair to the bakery or library first.','まずパン屋か図書館に修正を提出してください。','请先向面包店或图书馆交付修好的文件。')}
  </p>}
  <small>{tr('몇 번이든 다시 해 보세요. 진행도와 보상은 그대로예요.','Try as often as you like. Progress and rewards stay the same.','何度でも試せます。進行と報酬は変わりません。','可以反复尝试。进度和奖励不变。')}</small>
 </section>;
}
