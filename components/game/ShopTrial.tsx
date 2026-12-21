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

type Tr=(ko:string,en:string,ja:string,zh:string)=>string;

function trialLabel(trial:ShopTrial,tr:Tr){
 switch(trial.id){
  case 'bakery-price':{
   const n=trial.input.quantity;
   return tr(`빵 ${n}개`,`${n} ${n===1?'roll':'rolls'}`,`パン${n}個`,`${n} 个面包`);
  }
  case 'library-loans':{
   const {borrowed,requested,overdueDays}=trial.input;
   const due=overdueDays?tr('연체','Overdue','延滞あり','已逾期'):tr('정상','On time','延滞なし','未逾期');
   return `${borrowed} + ${requested} · ${due}`;
  }
  case 'delivery-fees':return `${trial.input.km} km · ${trial.input.total.toLocaleString('en-US')}`;
 }
}

function trialOutput(result:ReturnType<typeof tryShop>,lang:string,tr:Tr){
 if(!result)return tr('실행 오류','Run error','実行エラー','运行错误');
 const value=result.actual;
 if(typeof value==='boolean')return value?tr('대출 가능','Approved','貸出可','可以借阅'):tr('대출 거절','Declined','貸出不可','无法借阅');
 if(value==='unavailable')return tr('배달 불가','Out of range','配達不可','超出范围');
 if(typeof value==='number')return value.toLocaleString(lang);
 return (JSON.stringify(value)??'—').slice(0,45);
}

export function TrackedOrder({job,files,trial,unsaved,feedback=false}:{job:CareerJob;files:Record<string,string>;trial:ShopTrial;unsaved:boolean;feedback?:boolean}){
 const lang=useLanguage(),tr:Tr=(ko,en,ja,zh)=>localizedCopy(ko,en,ja,zh)[lang];
 const result=tryShop(trial,files);
 const original=trialOutput(tryShop(trial,job.files),lang,tr);
 const current=trialOutput(result,lang,tr);
 return <div className={feedback?'saved-customer-impact':'career-pinned'} data-testid={feedback?'career-learning-impact':'career-pinned'} aria-live="polite" data-ok={!unsaved&&!!result?.passed}>
  <span data-testid={feedback?'saved-order':'tracked-order'}>{trialLabel(trial,tr)}</span>
  {unsaved?tr('저장하면 다시 계산해요.','Save to recalculate.','保存すると再計算します。','保存后重新计算。'):<>
   <b>{original!==current&&<>{original} → </>}{current}</b>
   <span>{result?.passed?<><Check size={14}/>{tr('이 조건 통과','This case passes','この条件は合格','此项通过')}</>:<><TriangleAlert size={14}/>{tr('요청과 다름','Differs from request','依頼と違います','与委托不符')}</>}</span>
  </>}
 </div>;
}

export function ShopCounter({job,files,onTrack,initial}:{job:CareerJob;files:Record<string,string>;onTrack?:(trial:ShopTrial)=>void;initial?:ShopTrial}){
 const lang=useLanguage();
 const tr=(ko:string,en:string,ja:string,zh:string)=>localizedCopy(ko,en,ja,zh)[lang];
 const [quantity,setQuantity]=useState(initial?.id==='bakery-price'?initial.input.quantity:6);
 const loan=initial?.id==='library-loans'?initial.input:null;
 const [borrowed,setBorrowed]=useState(loan?.borrowed??2);
 const [requested,setRequested]=useState(loan?.requested??1);
 const [late,setLate]=useState(!!loan?.overdueDays);
 const delivery=initial?.id==='delivery-fees'?initial.input:null;
 const [km,setKm]=useState(delivery?.km??10);
 const [total,setTotal]=useState(delivery?.total??20000);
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
    <Dial label={tr('주문 금액','Order total','注文金額','订单金额')} value={total} max={40000} change={setTotal}/>
    <div className="trial-boundary" role="group" aria-label={tr('무료 배달 경계 비교','Compare the free delivery threshold','送料無料の境目を比較','比较免配送费门槛')}>
     {[19999,20000,20001].map(amount=><button key={amount} type="button" aria-pressed={total===amount} onClick={()=>setTotal(amount)}>{amount.toLocaleString(lang)}</button>)}
    </div>
   </>;
   break;
  default:return null;
 }
 const original=tryShop(trial,job.files);
 const current=tryShop(trial,files);
 const display=(value:typeof current)=>trialOutput(value,lang,tr);
 return <section className={'shop-trial '+id} data-testid="shop-trial">
  {id==='bakery-price'?<BakeryPacking files={files} quantity={quantity}/>:<div className="trial-art" aria-hidden="true">
   {trial.id==='library-loans'?<div className="trial-meter loan-meter" data-testid="loan-meter">
    <b>{borrowed} + {requested} = {borrowed+requested}</b>
    <div>{Array.from({length:Math.max(3,borrowed+requested)},(_,i)=><i key={i} data-book={i<borrowed?'borrowed':i<borrowed+requested?'new':'empty'}/>)}</div>
    <span>{late?tr('연체 1일','1 day overdue','1日延滞','逾期一天'):tr('연체 없음','On time','延滞なし','未逾期')}</span>
   </div>:<div className="trial-meter route-meter" data-testid="route-meter">
    <b>{km} km</b>
    <div><i style={{left:km*5+'%'}}/></div>
    <span>0</span><span>10 km</span><span>20</span>
   </div>}
  </div>}
  <div className="trial-body">
   <h4>{question}</h4>
   <div className="trial-inputs">{controls}</div>
   <div className="trial-slip" role="status" aria-atomic="true">
    {display(original)!==display(current)&&<>
     <span>{tr('처음 받은 파일','Original','依頼時','原始文件')}<b>{display(original)}</b></span>
     <ArrowRight size={16} aria-hidden="true"/>
    </>}
    <span>{tr('현재 파일','Current file','現在のファイル','当前文件')}<b key={display(current)} data-testid="shop-output">{display(current)}</b></span>
    <strong data-ok={!!current?.passed}>{current?.passed?<Check size={16}/>:<TriangleAlert size={16}/>}
     {current?.passed?tr('이 조건은 정상','Works for this case','この条件は正常','此条件正常'):tr('이 조건에서 문제 발생','Problem reproduced','この条件で問題発生','此条件下出现问题')}
    </strong>
   </div>
   {onTrack&&current&&!current.passed&&<button type="button" className="outline-button track-shop-order" data-testid="track-shop-order" onClick={()=>onTrack(trial)}>
    {tr('이 조건으로 고치기','Fix this case','この条件で直す','修复这个情境')} · {trialLabel(trial,tr)}
   </button>}
  </div>
 </section>;
}
