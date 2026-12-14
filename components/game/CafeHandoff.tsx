'use client';

import {ArrowRight, Check, Coffee, ReceiptText, Smartphone, Store} from 'lucide-react';
import {useLanguage} from '@/lib/game/i18n';
import {localizedCopy} from '@/lib/game/zh';
import {CAFE_TICKET} from '@/lib/game/coach-display';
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

/** Show what changed for a customer. Never imply a server record exists before the API stores one. */
export function CafeHandoff({mission,orders}:{mission:number;orders:GameState['orders']}){
 const lang=useLanguage();
 const tr=(ko:string,en:string,ja:string,zh:string)=>localizedCopy(ko,en,ja,zh)[lang];
 const last=orders.at(-1);
 const Icon=[Smartphone,ReceiptText,Store][mission];
 const quantity=mission===2?last?.quantity:CAFE_TICKET.quantity;
 const title=[
  tr('지우 · 첫 주문 도착','Jiwoo · First order','ジウ · 最初の注文','智友 · 收到第一单'),
  tr('지우 · 계산 완료','Jiwoo · Checkout fixed','ジウ · 会計完了','智友 · 结账成功'),
  tr('모노 카페 · 주문 접수','Mono Cafe · Order received','モノカフェ · 注文受付','莫诺咖啡馆 · 已接单'),
 ][mission];
 const message=[
  tr('“주문 버튼이 보여요! 아메리카노 세 잔 부탁해요.” 그런데 계산대 금액이 이상해요.',
     '“I can reach the order button! Three Americanos, please.” But the total looks wrong.',
     '「注文ボタンが見えた！アメリカーノを3杯ください」でも、レジの金額が変です。',
     '“看见下单按钮了！请来三杯美式。” 可是收银金额不对。'),
  tr('“금액은 맞아요. 그런데 주방엔 주문이 안 들어왔어요.”',
     '“The total is right. But the kitchen never got the order.”',
     '「金額は合ってるよ。でも厨房に注文が届いてないの」',
     '“金额对了，可后厨没收到订单。”'),
  tr('“이제 주문이 들어와요. 다른 가게에도 소개해 줄게요!”',
     '“The order came through! I’ll introduce you to the neighbors.”',
     '「注文が届いたよ！近所のお店にも紹介するね」',
     '“收到订单了！我来把你介绍给邻居们。”'),
 ][mission];
 return <div className="cafe-handoff" data-testid="cafe-handoff" data-chapter={mission+1} data-no-translate>
  <div><Icon size={18}/><strong>{title}</strong>
   {mission===1&&<b>{(CAFE_TICKET.price*CAFE_TICKET.quantity).toLocaleString('en-US')} ₩</b>}
   {mission===2&&last&&<b>#{last.id} × {last.quantity}</b>}
  </div>
  <div className="cafe-handoff-cups" aria-hidden="true">
   {Array.from({length:Math.min(6,quantity??0)},(_,i)=><Coffee key={i} size={24} style={{animationDelay:i*85+'ms'}}/>)}
  </div>
  <p>{message}</p>
 </div>;
}
