'use client';
import {useEffect,useState} from 'react';
import {useLanguage} from '@/lib/game/i18n';
import {inspectMenu} from '@/lib/game/preview';
import {localizedCopy} from '@/lib/game/zh';

export function MenuFit({html,css}:{html:string;css:string}){
 const lang=useLanguage();
 const tr=(ko:string,en:string,ja:string,zh:string)=>localizedCopy(ko,en,ja,zh)[lang];
 type Fit=Awaited<ReturnType<typeof inspectMenu>>;
 const [last,setLast]=useState<{html:string;css:string;fit:Fit|null}|null>(null);
 useEffect(()=>{
  let active=true;
  const timer=window.setTimeout(async()=>{
   const fit=await inspectMenu(html,css).catch(()=>null);
   if(active)setLast({html,css,fit});
  },250);
  return ()=>{active=false;window.clearTimeout(timer);};
 },[html,css]);
 const fit=last?.html===html&&last.css===css?last.fit:undefined;
 return <div className="menu-fit" data-testid="menu-fit" role="status">
  {!fit?(fit===null?tr('화면을 읽지 못했어요.','Preview unavailable.','画面を読み込めません。','无法读取预览。'):tr('화면 확인 중…','Measuring…','確認中…','正在测量…')):<>
   <span data-ok={!fit.overflow&&fit.visible}>360px · {fit.overflow
    ?tr(`오른쪽으로 ${fit.overflow}px 넘침`,`${fit.overflow}px off the right edge`,`右に${fit.overflow}pxはみ出しています`,`右侧超出 ${fit.overflow}px`)
    :fit.visible?tr('메뉴 3개와 버튼이 보여요','All 3 drinks and buttons fit','3品とボタンが見えます','三款饮品和按钮均可见')
    :tr('음료 이름과 주문 버튼을 확인해요','Check drink names and order buttons','商品名と注文ボタンを確認','请检查饮品名称和下单按钮')}</span>
   <span data-ok={fit.row}>1024px · {fit.row?tr('세 메뉴가 한 줄이에요','Three drinks in one row','3品が横一列です','三款饮品在同一行'):tr('버튼까지 세 메뉴를 한 줄에 배치해요','Fit all three drinks and buttons in one row','ボタンも含めて3品を横一列に','请将三款饮品及按钮排成一行')}</span>
  </>}
 </div>;
}
