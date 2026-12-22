'use client';

import {useMemo,useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,BookOpen,Bus,Check,Coffee,Croissant,Flower2,Hospital,Landmark,Lock,Music,Play,Star} from 'lucide-react';
import {localizedCopy} from '@/lib/game/zh';
import {useLanguage,type Language} from '@/lib/game/i18n';
import {calculateTotal} from '@/lib/game/engine';
import {effectiveLoadout,loadoutItem} from '@/lib/game/progression';
import {DAY_RUSH_IDS,NIGHT_RUSH_IDS,RUSH_RULE_LIMIT,shiftPlan,nightShift,runRush,rushBest,rushFocus,rushOpen,rushOpportunity,rushRecord,shiftIds,type RushBook,type RushId,type RushProblem,type RushRun,type ShiftResult,type Stop} from '@/lib/game/cafe-rush';
import {rushProblems,shiftBriefs,shiftHints,shiftNames,stopNames} from '@/lib/game/cafe-rush-copy';
import type {GameProps} from './types';
import {playGameFeedback} from './useGameFeedback';
import {RushRecord,RushTrace} from './RushFeedback';
import {LastLight} from './LastLight';
import {BusStop} from './BusStop';
import {RushPickup} from './RushPickup';
import {WeekendBoard,WeekendOvertime} from './WeekendShows';
import {WEEKEND_LIMIT} from '@/lib/game/cafe-weekend';
import styles from './CafeRush.module.css';

const stopIcon={bookshop:BookOpen,bus:Bus,flowers:Flower2,clinic:Hospital,museum:Landmark,bakery:Croissant};
const phrases=(lang:Language)=>(ko:string,en:string,ja:string,zh:string)=>localizedCopy(ko,en,ja,zh)[lang];

function stampBook(book?:RushBook,night=false){
 const keys=night?NIGHT_RUSH_IDS:DAY_RUSH_IDS;
 return keys.map(id=>({id,best:rushOpen(book,id)?rushBest(book,id):null}));
}

/** Optional shifts never block the map or count as regular deliveries. */
export function RushInvite({book,onOpen}:{book?:RushBook;onOpen:()=>void}){
 const tr=phrases(useLanguage());
 const stamps=useMemo(()=>stampBook(book),[book]);
 const nights=useMemo(()=>stamps[3].best?stampBook(book,true):[],[stamps,book]);
 const nightCount=nights.filter(x=>x.best).length;
 const active=nights.length?nights:stamps;
 const done=active.filter(x=>x.best).length;
 const shows=useMemo(()=>nightCount===4?rushBest(book,'weekend'):null,[nightCount,book]);
 const stars=[...stamps,...nights].filter(x=>x.best?.perfect).length+Number(!!shows?.perfect);
 const invite=nightCount===4&&!shows
  ?tr('새 부탁 · 낮과 밤 공연에 14건 배달','New · 14 orders for two shows a day','新着・昼と夜の公演に14件を配達','新委托 · 日场和夜场共 14 单')
  :shows?tr('최단 대기 기록','Shortest waits','最短記録','最短等待记录')+' · ★ '+stars+' / 9'
  :nights.length?tr('야간 배달 · 배달원 한 명','Night deliveries · One courier','夜の配達・配達員1人','夜间配送 · 一名配送员')
  :tr('선택 도전 · 코드 한 줄로 주문 순서 바꾸기','Optional · Set the queue with one line of code','寄り道・コード1行で注文の順番を変えよう','可选挑战 · 用一行代码调整订单顺序');
 return <button type="button" className={styles.invite} data-night={nights.length>0} data-testid="rush-open" onClick={onOpen}>
  <Coffee size={21} aria-hidden="true"/>
  <span><b>{tr('모노 카페 · 피크타임','Mono Café · Rush hour','モノカフェ・ピークタイム','莫诺咖啡馆 · 高峰时段')}</b>
   <small data-testid="rush-invite-goal">{invite}</small></span>
  <span className={styles.seals} aria-hidden="true">{active.map(({id,best})=><i key={id} data-earned={!!best}>{best?.perfect?<Star size={12}/>:best?<Check size={12}/>:null}</i>)}</span>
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
  {shiftPlan(result.id).tickets.map(ticket=>{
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

function ShiftNote({run,result,lang}:{run:RushRun;result:ShiftResult;lang:Language}){
 const tr=phrases(lang),late=result.served.find(item=>!item.onTime);
 if(late){
  const name=stopNames[late.stop][lang],delay=late.arrival-late.due;
  return <p className={styles.note} data-testid="rush-late">
   <b>{tr(`${name} · ${delay}분 늦음`,`${name} · ${delay} min late`,`${name}・${delay}分遅れ`,`${name} · 晚了 ${delay} 分钟`)}</b>
   {late.departure>late.ready?tr(
    `음료는 ${late.ready}분에 준비됐지만 배달원이 ${late.departure}분에 돌아왔어요. ${late.due-late.walk}분까지 출발해야 해요.`,
    `Ready at ${late.ready}, but the courier returned at ${late.departure}. Leave by minute ${late.due-late.walk}.`,
    `${late.ready}分目に完成したけど、配達員の戻りは${late.departure}分目。${late.due-late.walk}分目までに出発しよう。`,
    `第 ${late.ready} 分钟就做好了，配送员第 ${late.departure} 分钟才回来。最晚应在第 ${late.due-late.walk} 分钟出发。`
   ):tr(`준비 완료 ${late.ready}분 + 배달 ${late.walk}분. ${late.due-late.walk}분까지는 만들어야 해요.`,
    `Ready at ${late.ready} + ${late.walk} min to walk. Finish brewing by minute ${late.due-late.walk}.`,
    `準備完了は${late.ready}分目、配達に${late.walk}分。${late.due-late.walk}分目までに作ろう。`,
    `第 ${late.ready} 分钟做好，配送 ${late.walk} 分钟。要在第 ${late.due-late.walk} 分钟前做好。`)}
  </p>;
 }
 const {overall,local,missing}=rushOpportunity(run,result);
 const name=shiftNames[result.id][lang];
 if(missing){
  const other=shiftNames[missing][lang];
  return <p className={styles.note} data-testid="rush-pending" data-missing={missing}>
   <b>{tr(`${name} · 모두 제시간에 도착`,`${name} · On time`,`${name}・全件間に合った`,`${name} · 全部准时`)}</b>
   {tr(`‘${other}’에 늦은 주문이 있어요. 그 시간대의 배달 순서를 확인해요.`,
    `Late orders in ${other}. Check the queue for that shift.`,
    `「${other}」で遅れが出たよ。その時間帯の配達順を確認しよう。`,
    `“${other}”有订单超时。检查那个班次的配送顺序。`)}
  </p>;
 }
 const combined=run.shifts.length>1;
 return <p className={styles.note} data-on-time="true" data-testid="rush-note" data-overall={overall} data-local={local}>
  <b>{tr('전부 제시간에 도착!','Everyone made it!','全員間に合った！','全部准时送达！')}</b>
  {overall===0?tr('손님들의 대기를 최대로 줄였어요.','Shortest possible total wait.','合計待ち時間は最短だよ。','总等待时间已达最短。')
   :tr(`순서를 바꾸면 대기를 총 ${overall}분 더 줄일 수 있어요.`,
    `A different queue could save ${overall} min in total.`,
    `順番を変えれば合計であと${overall}分短縮できるよ。`,
    `调整顺序，总等待时间还能再减少 ${overall} 分钟。`)}
  {combined&&overall!==0&&<span className={styles.localTime}>{local===0?
   tr(`${name} · 최단 기록`,`${name} · Already optimal`,`${name}・最短記録`,`${name} · 已达最短`):
   tr(`${name}에서 ${local}분 단축 가능`,`${name} · ${local} min to save`,`${name}であと${local}分短縮可能`,`${name} · 可缩短 ${local} 分钟`)}</span>}
 </p>;
}

function receiptTotal(source:string|undefined,result:ShiftResult){
 if(!source)return null;
 try{
  const values=result.served.map(ticket=>calculateTotal(source,4500,ticket.cups));
  if(values.some((value,i)=>value!==4500*result.served[i].cups))return null;
  return values.reduce((sum,value)=>sum+value,0);
 }catch{return null;}
}

function initialShift(book?:RushBook):RushId{
 const day=stampBook(book),first=day.find(item=>!item.best);
 if(first)return first.id;
 const night=stampBook(book,true);
 const pending=night.find(item=>!item.best);
 if(pending)return pending.id;
 if(!rushBest(book,'weekend')?.perfect)return 'weekend';
 return [...day,...night].find(item=>!item.best?.perfect)?.id??'weekend';
}
export function CafeRush({state,onAction,onBack,muted}:Pick<GameProps,'state'|'onAction'>&{onBack:()=>void;muted?:boolean}){
 const lang=useLanguage(),tr=phrases(lang),book=state.gameplay.career.rush;
 const [id,setId]=useState<RushId>(()=>initialShift(book));
 const [drafts,setDrafts]=useState<Partial<Record<RushId,string>>>({});
 const [turn,setTurn]=useState<{number:number;prior:RushRun;record:ReturnType<typeof rushRecord>}|null>(null);
 const [tab,setTab]=useState(0),[picked,setPicked]=useState<Stop>();
 const [error,setError]=useState<RushProblem|null>(null);
 const input=useRef<HTMLInputElement>(null);
 const weekend=id==='weekend',isNight=nightShift(id),finale=isNight?'night':'day';
 const day=useMemo(()=>stampBook(book),[book]);
 const finished=!!day[3].best;
 const nights=useMemo(()=>finished?stampBook(book,true):[],[book,finished]);
 const scorebook=isNight?nights:day;
 const canFinish=scorebook.slice(0,3).every(item=>item.best);
 const weekendBest=useMemo(()=>nights[3]?.best?rushBest(book,'weekend'):null,[book,nights]);
 const best=weekend?weekendBest:scorebook.find(item=>item.id===id)?.best;
 const hasStamp=day.some(item=>item.best);
 const music=loadoutItem('bgm',finished?'last-stop':'window-seat')!;
 const loadout=effectiveLoadout(state),equipped=loadout.bgm===music.id;
 const dayRule=finished?book?.day?.best:undefined;
 const nightComplete=!!nights[3]?.best;
 const tested=book?.[id]?.last??'0',draft=drafts[id]??tested;
 const dirty=draft!==tested;
 const run=useMemo(()=>runRush(id,tested).run??runRush(id,'0').run!,[id,tested]);
 const shift=run.shifts[tab]??run.shifts[0];
 const focus=rushFocus(shift,turn?.prior.shifts[tab],picked);
 const bus=shift.id==='bus'||shift.id==='last-bus'?shift.served.find(order=>order.stop==='bus'):undefined;
 const showRecord=!dirty&&!error&&turn?.record;
 const next=weekend?undefined:scorebook.find(entry=>!entry.best)?.id;
 const source=state.repo?.deployed.files['app.js'];
 const total=useMemo(()=>receiptTotal(source,shift),[source,shift]);
 const select=(target:RushId)=>{
  setId(target);setError(null);setTurn(null);setTab(0);setPicked(undefined);
  input.current?.focus();requestAnimationFrame(()=>input.current?.select());
 };
 const switchShift=()=>{
  if(weekend){select('night');return;}
  const group=isNight?day:nights;
  select(group.find(item=>!item.best)?.id??group.find(item=>!item.best?.perfect)?.id??group[3].id);
 };
 const change=(source:string)=>{setDrafts(old=>({...old,[id]:source}));setError(null);};
 const serve=()=>{
  const result=runRush(id,draft);
  if(!result.run){setError(result.problem);playGameFeedback('retry');input.current?.focus();return;}
  const late=result.run.shifts.findIndex(s=>s.onTime!==s.served.length);
  const improve=weekend?result.run.shifts.findIndex(s=>s.wait>s.target):0;
  setError(null);setTab(late>=0?late:Math.max(0,improve));
  const record=rushRecord(result.run,best);
  setTurn(previous=>({number:(previous?.number??0)+1,prior:run,record}));
  setPicked(undefined);
  onAction({type:'career-rush',id,source:draft});
  playGameFeedback(record?'reward':result.run.passed?'success':'eval-pulse');
 };
 const waiting=tr('대기 합','Total wait','待ち時間の合計','总等待');
 return <section className={styles.game} data-testid="cafe-rush" data-shift={id} data-night={nightShift(shift.id)} data-no-translate>
  <header className={styles.title}>
   <button type="button" className={styles.back} onClick={onBack} data-testid="rush-back"><ArrowLeft size={16}/>{tr('지도','Map','地図','地图')}</button>
   <h2>{weekend?shiftNames.weekend[lang]:isNight?tr('카페 야간 배달','Night deliveries','カフェの夜間配達','咖啡馆夜间配送'):tr('카페 피크타임','Café rush hour','カフェのピークタイム','咖啡馆高峰时段')}</h2>
   {finished&&<button type="button" className={styles.switcher} data-testid="rush-switch" onClick={switchShift}>{isNight?tr('낮 영업','Day shifts','昼の営業','白天营业'):tr('야간 배달','Night deliveries','夜の配達','夜间配送')}<ArrowRight size={14} aria-hidden="true"/></button>}
   {hasStamp?<button className={styles.record} type="button" disabled={equipped} data-testid="rush-music" data-track={music.id} aria-pressed={equipped}
    onClick={()=>onAction({type:'equip-loadout',slot:'bgm',id:music.id})}>
    <Music size={14} aria-hidden="true"/>{music.name[lang]} · {equipped?(muted?tr('장착됨 · 음소거 중','Equipped · muted','装備中・消音','已装备 · 静音'):tr('장착 중','Equipped','装備中','已装备')):tr('배경음악으로','Use as BGM','BGMに設定','设为背景音乐')}
   </button>:<span><Music size={14}/>{tr('첫 성공 보상 · 창가 자리','First clear · Window Seat','初クリア報酬・窓際の席','首次通关奖励 · 靠窗的座位')}</span>}
  </header>
  {!weekend&&<nav className={styles.shifts} aria-label={tr('영업 시간대','Shifts','時間帯','班次')}>
   {scorebook.map(item=><button key={item.id} type="button" data-testid={'rush-shift-'+item.id} aria-pressed={id===item.id} disabled={item.id===finale&&!canFinish} onClick={()=>select(item.id)}>
    {item.id===finale&&!canFinish?<Lock size={13}/>:item.best?.perfect?<Star size={14}/>:item.best?<Check size={14}/>:null}{shiftNames[item.id][lang]}
   </button>)}
  </nav>}
  <p className={styles.brief}>{isNight&&<strong data-testid="rush-courier">{tr('한 잔에 1분. 배달원은 한 명이라 카페에 돌아와야 다음 주문을 가져가요.','One minute per cup. Your only courier must come back for the next order.','1杯に1分。配達員は1人。戻ってから次の注文を運びます。','每杯用时 1 分钟。只有一名配送员，返回咖啡馆后才能送下一单。')}{' '}</strong>}
   {shiftBriefs[id][lang]} {weekend&&<strong data-testid="weekend-solo">{tr(
    '낮에는 여러 명이 배달하고(solo = false), 밤에는 한 명이 왕복해요(solo = true).',
    'By day, couriers work in parallel (solo = false). At night, one courier has to return (solo = true).',
    '昼は同時に配達できて（solo = false）、夜は1人が往復するよ（solo = true）。',
    '白天多人同时配送（solo = false），夜间只有一人往返（solo = true）。')}</strong>}
   {!isNight&&!weekend&&!canFinish&&<small>{tr('세 시간대를 모두 성공하면 하루 영업이 열려요.','Clear three shifts to unlock All day.','3つの時間帯をクリアすると一日通しが解放。','完成三个班次后解锁全天营业。')}</small>}</p>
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
    <span id="rush-explanation" role="status" data-testid="rush-state">{weekend&&error==='name'
     ?tr('변수는 cups, due, walk, solo예요.','Use cups, due, walk or solo.','変数は cups、due、walk、solo です。','变量包括 cups、due、walk、solo。')
     :error?rushProblems[error][lang]:dirty?tr('초안 · 아래는 실행 전 결과예요.','Draft · Previous result below.','下書き・下は実行前の結果です。','草稿 · 下方为上次运行结果。')
     :book?.[id]?tr('실행한 식 저장됨','Last run saved','実行した式を保存済み','已保存运行的表达式')
     :weekend?tr('solo가 바뀌면 점수도 달라질까요?','How should the score change with solo?','solo が変わると点数はどうなるかな？','solo 变化时，得分该怎么变？')
     :tr('0을 cups, due, walk로 계산한 식으로 바꿔 보세요.','Replace 0 with an expression using cups, due or walk.','0 を cups、due、walk を使った式に変えてみよう。','把 0 换成使用 cups、due 或 walk 的表达式。')}</span>
    {(isNight||weekend)&&dayRule&&draft!==dayRule&&!dirty&&<button type="button" data-testid="rush-day-rule" onClick={()=>{change(dayRule);input.current?.focus();}}>
     {tr('내 낮 영업 식 불러오기','Try my day rule','昼の式を呼び出す','载入我的白天规则')}
    </button>}
    {book?.[id]?.best&&book[id]?.best!==draft&&<button type="button" onClick={()=>change(book[id]!.best!)} data-testid="rush-recall">{tr('최고 기록 불러오기','Recall best','自己ベストを呼び出す','载入最佳记录')}</button>}
    <button type="button" onClick={()=>change('0')} disabled={draft==='0'}>{tr('접수순','Reset order','受付順に戻す','恢复原顺序')}</button>
   </div>
   <details key={id} className={styles.hints}>
    <summary>{tr('점수 계산 예시와 지우의 힌트','Scoring example and Jiwoo’s hint','点数の計算例とジウのヒント','计分示例和智友的提示')}</summary>
    <p>{tr('배달에 2분이 걸리면 walk + 1은 3점이에요. 3점은 5점보다 먼저 만들어요.','For a two-minute walk, walk + 1 scores 3. A 3 goes before a 5.','配達に2分かかるなら walk + 1 は3点。5点の注文より先に作ります。','配送要 2 分钟，walk + 1 就是 3 分。3 分的单比 5 分的先做。')}</p>
    <p>{shiftHints[id][lang]}</p>
    {id==='day'&&<code>condition ? valueIfTrue : valueIfFalse</code>}
    {weekend&&<code>solo ? {tr('밤 점수식','night score','夜の点数式','夜间计分式')} : {tr('낮 점수식','day score','昼の点数式','白天计分式')}</code>}
   </details>
  </section>
  <div className={styles.outcome} data-bus={!!bus}>
   <div>
    <div className={styles.result} data-testid="rush-result" data-passed={run.passed} data-perfect={run.perfect} aria-live="polite">
     {dirty&&<small>{tr('이전 결과','Previous run','前回の結果','上次结果')}</small>}
     <b className={styles.tally} key={turn?.number} data-scored={!!turn&&!dirty}>{tr('제시간에 도착','On time','時間内','准时')} {run.onTime} / {run.count}</b>
     <span>{waiting} <strong>{run.wait}</strong>{weekend&&' / '+WEEKEND_LIMIT} {tr('분','min','分','分钟')}</span>
     {best&&<span data-testid="rush-best">{tr('최고','Best','自己ベスト','最佳')} {best.wait} · <Star size={12} aria-label={tr('최단','Optimal','最短','最短')}/>{run.target}</span>}
     {showRecord&&<RushRecord key={'stamp-'+turn?.number} record={showRecord} perfect={run.perfect} lang={lang}/>}
     {run.passed&&!dirty&&(next&&next!==id?<button type="button" data-testid="rush-next" onClick={()=>select(next)}>{shiftNames[next][lang]}<ArrowRight size={14}/></button>:<button type="button" data-testid="rush-done" onClick={onBack}>{tr('동네로','Back to town','まちへ','回到街区')}<ArrowRight size={14}/></button>)}
    </div>
    {id===finale&&<nav className={styles.summary} aria-label={tr('시간대별 결과','Results by shift','時間帯別の結果','各班次结果')}>
     {shiftIds(finale).map((key,i)=><button key={key} type="button" aria-pressed={tab===i} onClick={()=>{setTab(i);setPicked(undefined);}}>{shiftNames[key][lang]} {run.shifts[i].onTime}/{run.shifts[i].served.length}</button>)}
    </nav>}
    {weekend&&<WeekendBoard lang={lang} tab={tab} run={run} stop={focus.ticket.stop}
     onSelect={(i,stop)=>{setTab(i);setPicked(stop);}}/>}
    {weekend&&run.onTime===run.count&&!run.passed?<WeekendOvertime run={run} lang={lang}/>
     :<ShiftNote run={run} result={shift} lang={lang}/>}
    {run.passed&&!dirty&&!finished&&id==='festival'&&canFinish&&<p className={styles.note}>{tr('다음 도전 · 식 하나로 13건을 모두 배달하면 새 음악이 열려요.','Next · Use one rule for all 13 orders to earn another track.','次の挑戦・1つの式で13件を配達すると新しいBGMが手に入ります。','下一关 · 用一个表达式送达全部 13 单，解锁新音乐。')}</p>}
    {isNight&&!canFinish&&<p className={styles.note}>{tr('세 번의 야간 배달을 마치면 밤샘 영업에 도전할 수 있어요.','Finish the three night shifts to unlock All night.','夜の依頼を3つこなすと一晩通しに挑戦できます。','完成三个夜间班次后即可挑战通宵营业。')}</p>}
   </div>
   {bus&&<BusStop key={id+'-'+turn?.number} ticket={bus} night={isNight} lang={lang} animate={!!turn}/>}
  </div>
  {id==='day'&&run.passed&&finished&&!nightComplete&&!dirty&&<button type="button" className={styles.nightInvite} onClick={switchShift} data-testid="rush-night-invite">
   <span className={styles.preview}><LastLight/></span>
   <span><b>{tr('지우의 새 부탁 · 야간 배달','New from Jiwoo · Night deliveries','ジウからの新しい依頼・夜の配達','智友的新委托 · 夜间配送')}</b>
   {tr('오늘 밤은 배달원이 한 명뿐이야. 낮에 쓴 식으로 막차 손님을 도울 수 있을까?',
    'Just one courier tonight. Will your day rule still get coffee to the last bus?',
    '今夜の配達員は1人だけ。昼の式でも終バスに間に合うかな？',
    '今晚只有一名配送员。用白天的规则，咖啡能赶上末班车吗？')}</span>
   <ArrowRight size={18} aria-hidden="true"/>
  </button>}
  {isNight&&nightComplete&&<button type="button" className={styles.gift} data-testid="rush-wallpaper"
   aria-pressed={loadout.theme==='afterhours'} disabled={loadout.theme==='afterhours'}
   onClick={()=>onAction({type:'equip-loadout',slot:'theme',id:'afterhours'})}>
   <span className={styles.preview}><LastLight/></span>
   {loadout.theme==='afterhours'?tr('마지막 불빛 · 적용 중','Last Light · Equipped','最後の灯り・設定中','最后一盏灯 · 使用中')
    :tr('12건 배달 완료 · ‘마지막 불빛’ 배경 쓰기','12 delivered · Use the Last Light wallpaper','12件配達完了・壁紙「最後の灯り」を使う','已送达 12 单 · 使用“最后一盏灯”壁纸')}
  </button>}
  {nightComplete&&!weekend&&<button type="button" className={styles.bonus} data-testid="rush-weekend" onClick={()=>select('weekend')}>
   {weekendBest?.perfect?<Star size={15} aria-hidden="true"/>:weekendBest?<Check size={15} aria-hidden="true"/>:null}
   {weekendBest?shiftNames.weekend[lang]+' · '+weekendBest.wait+' '+tr('분','min','分','分钟')
    :tr('지우의 새 부탁 · 주말 공연 14건','Jiwoo’s weekend gigs · 14 orders','ジウの新しい依頼・週末ライブ14件','智友的新委托 · 周末演出 14 单')}
   <ArrowRight size={14} aria-hidden="true"/>
  </button>}
  <RushTrace lang={lang} night={nightShift(shift.id)} focus={focus} score={scoreLabel(focus.ticket.score,shift)} showReply={!!turn&&!dirty&&!error}/>
  <div className={styles.counter}>
   <TicketRail result={shift} lang={lang} focus={focus.ticket.stop} onPick={setPicked}/>
   <RushPickup onWrite={()=>input.current?.focus()} key={id+'-'+turn?.number+'-'+tab} result={shift} lang={lang} animate={!!turn} focus={focus.ticket.stop}/>
  </div>
  <footer className={styles.foot}>
   <span>{tr('대기 합은 각 손님에게 도착한 시각의 합이에요.','Total wait adds up the arrival times.','合計待ち時間は、各注文の到着時刻の合計です。','总等待时间是各订单送达时刻之和。')}</span>
   {total!==null&&<span data-testid="rush-receipt">app.js · {tr('내 계산대','My checkout','自分のレジ','我的收银台')} ₩{total.toLocaleString('en-US')}</span>}
  </footer>
 </section>;
}
