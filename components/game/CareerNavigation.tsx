'use client';

import {useLayoutEffect,useRef} from 'react';
import {Lock} from 'lucide-react';
import {useLanguage} from '@/lib/game/i18n';
import {localizedCopy} from '@/lib/game/zh';
import type {GameState} from '@/lib/game/engine';
import type {CareerJob} from '@/lib/game/career-content';
import {careerUnlocked} from '@/lib/game/career';
import {careerRouteReady,districtProgress} from '@/lib/game/career-progress';
import {districtGoal,DISTRICT_NAMES} from '@/lib/game/district-copy';
import {isDemoCafeComplete} from '@/lib/game/edition';

type NavPage='map'|'portfolio'|'tools'|'ending';
type Props={
 state:GameState;
 jobs:readonly CareerJob[];
 demo:boolean;
 view:string;
 selected:string;
 listOpen:boolean;
 onPage:(page:NavPage)=>void;
 onSelect:(id:string)=>void;
};

export function CareerNavigation({state,jobs,demo,view,selected,listOpen,onPage,onSelect}:Props){
 const lang=useLanguage();
 const tr=(ko:string,en:string,ja:string,zh:string)=>localizedCopy(ko,en,ja,zh)[lang];
 const {completed,ending}=state.gameplay.career;
 const list=useRef<HTMLDivElement>(null);
 const current=useRef<HTMLButtonElement>(null);
 // A keyboard or map selection may be well outside the sidebar's scrollport.
 // Reveal it without recentering the customer's evidence in the main pane.
 useLayoutEffect(()=>{
  const panel=list.current,button=current.current;
  if(!panel||!button||!panel.clientHeight)return;
  const visible=panel.getBoundingClientRect(),item=button.getBoundingClientRect();
  const scale=visible.height/panel.clientHeight;
  if(item.top<visible.top)panel.scrollTop-=(visible.top-item.top)/scale;
  else if(item.bottom>visible.bottom)panel.scrollTop+=(item.bottom-visible.bottom)/scale;
 },[selected,view,listOpen]);

 return <nav id="career-job-list" className="career-job-list" aria-label={tr('경력 의뢰 목록','Career jobs','仕事の依頼一覧','委托列表')}>
  {!demo&&<div className="career-links">
   <button type="button" data-testid="career-map-button" aria-pressed={view==='map'} onClick={()=>onPage('map')}>
    {tr('동네 지도','Map','まちの地図','街区地图')}
   </button>
   <button type="button" data-testid="career-portfolio-button" aria-pressed={view==='portfolio'} onClick={()=>onPage('portfolio')}>
    {tr('전달함','Delivered','納品済み','已交付')} <span>{completed.length}</span>
   </button>
   <button type="button" data-testid="career-tools-button" aria-pressed={view==='tools'} onClick={()=>onPage('tools')}>
    {tr('작업실 도구','Tools','工房の道具','工作室工具')}
   </button>
   <button type="button" data-testid="career-record-button" aria-pressed={view==='ending'} onClick={()=>onPage('ending')}>
    {tr('경력 기록','Career','仕事の記録','职业记录')}
    {careerRouteReady(completed)&&!ending&&<span className="career-new">{tr('새 이야기','New','新着','新篇章')}</span>}
   </button>
  </div>}
  <div ref={list} className="career-job-sections">
   {(demo?[1] as const:[1,2,3] as const).map(act=>{
    const progress=districtProgress(completed,act);
    const locked=!demo&&!!progress.blockedBy&&state.gameplay.openingCelebrated;
    const group=jobs.filter(item=>item.act===act);
    const earned=demo?Number(completed.includes(group[0]?.id)):progress.earned;
    return <section key={act}>
     <h2><span>{act}</span>{DISTRICT_NAMES[act-1][lang]}
      <small data-testid={'career-meter-'+act}>{earned} / {demo?1:progress.target}</small>
     </h2>
     {locked&&<p className="career-unlock-note" id={'career-lock-'+act}>{districtGoal(completed,act)[lang]}</p>}
     {group.map(item=>{
      const done=completed.includes(item.id),open=demo?isDemoCafeComplete(state):careerUnlocked(state,item);
      const active=view==='job'&&selected===item.id;
      return <button type="button" key={item.id} ref={active?current:null} data-testid={'career-job-'+item.id}
       aria-current={active?'page':undefined} aria-describedby={locked?'career-lock-'+act:undefined}
       className={(done?'delivered ':'')+(open?'':'locked')} onClick={()=>onSelect(item.id)}>
       <span className="career-job-number">
        {done?'✓':open?String(jobs.indexOf(item)+1).padStart(2,'0'):<Lock size={13} aria-label={tr('잠김','Locked','未解放','未解锁')}/>}
       </span>
       <span>
        <strong>{item.title[lang]}</strong>
        <small>{done?tr('전달 완료','Delivered','提出済み','已交付'):item.client[lang]}</small>
       </span>
      </button>;
     })}
    </section>;
   })}
  </div>
 </nav>;
}
