'use client';

import {useDeferredValue,useState} from 'react';
import {cafeOrderResult,counterComparison} from '@/lib/game/guided-checkout';
import {checkoutAmount,type CheckedOrder} from '@/lib/game/cafe-calculation';
import {PRACTICE_CUSTOMERS} from '@/lib/game/customers';
import {useLanguage} from '@/lib/game/i18n';
import {localizedCopy} from '@/lib/game/zh';

export function CounterTrial({source,replay,onReturn,onCheckDraft}:{source:string;replay:CheckedOrder|null;onReturn:()=>void;onCheckDraft?:(code:string)=>void}){
 const lang=useLanguage();
 const tr=(ko:string,en:string,ja:string,zh:string)=>localizedCopy(ko,en,ja,zh)[lang];
 const [menuQuantity,setQuantity]=useState(3);
 const [menuPrice,setPrice]=useState<number>(PRACTICE_CUSTOMERS[0].price);
 const {price,quantity}=replay??{price:menuPrice,quantity:menuQuantity};
 const [change,setChange]=useState<'cups'|'price'>('cups');
 const code=useDeferredValue(source);
 const pair=counterComparison(code,price,quantity,change);
 const correct=price*quantity;
 const result=cafeOrderResult(code,price,quantity),charged=result.value;
 const problem=result.issue==='multiply-sign'?tr('곱하기는 × 대신 *를 써요. 그 기호를 바꿔 보세요.','Use * for multiplication instead of ×. Replace that symbol.','掛け算は×ではなく*です。記号を変えてみましょう。','乘法请用 *，而不是 ×。请替换该符号。')
  :result.issue==='missing-return'?tr('계산한 합계를 return 뒤에 써서 돌려주세요.','Return the calculated total with a return statement.','計算した合計をreturnで返しましょう。','请用 return 返回计算出的总额。')
  :result.issue==='closing-bracket'?tr('열린 괄호 (에 짝이 되는 )를 붙여 보세요.','Add the closing ) for an open (.','開いた ( に対応する ) を付けましょう。','请为左括号 ( 补上配对的右括号 )。')
  :result.issue==='unknown-value'?tr(`알 수 없는 이름: ${result.token}. 변수 이름의 철자를 확인해 보세요.`,`Unknown name: ${result.token}. Check the spelling of your variables.`,`未定義の名前: ${result.token}。変数名のつづりを確認しましょう。`,`未知名称：${result.token}。请检查变量名的拼写。`)
  :result.issue==='invalid-number'?tr('금액은 0 이상의 숫자여야 해요. 0으로 나누거나 음수가 되는 부분을 살펴보세요.','The total must be zero or greater. Check for division by zero or a negative result.','合計は0以上の数です。0で割る箇所や負の結果を確認しましょう。','总额必须是大于或等于零的数。请检查除以零或负数结果。')
  :result.issue?tr('함수 이름과 중괄호를 확인해 보세요. 이 계산대는 const/let 변수와 return 뒤의 사칙연산을 지원해요.','Check the function name and braces. This checkout supports const/let variables and arithmetic after return.','関数名と波括弧を確認しましょう。このレジはconst/let変数とreturnの後の四則演算に対応しています。','请检查函数名和大括号。此收银台支持 const/let 变量和 return 后的四则运算。'):null;
 const difference=charged===null?null:charged-correct;
 const status=difference===null?'invalid':difference===0?'match':'mismatch';
 // A constant can match the displayed receipt while failing on the very next order.
 const nextMatches=!!pair&&pair.next===pair.price*pair.cups;
 const masksFailure=status==='match'&&!nextMatches;
 const money=(value:number)=>checkoutAmount(value)+' ₩';
 const delta=(value:number)=>(value>0?'+':value<0?'−':'')+money(Math.abs(value));
 const names=[tr('아메리카노','Americano','アメリカーノ','美式咖啡'),tr('카페 라테','Café latte','カフェラテ','拿铁'),tr('바닐라 라테','Vanilla latte','バニララテ','香草拿铁')];
 return <section className="counter-trial" data-testid="counter-trial" aria-label={tr('카운터에서 계산해 보기','Try an order at the counter','カウンターで計算する','在柜台试算')}>
  {replay?<div className="counter-replay" data-testid="counter-replay">
    <div><span>{tr('검사 주문 다시 보기','Replaying a test order','検査の注文を再現中','重现测试订单')}</span>
     <strong data-testid="counter-replay-order">{money(price)} × {quantity}</strong></div>
    <button type="button" data-testid="counter-replay-return" onClick={onReturn}>
     {tr('메뉴로 돌아가기','Back to menu','メニューに戻る','返回菜单')}
    </button>
   </div>:<>
  <fieldset className="counter-trial-menu"><legend><span aria-hidden="true">☕ </span>{tr('메뉴 · 한 잔 가격','Menu · price per cup','メニュー・1杯の価格','菜单 · 每杯价格')}</legend><div>{PRACTICE_CUSTOMERS.map((customer,index)=><button type="button" key={customer.price} aria-pressed={price===customer.price} data-testid={`counter-trial-price-${customer.price}`} onClick={()=>setPrice(customer.price)}><span>{names[index]}</span><b>{money(customer.price)}</b></button>)}</div></fieldset>
  <fieldset className="counter-trial-quantity"><legend>{tr('몇 잔 주문할까요?','How many cups?','何杯にする？','点几杯？')}</legend><div>{[0,1,2,3,4,5,6].map(cups=><button type="button" key={cups} aria-pressed={quantity===cups} aria-label={tr(`${cups}잔`,`${cups} ${cups===1?'cup':'cups'}`,`${cups}杯`,`${cups}杯`)} data-testid={`counter-trial-cups-${cups}`} onClick={()=>setQuantity(cups)}>{cups}</button>)}</div></fieldset>
  </>}
  <div className="counter-trial-ticket" data-status={status} data-next-failed={masksFailure} data-testid="counter-trial-receipt" aria-live="polite" aria-atomic="true" aria-busy={code!==source}>
   <dl><div><dt>{tr('내 코드의 계산','Your code charges','コードの計算','代码收取')}</dt><dd data-testid="counter-trial-charged">{charged===null?'—':money(charged)}</dd></div><div><dt>{tr('받아야 할 금액','Expected charge','本来の金額','应收金额')}</dt><dd data-testid="counter-trial-correct">{money(correct)}</dd></div></dl>
   <p className="counter-trial-difference" data-testid="counter-trial-difference"><span aria-hidden="true">{masksFailure?'!':status==='match'?'✓':status==='invalid'?'!':'↔'}</span>{masksFailure?tr('이 주문만 맞아요. 아래 주문도 확인해요.','This one matches. The next one fails.','この注文は正解。次の注文は合いません。','这单算对了，换一单就不对了。'):difference===null?tr('계산할 수 없어요. 코드를 살펴봐요.','Cannot calculate. Check your code.','計算できません。コードを確認しよう。','无法计算，请检查代码。'):difference===0?tr('이 주문은 금액이 맞아요','This order matches','この注文の金額は合っています','本单金额正确'):difference>0?tr(`${money(difference)} 더 받고 있어요`,`${money(difference)} too much`,`${money(difference)} 多く請求中`,`多收 ${money(difference)}`):tr(`${money(-difference)} 덜 받고 있어요`,`${money(-difference)} too little`,`${money(-difference)} 足りません`,`少收 ${money(-difference)}`)}
   </p>
   {status==='match'&&nextMatches&&onCheckDraft&&<button type="button" className="counter-confirm"
    data-testid="counter-save-check" disabled={code!==source} onClick={()=>onCheckDraft(code)}>
    {tr('저장하고 4가지 검사하기','Save & run all 4 checks','保存して4項目を検査','保存并运行全部 4 项检查')} →
   </button>}
   {problem&&<p className="counter-trial-error" data-testid="counter-trial-error" data-issue={result.issue}>{problem}</p>}
  </div>
  <fieldset className="counter-compare" data-testid="counter-compare">
   <legend>{tr('하나만 바꿔 보면?','Change just one thing','一つだけ変えたら？','只改一项试试')}</legend>
   <div className="counter-compare-axes">
    <span aria-hidden="true">{tr('하나만 바꾸면?','Change only','一つ変える','只改一项')}</span>
    <button type="button" aria-pressed={change==='cups'} onClick={()=>setChange('cups')} data-testid="compare-cups">{tr('잔 수','Cups','杯数','杯数')}</button>
    <button type="button" aria-pressed={change==='price'} onClick={()=>setChange('price')} data-testid="compare-price">{tr('한 잔 가격','Unit price','単価','单价')}</button>
   </div>
   <div aria-live="polite" aria-atomic="true" aria-busy={code!==source}>
    {pair?<><div className="compare-totals"><b data-testid="compare-order">{change==='price'?`${money(price)} → ${money(pair.price)}`:tr(`${quantity}잔 → ${pair.cups}잔`,`${quantity} → ${pair.cups} ${pair.cups===1?'cup':'cups'}`,`${quantity}杯 → ${pair.cups}杯`,`${quantity}杯 → ${pair.cups}杯`)}</b>
      <span role="img" data-testid="compare-total" data-ok={nextMatches} aria-label={tr(
       `다음 주문 계산 ${money(pair.next)}, 정상 ${money(pair.price*pair.cups)}`,
       `Next order charges ${money(pair.next)}, expected ${money(pair.price*pair.cups)}`,
       `次の注文の金額 ${money(pair.next)}、正しい金額 ${money(pair.price*pair.cups)}`,
       `下一单收取 ${money(pair.next)}，应收 ${money(pair.price*pair.cups)}`)}>
       {nextMatches?'✓ '+money(pair.next):money(pair.next)+' ≠ '+money(pair.price*pair.cups)}
      </span></div>
     <dl><div><dt>{tr('내 코드의 차액','Charge change','コードの差額','代码差额')}</dt><dd data-testid="compare-delta">{delta(pair.delta)}</dd></div>
     <div><dt>{tr('실제 차액','Expected change','本来の差額','应有差额')}</dt><dd data-testid="compare-expected">{delta(pair.expected)}</dd></div></dl></>
     :<span data-testid="compare-invalid">{tr('두 주문 모두 계산돼야 비교할 수 있어요.','Both orders need valid totals.','両方の合計が出ると比較できます。','两笔订单都算出有效总额后即可比较。')}</span>}
   </div>
  </fieldset>
 </section>;
}
