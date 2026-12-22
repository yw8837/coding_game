'use client';
import {useState} from 'react';
import {ArrowDown,ArrowUp,FlaskConical,Undo2} from 'lucide-react';
import {localizedCopy,type Language} from '@/lib/game/i18n';
import {nightShift,tryRushMove,type ShiftResult,type Stop} from '@/lib/game/cafe-rush';
import {stopNames} from '@/lib/game/cafe-rush-copy';
import {playGameFeedback} from './useGameFeedback';
import styles from './CafeRush.module.css';
import board from './RushPickup.module.css';

type Props={result:ShiftResult;lang:Language;animate:boolean;focus:Stop;onWrite:()=>void};

/** Keep the code result visible outside this board. A manual queue is never
 * communicated to the save, the stamp book, or the real courier. */
export function RushPickup({result,lang,animate,focus,onWrite}:Props){
 const tr=(ko:string,en:string,ja:string,zh:string)=>localizedCopy(ko,en,ja,zh)[lang];
 const [trial,setTrial]=useState<ShiftResult|null>(null);
 const queue=trial??result;
 const end=Math.max(...queue.served.map(order=>Math.max(order.arrival,order.due)));
 const ratio=(value:number)=>value/end*100+'%';
 const move=(stop:Stop,direction:-1|1)=>{
  if(!trial)return;
  const next=tryRushMove(trial,stop,direction);
  if(next===trial)return;
  setTrial(next);
  playGameFeedback('eval-pulse');
 };
 const allOnTime=queue.onTime===queue.served.length;
 const ahead=result.wait-queue.wait;
 const difference=ahead>0?tr(`${ahead}분 단축`,`${ahead} min faster`,`${ahead}分短縮`,`快了 ${ahead} 分钟`)
  :ahead<0?tr(`${-ahead}분 증가`,`${-ahead} min slower`,`${-ahead}分増加`,`慢了 ${-ahead} 分钟`):null;
 return <div className={styles.pickup+' '+board.pickup} data-testid="rush-pickup" data-animate={animate&&!trial} data-trial={!!trial}>
  <h3>
   {trial?tr('시험 순서','Trial order','仮の順番','试排顺序'):tr('만든 순서','Brew order','作った順','制作顺序')}
   <button type="button" className={board.toggle} data-testid="rush-try-order" aria-pressed={!!trial}
    onClick={()=>setTrial(trial?null:result)}>
    {trial?<Undo2 size={14} aria-hidden="true"/>:<FlaskConical size={14} aria-hidden="true"/>}
    {trial?tr('코드 결과로','Code result','コードの結果へ','返回代码结果'):tr('순서 실험','Try an order','順番を試す','试排订单')}
   </button>
   <small>{tr('도착 / 약속','Arrival / due','到着 / 約束','送达 / 期限')}</small>
  </h3>
  {trial&&<div className={board.trial} data-testid="rush-order-preview">
   <p role="status" aria-atomic="true" data-on-time={allOnTime}>
    <b>{tr('제시간','On time','時間内','准时')} {queue.onTime}/{queue.served.length}</b>
    <span>{tr('대기 합','Total wait','待ち時間の合計','总等待')} {result.wait} → {queue.wait} {tr('분','min','分','分钟')}</span>
    {difference&&<span>{difference}</span>}
   </p>
   <span>{allOnTime
    ?tr('모두 맞췄어요. 위에서 순서 규칙을 써서 실행해야 기록돼요.','Everyone made it. Write and run a rule above to record a result.','全員間に合った！ 上でルールを書いて実行すると記録されます。','全部准时！在上方写出规则并运行才能记入成绩。')
    :tr('화살표로 주문을 옮겨 보세요. 실험은 기록에 남지 않아요.','Move orders with the arrows. Experiments don’t count toward records.','矢印で注文を動かそう。実験は記録に残りません。','用箭头移动订单。试排不会计入成绩。')}</span>
   <button type="button" onClick={onWrite} data-testid="rush-order-write">{tr('규칙 쓰기','Write a rule','ルールを書く','编写规则')}</button>
  </div>}
  <div className={styles.legend}>
   <span>{tr('준비','Brew','準備','制作')}</span>
   {nightShift(queue.id)&&<span className={styles.hold}>{tr('배달원 대기','Wait for courier','配達員待ち','等配送员')}</span>}
   <span className={styles.walk}>{tr('배달','Walk','配達','配送')}</span><span>{tr('약속 시각','Deadline','約束の時刻','约定时间')}</span>
  </div>
  {queue.served.map((item,i)=>{
   const name=stopNames[item.stop][lang];
   const up=tr(`${name} 주문 먼저`,`Move ${name} earlier`,`${name}の注文を前へ`,`将${name}的订单前移`);
   const down=tr(`${name} 주문 나중에`,`Move ${name} later`,`${name}の注文を後ろへ`,`将${name}的订单后移`);
   return <div className={styles.served+' '+board.row} data-on-time={item.onTime} key={item.stop}
     data-testid={(trial?'rush-trial-':'rush-brew-')+item.stop} data-focused={focus===item.stop} style={{animationDelay:i*110+'ms'}}>
    <div><i>{i+1}</i>{name}</div>
    <div className={styles.track} aria-hidden="true">
     <span style={{left:ratio(item.start),width:ratio(item.cups)}}/>
     {item.departure>item.ready&&<span className={styles.hold} data-testid={'rush-hold-'+item.stop} style={{left:ratio(item.ready),width:ratio(item.departure-item.ready)}}/>}
     {item.walk>0&&<span className={styles.walk} style={{left:ratio(item.departure),width:ratio(item.walk)}}/>}
     <b style={{left:ratio(item.due)}}/>
    </div>
    <strong>{item.onTime?'✓':'+'+(item.arrival-item.due)}&nbsp; {item.arrival} / {item.due}</strong>
    {trial&&<div className={board.moves}>
     <button type="button" data-testid={'rush-earlier-'+item.stop} aria-disabled={i===0} title={up} aria-label={up} onClick={()=>move(item.stop,-1)}><ArrowUp size={16}/></button>
     <button type="button" data-testid={'rush-later-'+item.stop} aria-disabled={i===queue.served.length-1} title={down} aria-label={down} onClick={()=>move(item.stop,1)}><ArrowDown size={16}/></button>
    </div>}
   </div>;
  })}
 </div>;
}
