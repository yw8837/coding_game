'use client';

import {useDeferredValue,useState} from 'react';
import {calculateTotal} from '@/lib/game/engine';
import {PRACTICE_CUSTOMERS} from '@/lib/game/customers';
import {useLanguage} from '@/lib/game/i18n';
import {localizedCopy} from '@/lib/game/zh';

export function CounterTrial({source}:{source:string}){
 const lang=useLanguage();
 const tr=(ko:string,en:string,ja:string,zh:string)=>localizedCopy(ko,en,ja,zh)[lang];
 const [quantity,setQuantity]=useState(3);
 const [price,setPrice]=useState<number>(PRACTICE_CUSTOMERS[0].price);
 const code=useDeferredValue(source);
 const correct=price*quantity;
 let charged:number|null=null;
 try{const result=calculateTotal(code,price,quantity);if(Number.isFinite(result)&&result>=0)charged=result;}catch{}
 const difference=charged===null?null:charged-correct;
 const status=difference===null?'invalid':difference===0?'match':'mismatch';
 const money=(value:number)=>value>0&&value<0.01?'< 0.01 ₩':`${value.toLocaleString(lang==='ko'?'ko-KR':lang==='ja'?'ja-JP':lang==='zh'?'zh-CN':'en-US',{maximumFractionDigits:2})} ₩`;
 const names=[tr('아메리카노','Americano','アメリカーノ','美式咖啡'),tr('카페 라테','Café latte','カフェラテ','拿铁'),tr('바닐라 라테','Vanilla latte','バニララテ','香草拿铁')];
 return <section className="counter-trial" data-testid="counter-trial" aria-label={tr('카운터에서 계산해 보기','Try an order at the counter','カウンターで計算する','在柜台试算')}>
  <header className="counter-trial-heading"><span aria-hidden="true">☕</span><div><span className="counter-trial-eyebrow">COUNTER / 01</span><h3>{tr('주문을 바꿔 봐요','Try another order','注文を変えてみよう','换个订单试试')}</h3></div></header>
  <fieldset className="counter-trial-menu"><legend>{tr('메뉴 · 한 잔 가격','Menu · price per cup','メニュー・1杯の価格','菜单 · 每杯价格')}</legend><div>{PRACTICE_CUSTOMERS.map((customer,index)=><button type="button" key={customer.price} aria-pressed={price===customer.price} data-testid={`counter-trial-price-${customer.price}`} onClick={()=>setPrice(customer.price)}><span>{names[index]}</span><b>{money(customer.price)}</b></button>)}</div></fieldset>
  <fieldset className="counter-trial-quantity"><legend>{tr('몇 잔 주문할까요?','How many cups?','何杯にする？','点几杯？')}</legend><div>{[1,2,3,4,5,6].map(cups=><button type="button" key={cups} aria-pressed={quantity===cups} aria-label={tr(`${cups}잔`,`${cups} ${cups===1?'cup':'cups'}`,`${cups}杯`,`${cups}杯`)} data-testid={`counter-trial-cups-${cups}`} onClick={()=>setQuantity(cups)}>{cups}</button>)}</div></fieldset>
  <div className="counter-trial-ticket" data-status={status} data-testid="counter-trial-receipt" aria-live="polite" aria-atomic="true" aria-busy={code!==source}>
   <div className="counter-trial-ticket-top"><span>{tr('지금 주문의 영수증','This order’s receipt','この注文のレシート','本单小票')}</span><span aria-hidden="true">{Array.from({length:quantity},(_,index)=><span key={index}>▰</span>)}</span></div>
   <dl><div><dt>{tr('내 코드의 계산','Your code charges','コードの計算','代码收取')}</dt><dd data-testid="counter-trial-charged">{charged===null?'—':money(charged)}</dd></div><div><dt>{tr('받아야 할 금액','Expected charge','本来の金額','应收金额')}</dt><dd data-testid="counter-trial-correct">{money(correct)}</dd></div></dl>
   <p className="counter-trial-difference" data-testid="counter-trial-difference"><span aria-hidden="true">{status==='match'?'✓':status==='invalid'?'!':'↔'}</span>{difference===null?tr('계산할 수 없어요. 코드를 살펴봐요.','Cannot calculate. Check your code.','計算できません。コードを確認しよう。','无法计算，请检查代码。'):difference===0?tr('이 주문은 금액이 맞아요','This order matches','この注文の金額は合っています','本单金额正确'):difference>0?tr(`${money(difference)} 더 받고 있어요`,`${money(difference)} too much`,`${money(difference)} 多く請求中`,`多收 ${money(difference)}`):tr(`${money(-difference)} 덜 받고 있어요`,`${money(-difference)} too little`,`${money(-difference)} 足りません`,`少收 ${money(-difference)}`)}
   </p>
  </div>
  <p className="counter-trial-note">{tr('다른 잔 수와 메뉴도 눌러 보세요. 전체 확인은 손님 테스트에서 해요.','Try other cups and prices. Customer checks test the full rule.','杯数やメニューも変えよう。全体の確認はお客さんテストで。','试试其他杯数和价格。完整规则由顾客测试检查。')}</p>
 </section>;
}
