'use client';

import {useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {previewDocument,type CafePhoneWidth} from '@/lib/game/preview';
import type {Files} from '@/lib/game/engine';
import {useMenuInspection} from './MenuFit';
import styles from './MenuFit.module.css';
import {useLanguage} from '@/lib/game/i18n';
import {localizedCopy} from '@/lib/game/zh';

/** Change the real viewport for an experiment. Shrinking the game window only scales the picture. */
export function CafePhone({files,initial=false,draft=false,focusMenu=false,width=360,onWidth,investigate,onCompare}:{
 investigate?:(part:'sign'|'size')=>void;
 onCompare?:(showSaved:boolean)=>void;
 files:Files;initial?:boolean;draft?:boolean;focusMenu?:boolean;width?:CafePhoneWidth;onWidth?:(width:CafePhoneWidth)=>void;
}){
 const lang=useLanguage();
 const tr=(ko:string,en:string,ja:string,zh:string)=>localizedCopy(ko,en,ja,zh)[lang];
 const screen=useRef<HTMLDivElement>(null);
 const [drink,setDrink]=useState(0);
 const html=files['index.html']??'',css=files['style.css']??'';
 const content=useMemo(()=>previewDocument({'index.html':html,'style.css':css},lang,focusMenu?{drink}:undefined),[html,css,lang,focusMenu,drink]);
 const studying=initial||!!investigate;
 const measure=focusMenu||studying;
 const {fit,previousDrinks}=useMenuInspection(measure?html:undefined,measure?css:undefined,width);
 const scaled=(px:number)=>'calc(var(--phone-scale,1) * '+Math.max(0,px)+'px)';
 const drinks=fit===undefined?previousDrinks:fit?.phone.boxes;
 const canBrowse=focusMenu&&drinks?.length===3&&drinks.every(box=>box.height>0);
 const target=canBrowse?drinks[drink]:undefined;
 const chooseDrink=(index:number)=>{
  setDrink(index);
  // Only an explicit inspection can scroll the window. Typing must never move the editor.
  screen.current?.scrollIntoView({block:'nearest',inline:'nearest'});
 };
 // Keep the last picture position while the next draft is being measured.
 // Pan before the new iframe paints. Showing the old offset even for one frame
 // can put the next pointer press on the wrong drink during a quick switch.
 useLayoutEffect(()=>{
  if(!focusMenu)screen.current?.style.setProperty('--phone-offset','0px');
  else if(fit){
   const top=target?.top??fit.phone.menuTop??0;
   screen.current?.style.setProperty('--phone-offset',Math.max(0,top-12)+'px');
  }
 },[fit,focusMenu,target]);
 useEffect(()=>{
  const el=screen.current;
  if(!el)return;
  const observer=new ResizeObserver(([entry])=>{
   if(entry.contentRect.width>0)el.style.setProperty('--phone-scale',String(Math.min(1,entry.contentRect.width/width)));
  });
  observer.observe(el);
  return ()=>observer.disconnect();
 },[width]);
 const label=initial?tr('손님이 보낸 화면','Customer photo','お客さんの画面','顾客发来的画面')
  :draft?tr('초안 미리보기','Draft preview','下書きプレビュー','草稿预览')
  :tr('저장한 화면','Saved preview','保存した画面','已保存的预览');
 const version=onCompare
  ?<span className={styles.versions} role="group" aria-label={tr('두 화면 비교','Compare previews','プレビューを比較','对比预览')}>
    <button type="button" data-testid="phone-show-saved" aria-pressed={!draft} onClick={()=>onCompare(true)}>
     {tr('저장본','Saved','保存版','已保存')}
    </button>
    <button type="button" data-testid="phone-show-draft" aria-pressed={draft} onClick={()=>onCompare(false)}>
     {tr('초안','Draft','下書き','草稿')}
    </button>
   </span>
  :<span className={styles.versions}>{label}</span>;
 return <div className={'coach-phone '+styles.phone} style={width===360?undefined:{width:width+12}}>
  {focusMenu&&onWidth?<div className={styles.phoneBar}>
   {version}
   <div role="group" aria-label={tr('휴대폰 폭 바꿔 보기','Try a different phone width','スマホの幅を変えてみる','切换手机宽度')}>
    {([320,360,414] as const).map(size=>{
     const client=size===360?tr('손님','Client','お客様','顾客'):undefined;
     const label=client?`${client} ${size}px`:undefined;
     return <button type="button" key={size} data-testid={'phone-width-'+size}
      title={label} aria-label={label} aria-pressed={width===size} onClick={()=>onWidth(size)}>
      {client&&<span className={styles.clientPrefix}>{client} </span>}{size}px
     </button>;
    })}
   </div>
  </div>:studying?<span>{label} · {width}px</span>
   :<div className={styles.phoneBar}>{version}<span>{width}px</span></div>}
  {focusMenu&&<p className={styles.edgeCaption} aria-busy={fit===undefined}
   data-testid={fit?'coach-phone-fit':undefined} data-ok={fit?!fit.overflow&&fit.visible:undefined}>
   {width!==360&&<strong data-testid="phone-experiment">{tr('연습용 · 360px로 검사','Trial · Graded at 360px','練習用・判定は360px','试验 · 按 360px 检查')}</strong>}
   {fit===null?tr('미리보기를 확인할 수 없어요.','Preview unavailable.','プレビューを表示できません。','无法显示预览。')
    :fit===undefined?tr('메뉴 크기 확인 중…','Measuring the menu…','メニューの幅を確認中…','正在检查菜单宽度…')
   :fit.overflow?tr(`여기가 화면 끝 → 오른쪽 ${fit.overflow}px의 메뉴가 잘려요.`,`Screen edge → ${fit.overflow}px of the menu is clipped on the right.`,`ここが画面の端 → 右側の${fit.overflow}pxが見切れています。`,`屏幕边缘 → 右侧 ${fit.overflow}px 的菜单被截断。`)
    :fit.visible?tr('메뉴 이름과 주문 버튼이 화면 안에 들어왔어요.','Drink names and order buttons now fit the screen.','商品名と注文ボタンが画面に収まりました。','饮品名称和下单按钮已完整显示。')
    :tr('화면 끝까지 음료 이름과 주문 버튼을 확인해요.','Check every drink name and order button at the edge.','端まで商品名と注文ボタンを確認しよう。','请检查屏幕边缘的饮品名称和下单按钮。')}
  </p>}
  {canBrowse&&<div className={styles.drinkRail} role="toolbar" data-testid="phone-drinks"
   aria-label={tr('메뉴에서 음료 찾아보기','Find a drink on the menu','メニューでドリンクを探す','查看菜单上的饮品')}>
   {drinks.map((box,i)=>{
    const name=box.name||tr('음료','Drink','ドリンク','饮品')+' '+(i+1);
    return <button key={i} type="button" title={name} data-testid={'phone-drink-'+i}
     aria-pressed={i===drink} tabIndex={i===drink?0:-1} onClick={()=>chooseDrink(i)}
     onKeyDown={event=>{
      const next=event.key==='ArrowRight'?(i+1)%3:event.key==='ArrowLeft'?(i+2)%3:
       event.key==='Home'?0:event.key==='End'?2:null;
      if(next===null)return;
      event.preventDefault();
      chooseDrink(next);
      event.currentTarget.parentElement?.querySelectorAll('button')[next]?.focus({preventScroll:true});
     }}>{name}</button>;
   })}
  </div>}
  <div className={'coach-phone-viewport '+styles.viewport} ref={screen} data-menu-focused={focusMenu&&!!fit}>
   <iframe key={focusMenu?drink:'page'} className={'coach-saved-preview '+(focusMenu?styles.focusedPreview:'')} data-testid={initial?'customer-before-screen':'coach-saved-preview'}
    style={{width,minWidth:width}} inert={studying} data-draft={draft} title={label} sandbox="" srcDoc={content}/>
   {fit&&fit.overflow>0&&(focusMenu||studying)&&<div className={styles.edge} aria-hidden="true" data-testid="coach-overflow-edge"
    style={studying?{top:scaled(fit.phone.menuTop??0)}:undefined}/>}
   {investigate&&fit?.phone.heading&&<button type="button" className={styles.spot} data-testid="phone-investigate-sign"
    style={{top:scaled(fit.phone.heading.top-4),height:scaled(fit.phone.heading.height+8)}}
    aria-label={tr('가게 이름 조사하기','Inspect the shop name','店名を調べる','检查店名')}
    onClick={()=>investigate('sign')}><span>A</span></button>}
   {investigate&&fit&&fit.phone.menuTop!==null&&<button type="button" className={styles.spot} data-testid="phone-investigate-menu"
    style={{top:scaled(fit.phone.menuTop),height:scaled(fit.phone.boxes[0].height)}}
    aria-label={tr('메뉴 가장자리 조사하기','Inspect the menu edge','メニューの端を調べる','检查菜单边缘')}
    onClick={()=>investigate('size')}><span>B</span></button>}
  </div>
 </div>;
}
