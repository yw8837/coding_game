'use client';
import {useState} from 'react';
import {ArrowRight, Check, TriangleAlert} from 'lucide-react';
import type {CareerJob} from '@/lib/game/career-content';
import {useLanguage} from '@/lib/game/i18n';
import {tryShop, type ShopTrial} from '@/lib/game/shop-trials';
import {localizedCopy} from '@/lib/game/zh';
import {BakeryPacking} from './BakeryPacking';

function Dial({label,value,max,step=1,change}:{label:string;value:number;max:number;step?:number;change:(value:number)=>void}){
 return <label className="trial-dial">
  <span>{label}</span><b>{value.toLocaleString('en-US')}</b>
  <input type="range" min={0} max={max} step={step} value={value} aria-label={label}
   onChange={event=>change(event.currentTarget.valueAsNumber)}/>
 </label>;
}

export function ShopCounter({job,files}:{job:CareerJob;files:Record<string,string>}){
 const lang=useLanguage();
 const tr=(ko:string,en:string,ja:string,zh:string)=>localizedCopy(ko,en,ja,zh)[lang];
 const [quantity,setQuantity]=useState(6);
 const [borrowed,setBorrowed]=useState(2);
 const [requested,setRequested]=useState(1);
 const [late,setLate]=useState(false);
 const [km,setKm]=useState(10);
 const [total,setTotal]=useState(20000);
 const {id}=job;
 let trial:ShopTrial;
 let controls,question;
 switch(id){
  case 'bakery-price':
   trial={id,input:{quantity}};
   question=tr('빵을 하나씩 담으며 현재 포장과 고객의 요청을 비교해 보세요.','Add rolls one by one. Compare current packing with the customer’s request.','パンを1個ずつ追加し、現在の包装とお客さんの依頼を比べましょう。','逐个加入面包，比较当前包装与客户要求。');
   controls=<><Dial label={tr('빵 개수','Rolls','パンの数','面包数量')} value={quantity} max={24} change={setQuantity}/><div className="bakery-quantity-buttons"><button type="button" className="outline-button" aria-label={tr('빵 한 개 빼기','Remove one roll','パンを1個減らす','减少一个面包')} disabled={quantity===0} onClick={()=>setQuantity(n=>n-1)}>−1</button><button type="button" className="outline-button" aria-label={tr('빵 한 개 추가','Add one roll','パンを1個増やす','增加一个面包')} disabled={quantity===24} onClick={()=>setQuantity(n=>n+1)}>+1</button></div></>;
   break;
  case 'library-loans':
   trial={id,input:{borrowed,requested,overdueDays:late?1:0}};
   question=tr('한 권 더 빌릴 수 있나요? 연체가 있으면요?','Can you borrow one more book? What if a return is overdue?','もう1冊借りられる？ 返却が遅れていたら？','还能再借一本吗？如果已经逾期呢？');
   controls=<>
    <Dial label={tr('대출 중','On loan','貸出中','已借')} value={borrowed} max={5} change={setBorrowed}/>
    <Dial label={tr('추가 신청','Requested','追加希望','新借')} value={requested} max={5} change={setRequested}/>
    <label className="trial-late"><input type="checkbox" checked={late} onChange={e=>setLate(e.target.checked)}/>{tr('하루 연체','One day overdue','1日延滞','逾期一天')}</label>
   </>;
   break;
  case 'delivery-fees':
   trial={id,input:{km,total}};
   question=tr('멀리서 큰 주문이 왔어요. 무료 배달과 거리 제한 중 무엇이 먼저일까요?','A big order came in from far away. Does free delivery override the distance limit?','遠くからの大口注文。送料無料と距離制限、どちらが優先？','远处有一笔大订单。免配送费就能超出配送范围吗？');
   controls=<>
    <Dial label={tr('거리 (km)','Distance (km)','距離 (km)','距离 (km)')} value={km} max={20} step={0.5} change={setKm}/>
    <Dial label={tr('주문 금액','Order total','注文金額','订单金额')} value={total} max={40000} step={500} change={setTotal}/>
   </>;
   break;
  default:return null;
 }
 const original=tryShop(trial,job.files);
 const current=tryShop(trial,files);
 const display=(result:typeof current)=>{
  if(!result)return tr('실행 오류','Run error','実行エラー','运行错误');
  const value=result.actual;
  if(typeof value==='boolean')return value?tr('대출 가능','Approved','貸出可','可以借阅'):tr('대출 거절','Declined','貸出不可','无法借阅');
  if(value==='unavailable')return tr('배달 불가','Out of range','配達不可','超出范围');
  if(typeof value==='number')return value.toLocaleString(lang);
  return JSON.stringify(value).slice(0,45);
 };
 return <section className={'shop-trial '+id} data-testid="shop-trial">
  {id==='bakery-price'?<BakeryPacking files={files} quantity={quantity}/>:<div className="trial-art" aria-hidden="true"/>}
  <div className="trial-body">
   <h4>{question}</h4>
   <div className="trial-inputs">{controls}</div>
   <div className="trial-slip" role="status" aria-atomic="true">
    <span>{tr('처음 받은 파일','Original','依頼時','原始文件')}<b>{display(original)}</b></span>
    <ArrowRight size={16} aria-hidden="true"/>
    <span>{tr('현재 파일','Current file','現在のファイル','当前文件')}<b key={display(current)} data-testid="shop-output">{display(current)}</b></span>
    <strong data-ok={!!current?.passed}>{current?.passed?<Check size={16}/>:<TriangleAlert size={16}/>}
     {current?.passed?tr('이 조건은 정상','Works for this case','この条件は正常','此条件正常'):tr('이 조건에서 문제 발생','Problem reproduced','この条件で問題発生','此条件下出现问题')}
    </strong>
   </div>
  </div>
 </section>;
}
