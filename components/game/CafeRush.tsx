'use client';

import {useMemo,useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,BookOpen,Bus,Check,Coffee,Croissant,Flower2,Hospital,Landmark,Lock,Music,Play,Star} from 'lucide-react';
import {localizedCopy} from '@/lib/game/zh';
import {useLanguage,type Language} from '@/lib/game/i18n';
import {calculateTotal} from '@/lib/game/engine';
import {effectiveLoadout,loadoutItem} from '@/lib/game/progression';
import {RUSH_IDS,RUSH_RULE_LIMIT,SHIFTS,runRush,rushBest,rushFocus,rushOpen,rushRecord,shiftIds,type RushBook,type RushId,type RushProblem,type RushRun,type ShiftResult,type Stop} from '@/lib/game/cafe-rush';
import {rushProblems,shiftBriefs,shiftHints,shiftNames,stopNames} from '@/lib/game/cafe-rush-copy';
import type {GameProps} from './types';
import {playGameFeedback} from './useGameFeedback';
import {RushRecord,RushTrace} from './RushFeedback';
import styles from './CafeRush.module.css';

const stopIcon={bookshop:BookOpen,bus:Bus,flowers:Flower2,clinic:Hospital,museum:Landmark,bakery:Croissant};
const phrases=(lang:Language)=>(ko:string,en:string,ja:string,zh:string)=>localizedCopy(ko,en,ja,zh)[lang];

function stampBook(book?:RushBook){
 return RUSH_IDS.map(id=>({id,best:rushOpen(book,id)?rushBest(book,id):null}));
}

/** Optional shifts never block the map or count as regular deliveries. */
export function RushInvite({book,onOpen}:{book?:RushBook;onOpen:()=>void}){
 const tr=phrases(useLanguage());
 const stamps=useMemo(()=>stampBook(book),[book]);
 const done=stamps.filter(x=>x.best).length;
 return <button type="button" className={styles.invite} data-testid="rush-open" onClick={onOpen}>
  <Coffee size={21} aria-hidden="true"/>
  <span><b>{tr('모노 카페 · 피크타임','Mono Café · Rush hour','モノカフェ・ピークタイム','莫诺咖啡馆 · 高峰时段')}</b>
   <small>{tr('선택 도전 · 코드 한 줄로 주문 순서 바꾸기','Optional · Set the queue with one line of code','寄り道・コード1行で注文の順番を変えよう','可选挑战 · 用一行代码调整订单顺序')}</small></span>
  <span className={styles.seals} aria-hidden="true">{stamps.map(({id,best})=><i key={id} data-earned={!!best}>{best?.perfect?<Star size={12}/>:best?<Check size={12}/>:null}</i>)}</span>
  <b data-testid="rush-count">{done} / 4</b><ArrowRight size={16} aria-hidden="true"/>
 </button>;
}

function scoreLabel(score:number,result:ShiftResult){
 const rounded=Number(score.toPrecision(4));
 const collision=result.served.some(other=>other.score!==score&&Number(other.score.toPrecision(4))===rounded);
 return collision||score===rounded?String(score):'≈'+String(rounded);
}

function TicketRail({result,lang,focus,onPick}:{result:ShiftResult;lang:Language;focus:Stop;onPick:(stop:Stop)=>void}){
 const tr=phrases(lang);
 return <div className={styles.rail} data-testid="rush-rail">
  <h3>{tr('접수 순서','Incoming tickets','受付順','接单顺序')} <small>{tr('주문 선택 · 분','Pick a ticket · min','注文を選択・分','选择一单 · 分钟')}</small></h3>
  <div className={styles.labels}>
   <span>{tr('손님','Stop','お届け先','顾客')}</span>
   <span>cups<small>{tr('잔 수','to brew','杯数','杯数')}</small></span>
   <span>due<small>{tr('약속','limit','約束','期限')}</small></span>
   <span>walk<small>{tr('배달','on foot','配達','配送')}</small></span>
   <span>{tr('점수','Score','点数','分数')}</span>
  </div>
  {SHIFTS[result.id].tickets.map(ticket=>{
   const Icon=stopIcon[ticket.stop];
   const score=result.served.find(item=>item.stop===ticket.stop)!.score;
   return <button type="button" className={styles.ticket} key={ticket.stop}
    data-testid={'rush-ticket-'+ticket.stop} aria-pressed={focus===ticket.stop}
    aria-label={tr(`${stopNames[ticket.stop][lang]} 주문 따라가기 · ${ticket.cups}잔 · 약속 ${ticket.due}분 · 배달 ${ticket.walk}분 · 점수 ${score}`,
     `Track ${stopNames[ticket.stop][lang]} · cups ${ticket.cups} · due ${ticket.due} · walk ${ticket.walk} · score ${score}`,
     `${stopNames[ticket.stop][lang]}の注文を追う・${ticket.cups}杯・期限${ticket.due}分・配達${ticket.walk}分・${score}点`,
     `跟踪${stopNames[ticket.stop][lang]}的订单 · ${ticket.cups}杯 · 期限${ticket.due}分钟 · 配送${ticket.walk}分钟 · ${score}分`)}
    onClick={()=>onPick(ticket.stop)}>
    <span><Icon size={16} aria-hidden="true"/>{stopNames[ticket.stop][lang]}</span>
    <b>{ticket.cups}</b><b>{ticket.due}</b><b>{ticket.walk}</b><strong title={String(score)}>{scoreLabel(score,result)}</strong>
   </button>;
  })}
 </div>;
}

function Pickup({result,lang,animate,focus}:{result:ShiftResult;lang:Language;animate:boolean;focus:Stop}){
 const tr=phrases(lang);
 const end=Math.max(...result.served.map(order=>Math.max(order.arrival,order.due)));
 const ratio=(value:number)=>value/end*100+'%';
 return <div className={styles.pickup} data-testid="rush-pickup" data-animate={animate}>
  <h3>{tr('만든 순서','Brew order','作った順','制作顺序')} <small>{tr('도착 / 약속','Arrival / due','到着 / 約束','送达 / 期限')}</small></h3>
  <div className={styles.legend}>
   <span>{tr('준비','Brew','準備','制作')}</span><span>{tr('배달','Walk','配達','配送')}</span><span>{tr('약속 시각','Deadline','約束の時刻','约定时间')}</span>
  </div>
  {result.served.map((item,i)=><div className={styles.served} data-on-time={item.onTime} key={item.stop}
    data-testid={'rush-brew-'+item.stop} data-focused={focus===item.stop} style={{animationDelay:i*110+'ms'}}>
   <div><i>{i+1}</i>{stopNames[item.stop][lang]}</div>
   <div className={styles.track} aria-hidden="true">
    <span style={{left:ratio(item.start),width:ratio(item.cups)}}/>
    {item.walk>0&&<span className={styles.walk} style={{left:ratio(item.ready),width:ratio(item.walk)}}/>}
    <b style={{left:ratio(item.due)}}/>
   </div>
   <strong>{item.onTime?'✓':'+'+(item.arrival-item.due)}&nbsp; {item.arrival} / {item.due}</strong>
  </div>)}
 </div>;
}

function ShiftNote({result,lang}:{result:ShiftResult;lang:Language}){
 const tr=phrases(lang),late=result.served.find(item=>!item.onTime);
 if(late){
  const name=stopNames[late.stop][lang],delay=late.arrival-late.due;
  return <p className={styles.note} data-testid="rush-late">
   <b>{tr(`${name} · ${delay}분 늦음`,`${name} · ${delay} min late`,`${name}・${delay}分遅れ`,`${name} · 晚了 ${delay} 分钟`)}</b>
   {tr(`준비 완료 ${late.ready}분 + 배달 ${late.walk}분. ${late.due-late.walk}분까지는 만들어야 해요.`,
    `Ready at ${late.ready} + ${late.walk} min to walk. Finish brewing by minute ${late.due-late.walk}.`,
    `準備完了は${late.ready}分目、配達に${late.walk}分。${late.due-late.walk}分目までに作ろう。`,
    `第 ${late.ready} 分钟做好，配送 ${late.walk} 分钟。要在第 ${late.due-late.walk} 分钟前做好。`)}
  </p>;
 }
 return <p className={styles.note} data-on-time="true" data-testid="rush-note"><b>{tr('전부 제시간에 도착!','Everyone made it!','全員間に合った！','全部准时送达！')}</b>
  {result.wait===result.target?tr('이 시간대의 가장 짧은 대기 기록이에요.','That’s the shortest possible wait for this shift.','この時間帯の最短記録だね。','这是本班次最短的总等待时间。')
   :tr('순서를 바꾸면 다 같이 기다린 시간을 더 줄일 수 있어요.','Try another order to cut total waiting time.','順番を変えると合計待ち時間をもっと短くできるよ。','再换一个顺序，试着缩短总等待时间。')}</p>;
}

function receiptTotal(source:string|undefined,result:ShiftResult){
 if(!source)return null;
 try{
  const values=result.served.map(ticket=>calculateTotal(source,4500,ticket.cups));
  if(values.some((value,i)=>value!==4500*result.served[i].cups))return null;
  return values.reduce((sum,value)=>sum+value,0);
 }catch{return null;}
}

const initialShift=(book?:RushBook)=>stampBook(book).find(item=>!item.best)?.id??'day';
export function CafeRush({state,onAction,onBack,muted}:Pick<GameProps,'state'|'onAction'>&{onBack:()=>void;muted?:boolean}){
 const lang=useLanguage(),tr=phrases(lang),book=state.gameplay.career.rush;
 const [id,setId]=useState<RushId>(()=>initialShift(book));
 const [drafts,setDrafts]=useState<Partial<Record<RushId,string>>>({});
 const [turn,setTurn]=useState<{number:number;prior:RushRun;record:ReturnType<typeof rushRecord>}|null>(null);
 const [tab,setTab]=useState(0),[picked,setPicked]=useState<Stop>();
 const [error,setError]=useState<RushProblem|null>(null);
 const input=useRef<HTMLInputElement>(null);
 const scorebook=useMemo(()=>stampBook(book),[book]);
 const canPlayDay=scorebook.slice(0,3).every(item=>item.best);
 const best=scorebook.find(item=>item.id===id)?.best;
 const finished=!!scorebook[3].best;
 const hasStamp=scorebook.some(item=>item.best);
 const music=loadoutItem('bgm',finished?'last-stop':'window-seat')!;
 const equipped=effectiveLoadout(state).bgm===music.id;
 const tested=book?.[id]?.last??'0',draft=drafts[id]??tested;
 const dirty=draft!==tested;
 const run=useMemo(()=>runRush(id,tested).run??runRush(id,'0').run!,[id,tested]);
 const shift=run.shifts[tab]??run.shifts[0];
 const focus=rushFocus(shift,turn?.prior.shifts[tab],picked);
 const showRecord=!dirty&&!error&&turn?.record;
 const next=scorebook.find(entry=>!entry.best)?.id;
 const source=state.repo?.deployed.files['app.js'];
 const total=useMemo(()=>receiptTotal(source,shift),[source,shift]);
 const select=(target:RushId)=>{
  setId(target);setError(null);setTurn(null);setTab(0);setPicked(undefined);
  input.current?.focus();requestAnimationFrame(()=>input.current?.select());
 };
 const change=(source:string)=>{setDrafts(old=>({...old,[id]:source}));setError(null);};
 const serve=()=>{
  const result=runRush(id,draft);
  if(!result.run){setError(result.problem);playGameFeedback('retry');input.current?.focus();return;}
  setError(null);setTab(Math.max(0,result.run.shifts.findIndex(s=>s.onTime!==s.served.length)));
  const record=rushRecord(result.run,best);
  setTurn(previous=>({number:(previous?.number??0)+1,prior:run,record}));
  setPicked(undefined);
  onAction({type:'career-rush',id,source:draft});
  playGameFeedback(record?'reward':result.run.passed?'success':'eval-pulse');
 };
 const waiting=tr('대기 합','Total wait','待ち時間の合計','总等待');
 return <section className={styles.game} data-testid="cafe-rush" data-shift={id} data-no-translate>
  <header className={styles.title}>
   <button type="button" className={styles.back} onClick={onBack} data-testid="rush-back"><ArrowLeft size={16}/>{tr('지도','Map','地図','地图')}</button>
   <h2>{tr('카페 피크타임','Café rush hour','カフェのピークタイム','咖啡馆高峰时段')}</h2>
   {hasStamp?<button className={styles.record} type="button" disabled={equipped} data-testid="rush-music" data-track={music.id} aria-pressed={equipped}
    onClick={()=>onAction({type:'equip-loadout',slot:'bgm',id:music.id})}>
    <Music size={14} aria-hidden="true"/>{music.name[lang]} · {equipped?(muted?tr('장착됨 · 음소거 중','Equipped · muted','装備中・消音','已装备 · 静音'):tr('장착 중','Equipped','装備中','已装备')):tr('배경음악으로','Use as BGM','BGMに設定','设为背景音乐')}
   </button>:<span><Music size={14}/>{tr('첫 성공 보상 · 창가 자리','First clear · Window Seat','初クリア報酬・窓際の席','首次通关奖励 · 靠窗的座位')}</span>}
  </header>
  <nav className={styles.shifts} aria-label={tr('영업 시간대','Shifts','時間帯','班次')}>
   {scorebook.map(item=><button key={item.id} type="button" data-testid={'rush-shift-'+item.id} aria-pressed={id===item.id} disabled={item.id==='day'&&!canPlayDay} onClick={()=>select(item.id)}>
    {item.id==='day'&&!canPlayDay?<Lock size={13}/>:item.best?.perfect?<Star size={14}/>:item.best?<Check size={14}/>:null}{shiftNames[item.id][lang]}
   </button>)}
  </nav>
  <p className={styles.brief}>{shiftBriefs[id][lang]} {!canPlayDay&&<small>{tr('세 시간대를 모두 성공하면 하루 영업이 열려요.','Clear three shifts to unlock All day.','3つの時間帯をクリアすると一日通しが解放。','完成三个班次后解锁全天营业。')}</small>}</p>
  <section className={styles.station}>
   <label htmlFor="rush-rule">{tr('작은 점수부터 만들어요. 동점은 접수 순서예요.','Lowest score goes first. Ties keep the original order.','点数の小さい順に作ります。同点なら受付順です。','分数越小越先做。同分按接单顺序。')}</label>
   <form onSubmit={e=>{e.preventDefault();serve();}}>
    <div className={styles.expression}><code>return</code>
     <input id="rush-rule" ref={input} data-testid="rush-rule" value={draft} maxLength={RUSH_RULE_LIMIT} autoComplete="off" spellCheck={false} autoCapitalize="off"
      onFocus={event=>{if(event.target.value==='0')event.target.select();}}
      onKeyDown={event=>{
       if(event.nativeEvent.isComposing)return;
       if((event.ctrlKey||event.metaKey)&&(event.key.toLowerCase()==='s'||event.key==='Enter')){event.preventDefault();serve();}
      }}
      onChange={e=>change(e.target.value)} aria-describedby="rush-explanation" aria-invalid={!!error}/>
     <code>;</code>
    </div>
    <button type="submit" data-testid="rush-run"><Play size={14} fill="currentColor"/>{tr('영업 시작','Run shift','営業開始','开始营业')}</button>
   </form>
   <div className={styles.tools}>
    <span id="rush-explanation" role="status" data-testid="rush-state">{error?rushProblems[error][lang]:dirty?tr('초안 · 아래는 실행 전 결과예요.','Draft · Previous result below.','下書き・下は実行前の結果です。','草稿 · 下方为上次运行结果。')
     :book?.[id]?tr('실행한 식 저장됨','Last run saved','実行した式を保存済み','已保存运行的表达式'):tr('0을 cups, due, walk로 계산한 식으로 바꿔 보세요.','Replace 0 with an expression using cups, due or walk.','0 を cups、due、walk を使った式に変えてみよう。','把 0 换成使用 cups、due 或 walk 的表达式。')}</span>
    {book?.[id]?.best&&book[id]?.best!==draft&&<button type="button" onClick={()=>change(book[id]!.best!)} data-testid="rush-recall">{tr('최고 기록 불러오기','Recall best','自己ベストを呼び出す','载入最佳记录')}</button>}
    <button type="button" onClick={()=>change('0')} disabled={draft==='0'}>{tr('접수순','Reset order','受付順に戻す','恢复原顺序')}</button>
   </div>
   <details key={id} className={styles.hints}>
    <summary>{tr('점수 계산 예시와 지우의 힌트','Scoring example and Jiwoo’s hint','点数の計算例とジウのヒント','计分示例和智友的提示')}</summary>
    <p>{tr('배달에 2분이 걸리면 walk + 1은 3점이에요. 3점은 5점보다 먼저 만들어요.','For a two-minute walk, walk + 1 scores 3. A 3 goes before a 5.','配達に2分かかるなら walk + 1 は3点。5点の注文より先に作ります。','配送要 2 分钟，walk + 1 就是 3 分。3 分的单比 5 分的先做。')}</p>
    <p>{shiftHints[id][lang]}</p>
    {id==='day'&&<code>condition ? valueIfTrue : valueIfFalse</code>}
   </details>
  </section>
  <div className={styles.result} data-testid="rush-result" data-passed={run.passed} data-perfect={run.perfect} aria-live="polite">
   {dirty&&<small>{tr('이전 결과','Previous run','前回の結果','上次结果')}</small>}
   <b className={styles.tally} key={turn?.number} data-scored={!!turn&&!dirty}>{tr('제시간에 도착','On time','時間内','准时')} {run.onTime} / {run.count}</b>
   <span>{waiting} <strong>{run.wait}</strong> {tr('분','min','分','分钟')}</span>
   {best&&<span data-testid="rush-best">{tr('최고','Best','自己ベスト','最佳')} {best.wait} · <Star size={12} aria-label={tr('최단','Optimal','最短','最短')}/>{run.target}</span>}
   {showRecord&&<RushRecord key={'stamp-'+turn?.number} record={showRecord} perfect={run.perfect} lang={lang}/>}
   {run.passed&&!dirty&&(next&&next!==id?<button type="button" data-testid="rush-next" onClick={()=>select(next)}>{shiftNames[next][lang]}<ArrowRight size={14}/></button>:<button type="button" data-testid="rush-done" onClick={onBack}>{tr('동네로','Back to town','まちへ','回到街区')}<ArrowRight size={14}/></button>)}
  </div>
  {id==='day'&&<nav className={styles.summary} aria-label={tr('시간대별 결과','Results by shift','時間帯別の結果','各班次结果')}>
   {shiftIds('day').map((key,i)=><button key={key} type="button" aria-pressed={tab===i} onClick={()=>{setTab(i);setPicked(undefined);}}>{shiftNames[key][lang]} {run.shifts[i].onTime}/{run.shifts[i].served.length}</button>)}
  </nav>}
  <ShiftNote result={shift} lang={lang}/>
  {run.passed&&!dirty&&!finished&&id==='festival'&&canPlayDay&&<p className={styles.note}>{tr('다음 도전 · 식 하나로 13건을 모두 배달하면 새 음악이 열려요.','Next · Use one rule for all 13 orders to earn another track.','次の挑戦・1つの式で13件を配達すると新しいBGMが手に入ります。','下一关 · 用一个表达式送达全部 13 单，解锁新音乐。')}</p>}
  <RushTrace lang={lang} focus={focus} score={scoreLabel(focus.ticket.score,shift)} showReply={!!turn&&!dirty&&!error}/>
  <div className={styles.counter}>
   <TicketRail result={shift} lang={lang} focus={focus.ticket.stop} onPick={setPicked}/>
   <Pickup key={id+'-'+turn?.number+'-'+tab} result={shift} lang={lang} animate={!!turn} focus={focus.ticket.stop}/>
  </div>
  <footer className={styles.foot}>
   <span>{tr('대기 합은 각 손님에게 도착한 시각의 합이에요.','Total wait adds up the arrival times.','合計待ち時間は、各注文の到着時刻の合計です。','总等待时间是各订单送达时刻之和。')}</span>
   {total!==null&&<span data-testid="rush-receipt">app.js · {tr('내 계산대','My checkout','自分のレジ','我的收银台')} ₩{total.toLocaleString('en-US')}</span>}
  </footer>
 </section>;
}
