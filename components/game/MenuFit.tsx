'use client';
import {useEffect,useState} from 'react';
import {useLanguage} from '@/lib/game/i18n';
import {inspectMenu,type MenuInspection,type CafePhoneWidth} from '@/lib/game/preview';
import styles from './MenuFit.module.css';
import {localizedCopy} from '@/lib/game/zh';

/** Debounced, source-keyed measurements: never display a result from an older draft. */
export function useMenuInspection(html?:string,css?:string,width:CafePhoneWidth=360){
 const lang=useLanguage();
 const [last,setLast]=useState<{html:string;css:string;lang:typeof lang;width:CafePhoneWidth;fit:MenuInspection|null}|null>(null);
 useEffect(()=>{
  if(html===undefined||css===undefined)return;
  let active=true;
  const timer=window.setTimeout(async()=>{
   const fit=await inspectMenu(html,css,lang,width).catch(()=>null);
   if(active)setLast({html,css,lang,width,fit});
  },250);
  return ()=>{active=false;window.clearTimeout(timer);};
 },[html,css,lang,width]);
 const sameMenu=last?.html===html&&last?.lang===lang;
 const fit=sameMenu&&last.css===css&&last.width===width?last.fit:undefined;
 return {fit,previousDrinks:sameMenu?last.fit?.phone.boxes:undefined};
}

export function MenuFitNote({fit,draft,comparing=false}:{fit:MenuInspection;draft:boolean;comparing?:boolean}){
 const lang=useLanguage();
 const tr=(ko:string,en:string,ja:string,zh:string)=>localizedCopy(ko,en,ja,zh)[lang];
 const {room}=fit.phone;
 if(fit.overflow&&room&&room.available>0&&room.grid>room.available){
  const {left,right,available,grid,start,end}=room;
  const atEdge=start>0&&start+grid===end&&end===fit.phone.scrollWidth;
  const insets=left+right===fit.phone.width-available&&left+right>0;
  return <>
   {atEdge&&<span className={styles.cause} data-testid="menu-fit-edge">
    {tr('메뉴 오른쪽 끝','Right edge of menu','メニューの右端','菜单右边缘')}{' '}
    <b>{start} + {grid} = {end}px</b>{' > '}{tr('화면','screen','画面幅','屏幕宽度')} {fit.phone.width}px
   </span>}
   {insets?tr('여백을 빼면','After padding','余白を引くと','扣除内边距后'):tr('메뉴 자리','Space for menu','メニューの枠','菜单可用宽度')}{' '}
   <b data-testid="menu-fit-space">{insets&&`${fit.phone.width} − ${left} − ${right} = `}{available}px</b>
   {atEdge?null:<> · {tr('현재 메뉴','Menu','今のメニュー','当前菜单')} <b>{grid}px</b></>}
  </>;
 }
 if(fit.overflow)return <>{tr('화면보다 넓은 부분을 찾아보세요.','Look for content wider than the screen.','画面より幅が広い部分を探そう。','检查哪里比屏幕更宽。')} {fit.phone.scrollWidth}px &gt; {fit.phone.width}px</>;
 const issue=fit.phone.issue??fit.desktop.issue;
 if(issue==='narrow'){
  const card=Math.floor(Math.min(...fit.desktop.boxes.map(box=>box.width)));
  return <>{tr('PC의 가장 좁은 카드','Narrowest desktop card','PCでいちばん狭いカード','电脑上最窄的卡片')} <b>{card}px &lt; 150px</b> · {tr('화면이 커지면 메뉴도 넓어져야 해요.','Let the menu grow on wider screens.','画面に合わせてメニューも広げよう。','让菜单随屏幕变宽。')}</>;
 }
 if(issue==='target')return tr('세 버튼을 모두 누를 수 있어야 해요. 최소 44 × 44px.','Each of the three buttons needs a 44 × 44px tap area.','3つのボタンをそれぞれ44 × 44px以上にしよう。','三个按钮的点击区域都要至少 44 × 44px。');
 if(issue==='overlap')return tr('이름과 버튼 사이를 띄워 주세요.','Leave space between names and buttons.','商品名とボタンの間を空けよう。','请给名称和按钮留出间距。');
 if(!issue)return <span className={styles.ready} data-testid="menu-fit-ready" data-draft={draft}>
  {fit.phone.width!==360?tr('연습 화면에 맞아요. 손님 화면도 확인해 보세요.','Looks good here. Try the customer’s phone too.','この幅では大丈夫。お客さんのスマホも見てみよう。','这个宽度没问题。再看看顾客的手机吧。')
   :comparing?tr('두 화면에 맞아요. 초안과 비교해 보세요.','Fits both screens. Compare it with your draft.','両方に収まります。下書きと比べてみよう。','两个屏幕均适配。再看看草稿有什么不同。')
   :draft?tr('초안이 두 화면에 맞아요. 음료를 담아 보고 저장하세요.','The draft fits both. Try adding a drink, then save.','下書きは両方に収まったよ。ドリンクを追加してみて、保存しよう。','草稿适配了两个屏幕。试着加入一杯饮品，然后保存。')
   :tr('저장한 메뉴가 두 화면에 맞아요. 결과 검사를 눌러 보세요.','Your saved menu fits both. Run the check.','保存したメニューは両方に収まったよ。「結果を検査」を押そう。','保存的菜单适配了两个屏幕。点击检查结果。')}
 </span>;
 return tr('각 음료의 이름과 버튼, PC에서 한 줄 배치를 확인해요.','Check each name and button, and one row on desktop.','商品名とボタン、PCでの横一列を確認しよう。','检查每个名称和按钮，电脑上应排成一行。');
}

export function MenuFit({html,css,width=360,draft,comparing}:{html:string;css:string;width?:CafePhoneWidth;draft:boolean;comparing:boolean}){
 const lang=useLanguage();
 const tr=(ko:string,en:string,ja:string,zh:string)=>localizedCopy(ko,en,ja,zh)[lang];
 const {fit}=useMenuInspection(html,css,width);
 return <div className={'menu-fit '+styles.comparison} data-testid="menu-fit" data-version={comparing?'comparison':draft?'draft':'saved'} role="status" aria-live="polite" aria-atomic="true" aria-busy={fit===undefined}>
  {!fit?<span>{fit===null?tr('화면을 읽지 못했어요.','Preview unavailable.','画面を読み込めません。','无法读取预览。'):tr('화면 확인 중…','Measuring…','確認中…','正在测量…')}</span>:<>
   <div className={styles.heading}><strong>{tr('같은 코드, 다른 화면','Same code. Two screens.','同じコード、違う画面','相同代码，不同屏幕')}</strong><small>{width===360?tr('손님 화면','Customer devices','お客さんの画面','顾客屏幕'):tr('추가 실험 · 검사는 360px와 PC','Extra test · Graded at 360px and desktop','追加テスト・判定は360pxとPC','额外实验 · 检查以 360px 和电脑为准')}</small></div>
   <div className={styles.screens}>
    {[fit.phone,fit.desktop].map((screen,index)=>{
     const phone=index===0,ok=phone?!fit.overflow&&fit.visible:fit.row;
     const extent=Math.max(screen.width,screen.scrollWidth,...screen.boxes.map(box=>box.left+box.width));
     const edge=screen.width/extent*100;
     const rows=[...new Set(screen.boxes.map(box=>Math.round(box.top/2)*2))].sort((a,b)=>a-b);
     return <div className={styles.screen} key={screen.width} data-testid={phone?'menu-fit-phone':'menu-fit-desktop'}>
      <div className={styles.screenHeading}><b>{comparing&&<>{tr('저장본','Saved','保存版','已保存')} · </>}{phone?tr('휴대폰','Phone','スマホ','手机'):tr('PC','Desktop','PC','电脑')} · {screen.width}px</b><span data-ok={ok}>{phone
       ?fit.overflow?tr(`오른쪽 ${fit.overflow}px 잘림`,`${fit.overflow}px clipped on the right`,`右端が${fit.overflow}px見切れ`,`右侧截断 ${fit.overflow}px`)
        :fit.visible?tr('메뉴와 버튼이 모두 보여요','All drinks and buttons fit','メニューとボタンが全部見える','菜单和按钮均可见'):tr('이름과 버튼을 확인해요','Check names and buttons','名前とボタンを確認','检查名称和按钮')
       :fit.desktop.issue==='narrow'?tr('카드 폭 부족','Cards too narrow','カードの幅が不足','卡片太窄')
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
   <p className={styles.effect} data-testid="menu-fit-effect"><MenuFitNote fit={fit} draft={draft} comparing={comparing}/></p>
  </>}
 </div>;
}
