'use client';

import type {ReactNode} from 'react';
import {Apple,Bike,Candy,Carrot,Check,Croissant,Flower2,LockKeyhole,Milk,Store,TriangleAlert} from 'lucide-react';
import type {ClientCounter} from '@/lib/game/career-counter';
import type {CareerCheck} from '@/lib/game/career-evaluation';
import {customerCaseName} from '@/lib/game/career-display';
import type {Localized} from '@/lib/game/career-content';
import {MailCounter,RankCounter,ReceiptCounter,RestoreCounter,SettlementCounter} from './PaperCounters';

type Props={
 data:ClientCounter;
 cases:CareerCheck[];
 index:number;
 run:(index:number)=>void;
 lang:keyof Localized;
 tr:(ko:string,en:string,ja:string,zh:string)=>string;
 fresh:boolean;
};

export type CounterProps<K extends ClientCounter['kind']>=Omit<Props,'data'|'run'|'fresh'>&{
 data:Extract<ClientCounter,{kind:K}>;
 pick:(index:number,body:ReactNode)=>ReactNode;
};

function Florist({data,cases,pick,tr}:CounterProps<'florist-stock'>){
 const flowers=[
  tr('장미','Roses','バラ','玫瑰'),
  tr('튤립','Tulips','チューリップ','郁金香'),
  tr('백합','Lilies','ユリ','百合'),
 ];
 return <>
  <h4>{tr('손님이 맡긴 꽃까지 팔고 있나요?','Could a walk-in buy a reserved flower?','予約の花まで店頭で売っていませんか？','预订的花也摆上货架了吗？')}</h4>
  <div className="counter-picks flower-buckets">{data.buckets.map(({stock,reserved},i)=>{
   const available=Number(cases[i].actual);
   return pick(i,<>
    <strong>{flowers[i]} <small>· {['rose','tulip','lily'][i]}</small></strong>
    <span className="flower-stems" aria-hidden="true">{Array.from({length:Math.min(12,Math.floor(stock))},(_,n)=>
     <Flower2 key={n} size={17} data-reserved={n>=available}/>
    )}</span>
    <b>{cases[i].actual} / {stock} {tr('판매 중','on sale','販売中','在售')}</b>
    <small><LockKeyhole size={12} aria-hidden="true"/> {tr('예약','Held','予約','预订')} {reserved}</small>
   </>);
  })}</div>
 </>;
}

function RepairShop({data,cases,pick,tr,lang}:CounterProps<'bike-hours'>){
 const time=(n:number)=>String(n).padStart(2,'0')+':00';
 return <>
  <h4>{tr('자전거를 맡기러 왔어요. 지금 되나요?','Can I drop my bike off now?','今、自転車を預けられますか？','现在能把自行车送来维修吗？')}</h4>
  <div className="counter-picks repair-passes">{cases.map((check,i)=>{
   const open=check.actual==='true';
   return pick(i,<>
    <strong>{check.name[lang]}</strong>
    <span className="repair-gate" data-open={open} aria-hidden="true"><Bike size={28}/><i/></span>
    <b>{open?tr('접수함','Checked in','受付済み','已接单'):tr('접수 거절','Turned away','受付不可','未接单')}</b>
   </>);
  })}</div>
  <div className="counter-source"><span>{tr('현재 파일','Current file','現在のファイル','当前文件')}</span>
   <span>{tr('마지막 접수','Last drop-off','最終受付','最晚接单')} <b>{time(data.lastEntry)}</b></span>
   <span>{tr('영업 종료','Closing','閉店','打烊')} <b>{time(data.closes)}</b></span>
  </div>
 </>;
}

function Market({data,cases,pick,tr}:CounterProps<'market-filter'>){
 const products=['apple','carrot','bread','milk','candy'];
 const icons=[Apple,Carrot,Croissant,Milk,Candy];
 const labels=[tr('사과','Apple','りんご','苹果'),tr('당근','Carrot','ニンジン','胡萝卜'),tr('빵','Bread','パン','面包'),tr('우유','Milk','牛乳','牛奶'),tr('사탕','Candy','キャンディ','糖果')];
 return <>
  <h4>{tr('매대에서 골랐는데 정말 살 수 있나요?','Can I buy everything I see on the shelf?','棚の商品はどれも買えますか？','架上的商品都能买到吗？')}</h4>
  <div className="counter-picks market-shelf">
   {products.map((name,i)=>{
    const item=data.products.find(product=>product.name===name);
    const Icon=icons[i];
    return pick(i<3?i:i+1,<>
     <span className="market-item" data-listed={!!item?.offered}><Icon size={25} aria-hidden="true"/>{labels[i]}</span>
     <small>{item?<>{tr('재고','Stock','在庫','库存')} {item.stock} · {item.fresh?tr('신선','Fresh','新鮮','新鲜'):tr('오래됨','Stale','古い','不新鲜')}</>:tr('기록 없음','No record','記録なし','无记录')}</small>
     <b>{item?.offered?tr('진열 중','Listed','陳列中','在架'):tr('제외됨','Off shelf','非表示','未上架')}</b>
    </>);
   })}
   {pick(3,<><Store size={24} aria-hidden="true"/><strong>{tr('판매 품목','On display','陳列数','在架种类')}</strong><b>{cases[3].actual}</b></>)}
  </div>
 </>;
}

export function NeighborhoodCounter({data,cases,index,tr,lang,fresh,run}:Props){
 const pick=(i:number,body:ReactNode)=>
  <button type="button" key={i} data-testid={'counter-try-'+i} aria-pressed={index===i} onClick={()=>run(i)}>{body}</button>;
 const props={cases,index,tr,lang,pick};
 const current=cases[index];
 const stage=()=>{
  switch(data.kind){
   case 'florist-stock':return <Florist {...props} data={data}/>;
   case 'bike-hours':return <RepairShop {...props} data={data}/>;
   case 'market-filter':return <Market {...props} data={data}/>;
   case 'contacts-clean':return <MailCounter {...props} data={data}/>;
   case 'school-sort':return <RankCounter {...props} data={data}/>;
   case 'bookstore-invoice':return <ReceiptCounter {...props} data={data}/>;
   case 'archive-backup':return <RestoreCounter {...props} data={data}/>;
   case 'festival-report':return <SettlementCounter {...props} data={data}/>;
  }
 };
 return <section className="neighborhood-counter" data-testid="client-counter" data-kind={data.kind}>
  {stage()}
  <div className="counter-hint" role="status" data-result={fresh?(current.passed?'ok':'warning'):undefined}>
   {fresh?<>{current.passed?<Check size={16} aria-hidden="true"/>:<TriangleAlert size={16} aria-hidden="true"/>}<b>{customerCaseName(current.name,lang)}</b>
    <span>{current.passed?tr('이 조건은 맞아요.','This case works.','この条件は合っています。','此项符合要求。'):tr('의뢰 내용과 달라요.','This differs from the request.','依頼と違います。','与委托要求不符。')}</span></>
    :tr('항목을 눌러 손님 요청과 비교해 보세요.','Pick an item to test it against the request.','項目を選んで、お客さんの依頼と比べましょう。','点击项目，对照委托要求进行测试。')}
  </div>
 </section>;
}
