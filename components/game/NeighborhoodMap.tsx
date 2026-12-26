'use client';
import {localizedCopy} from '@/lib/game/zh';
import {useLayoutEffect,useMemo,useRef,useState} from 'react';
import Image from 'next/image';
import {Check,Lock,ArrowRight,MapPin,Trophy} from 'lucide-react';
import {useLanguage,type Language} from '@/lib/game/i18n';
import {CAREER_JOBS,type CareerJob} from '@/lib/game/career-content';
import {districtProgress,careerRouteReady} from '@/lib/game/career-progress';
import {districtGoal,DISTRICT_NAMES} from '@/lib/game/district-copy';
import {careerFiles,careerUnlocked} from '@/lib/game/career';
import {mapLead} from '@/lib/game/free-play';
import {CAREER_TRACK_LABELS,careerExperience,careerSolvedWithCode,careerTags} from '@/lib/game/career-tags';
import type {GameState} from '@/lib/game/engine';

// Only pan the map's own horizontal scroller. scrollIntoView here also moves the job brief.
function useVisiblePin(selected:string){
 const active=useRef<HTMLButtonElement>(null);
 const frame=useRef<HTMLDivElement>(null);
 useLayoutEffect(()=>{
  const pin=active.current,scroller=frame.current;
  if(!pin||!scroller)return;
  const keepVisible=()=>{
   const {left,right}=pin.getBoundingClientRect();
   const bounds=scroller.getBoundingClientRect();
   const gap=6;
   if(left<bounds.left+gap)scroller.scrollLeft+=Math.floor(left-bounds.left-gap);
   else if(right>bounds.right-gap)scroller.scrollLeft+=Math.ceil(right-bounds.right+gap);
  };
  keepVisible();
  const resize=new ResizeObserver(keepVisible);
  resize.observe(scroller);
  if(pin.parentElement)resize.observe(pin.parentElement);
  return ()=>resize.disconnect();
 },[selected]);
 return {active,frame};
}

// Positions refer to the authored neighborhood illustration, in percentages.
const PLACES=[[8,53],[36,61],[16,57],[25,59],[45,68],[58,74],
 [68,32],[13,24],[31,19],[36,29],[46,20],[57,28],
 [62,9],[77,16],[93,22],[82,36],[91,42],[88,56]];

type Text=(ko:string,en:string,ja:string,zh?:string)=>string;
type Badge={key:string;tone:string;label:string;hint?:string};
function MapTag({badge}:{badge:Badge}){
 return <span className={'map-tag '+badge.tone} title={badge.hint}>{badge.tone==='js solved'&&<Check size={11} aria-hidden="true"/>}{badge.label}{badge.hint&&<span className="sr-only"> · {badge.hint}</span>}</span>;
}

import {labJob,type LabId} from '@/lib/game/code-lab';
import {labFollowUp} from '@/lib/game/lab-neighbors';
import './map-lab-invite.css';
import {cafeReturns} from '@/lib/game/neighborhood-followthrough';
import {RushInvite} from './CafeRush';
import './neighborhood-followthrough.css';

export function NeighborhoodMap({state,onSelect,onRelease,onCafe,onRush,onLab}:{state:GameState;onLab?:(id:LabId)=>void;onSelect:(id:string)=>void;onRelease:()=>void;onCafe?:()=>void;onRush?:()=>void}){
 const lang:Language=useLanguage(),tr:Text=(ko,en,ja,zh)=>localizedCopy(ko,en,ja,zh)[lang];
 const [suggested]=useState(()=>mapLead(state.gameplay.career)??CAREER_JOBS[0]);
 const [act,setAct]=useState(suggested.act),[selected,setSelected]=useState(suggested.id);
 const {active,frame}=useVisiblePin(selected);
 const request=useRef<HTMLDivElement>(null);
 // A list card can sit far below its brief. Reveal the new summary after React
 // lays it out, including a repeat click on the already selected client.
 const reveal=()=>request.current?.scrollIntoView({block:'nearest',inline:'nearest'});
 const revealPending=useRef(false);
 useLayoutEffect(()=>{
  if(!revealPending.current)return;
  revealPending.current=false;
  reveal();
 },[selected]);
 const preview=(id:string)=>{
  if(id===selected){reveal();return;}
  revealPending.current=true;
  setSelected(id);
 };
 const returns=useMemo(()=>cafeReturns(state),[state]);
 const career=state.gameplay.career,job=CAREER_JOBS.find(item=>item.id===selected)??suggested;
 const done=career.completed.includes(job.id),unlocked=careerUnlocked(state,job);
 const seen=careerExperience(career.completed);
 // Tags are display-only (CR-06); "new" hints appear once the player has a delivery to compare against.
 const badges=(item:CareerJob)=>{
  const tags=careerTags(item),delivered=career.completed.includes(item.id),solved=delivered&&careerSolvedWithCode(item.id,careerFiles(state,item.id));
  const fresh=!career.completed.length||delivered||!careerUnlocked(state,item)?null:!seen.tracks.has(tags.track)?tr('새 분야','New field','新しい分野'):tags.formats.some(format=>!seen.formats.has(format))?tr('새 형식','New format','新しい形式'):null;
  const list:Badge[]=[{key:'track',tone:'track track-'+tags.track,label:CAREER_TRACK_LABELS[tags.track][lang]},{key:'concept',tone:'concept',label:tags.concept[lang]},...tags.formats.map(format=>({key:format,tone:'format',label:format}))];
  if(tags.javascript)list.push({key:'js',tone:solved?'js solved':'js',label:'JS',hint:solved?tr('JavaScript로 직접 풀어 완수','Completed by writing JavaScript','JavaScriptを書いて完了'):tr('JavaScript로도 풀 수 있어요','Can also be solved in JavaScript','JavaScriptでも解けます')});
  if(fresh)list.push({key:'fresh',tone:'fresh',label:fresh});
  return {tags,list};
 };
 const selectedBadges=badges(job);
 const bonus=done?labFollowUp(job.id):null;
 const lab=bonus?labJob(bonus):null;
 const chooseDistrict=(value:CareerJob['act'])=>{
  setAct(value);
  const clients=CAREER_JOBS.filter(item=>item.act===value);
  setSelected((mapLead(career,value)??clients[0]).id);
 };
 const {blockedBy}=districtProgress(career.completed,act);
 const note=districtGoal(career.completed,act)[lang];
 return <section className="neighborhood-view" data-testid="neighborhood-map">
  <header>
   <div>
    <h2>{blockedBy?tr('다음 구역 미리보기','District preview','エリアの下見','街区预览'):tr('누구를 도울까요?','Who needs a hand?','誰を手伝いますか？','这次帮谁呢？')}</h2>
    <p aria-live="polite" data-testid="district-goal">{note}</p>
   </div>
   {onRush&&state.gameplay.openingCelebrated&&<RushInvite book={career.rush} onOpen={onRush}/>}
  </header>
  {careerRouteReady(career.completed)&&<div className="map-final-call"><div><strong>{career.release.published?tr('내 첫 1.0 배포 완료','Your first 1.0 is released','初めての1.0を公開しました'):tr('세 구역에서 경험을 쌓았어요. 이제 내 첫 프로젝트를 배포할 수 있어요.','Your route is complete. You can now release your own project.','3エリアで経験を積みました。自分の作品を公開できます。')}</strong></div><button className="primary-button" data-testid="map-final-project" onClick={onRelease}>{career.release.published?tr('마지막 편지 보기','View final letter','最後の手紙を見る'):tr('최종 프로젝트 열기','Open final project','最後の作品を開く')}<ArrowRight size={16}/></button></div>}
  <nav className="map-chapters" aria-label={tr('의뢰 지도 장 선택','Map chapter','マップの章を選択')}>
   {([1,2,3] as const).map(value=>{
    const progress=districtProgress(career.completed,value);
    return <button key={value} type="button" aria-pressed={act===value} onClick={()=>chooseDistrict(value)}>
     <span>{progress.blockedBy?<Lock size={13} aria-label={tr('아직 잠김','Locked','未解放','未解锁')}/>:!progress.needed?<Check size={16} aria-label={tr('목표 달성','Goal met','目標達成','已达标')}/>:value}</span>
     <b>{DISTRICT_NAMES[value-1][lang]}</b>
     <small data-testid={'district-meter-'+value}>{progress.earned} / {progress.target}</small>
    </button>;
   })}
  </nav>
  <div className="map-board">
   <div className="map-viewport">
    <div className="map-scroll" ref={frame} tabIndex={0} aria-label={tr('동네 지도 · 작은 화면에서는 옆으로 이동','Neighborhood map · scroll sideways on small screens','まちの地図 · 小さい画面では横にスクロール')}>
     <div className="map-canvas">
      <Image unoptimized src="/game-art/neighborhood.png" alt="" width={1672} height={941} loading="eager" decoding="sync" fetchPriority="high" draggable={false}/>
      {CAREER_JOBS.map((item,index)=>{
       if(item.act!==act)return null;
       const delivered=career.completed.includes(item.id),available=careerUnlocked(state,item);
       const current=selected===item.id;
       const status=delivered?tr('전달 완료','Delivered','提出済み'):available?tr('의뢰 보기','View request','依頼を見る'):tr('아직 잠김','Locked','未解放');
       return <button type="button" key={item.id} ref={current?active:null}
        data-testid={'map-pin-'+item.id} className={'map-pin '+(delivered?'delivered':available?'available':'locked')}
        style={{left:PLACES[index][0]+'%',top:PLACES[index][1]+'%'}}
        aria-pressed={current} aria-label={item.client[lang]+' · '+status} onClick={()=>preview(item.id)}>
        <span>{delivered?<Check size={20}/>:available?String(index+1).padStart(2,'0'):<Lock size={17}/>}</span>
       </button>;
      })}
     </div>
    </div>
    <div className="map-location" data-district={act} aria-hidden="true">
     <span><MapPin size={14}/>{String(CAREER_JOBS.indexOf(job)+1).padStart(2,'0')}</span>
     <b>{job.client[lang]}</b>
    </div>
   </div>
   <article className={'map-request '+(done?'delivered':'')} aria-live="polite">
    <div className="map-summary" ref={request}>
     <div><small>{job.client[lang]} · {done?tr('전달 완료','Delivered','提出済み'):`+${job.credits} cr · +${job.xp} XP`}</small><h3>{job.title[lang]}</h3><ul className="map-tags" aria-label={tr('의뢰 태그','Job tags','依頼のタグ')}>{selectedBadges.list.map(badge=><li key={badge.key}><MapTag badge={badge}/></li>)}</ul></div>
     <button type="button" className="primary-button" disabled={!unlocked} data-testid="map-open-request" onClick={()=>onSelect(job.id)}>{done?tr('작업 기록 보기','View your work','仕事の記録を見る'):tr('의뢰 열기','Open request','依頼を開く')}<ArrowRight size={17}/></button>
    </div>
    {unlocked?<p>{job.request[lang]}</p>:blockedBy?<button type="button" className="outline-button small map-return"
      data-testid="map-return-district" onClick={()=>chooseDistrict(blockedBy)}>
      {tr(blockedBy+'구역에서 고르기','Choose in District '+blockedBy,'エリア'+blockedBy+'で選ぶ','去第 '+blockedBy+' 区选择')}
     </button>:<p>{tr('먼저 모노 카페를 여세요.','Open Mono Cafe first.','まずモノカフェを開こう。','请先让莫诺咖啡馆开业。')}</p>}
   </article>
  </div>
  {onCafe&&returns.length>0&&<div className="cafe-return-invite"><p>{tr('지우의 초대: 고친 규칙으로 빵 주문이나 독서 모임 예약을 해 볼래요? 원하는 때 들러도 좋아요.','Jiwoo’s invitation: try a bread order or a reading-table reservation with your repaired rules. Visit whenever you like.','ジウからのお誘い：直したルールでパンの注文や読書会の席予約を試しませんか？好きな時に寄れます。','智友的邀请：用修好的规则试试点面包或预订读书会座位吧。想来时再来就好。')}</p><button type="button" className="outline-button" data-testid="map-cafe-return" onClick={onCafe}>{tr('선택 방문 · 모노 카페','Optional visit · Mono Cafe','寄り道 · モノカフェ','可选拜访 · 莫诺咖啡馆')}</button></div>}
  {lab&&onLab&&<div className="map-lab-invite" data-testid="map-lab-invite">
   <div><span>{tr('선택 연습 · 구역 진행과 별개','Optional practice · outside district progress','自由練習 · エリア進行と別','可选练习 · 不计入区域进度')}</span>
    <strong>{job.client[lang]} · {lab.title[lang]}</strong>
   </div>
   <button type="button" className="outline-button small" data-testid={'map-lab-'+lab.id} onClick={()=>onLab(lab.id)}>
    {state.gameplay.lab?.completed.includes(lab.id)?tr('내 풀이 다시 보기','Revisit my code','自分の解答を見る','回看我的代码'):tr('코딩 연습실 열기','Open coding lab','コード練習室を開く','打开代码实验室')} <ArrowRight size={15} aria-hidden/>
   </button>
  </div>}
  <div className="map-total" data-testid="map-client-count">
   <Trophy size={18} aria-hidden="true"/>{tr('완료한 동네 의뢰','Jobs delivered across town','まちで完了した依頼','全街区已完成委托')}
   <strong>{career.completed.length}<small> / {CAREER_JOBS.length}</small></strong>
  </div>
  <ul className="map-job-cards" aria-label={tr('이 구역의 의뢰 카드','Job cards in this district','このエリアの依頼カード')}>
   {CAREER_JOBS.map((item,index)=>{if(item.act!==act)return null;const delivered=career.completed.includes(item.id),available=careerUnlocked(state,item),{tags,list}=badges(item);return <li key={item.id}><button type="button" data-testid={'map-card-'+item.id} className={'map-job-card '+(delivered?'delivered':available?'available':'locked')} aria-pressed={selected===item.id} onClick={()=>preview(item.id)}>
    <span className="map-job-card-head"><span className="map-job-card-number" aria-hidden="true">{delivered?<Check size={13}/>:available?String(index+1).padStart(2,'0'):<Lock size={12}/>}</span><small>{item.client[lang]}</small>{delivered?<span className="map-done-badge" data-testid={'map-card-done-'+item.id}><Trophy size={11} aria-hidden="true"/>{tr('완수','Completed','完了')}</span>:!available&&<span className="sr-only">{tr('아직 잠김','Locked','未解放')}</span>}</span>
    <strong>{item.title[lang]}</strong>
    <span className="map-job-card-concept">{CAREER_TRACK_LABELS[tags.track][lang]} · {tags.concept[lang]}</span>
    <span className="map-tags">{list.filter(badge=>badge.key!=='track'&&badge.key!=='concept').map(badge=><MapTag key={badge.key} badge={badge}/>)}</span>
   </button></li>;})}
  </ul>
 </section>;
}
