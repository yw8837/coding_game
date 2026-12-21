'use client';

import {Check,Coffee,Inbox,ReceiptText,Smartphone,TriangleAlert} from 'lucide-react';
import {useState} from 'react';
import {traceKitchen} from '@/lib/game/cafe-backend';
import {CAFE_TICKET} from '@/lib/game/coach-display';
import type {GameState} from '@/lib/game/engine';
import {useLanguage} from '@/lib/game/i18n';
import {localizedCopy} from '@/lib/game/zh';
import styles from './CafeKitchen.module.css';

type Props={
 source:string;
 mode:'draft'|'saved'|'connect'|'live';
 orders:GameState['orders'];
 menu:{name:string;price:number}[];
 menuSeen:boolean;
 orderSeen:boolean;
 onViewLine:(line:number,code:string)=>void;
};

/** Dry runs and the deployed kitchen have separate ledgers. In particular, a 201
 * reply is not evidence that the barista has a ticket. */
export function CafeKitchen({source,mode,orders,menu,menuSeen,orderSeen,onViewLine}:Props){
 const lang=useLanguage(),result=traceKitchen(source);
 const [step,setStep]=useState<'request'|'store'|'reply'>('store');
 const tr=(ko:string,en:string,ja:string,zh:string)=>localizedCopy(ko,en,ja,zh)[lang];
 const dry=mode==='draft'||mode==='saved';
 const live=mode==='live';
 const label=mode==='draft'?tr('초안 · 모의 요청','Draft · Test requests','下書き・テスト送信','草稿 · 模拟请求')
  :mode==='saved'?tr('저장본 · 모의 요청','Saved · Test requests','保存済み・テスト送信','已保存 · 模拟请求')
  :live?tr('카페 서버','Café server','カフェのサーバー','咖啡馆服务器')
  :tr('서버 연결 전','Awaiting connection','サーバー接続前','等待连接');
 if(result.kind==='broken')return <div className={styles.kitchen} data-testid="kitchen-error" role="status">
  <header><TriangleAlert size={16}/>{label}</header>
  <p>{result.reason==='slash'?tr('주소 첫 글자가 /인지 확인해 보세요.','Does the path start with a slash?','パスの先頭は / になっていますか？','路径以 / 开头吗？')
   :result.reason==='syntax'?tr('주소의 따옴표와 True, False의 첫 글자를 확인하세요.','Check the quotes around the path and the capital letters in True and False.','パスの引用符と True、False の先頭の大文字を確認しよう。','检查路径的引号及 True、False 的首字母是否大写。')
   :tr('주문 경로와 저장 코드를 원본과 비교해 보세요. 들여쓰기도 중요해요.','Compare the route and order handling with the original. Check the indentation too.','パスと保存処理を元のファイルと比較しよう。字下げにも注意。','请对照原文件检查路径、订单保存代码和缩进。')}</p>
 </div>;
 const get=dry?result.get:live&&menuSeen?200:null;
 const post=dry?result.post:live&&orderSeen?201:null;
 const paper=dry?result.stored:live&&orders.length>0;
 const returned=menu.length?menu:[{name:result.drink,price:CAFE_TICKET.price}];
 const latest=orders.at(-1);
 const {request,guard,append,reply}=result.trace;
 const entry=step==='request'?request:step==='reply'?reply:guard??append;
 const explanation=step==='request'
  ?tr(`휴대폰에서 ${result.drink} ${CAFE_TICKET.quantity}잔을 받아요.`,`The phone sends ${result.drink} × ${CAFE_TICKET.quantity}.`,`スマホから${result.drink}を${CAFE_TICKET.quantity}杯受信。`,`手机发来${CAFE_TICKET.quantity}杯${result.drink}的订单。`)
  :step==='reply'?(result.stored
   ?tr('주문서를 남기고 휴대폰에 201을 보내요.','The ticket stays in the kitchen. The phone gets 201.','注文票を残してスマホに201を返す。','后厨已留下订单，向手机返回 201。')
   :tr('주문서가 없어도 휴대폰에는 201을 보내요.','The phone gets 201 even with an empty inbox.','注文箱が空でもスマホには201を返す。','即使订单箱为空，手机也会收到 201。'))
  :!guard?tr('조건 없이 주문을 한 번 저장해요.','This always saves one ticket.','条件なしで1枚保存する。','无条件保存一张订单。')
  :result.stored?tr(`조건이 참이라 ${append.line}줄에서 저장해요.`,`True. Line ${append.line} saves the ticket.`,`条件が真。行${append.line}で保存する。`,`条件为真，在第 ${append.line} 行保存。`)
  :tr(`조건이 거짓이라 ${append.line}줄을 건너뛰어요.`,`False. Line ${append.line} is skipped.`,`条件が偽。行${append.line}を飛ばす。`,`条件为假，跳过第 ${append.line} 行。`);
 const idle=tr('대기','Ready','待機中','待命');
 return <section className={styles.kitchen} data-testid="cafe-kitchen" data-mode={mode} data-no-translate>
  <header><Coffee size={16} aria-hidden="true"/>{label}
   {dry&&<small>{tr('주방으로 전송 안 됨','Local only','お店には届きません','仅限本机')}</small>}</header>
  <div className={styles.trace} aria-live="polite" aria-atomic="true">
   <article data-state={get===404?'lost':get===200?'ok':'idle'}>
    <h3><Smartphone size={15} aria-hidden="true"/><code>GET /api/menu</code>
     <b data-testid="kitchen-get">{get??idle}</b></h3>
    <p>{tr('서버 주소','Server route','サーバー側','服务器路径')} <code data-testid="coach-address">{result.route}</code></p>
    {get===404&&<p className={styles.issue}>{tr('휴대폰이 요청한 주소에 메뉴가 없어요.','No menu at the address on the phone.','スマホのリクエスト先にメニューがないよ。','手机请求的地址没有菜单。')}</p>}
    {get===200&&<ul className={styles.menu} data-testid={live?'coach-returned-menu':'kitchen-menu'}>
     {returned.map((item,i)=><li key={i}><Check size={14} aria-hidden="true"/><strong>{item.name}</strong><span>₩{item.price.toLocaleString('en-US')}</span></li>)}
    </ul>}
   </article>
   <article data-state={post===null?'idle':paper?'ok':'lost'}>
    <h3><Inbox size={16} aria-hidden="true"/><code>POST /api/orders</code>
     <b data-testid="kitchen-post">{post??idle}</b></h3>
    <p>{tr('주방 주문함','Kitchen inbox','厨房の注文箱','后厨订单箱')} <strong data-testid="kitchen-count">{dry?Number(paper):live?orders.length:0}</strong></p>
    {post&&!paper&&<p className={styles.issue}>{tr('손님은 주문 완료를 봤는데, 주방엔 주문서가 없어요.','The phone says “ordered,” but the kitchen got no ticket.','スマホは「注文完了」。でも厨房に注文票がないよ。','手机显示“下单成功”，但后厨没有收到订单。')}</p>}
    {paper&&<div className={styles.paper} data-testid="kitchen-ticket">
     <ReceiptText size={16} aria-hidden="true"/><b>{dry?tr('연습','TEST','テスト','模拟'):'#'+latest!.id}</b>
     <span>{dry?result.drink:latest!.item===CAFE_TICKET.item?result.drink:latest!.item}</span>
     <strong>× {dry?CAFE_TICKET.quantity:latest!.quantity}</strong>
    </div>}
   </article>
  </div>
  {dry&&<fieldset className={styles.walk} data-testid="kitchen-walk">
   <legend>{tr('모의 주문 한 건 따라가기','Follow one test order','テスト注文を追う','跟踪一笔模拟订单')}</legend>
   <div className={styles.steps}>{([
    ['request',tr('받기','Receive','受信','接收')],
    ['store',tr('저장','Store','保存','保存')],
    ['reply',tr('응답','Reply','返信','响应')],
   ] as const).map(([key,title],index)=><button type="button" key={key} data-testid={'kitchen-step-'+key}
    aria-pressed={step===key} onClick={()=>setStep(key)}>{index+1} · {title}</button>)}</div>
   <div role="status" aria-atomic="true">
    <button type="button" className={styles.jump} data-testid="kitchen-view-line" onClick={()=>onViewLine(entry.line,entry.code)}
     title={tr('편집기에서 보기','Show in editor','エディタで見る','在编辑器中查看')}><small>L{entry.line}</small> <code>{entry.code}</code> <span aria-hidden="true">↗</span></button>
    <p data-testid="kitchen-explanation">{explanation}</p>
   </div>
  </fieldset>}
  {dry&&get===200&&paper&&<p className={styles.ready}>{tr('메뉴와 주문서가 둘 다 도착했어요. 다음은 카페 서버에서 확인해요.','Both arrived. Verify them on the café server next.','両方届いた！ 次はカフェのサーバーで確かめよう。','两项都送达了，接下来请在咖啡馆服务器上验证。')}</p>}
 </section>;
}
