'use client';

import {ArchiveRestore,Ban,BookOpen,Check,Clock3,Croissant,HardDrive,Mail,MailWarning,Medal,Palette,ReceiptText,Undo2} from 'lucide-react';
import type {CounterProps} from './NeighborhoodCounter';
import {visibleAddress} from '@/lib/game/career-display';

const amount=(value:number|string)=>typeof value==='number'||/^\d+$/.test(value)?Number(value).toLocaleString('en-US'):value;

export function MailCounter({data,cases,pick,tr}:CounterProps<'contacts-clean'>){
 const addresses=data.to;
 const counts=['luna@example.test','jun@example.test',''].map(name=>addresses?.filter(email=>email.trim().toLowerCase()===name).length);
 const labels=['Luna','Jun',tr('발송 대기','Outbox','送信待ち','待发送'),tr('빈 주소','Blank','空欄','空地址')];
 return <>
  <h4>{tr('소식지가 한 사람에게 몇 통씩 가나요?','How many copies would each person receive?','お知らせは一人に何通ずつ届きますか？','每人会收到几封简报？')}</h4>
  <div className="counter-picks mail-stacks">
   {labels.map((label,i)=>{
    const count=i===2?addresses?.length:counts[i===3?2:i];
    const Icon=i===3?MailWarning:Mail;
    return pick(i,<><strong>{label}</strong>
     <span className="mail-stack" aria-hidden="true">{Array.from({length:Math.min(5,count??0)},(_,n)=><Icon key={n} size={22}/>)}</span>
     <b>× {count??'—'}</b></>);
   })}
  </div>
  <div className="counter-source">
   {addresses===null?<span>{tr('주소 목록을 읽을 수 없어요.','Couldn’t read the mailing list.','宛先リストを読み取れません。','无法读取收件人列表。')}</span>:
    addresses.slice(0,4).map((address,i)=><code key={i}>{visibleAddress(address)}</code>)}
   {addresses&&addresses.length>4&&<span>+ {addresses.length-4}</span>}
   {cases[0].actual==='missing'&&cases[1].actual==='missing'&&<span>{tr('두 주소의 표기를 확인하세요.','Check both address formats.','両方のアドレス表記を確認しましょう。','请核对两个地址的写法。')}</span>}
  </div>
 </>;
}

export function RankCounter({data,cases,pick,tr}:CounterProps<'school-sort'>){
 return <>
  <h4>{tr('우승자 이름을 읽어도 될까요? 동점이면요?','Who gets first place? And if two scores match?','優勝者は誰ですか？ 同点の場合は？','冠军是谁？如果分数相同呢？')}</h4>
  <div className="counter-picks school-ranks">
   {data.scores.map((score,i)=>pick(i,<><span><Medal size={17} aria-hidden="true"/> #{i+1}</span><strong>{cases[i].actual}</strong>
    <span className="score-bar"><i style={{width:Math.min(100,score)+'%'}}/></span><b>{score}</b></>))}
   {pick(3,<><span>80 = 80</span><strong>{tr('동점','Tie','同点','同分')}</strong><b>{cases[3].actual.split(',').join(' → ')}</b></>)}
  </div>
 </>;
}

export function ReceiptCounter({data,cases,pick,tr,index}:CounterProps<'bookstore-invoice'>){
 const receipt=data.receipts[index];
 const discount=tr('할인','Discount','割引','折扣');
 return <>
  <h4>{tr('할인받은 금액에도 세금이 붙나요?','Am I being taxed on the discount, too?','割引分にも税金がかかっていますか？','折扣的部分也要交税吗？')}</h4>
  <div className="counter-picks book-bills">
   {data.receipts.map((row,i)=>pick(i,<><span>{i===0?<BookOpen size={15} aria-hidden="true"/>:null} {amount(row.subtotal)}</span>
    <small>{i===3?discount:tr('청구','Billed','請求','应付')}</small>
    <b>{amount(cases[i].actual)}</b></>))}
  </div>
  <div className="counter-source till-tape" aria-live="polite">
   <ReceiptText size={18} aria-hidden="true"/><span>{amount(receipt.subtotal)} − {amount(receipt.discount)}</span>
   <span>+ {tr('세금','Tax','税','税费')} <b>{amount(receipt.tax)}</b></span>
   <span>= <strong>{amount(receipt.total)}</strong></span>
   <span>{tr('과세 기준','Taxed amount','課税対象','计税金额')} <b>{amount(receipt.taxBase)}</b></span>
  </div>
 </>;
}

export function RestoreCounter({data,cases,pick,tr}:CounterProps<'archive-backup'>){
 return <>
  <h4>{tr('지난주 원고를 지금 복구할 수 있나요?','Could we restore last week’s manuscript?','先週の原稿を今復元できますか？','上周的稿件还能恢复吗？')}</h4>
  <div className="counter-picks restore-drives">
   {['today','weekly','old'].map((name,i)=>{
    const copy=data.copies.find(entry=>entry.name===name);
    const kept=copy?.kept,Icon=kept?ArchiveRestore:Ban;
    return pick(i,<><strong>{name}</strong>
     <span data-kept={!!kept}><Icon size={20} aria-hidden="true"/>
      {kept==null?'—':kept?tr('복구 가능','Available','復元可能','可恢复'):tr('제외됨','Excluded','対象外','已排除')}</span>
     <b>{copy?`${copy.daysOld}${tr('일','d','日','天')} · ${copy.sizeMB} MB`:'—'}</b></>);
   })}
   {pick(3,<><HardDrive size={20} aria-hidden="true"/><strong>{tr('보관 용량','Retained','保管サイズ','保留大小')}</strong><b>{cases[3].actual} MB</b></>)}
  </div>
  <div className="counter-source">
   {data.copies.slice(0,4).map((row,i)=><span key={i} data-kept={row.kept??undefined}>{row.name} · {row.sizeMB} MB</span>)}
   {data.copies.length>4&&<span>+ {data.copies.length-4}</span>}
  </div>
 </>;
}

export function SettlementCounter({data,cases,pick,tr,index}:CounterProps<'festival-report'>){
 const labels=[tr('빵집','Bakery','パン屋','面包店'),tr('공방','Crafts','工房','手工坊'),tr('전체','Total','合計','总计'),tr('집계한 행','Rows counted','集計行数','计入行数')];
 const icons=[Croissant,Palette,ReceiptText,Check];
 const status={
  paid:tr('결제','Paid','支払済','已付款'),
  refunded:tr('환불','Refund','返金','已退款'),
  pending:tr('미결제','Pending','未払い','待付款'),
 };
 return <>
  <h4>{tr('축제가 끝났어요. 번 돈과 장부가 맞나요?','The stalls have closed. Do the takings add up?','祭りが終わりました。売上は帳簿と合いますか？','集市结束了，收入与账本对得上吗？')}</h4>
  <div className="counter-picks festival-till">
   {labels.map((label,i)=>{
    const Icon=icons[i];
    return pick(i,<><span><Icon size={16} aria-hidden="true"/>{label}</span><b>{amount(cases[i].actual)}</b></>);
   })}
  </div>
  <div className="counter-source payment-slips">
   {data.sales.slice(0,5).map((sale,i)=>{
    const Icon=sale.status==='paid'?Check:sale.status==='pending'?Clock3:Undo2;
    return <span key={i} data-emphasis={index>=2||sale.booth===['bread','craft'][index]} data-status={sale.status}>
     <span><Icon size={13} aria-hidden="true"/>{status[sale.status as keyof typeof status]??sale.status}</span>
     <strong>{sale.booth}</strong>{sale.quantity} × {amount(sale.unit)}
    </span>;
   })}
   {data.sales.length>5&&<span>+ {data.sales.length-5}</span>}
  </div>
 </>;
}
