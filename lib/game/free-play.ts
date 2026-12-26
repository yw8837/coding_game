import {CAREER_JOBS,L,type CareerJob,type Localized} from './career-content.ts';
import {careerPriorActsReady} from './career-progress.ts';
import {careerRecommend,careerTags} from './career-tags.ts';
import {RUSH_IDS,stampEarned} from './cafe-rush.ts';
import {shiftNames} from './cafe-rush-copy.ts';
import type {CareerProgress} from './career.ts';

/** Highlight a brief, never accept it. Browsing a locked district is allowed,
 * but only an already unlocked job may be suggested on the story route. */
export function mapLead(career:CareerProgress,district?:CareerJob['act']):CareerJob|null {
 const available=CAREER_JOBS.filter(job=>!career.completed.includes(job.id)
  &&(district?job.act===district:careerPriorActsReady(career.completed,job.act)));
 const active=available.find(job=>job.id===career.active&&career.accepted.includes(job.id));
 return active??careerRecommend(career.completed,available);
}

export type FreePlayGoal={
 view:'map'|'rush'|'release';
 action:Localized;
 objective:Localized;
 detail:Localized;
};

/** Derived from actual deliveries and earned stamps. No extra story gate,
 * automatic acceptance, reward or save migration. */
export function freePlayGoal(career:CareerProgress):FreePlayGoal|null {
 if(!career.ending||!career.release.published)return null;
 const next=mapLead(career);
 if(next){
  const left=CAREER_JOBS.filter(job=>!career.completed.includes(job.id)).length;
  const concept=careerTags(next).concept;
  return {
   view:'map',
   action:L('다음 이웃 만나기','Meet another neighbor','次の依頼を見る','去看看下一位邻居'),
   objective:L(`선택 의뢰 ${left}건 · ${next.client.ko}`,`${left} optional ${left===1?'job':'jobs'} · ${next.client.en}`,`寄り道はあと${left}件 · ${next.client.ja}`,`剩余 ${left} 份可选委托 · ${next.client.zh}`),
   detail:L(`${concept.ko} 의뢰를 지도에 표시했어요. 다른 가게를 골라도 첫 결말은 그대로예요.`,`${concept.en} is highlighted on the map. Choose any shop. Your original ending is safe.`,`地図で「${concept.ja}」を選んでいます。別の店を選んでも、最初の結末は変わりません。`,`地图上已选中“${concept.zh}”。也可以选择别的店，最初的结局不会改变。`),
  };
 }
 const shift=RUSH_IDS.find(id=>!stampEarned(career.rush,id));
 if(shift){
  const name=shiftNames[shift];
  return {
   view:'rush',
   action:L('배달에 도전하기','Try a delivery shift','配達に挑戦','挑战配送'),
   objective:L(`선택 도전 · ${name.ko}`,`Optional shift · ${name.en}`,`寄り道の配達 · ${name.ja}`,`可选挑战 · ${name.zh}`),
   detail:L('코드 한 줄로 배달 순서를 정해 모든 주문을 제시간에 보내 보세요.','Set the order of deliveries with one line of code. Can you get every drink there on time?','コード1行で配達順を決めて、すべての注文を時間内に届けよう。','用一行代码安排配送顺序，试着让每杯饮料都准时送到。'),
  };
 }
 return {
  view:'release',
  action:L('내 작품 열기','Open my project','自分の作品を開く','打开我的作品'),
  objective:L('동네 의뢰와 배달 도전 완료','All jobs and shifts complete','全依頼と配達を達成','所有委托和配送挑战已完成'),
  detail:L('첫 배포본은 보관되어 있어요. 작업실에서 다음 버전을 만들어 보세요.','Your first release is saved. Try building a new version in the studio.','最初の公開版は保存済みです。工房で次の版を作れます。','首发版已保存，可以在工作室制作新版本。'),
 };
}
