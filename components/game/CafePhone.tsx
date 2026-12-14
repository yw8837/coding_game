'use client';

import {useEffect,useRef} from 'react';
import {useMenuInspection} from './MenuFit';
import styles from './MenuFit.module.css';
import {useLanguage} from '@/lib/game/i18n';
import {localizedCopy} from '@/lib/game/zh';

/** Fit the 360px customer viewport into a small virtual window without reflowing its content. */
export function CafePhone({document:content,initial=false,draft=false,html,css,focusMenu=false}:{document:string;initial?:boolean;draft?:boolean;html?:string;css?:string;focusMenu?:boolean}){
 const lang=useLanguage();
 const tr=(ko:string,en:string,ja:string,zh:string)=>localizedCopy(ko,en,ja,zh)[lang];
 const screen=useRef<HTMLDivElement>(null);
 const fit=useMenuInspection(html,css);
 // Keep the last picture position while the next draft is being measured.
 // Move the picture, never the player's focus or the surrounding window.
 useEffect(()=>{
  if(!focusMenu)screen.current?.style.setProperty('--phone-offset','0px');
  else if(fit&&fit.phone.menuTop!==null)screen.current?.style.setProperty('--phone-offset',Math.max(0,fit.phone.menuTop-24)+'px');
 },[fit,focusMenu]);
 useEffect(()=>{
  const el=screen.current;
  if(!el)return;
  const observer=new ResizeObserver(([entry])=>{
   if(entry.contentRect.width>0)el.style.setProperty('--phone-scale',String(Math.min(1,entry.contentRect.width/360)));
  });
  observer.observe(el);
  return ()=>observer.disconnect();
 },[]);
 const label=initial?tr('손님이 보낸 화면','Customer photo','お客さんの画面','顾客发来的画面')
  :draft?tr('초안 미리보기','Draft preview','下書きプレビュー','草稿预览')
  :tr('저장한 화면','Saved preview','保存した画面','已保存的预览');
 return <div className={'coach-phone '+styles.phone}>
  <span>{label} · 360px{focusMenu?' · '+tr('메뉴 부분','Menu section','メニュー部分','菜单区域'):''}</span>
  <div className={'coach-phone-viewport '+styles.viewport} ref={screen} data-menu-focused={focusMenu&&!!fit}>
   <iframe className={'coach-saved-preview '+(focusMenu?styles.focusedPreview:'')} data-testid={initial?'customer-before-screen':'coach-saved-preview'}
    data-draft={draft} title={label} sandbox="" srcDoc={content}/>
   {focusMenu&&fit&&fit.overflow>0&&<div className={styles.edge} aria-hidden="true" data-testid="coach-overflow-edge"/>}
  </div>
  {focusMenu&&fit&&<p className={styles.edgeCaption} data-testid="coach-phone-fit" data-ok={!fit.overflow&&fit.visible}>
   {fit.overflow?tr(`여기가 화면 끝 → 오른쪽 ${fit.overflow}px의 메뉴가 잘려요.`,`Screen edge → ${fit.overflow}px of the menu is clipped on the right.`,`ここが画面の端 → 右側の${fit.overflow}pxが見切れています。`,`屏幕边缘 → 右侧 ${fit.overflow}px 的菜单被截断。`)
    :fit.visible?tr('메뉴 이름과 주문 버튼이 화면 안에 들어왔어요.','Drink names and order buttons now fit the screen.','商品名と注文ボタンが画面に収まりました。','饮品名称和下单按钮已完整显示。')
    :tr('화면 끝까지 음료 이름과 주문 버튼을 확인해요.','Check every drink name and order button at the edge.','端まで商品名と注文ボタンを確認しよう。','请检查屏幕边缘的饮品名称和下单按钮。')}
  </p>}
 </div>;
}
