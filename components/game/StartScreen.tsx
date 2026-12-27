'use client';
import {localizedCopy} from '@/lib/game/zh';
import {useEffect,useRef,useState,type KeyboardEvent} from 'react';
import {ArrowRight,Film,Play,RotateCcw,Settings2} from 'lucide-react';
import {DemoStoreLink} from './DemoStoreLink';
import {type Language} from '@/lib/game/i18n';
import Image from 'next/image';
import {TitleWorkspace} from './TitleWorkspace';
import '@/app/title-screen.css';
export function TitleScreen({demo=false,hasSave,language,onStart,onSettings,onNew,loading=false,unavailable=false,paused=false}:{demo?:boolean;hasSave:boolean;language:Language;onStart:()=>void;onSettings:()=>void;onNew:()=>void;loading?:boolean;unavailable?:boolean;paused?:boolean}){
 const [ready,setReady]=useState(false);
 // The title is a continuous ambient scene; gameplay motion preferences stay separate.
 const animate=ready;
 const start=useRef<HTMLButtonElement>(null),resume=useRef<HTMLButtonElement>(null),room=useRef<HTMLDivElement>(null);
 const frame=useRef(0);
 const tr=(ko:string,en:string,ja:string,zh?:string)=>localizedCopy(ko,en,ja,zh)[language];
 // eslint-disable-next-line react-hooks/set-state-in-effect -- Gate controls until hydration and save loading finish.
 useEffect(()=>{setReady(true);return()=>cancelAnimationFrame(frame.current);},[]);
 useEffect(()=>{
  if(!ready||loading||unavailable)return;
  const focus=requestAnimationFrame(()=>(hasSave?resume:start).current?.focus());
  return()=>cancelAnimationFrame(focus);
 },[ready,loading,hasSave,unavailable]);
 const moveRoom=(x:number,y:number)=>{
  cancelAnimationFrame(frame.current);
  frame.current=requestAnimationFrame(()=>{
   room.current?.style.setProperty('--room-x',x.toFixed(2)+'px');
   room.current?.style.setProperty('--room-y',y.toFixed(2)+'px');
  });
 };
 const navigate=(event:KeyboardEvent<HTMLElement>)=>{
  if(!['ArrowDown','ArrowUp','Home','End'].includes(event.key))return;
  const buttons=Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'));
  const index=buttons.indexOf(document.activeElement as HTMLButtonElement);
  const next=event.key==='Home'?0:event.key==='End'?buttons.length-1:(index+(event.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length;
  event.preventDefault();buttons[next]?.focus();
 };
 const preparing=!ready||loading;
 const blocked=preparing||unavailable;
 return <section suppressHydrationWarning className="pc-title-screen title-home" lang={language} aria-busy={preparing} data-no-translate data-paused={paused} data-motion={animate?'animated':'still'} aria-label={tr('타이틀 화면','Title screen','タイトル画面')} onPointerMove={event=>{
  if(!animate||paused||event.pointerType!=='mouse'||window.matchMedia('(pointer: coarse)').matches)return;
  const bounds=event.currentTarget.getBoundingClientRect();
  moveRoom((event.clientX/bounds.width-.5)*-16,(event.clientY/bounds.height-.5)*-10);
 }} onPointerLeave={()=>moveRoom(0,0)}>
  <div ref={room} className="title-room"><TitleWorkspace paused={paused||!animate}/></div>
  <div className="title-home-content">
   <h1 className="title-home-logo" aria-label="Localhost Hero">
    <Image unoptimized src="/game-art/localhost-hero.png" width={1280} height={636} alt="Localhost Hero" loading="eager" fetchPriority="high"/>
   </h1>
   <p className="title-home-description">{demo
    ?tr('카페가 곧 문을 열어요. 손님이 첫 주문을 넣을 수 있게 메뉴판과 계산대를 고쳐 주세요.','The café opens soon. Fix the menu and the checkout before the first order comes in.','もうすぐカフェが開店。最初の注文に間に合うようにメニューとレジを直そう。','咖啡馆快开门了。在第一笔订单到来前，修好菜单和收银台。')
    :tr('첫 의뢰는 동네 카페의 고장 난 메뉴판. 이웃의 문제를 하나씩 풀고 내 손으로 만든 사이트를 동네에 공개하세요.','Fix a café’s broken menu. Take on jobs around town, then launch your own site.','最初の依頼はカフェのメニュー修理。ご近所の困りごとを解決して、いつか自分のサイトを街に公開しよう。','第一份委托是修好咖啡馆的菜单。帮邻居们解决难题，最后在街区发布自己的网站。')
   }</p>
   <nav className="title-home-menu" aria-label={tr('메인 메뉴','Main menu','メインメニュー')} onKeyDown={navigate}>
    <button type="button" ref={start} data-testid="title-new" className={!hasSave?'pc-play':undefined} disabled={blocked} onClick={onNew}><Play aria-hidden="true"/><span>{tr('새로 시작','New game','はじめから')}</span>{!hasSave&&<ArrowRight aria-hidden="true"/>}</button>
    <button type="button" ref={resume} data-testid="title-continue" className={hasSave?'pc-play':undefined} disabled={blocked||!hasSave} onClick={onStart}><RotateCcw aria-hidden="true"/><span>{tr('이어하기','Continue','つづきから')}</span>{hasSave?<ArrowRight aria-hidden="true"/>:<small>{tr('저장 없음','No save','セーブなし')}</small>}</button>
    <button type="button" data-testid="title-settings" disabled={preparing} onClick={onSettings}><Settings2 aria-hidden="true"/><span>{tr('설정','Settings','設定')}</span></button>
   </nav>
   {demo&&<div className="title-demo-links">
    <a data-testid="title-trailer" href={`${language==='ko'?'/about':'/about/'+language}#trailer-title`}>
     <Film size={16} aria-hidden="true"/>{tr('플레이 영상','Trailer','プレイ映像','实机视频')}
    </a>
    <DemoStoreLink language={language} campaign="demo_title" className="title-steam-link"/>
   </div>}
   <p className="title-home-status" role="status">{!ready?tr('게임 준비 중…','Preparing the game…','ゲームを準備中…','正在准备游戏…'):loading?tr('저장 기록 불러오는 중…','Loading your save…','セーブを読み込み中…'):hasSave&&!unavailable?tr('진행 상황은 자동으로 저장됩니다.','Your progress saves automatically.','進行状況は自動で保存されます。'):''}</p>
  </div>
 </section>;
}
