'use client';

import {ArrowRight, Check, Coffee, ReceiptText, Smartphone, Store} from 'lucide-react';
import {useLanguage} from '@/lib/game/i18n';
import {localizedCopy} from '@/lib/game/zh';
import {CAFE_TICKET} from '@/lib/game/coach-display';
import {cafeHandoffTicket} from '@/lib/game/guided-checkout';
import type {GameState} from '@/lib/game/engine';
import './cafe-handoff.css';

export function CafeDelivery({onDeliver}:{onDeliver:()=>void}){
 const lang=useLanguage();
 return <div className="cafe-ready" data-testid="cafe-ready">
  <div><Check size={20}/><strong>{localizedCopy('손님 검사 통과','Customer checks passed','お客さんのテストに合格','顾客测试已通过')[lang]}</strong></div>
  <button type="button" className="primary-button" data-testid="coach-deliver" onClick={onDeliver}>
   {localizedCopy('지우에게 보내기','Send to Jiwoo','ジウに届ける','交给智友')[lang]}<ArrowRight size={17}/>
  </button>
 </div>;
}

/** The first two slips are checkouts, not server records. */
export function CafeHandoff({mission,state}:{mission:number;state:Pick<GameState,'repo'|'orders'>}){
 const lang=useLanguage();
 const tr=(ko:string,en:string,ja:string,zh:string)=>localizedCopy(ko,en,ja,zh)[lang];
 const ticket=cafeHandoffTicket(mission,state);
 const won=(amount:number)=>'₩'+amount.toLocaleString('en-US');
 const Icon=[Smartphone,ReceiptText,Store][mission];
 const title=[
  tr('지우 · 다음 의뢰','Jiwoo · Next request','ジウ · 次の依頼','智友 · 下一个委托'),
  tr('지우 · 계산대','Jiwoo · Checkout','ジウ · レジ','智友 · 收银台'),
  tr('모노 카페 · 주방','Mono Cafe · Kitchen','モノカフェ · 厨房','莫诺咖啡馆 · 后厨'),
 ][mission];
 const order=ticket.kind==='kitchen'?ticket.order:undefined;
 const item=order?.item===CAFE_TICKET.item?tr('아메리카노','Americano','アメリカーノ','美式咖啡'):order?.item;
 const verified=ticket.kind==='checkout'&&ticket.total===CAFE_TICKET.price*CAFE_TICKET.quantity;
 let message:string;
 if(ticket.kind==='report'){
  message=tr('“주문 버튼이 보여요! 그런데 이게 세 잔 값 맞아요?”',
      '“I can order now! Is that the price for all three?”',
      '「スマホで注文できたよ！ でも、これって本当に3杯分？」',
      '“手机上能下单了！不过，这真是三杯的钱吗？”');
 }else if(ticket.kind==='checkout'){
  message=verified?tr('“이제 세 잔 값이 맞아요. 그런데 주방에 주문표가 안 왔어요.”',
      '“The total is right now. But the kitchen never got the order.”',
      '「3杯分の金額は合ってるよ。でも厨房に注文が届いてないの」',
      '“三杯的金额对了，可后厨没收到订单。”')
    :tr('계산대 영수증을 다시 확인해 주세요.','Check the receipt again.','レシートをもう一度確認してください。','请再核对一下小票。');
 }else{
  message=order?tr('“주방에 주문표가 떴어요! 이제 카페 문을 열 수 있겠어요.”',
      '“The ticket just came through! We’re ready to open.”',
      '「厨房に注文が届いたよ！ これでお店を開けられるね」',
      '“后厨收到订单了！这下可以开门营业了。”')
    :tr('주방에 남아 있는 주문표가 없어요.','No tickets in the kitchen.','厨房に注文票がありません。','后厨暂无订单。');
 }
 return <div className="cafe-handoff" data-testid="cafe-handoff" data-chapter={mission+1} data-no-translate>
  <div className="cafe-handoff-heading"><Icon size={18} aria-hidden="true"/><strong>{title}</strong>
   {order&&<b data-testid="handoff-order-id">#{order.id}</b>}
  </div>
  {ticket.kind!=='kitchen'?<div className="cafe-handoff-line">
   <span className="cafe-handoff-cups" aria-hidden="true">
    {Array.from({length:CAFE_TICKET.quantity},(_,i)=><Coffee key={i} size={20} style={{animationDelay:i*85+'ms'}}/>)}
   </span>
   {ticket.kind==='report'
    ?<span data-testid="handoff-cups">{won(CAFE_TICKET.price)} × {CAFE_TICKET.quantity}</span>
    :ticket.previous!==null&&<del data-testid="handoff-previous">{won(ticket.previous)}</del>}
   <ArrowRight size={16} aria-hidden="true"/>
   <strong className="cafe-handoff-result" data-correct={verified}>
    <span data-testid="handoff-total">{ticket.total===null?'—':won(ticket.total)}</span>
    {verified?<Check size={19} aria-hidden="true"/>:'?'}
   </strong>
  </div>:order&&<div className="cafe-handoff-line">
   <bdi className="cafe-handoff-item" title={item}>{item}</bdi>
   <strong className="cafe-handoff-result" data-correct="true">
    <span data-testid="handoff-order-count">× {order.quantity}</span><Check size={19} aria-hidden="true"/>
   </strong>
  </div>}
  <p>{message}</p>
 </div>;
}
