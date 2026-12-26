'use client';
import {Coffee} from 'lucide-react';
import {localizedCopy} from '@/lib/game/zh';

import {useEffect,useRef,type RefObject} from 'react';
import type {Language} from '@/lib/game/i18n';
import {CAREER_ROUTE_TARGET} from '@/lib/game/career-progress';
import {receiptValue} from '@/lib/game/career-display';
import type {CareerImpactModel} from '@/lib/game/career-impact';
import type {FreePlayGoal} from '@/lib/game/free-play';

export type CareerImpactEvent={jobId:string;sequence:number;kind:'test'|'deliver';hash:string;recheck:boolean};
type HandoffProps={model:CareerImpactModel;language:Language;onNext:()=>void;onVisit?:()=>void;freePlay:FreePlayGoal|null};
type Props=Omit<HandoffProps,'model'>&{
 model:CareerImpactModel|null;
 event:CareerImpactEvent|null;
 main:RefObject<HTMLElement|null>;
 onReply:()=>void;
};

function DeliveryGoal({model,language,onNext,onVisit,freePlay}:HandoffProps){
 const text=(ko:string,en:string,ja:string,zh:string)=>localizedCopy(ko,en,ja,zh)[language];
 const {district,earned,extra,districtTarget,nextDistrict,routeCompleted,releaseReady,published}=model;
 const left=districtTarget-earned;
 const label=text(`${district}구역 목표`,`District ${district} goal`,`エリア${district}の目標`,`第 ${district} 区目标`);
 const goToProject=releaseReady&&!published;
 const action=releaseReady
  ? goToProject?text('내 프로젝트 만들기','Open my project','自分の作品を作る','制作我的项目')
   :text('마지막 편지 읽기','Read the final letter','最後の手紙を読む','阅读最后一封信')
  :nextDistrict?text(`${nextDistrict}구역 지도 열기`,`Open District ${nextDistrict}`,`エリア${nextDistrict}の地図へ`,`打开第 ${nextDistrict} 区地图`)
   :text('지도에서 다음 이웃 고르기','Choose a client on the map','地図で次の依頼を選ぶ','在地图上选择下一位邻居');
 const detail=releaseReady
  ? published?text('내 작품을 공개했어요.','Your project is live.','作品を公開しました。','作品已发布。')
   :text('세 구역 모두 달성! 내 작품을 시작할 수 있어요.','All three districts complete. Time for your own project.','全エリアの目標達成！自分の作品を始められます。','三个区的目标都已达成，可以动手做自己的作品了。')
  :nextDistrict?text(`${nextDistrict}구역에서 다음 의뢰를 골라 보세요.`,`Choose your next job in District ${nextDistrict}.`,`エリア${nextDistrict}で次の仕事を選べます。`,`现在可以去第 ${nextDistrict} 区挑选委托了。`)
   :text(`이 구역에서 ${left}건만 더 전달하면 돼요.`,`${left} more ${left===1?'job':'jobs'} to finish this district.`,`このエリアの目標まであと${left}件。`,`本区还需交付 ${left} 单。`);
 return <div className="delivery-goal">
  {model.reply&&<blockquote data-testid="career-client-response">
   <strong>{model.client[language]}</strong>
   <p>{model.reply[language]}</p>
  </blockquote>}
  <div className="delivery-route">
   <div>
    <strong>{label} <b data-testid="career-earned">{earned} / {districtTarget}</b></strong>
    {extra>0&&<span data-testid="career-extra">{text(`추가 ${extra}건`,`+${extra} optional`,`追加 ${extra}件`,`额外 ${extra} 单`)}</span>}
    <progress value={earned} max={districtTarget} aria-label={label}/>
    <p>{freePlay?freePlay.objective[language]:detail}</p>
    {!freePlay&&<small>{text('배포 준비','Release progress','公開準備','发布准备')} {routeCompleted} / {CAREER_ROUTE_TARGET}</small>}
   </div>
   <div className="delivery-actions">
    <button type="button" className="primary-button" data-testid={freePlay?'career-free-play':releaseReady?'career-final-project':'career-delivery-map'} data-destination={freePlay?.view} onClick={onNext}>
     {freePlay?freePlay.action[language]:action}
    </button>
    {onVisit&&<button type="button" className="outline-button" data-testid="career-cafe-return" onClick={onVisit}>
     <Coffee size={15} aria-hidden="true"/>
     {model.jobId==='bakery-price'
      ?text('내 코드로 빵 주문 3건 받기','Take 3 bread orders with my code','自分のコードでパンの注文を3組分受ける','用自己的代码接三组面包订单')
      :text('내 코드로 독서 모임 3팀 받기','Seat 3 groups with my code','自分のコードで読書会の3組を案内する','用自己的代码安排三组读者入座')}
    </button>}
   </div>
  </div>
 </div>;
}

export function CareerImpact({model,event,main,language,onNext,onReply,onVisit,freePlay}:Props){
 const card=useRef<HTMLElement>(null),stamp=useRef<HTMLSpanElement>(null),seen=useRef<string|null>(null);
 const text=(ko:string,en:string,ja:string,zh?:string)=>localizedCopy(ko,en,ja,zh)[language];
 const eventKey=event?`${event.jobId}:${event.kind}:${event.sequence}`:null;
 const matches=!!model&&!!event&&model.jobId===event.jobId&&model.hash===event.hash&&(event.kind==='deliver'?model.phase==='delivered':model.phase==='passed');
 useEffect(()=>{
  if(!eventKey||seen.current===eventKey)return;
  seen.current=eventKey;
  if(!matches||!card.current||!main.current)return;
  const container=main.current,element=card.current;
  container.scrollTo({top:container.scrollTop+element.getBoundingClientRect().top-container.getBoundingClientRect().top-12,behavior:'instant'});
  if(event?.kind==='deliver'&&document.activeElement===document.body){
   element.focus({preventScroll:true});
  }
  if(event?.recheck||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const animation=stamp.current?.animate([{transform:'scale(.86)',opacity:.35},{transform:'scale(1.04)',opacity:1,offset:.72},{transform:'scale(1)',opacity:1}],{duration:280,easing:'cubic-bezier(.2,.8,.2,1)'});
  return ()=>animation?.cancel();
 },[eventKey,matches,event?.kind,event?.recheck,main]);
 if(!model)return null;
 const delivered=model.phase==='delivered',recheck=!delivered&&matches&&event?.recheck;
 return <section ref={card} tabIndex={-1} className={'career-impact '+(delivered?'career-payoff':'')} data-testid={delivered?'career-payoff':'career-impact'} aria-label={delivered?text('전달한 의뢰의 기록','Delivered job record','提出した依頼の記録'):text('수정한 결과','Your fixed output','修正した結果')}>
  <header><span ref={stamp} className="career-impact-stamp" aria-hidden="true">✓</span><div><strong>{delivered?text('의뢰 전달 완료','Job delivered','依頼を提出しました'):recheck?text('현재 결과를 다시 확인했어요','Current result confirmed','現在の結果を再確認しました'):text('수정한 결과가 모두 통과했어요','Your fixed output passes every check','修正した結果はすべて通過しました')}</strong><p>{delivered?text('이 의뢰로 받은 보상 · 전달 기록에 저장됨','Reward earned for this job · saved in your delivery record','この依頼で得た報酬 · 提出記録に保存済み'):text('처음 받은 파일과 지금의 실제 실행 결과를 비교해 보세요.','Compare the original files with your actual output now.','最初のファイルと現在の実際の結果を比べてみましょう。')}</p>{model.ownSolution&&<span className="career-impact-own" data-testid="career-impact-own-solution" data-solution={model.ownSolution}><span aria-hidden="true">★</span>{text('나만의 풀이로 완수','Cleared with custom approach','独自のアプローチで完了')}</span>}</div>{delivered&&<b className="career-impact-reward">+{model.credits} cr <span>+{model.xp} XP</span></b>}</header>
  {delivered?<DeliveryGoal model={model} language={language} freePlay={freePlay} onNext={onNext} onVisit={onVisit}/>
   :<button type="button" className="primary-button impact-reply" data-testid="career-impact-reply" onClick={onReply}>
    {text('고객에게 보낼 답장 고르기','Choose a reply','お客さんへの返事を選ぶ','选择给客户的回复')}
   </button>}
  {!!model.rows.length&&<dl className="career-impact-rows">
   {model.rows.slice(0,3).map(row=><div key={JSON.stringify(row.label)}>
    <dt>{row.label[language]}</dt>
    <dd>
     <span><small>{text('수정 전','Before','修正前','修改前')}</small>
      <code data-testid="career-impact-before">{receiptValue(model.jobId,row.before,language,row.unit)}</code>
     </span>
     <span className="career-impact-after"><small>{text('수정 후','After','修正後','修改后')}</small>
      <code data-testid="career-impact-after">{receiptValue(model.jobId,row.after,language,row.unit)}</code>
     </span>
    </dd>
   </div>)}
  </dl>}
  {model.rows.length>3&&<p className="career-impact-note">{text(`달라진 결과 ${model.rows.length-3}개를 검사 기록에서 더 볼 수 있어요.`,`${model.rows.length-3} more changes in test results.`,`検査記録でさらに${model.rows.length-3}件の変更を確認できます。`,`测试记录中还有${model.rows.length-3}项变化可查看。`)}</p>}
  {!model.rows.length&&<p className="career-impact-note">{model.additional>0?text('비교 가능한 변경 항목이 없어요. 추가 결과는 검사 기록에서 확인할 수 있어요.','No changed comparable results. You can review additional results in the test record.','比較できる変更項目はありません。追加の結果は検査記録で確認できます。'):text('기존 출력과 같아요. 현재 파일의 결과를 확인했습니다.','The output is unchanged. The current file results have been checked.','出力は変わっていません。現在のファイルの結果を確認しました。')}</p>}
  {(model.unchanged>0||model.additional>0)&&<p className="career-impact-note">{model.unchanged>0&&text(`처음부터 같았던 결과 ${model.unchanged}개`,`${model.unchanged} results were already the same`,`${model.unchanged}件は最初から同じ結果です`,`有${model.unchanged}项结果从一开始就相同`)}{model.unchanged>0&&model.additional>0?' · ':''}{model.additional>0&&text(`추가 검사 ${model.additional}개 통과`,`${model.additional} additional checks passed`,`追加の${model.additional}件も通過しました`,`另有${model.additional}项检查通过`)}</p>}
 </section>;
}
