'use client';

import {Check,Clock,MessageCircle,Star} from 'lucide-react';
import type {Language} from '@/lib/game/i18n';
import type {rushFocus,rushRecord,Stop} from '@/lib/game/cafe-rush';
import {stopNames} from '@/lib/game/cafe-rush-copy';
import {localizedCopy as c} from '@/lib/game/zh';
import styles from './CafeRush.module.css';

// The same neighbor can appear on more than one shift. Only speak when a late
// order in this shift actually made its deadline on the next run.
const replies:Record<Stop,Record<Language,string>>={
 bus:c('커피 들고 첫차 탔어요!','Made the bus with coffee in hand!','コーヒー片手にバスに乗れたよ！','赶上车了，咖啡也拿到了！'),
 clinic:c('진료 시작 전에 한 모금 마셨어요.','Just in time for a sip before rounds.','診察前に一口飲めました。','正好赶在开诊前喝了一口。'),
 bakery:c('빵 나오는 시간에 딱 맞았어요!','Right as the bread came out!','パンの焼き上がりにぴったり！','面包刚出炉，咖啡就到了！'),
 bookshop:c('독서 모임에 커피가 도착했어요.','Coffee’s here for the book club.','読書会にコーヒーが間に合ったよ。','咖啡赶上了读书会。'),
 flowers:c('배달 나가기 전에 받아서 다행이에요!','Got it before my delivery round!','配達に出る前に受け取れたよ！','出门送花前就收到了！'),
 museum:c('전시 안내 전에 한숨 돌렸어요.','A coffee break before the tour!','案内の前に一息つけました。','赶在导览前喝上咖啡了。'),
};

const nightReplies:typeof replies={
 bus:c('커피 들고 막차 탔어요!','Caught the last bus with my coffee!','コーヒーを持って終バスに乗れたよ！','拿着咖啡赶上末班车了！'),
 clinic:c('교대 전에 다 같이 한 모금씩 했어요.','We all got a sip before the shift change.','交代前にみんなで一息つけたよ。','换班前大家都喝上了咖啡。'),
 bookshop:c('낭독회가 곧 시작돼요. 딱 맞춰 왔네요!','Just in time for tonight’s reading!','今夜の朗読会に間に合ったよ！','刚好赶上今晚的朗读会！'),
 bakery:c('내일 아침 빵을 반죽할 힘이 나네요.','Ready to knead tomorrow’s bread now.','これで明日のパン生地もこねられるよ。','有力气揉明早的面团了。'),
 flowers:c('꽃다발 찾으러 오기 전에 도착했어요!','Made it before the last bouquet pickup!','最後の花束のお渡しに間に合ったよ！','最后一束花取走前送到了！'),
 museum:c('야간 입장 줄이 길어요. 고마워요!','Big crowd tonight. We needed this!','今夜は大行列だよ。助かった！','今晚排队的人好多，帮大忙了！'),
};

export function RushRecord({record,perfect,lang}:{record:NonNullable<ReturnType<typeof rushRecord>>;perfect:boolean;lang:Language}){
 const stamp=record.first?c('첫 성공','First clear','初クリア','首次完成')[lang]
  :c(`신기록 · ${record.saved}분 단축`,`New best · ${record.saved} min saved`,`新記録・${record.saved}分短縮`,`新纪录 · 节省${record.saved}分钟`)[lang];
 return <span className={styles.stamp} data-testid="rush-record" data-gain={record.saved}>
  {perfect?<Star size={15} aria-hidden="true" fill="currentColor"/>:<Check size={15} aria-hidden="true"/>}
  {stamp}
 </span>;
}

export function RushTrace({lang,night,focus,score,showReply}:{lang:Language;night:boolean;focus:ReturnType<typeof rushFocus>;score:string;showReply:boolean}){
 const {ticket,before,position,rescued}=focus;
 const arrival=c('도착','Arrival','到着','送达')[lang];
 const previous=c('직전','Previous','前回','上次')[lang];
 return <div className={styles.trace} role="status" aria-atomic="true" data-testid="rush-trace"
   data-stop={ticket.stop} data-rescued={rescued&&showReply} data-late={!ticket.onTime}>
  <b>{stopNames[ticket.stop][lang]}</b>
  <span>{c('점수','Score','点数','分数')[lang]} {score} → #{position}</span>
  <span><Clock size={12} aria-hidden="true"/>
   {night?<span data-testid="rush-route-time" data-wait={ticket.departure-ticket.ready}>
    {c('준비','Ready','完成','做好')[lang]} {ticket.ready}
    {' + '}{c('대기','wait','待ち','等候')[lang]} {ticket.departure-ticket.ready}
    {' + '}{c('배달','walk','配達','配送')[lang]} {ticket.walk} = {ticket.arrival}
   </span>:<>{ticket.start} + {ticket.cups} + {ticket.walk} = {ticket.arrival}</>}
  </span>
  {before&&before.arrival!==ticket.arrival?<span data-testid="rush-arrival">{arrival} · {previous} {before.arrival} → {ticket.arrival} / {ticket.due}</span>
   :<span>{arrival} {ticket.arrival} / {ticket.due}</span>}
  {rescued&&showReply&&<span data-testid="rush-reply"><MessageCircle size={14} aria-hidden="true"/>{(night?nightReplies:replies)[ticket.stop][lang]}</span>}
 </div>;
}
