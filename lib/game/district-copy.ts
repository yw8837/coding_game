import {localizedCopy as l} from './zh.ts';
import {districtProgress} from './career-progress.ts';
import type {CareerJob} from './career-content.ts';

type District=CareerJob['act'];

export const DISTRICT_NAMES=[
 l('골목의 첫 의뢰','Local requests','路地の依頼','小巷委托'),
 l('함께 쓰는 도구','Shared tools','みんなの道具','共享工具'),
 l('내 작업실','My studio','自分の工房','我的工作室'),
];

/** Locked chapters can still be browsed. Name the reachable district and
 * its next unlock, even when the player is previewing a later district. */
export function districtGoal(completed:readonly string[],district:District){
 const {total,needed,blockedBy,count}=districtProgress(completed,district);
 if(blockedBy){
  const left=districtProgress(completed,blockedBy).needed;
  const next=blockedBy+1;
  return l(
   `${blockedBy}구역에서 ${left}건 더 전달하면 ${next}구역이 열려요.`,
   `Deliver ${left} more ${left===1?'job':'jobs'} in District ${blockedBy} to open District ${next}.`,
   `エリア${blockedBy}であと${left}件届けると、エリア${next}が開きます。`,
   `在第 ${blockedBy} 区再交付 ${left} 单，即可解锁第 ${next} 区。`
  );
 }
 if(!needed){
  const left=total-count;
  return left?l(
   `이 구역 목표 달성! 남은 ${left}건도 원할 때 도와주세요. 보상은 같아요.`,
   `District complete. The ${left===1?'last job still pays':'other '+left+' jobs still pay'} in full.`,
   `エリアの目標達成！残り${left}件はいつでも同じ報酬で挑戦できます。`,
   `本区目标已达成！剩下的 ${left} 单随时可接，报酬不变。`
  ):l('이 구역의 모든 의뢰를 마쳤어요.','Everyone in this district has been helped.','このエリアの依頼をすべて届けました。','本区的委托已全部完成。');
 }
 const available=total-count;
 const next=district+1;
 return l(
  `${count?'남은 ':''}${available}곳 중 ${needed}곳을 도우면 ${district===3?'내 프로젝트를 시작할 수 있어요.':next+'구역이 열려요.'}`,
  `Help any ${needed} of the ${available} ${count?'remaining ':''}clients to ${district===3?'start your own project.':'open District '+next+'.'}`,
  `${count?'残り':''}${available}件から${needed}件を選んで、${district===3?'自分の作品作りを始めよう。':'エリア'+next+'を開こう。'}`,
  `从${count?'剩下的':''} ${available} 单中任选 ${needed} 单完成，即可${district===3?'开始自己的项目。':'解锁第 '+next+' 区。'}`
 );
}
