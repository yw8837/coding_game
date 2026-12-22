'use client';

import {ArrowLeftRight,Check,Moon,Sun} from 'lucide-react';
import {localizedCopy} from '@/lib/game/zh';
import type {Language} from '@/lib/game/i18n';
import {nightShift,type RushRun,type Stop} from '@/lib/game/cafe-rush';
import {WEEKEND_LIMIT} from '@/lib/game/cafe-weekend';
import {shiftNames,stopNames} from '@/lib/game/cafe-rush-copy';
import styles from './WeekendShows.module.css';

const phrases=(lang:Language)=>(ko:string,en:string,ja:string,zh:string)=>localizedCopy(ko,en,ja,zh)[lang];

type Props={
 run:RushRun;
 lang:Language;
 tab:number;
 onSelect:(i:number,stop?:Stop)=>void;
 stop:Stop;
};

export function WeekendBoard({run,lang,tab,onSelect,stop}:Props){
 const tr=phrases(lang);
 const day=tab-tab%2;
 const other=tab===day?tab+1:day;
 const active=run.shifts[tab];
 const match=run.shifts[other];
 const name=stopNames[stop][lang];
 const min=tr('분','min','分','分钟');
 const alternate=shiftNames[match.id][lang];
 return <section className={styles.show} data-testid="weekend-board">
  <nav className={styles.pairs} aria-label={tr('공연별 배달','Deliveries by show','公演ごとの配達','各场次配送')}>
   {run.shifts.map((shift,i)=>{
    const solo=nightShift(shift.id);
    const Icon=solo?Moon:Sun,all=shift.onTime===shift.served.length;
    return <button key={shift.id} type="button" className={styles.time}
     data-night={solo} aria-pressed={tab===i} data-testid={'weekend-'+shift.id}
     onClick={()=>onSelect(i)}>
     <span><Icon size={14} aria-hidden="true"/>{shiftNames[shift.id][lang]}</span>
     <span data-met={all}>{all&&<Check size={13} aria-hidden="true"/>}{shift.onTime}/{shift.served.length} · {shift.wait} {min}</span>
    </button>;
   })}
  </nav>
  <div className={styles.comparison} data-testid="weekend-pair" data-stop={stop}>
   <b>{name}</b>
   {[day,day+1].map(i=>{
    const shift=run.shifts[i],index=shift.served.findIndex(t=>t.stop===stop);
    const ticket=shift.served[index];
    return <span key={shift.id} data-active={active.id===shift.id} data-on-time={ticket.onTime} data-testid={'weekend-trace-'+shift.id}>
     {nightShift(shift.id)?tr('밤','Night','夜','夜间'):tr('낮','Day','昼','白天')} #{index+1}
     {' · '}{ticket.arrival} / {ticket.due} {min}
    </span>;
   })}
   <button type="button" className={styles.compare} onClick={()=>onSelect(other,stop)}
    data-testid="weekend-compare"><ArrowLeftRight size={14} aria-hidden="true"/>{alternate}</button>
  </div>
 </section>;
}

/** A fully on-time run can still miss the wait limit. Do not show a clear in that case. */
export function WeekendOvertime({run,lang}:{run:RushRun;lang:Language}){
 const tr=phrases(lang);
 const minutes=run.wait-WEEKEND_LIMIT;
 const same=run.shifts.every((s,i)=>i%2===0||s.served.every((t,j)=>t.stop===run.shifts[i-1].served[j].stop));
 return <div className={styles.over} data-testid="weekend-over" role="status" data-extra={minutes}>
  <strong>{tr(`14건 모두 제때 도착! 합계에서 ${minutes}분 더 줄여 보세요.`,
   `All 14 arrived on time. Cut ${minutes} more ${minutes===1?'minute':'minutes'} from the total.`,
   `14件全部間に合った！ 合計をあと${minutes}分縮めよう。`,
   `14 单全部准时送达！总等待时间还需减少 ${minutes} 分钟。`)}</strong>{' '}
  {same?tr('낮과 밤의 순서가 같아요. solo가 달라지면 어떤 주문을 먼저 보낼까요?',
   'Same queue on both shifts. Which order should move up when solo changes?',
   '昼も夜も同じ順番だよ。solo が変わると、先に届けたいのはどの注文かな？',
   '白天和夜间的顺序相同。solo 变化时，应该优先送哪一单？')
   :tr('같은 손님의 낮과 밤 도착 시각을 비교해 보세요.',
    'Compare the arrival times for the same customer at both shows.',
    '同じお客さんに昼と夜で何分後に届くか比べよう。',
    '比较同一个顾客在日场和夜场收到饮品的时间。')}
 </div>;
}
