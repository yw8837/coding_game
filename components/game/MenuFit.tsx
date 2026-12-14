'use client';
import {useEffect,useState} from 'react';
import {useLanguage} from '@/lib/game/i18n';
import {inspectMenu,type MenuInspection} from '@/lib/game/preview';
import styles from './MenuFit.module.css';
import {localizedCopy} from '@/lib/game/zh';

/** Debounced, source-keyed measurements: never display a result from an older draft. */
export function useMenuInspection(html?:string,css?:string){
 const [last,setLast]=useState<{html:string;css:string;fit:MenuInspection|null}|null>(null);
 useEffect(()=>{
  if(html===undefined||css===undefined)return;
  let active=true;
  const timer=window.setTimeout(async()=>{
   const fit=await inspectMenu(html,css).catch(()=>null);
   if(active)setLast({html,css,fit});
  },250);
  return ()=>{active=false;window.clearTimeout(timer);};
 },[html,css]);
 return last?.html===html&&last?.css===css?last?.fit:undefined;
}

export function MenuFit({html,css}:{html:string;css:string}){
 const lang=useLanguage();
 const tr=(ko:string,en:string,ja:string,zh:string)=>localizedCopy(ko,en,ja,zh)[lang];
 const fit=useMenuInspection(html,css);
 return <div className={'menu-fit '+styles.comparison} data-testid="menu-fit" role="status" aria-live="polite" aria-atomic="true" aria-busy={fit===undefined}>
  {!fit?<span>{fit===null?tr('화면을 읽지 못했어요.','Preview unavailable.','画面を読み込めません。','无法读取预览。'):tr('화면 확인 중…','Measuring…','確認中…','正在测量…')}</span>:<>
   <div className={styles.heading}><strong>{tr('같은 코드, 다른 화면','Same code. Two screens.','同じコード、違う画面','相同代码，不同屏幕')}</strong><small>{tr('실제 화면 너비 측정','Measured screen widths','実際の画面幅を測定','实际屏幕宽度测量')}</small></div>
   <div className={styles.screens}>
    {[fit.phone,fit.desktop].map((screen,index)=>{
     const phone=index===0,ok=phone?!fit.overflow&&fit.visible:fit.row;
     const extent=Math.max(screen.width,screen.scrollWidth,...screen.boxes.map(box=>box.left+box.width));
     const edge=screen.width/extent*100;
     const rows=[...new Set(screen.boxes.map(box=>Math.round(box.top/2)*2))].sort((a,b)=>a-b);
     return <div className={styles.screen} key={screen.width} data-testid={phone?'menu-fit-phone':'menu-fit-desktop'}>
      <div className={styles.screenHeading}><b>{phone?tr('휴대폰','Phone','スマホ','手机'):tr('PC','Desktop','PC','电脑')} · {screen.width}px</b><span data-ok={ok}>{phone
       ?fit.overflow?tr(`오른쪽 ${fit.overflow}px 잘림`,`${fit.overflow}px clipped on the right`,`右端が${fit.overflow}px見切れ`,`右侧截断 ${fit.overflow}px`)
        :fit.visible?tr('메뉴와 버튼이 모두 보여요','All drinks and buttons fit','メニューとボタンが全部見える','菜单和按钮均可见'):tr('이름과 버튼을 확인해요','Check names and buttons','名前とボタンを確認','检查名称和按钮')
       :fit.row?tr('세 메뉴가 한 줄이에요','Three drinks in one row','3品が横一列','三款饮品排成一行'):tr('세 메뉴와 버튼을 한 줄로','Fit all drinks and buttons in one row','3品とボタンを横一列に','将菜单和按钮排成一行')}</span></div>
      <div className={styles.track} aria-hidden="true">
       <div className={styles.inside} style={{width:edge+'%'}}/>
       {edge<100&&<div className={styles.outside} style={{left:edge+'%'}}/>}
       {screen.boxes.map((box,i)=><span className={styles.card} key={i} data-clipped={box.left<0||box.left+box.width>screen.width+1}
        style={{left:Math.max(0,box.left)/extent*100+'%',width:Math.max(0,box.width)/extent*100+'%',top:4+Math.min(2,rows.indexOf(Math.round(box.top/2)*2))*6}}>
        {i+1}<small>{box.name}</small>
       </span>)}
       <div className={styles.boundary} style={{left:edge+'%'}}><span>{screen.width}px</span></div>
      </div>
      <small className={styles.dimensions}>{tr('화면','Screen','画面','屏幕')} {screen.width}px <span aria-hidden="true">/</span> {tr('내용','Content','内容','内容')} {screen.scrollWidth}px</small>
     </div>;
    })}
   </div>
   <p className={styles.effect} data-testid="menu-fit-effect">{fit.overflow
    ?tr(`내용 ${fit.phone.scrollWidth}px > 화면 360px → 빗금만큼 메뉴가 잘려요.`,`Content ${fit.phone.scrollWidth}px > screen 360px → striped menu area is clipped.`,`内容${fit.phone.scrollWidth}px > 画面360px → 斜線部分が見切れます。`,`内容 ${fit.phone.scrollWidth}px > 屏幕 360px → 斜线部分被截断。`)
    :fit.visible&&fit.row?tr('너비 수정 → 휴대폰은 모두 보이고, PC는 한 줄!','Width changed → all fit on the phone, one row on desktop.','幅を修正 → スマホは全部表示、PCは横一列！','调整宽度 → 手机完整显示，电脑保持一行！')
    :tr('이름·버튼이 모두 보이나요? PC의 한 줄 배치도 확인해요.','Check all names and buttons, and one row on desktop.','名前・ボタンと、PCの横一列を確認しよう。','检查名称、按钮及电脑上的一行布局。')}</p>
  </>}
 </div>;
}
