'use client';
import {useLanguage} from '@/lib/game/i18n';
import {localizedCopy} from '@/lib/game/zh';
import {bakeryPacking,type BreadPacking} from '@/lib/game/bakery-packing';
import '@/app/bakery-packing.css';

export function BakeryPacking({files,quantity}:{files:Record<string,string>;quantity:number}){
 const lang=useLanguage();
 const tr=(ko:string,en:string,ja:string,zh:string)=>localizedCopy(ko,en,ja,zh)[lang];
 const model=bakeryPacking(files,quantity);
 const summary=(packing:BreadPacking)=>tr(`${packing.boxes}상자 · 낱개 ${packing.singles}개`,`${packing.boxes} ${packing.boxes===1?'box':'boxes'} · ${packing.singles} ${packing.singles===1?'single':'singles'}`,`${packing.boxes}箱 · 単品${packing.singles}個`,`${packing.boxes}盒 · 单个${packing.singles}个`);
 const lane=(packing:BreadPacking,target:boolean)=> <div className={'bakery-packing-lane'+(target?' bakery-packing-target':'')} data-testid={target?'bakery-packing-target':'bakery-packing-current'}>
  <div className="bakery-packing-label"><strong>{target?tr('고객의 요청','Customer request','お客さんの依頼','客户要求'):'pricing.json'}</strong><span>{tr(`한 상자 ${packing.size}개`,`${packing.size} per box`,`${packing.size}個で1箱`,`${packing.size}个一盒`)}</span></div>
  <div className="bakery-packing-tray" key={quantity+'-'+packing.size} aria-hidden="true">
   {Array.from({length:packing.boxes},(_,box)=><div className="bakery-bread-box" key={box}>
    <div className="bakery-bread-grid">{Array.from({length:packing.size},(_,bread)=><i className="bakery-roll" key={bread}/>)}</div>
    <b>×{packing.size}</b>
   </div>)}
   {packing.singles>0&&<div className="bakery-bread-singles">{Array.from({length:packing.singles},(_,bread)=><i className="bakery-roll" key={bread}/>)}</div>}
   {quantity===0&&<span className="bakery-empty-tray">{tr('빈 쟁반','Empty tray','空のトレー','空托盘')}</span>}
  </div>
  <p>{summary(packing)}</p>
 </div>;
 return <div className="bakery-packing" data-testid="bakery-packing">
  <header><span className="bakery-bench-mark" aria-hidden="true">✦</span><strong>{tr('빵 포장대','Packing bench','パンの包装台','面包打包台')}</strong><span>{tr(`${quantity}개`,`${quantity} rolls`,`${quantity}個`,`${quantity}个`)}</span></header>
  {model.current?lane(model.current,false):<p className="bakery-packing-note">{model.source==='javascript'?tr('JavaScript는 합계만 반환해요. 아래는 고객이 요청한 포장 모습입니다. 실제 계산 결과는 영수증에서 확인하세요.','JavaScript returns a total. Below is the requested packing; check the receipt for the actual calculation.','JavaScriptが返すのは合計です。下は依頼された包装。実際の計算結果はレシートで確認してください。','JavaScript只返回总价。下方展示客户要求的包装，实际计算结果请看收据。'):tr('pricing.json을 읽을 수 없어 현재 포장을 표시할 수 없어요.','Cannot show current packing until pricing.json can be read.','pricing.jsonを読めないため現在の包装を表示できません。','无法读取pricing.json，暂时无法显示当前包装。')}</p>}
  {lane(model.target,true)}
  {model.current&&<p className="bakery-packing-note">{tr(`현재 파일의 상자 가격: ${model.current.boxPrice.toLocaleString(lang)}원 · 합계는 영수증에서 확인하세요.`,`Current box price: ${model.current.boxPrice.toLocaleString(lang)} KRW · See the receipt for the total.`,`現在の箱の価格：${model.current.boxPrice.toLocaleString(lang)}ウォン · 合計はレシートへ。`,`当前文件的每盒价格：${model.current.boxPrice.toLocaleString(lang)}韩元 · 总价请看收据。`)}</p>}
 </div>;
}
