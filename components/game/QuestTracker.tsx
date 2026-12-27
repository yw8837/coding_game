'use client';
import {localizedCopy} from '@/lib/game/zh';
import {localizeUI,useLanguage} from '@/lib/game/i18n';
import {careerRouteCount,districtProgress,nextDistrict} from '@/lib/game/career-progress';
import {careerCurrent} from '@/lib/game/career';
import {CAREER_JOBS} from '@/lib/game/career-content';
import {DEMO_SAMPLE_JOB} from '@/lib/game/edition';
import {coachStage,coachRepair,COACH_COPY} from '@/lib/game/coach';
import {coachCue} from '@/lib/game/coach-cue';
import {editorDestination,questGuidance,terminalSetupTask,type WindowTask} from '@/lib/game/quest-guidance';
import {questProgress,type QuestProgress} from '@/lib/game/quest-progress';
import {CampaignGoal} from './CampaignGoal';
import {DemoGoal} from './DemoBoundary';
import {Check,ArrowRight,Flag,Coins,X,TerminalSquare} from 'lucide-react';
import {MISSIONS} from '@/lib/game/content';
import {currentTask,type Task} from '@/lib/game/workflow';
import {CHAPTERS} from '@/lib/game/story';
import type {GameProps} from './types';
import type {WorkGuide} from '@/lib/game/work-context';

type QuestProps=GameProps&{visibleApps?:readonly string[];guide?:WorkGuide|null};
type QuestTask=WindowTask&{cue?:string};
function WorkDetails({task,detail}:{task:QuestTask;detail:string}){
 const lang=useLanguage();
 if(task.exampleCommand)return <>
  <p className="quest-goal" data-testid="setup-intent">{detail}</p>
  <details key={task.exampleCommand} className="quest-help">
   <summary>{localizedCopy('명령 예시 보기','Show an example command','コマンド例を見る','查看命令示例')[lang]}</summary>
   <code data-no-translate data-testid="setup-example">{task.exampleCommand}</code>
  </details>
 </>;
 if(!detail)return null;
 return <details className="quest-help">
  <summary>{localizedCopy('작업 설명 보기','View task instructions','作業の説明を見る')[lang]}</summary>
  <p>{detail}</p>
  {task.command&&<><code>{task.command}</code><small>{localizedCopy('명령을 넣은 뒤 Enter로 실행하세요.','Insert the command, then press Enter to run.','コマンドを入れた後、Enterで実行してください。')[lang]}</small></>}
 </details>;
}
function CurrentWork({title,detail,task,target}:{title:string;detail:string;task:QuestTask;target:string}){
 const lang=useLanguage();
 return localizeUI(<div key={title} className="quest-current" data-guided={!!task.cue} data-testid="quest-current-work">
  <small>{localizedCopy('현재 작업','Current task','現在の作業')[lang]}</small>
  <strong>{title}</strong>
  <TaskTarget task={task} target={target}/>
  {task.cue?<p className="quest-goal" data-testid="quest-cue">{task.cue}</p>:<WorkDetails task={task} detail={detail}/>}
 </div>);
}
function DistrictStamps({completed}:{completed:readonly string[]}){
 const lang=useLanguage();
 const district=nextDistrict(completed);
 if(!district)return null;
 const {earned,target}=districtProgress(completed,district);
 const jobs=CAREER_JOBS.filter(job=>job.act===district&&completed.includes(job.id));
 const label=localizedCopy(
  `${district}구역 전달`,`District ${district} deliveries`,`エリア${district}の納品`,`第 ${district} 区已交付`
 )[lang];
 return <div className="quest-evidence quest-district" data-testid="quest-district" data-district={district} data-no-translate>
  <div className="progress-label"><span>{label}</span><b>{earned} / {target}</b></div>
  <div className="district-stamps" role="progressbar" aria-label={label} aria-valuemin={0}
   aria-valuenow={earned} aria-valuemax={target}>
   {Array.from({length:target},(_,index)=><span key={index} data-filled={index<earned} aria-hidden="true">
    {index<earned?<Check size={17}/>:index+1}
   </span>)}
  </div>
  {jobs.length>0&&<details className="quest-trail">
   <summary>{localizedCopy('도와준 이웃','Neighbors helped','手伝った人たち','帮过的邻居')[lang]}</summary>
   <ol>{jobs.map(item=><li key={item.id} className="done"><Check size={13} aria-hidden="true"/><span>{item.client[lang]}</span></li>)}</ol>
  </details>}
 </div>;
}
function ProgressTrail({progress}:{progress:QuestProgress}){
 const lang=useLanguage(),tr=(ko:string,en:string,ja:string,zh?:string)=>localizedCopy(ko,en,ja,zh)[lang];
 const label=tr('확인된 진행','Verified progress','確認済みの進捗');
 const saved=progress.kind==='cafe';
 const checkLabel=saved
  ?tr('저장본 검사','Saved file checks','保存版の検査','已保存版本的检查结果')
  :tr('현재 파일 검사','Current file checks','現在のファイル検査');
 const summary=<>
  <div className="progress-label"><span>{label}</span><b>{progress.completed} / {progress.total}</b></div>
  <div className="desk-progress" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={progress.total} aria-valuenow={progress.completed}>
   <span style={{width:(progress.total?progress.completed/progress.total*100:0)+'%'}}/>
  </div>
  {progress.evidence?<p className="quest-proof-status">{progress.evidence[lang]}</p>
   :progress.checks&&<p className="quest-proof-status" data-testid={saved?'quest-saved-checks':undefined}>
    {checkLabel} · {progress.checks.passed} / {progress.checks.total}
   </p>}
 </>;
 return <div className="quest-evidence">
  {summary}
  <details className="quest-trail">
   <summary>{tr('진행 기록 보기','View progress trail','進捗の記録を見る')}</summary>
   <ol>{progress.steps.map(item=><li key={item.id} className={item.done?'done':item.id===progress.currentId?'active':''} aria-current={item.id===progress.currentId?'step':undefined}><span aria-hidden="true">{item.done?<Check size={13}/>:item.id===progress.currentId?'›':'·'}</span><span>{item.label[lang]}</span><small>{item.done?tr('완료','Done','完了'):item.id===progress.currentId?tr('현재','Current','現在'):tr('대기','Pending','待機')}</small></li>)}</ol>
  </details>
 </div>;
}
function TaskTarget({task,target=task.app}:{task:Task;target?:string}){
 const lang=useLanguage(),names:Record<string,[string,string,string]>={repair:['수리 작업','Repair workspace','修理作業'],career:['의뢰 센터','Contracts','依頼センター'],messages:['메시지','Messages','メッセージ'],browser:['브라우저','Browser','ブラウザー'],computer:['컴퓨터','Computer','コンピューター'],editor:['에디터','Editor','エディター'],terminal:['터미널','Terminal','ターミナル'],server:['서버','Server','サーバー'],api:['API','API','API'],achievements:['초대장','Invitation','招待状'],python:['Python 자동화','Python automation','Python自動化'],sql:['SQL 데이터베이스','SQL database','SQLデータベース'],challenges:['코딩 연습실','Coding lab','コーディング練習室']};
 return <p className="quest-target"><span>{(task.id==='demo-complete'?localizedCopy('데모 완료 기록','Demo summary','デモの記録'):localizedCopy(...names[target]??[target,target,target]))[lang]}</span>{task.file&&<code>{task.file}</code>}</p>;
}

function followLabel(task:QuestTask,lang:ReturnType<typeof useLanguage>){
 const dest=!task.cue&&editorDestination(task);
 if(dest==='source')return localizedCopy('고칠 위치로','Go to the code','修正箇所へ','定位到修改处')[lang];
 if(dest==='test')return localizedCopy('검사 버튼으로','Go to Run checks','検査ボタンへ','定位到检查按钮')[lang];
 if(task.command)return localizedCopy('명령 넣기','Insert command','コマンドを入力')[lang];
 if(task.next)return localizedCopy('다음 의뢰 받기','Get next request','次の依頼を受ける')[lang];
 if(task.app==='career')return localizedCopy('의뢰 센터 열기','Open Contracts','依頼センターを開く')[lang];
 return localizedCopy('해당 앱 열기','Open app','アプリを開く')[lang];
}

function taskForWindow(props:QuestProps,lang:ReturnType<typeof useLanguage>):QuestTask{
 const {state,edition,guided,visibleApps=[]}=props;
 const task=props.menuQuest??currentTask(state,edition);
 if(!guided||!state.accepted||state.completed.includes(state.mission)||state.gameplay.openingCelebrated){
  return terminalSetupTask(state,task,visibleApps,lang);
 }
 const stage=props.coachDisplayStage??coachStage(state),repair=coachRepair(stage);
 return {
  ...task,file:repair?.file,title:localizedCopy(...COACH_COPY[stage])[lang],
  cue:coachCue(stage,state.mission,state.gameplay.servedCustomers)[lang],
  detail:repair?localizedCopy(...repair.goal)[lang]:'',command:undefined,
 };
}

function CampaignSummary({state,edition}:Pick<GameProps,'state'|'edition'>){
 const lang=useLanguage();
 const label=edition==='demo'
  ?state.gameplay.career.completed.includes(DEMO_SAMPLE_JOB)
   ?localizedCopy('데모 완료 · 카페와 빵집','Demo complete · Café and bakery','体験版クリア・カフェとパン屋','试玩完成 · 咖啡馆和面包店')
   :localizedCopy('데모 목표 · 카페를 열고 빵집 돕기','Demo goal · Open the café and help the bakery','体験版の目標・カフェを開いてパン屋を手伝う','试玩目标 · 开张咖啡馆，帮助面包店')
  :state.gameplay.career.release?.published
   ?localizedCopy('첫 작품 배포 완료','First project released','最初の作品を公開済み','首个作品已发布')
   :localizedCopy('목표 · 내 사이트나 웹앱 배포','Goal · Launch your own site or web app','目標・自作サイトかウェブアプリを公開','目标 · 发布自己的网站或网页应用');
 return <details className="quest-campaign">
  <summary data-testid="quest-campaign-goal">{label[lang]}</summary>
  {edition==='demo'?<DemoGoal state={state}/>:<CampaignGoal state={state}/>}
 </details>;
}

function ContextGuide({props,guide,compact=false}:{props:QuestProps;guide:WorkGuide;compact?:boolean}){
 const lang=useLanguage(),tr=(ko:string,en:string,ja:string)=>localizedCopy(ko,en,ja)[lang];
 const campaign=currentTask(props.state,props.edition);
 const campaignTitle=campaign.localized?.title[lang]??campaign.title;
 const perform=()=>{
  const action=guide.action;
  props.onWorkContext?.(guide.context);
  if(action.kind==='queue')props.queueCommand(action.command);
  else if(action.kind==='file')props.openFile(action.path);
  else if(action.kind==='app')props.onOpen(action.app);
  else if(action.kind==='accept')props.onAction({type:'ops-accept',id:action.id});
  else if(action.kind==='restore')props.onAction({type:'ops-restore',id:action.id});
  else {props.onAction({type:'lab-run',id:action.id});props.onOpen('challenges');}
 };
 return <section className={compact?'task-guidance quest-ribbon-compact':'quest-next quest-priority'} data-testid="context-work-guide" data-work-kind={guide.context.kind} data-work-id={guide.context.id} aria-label={tr('현재 작업 안내','Current work guidance','現在の作業案内')} data-no-translate>
  <div className="task-instruction"><small>{tr('현재 작업','Current work','現在の作業')}</small><strong>{guide.title[lang]}</strong><p className="quest-target"><span>{guide.destination[lang]}</span><code data-testid="work-target-file">{guide.file.split('/').map((part,index)=><span key={index}>{index>0&&<>/<wbr/></>}{part}</span>)}</code></p><p className="quest-goal">{guide.goal[lang]}</p>{guide.action.kind==='queue'&&<><code data-testid="work-command">{guide.action.command}</code><p>{tr('명령을 넣은 뒤 Enter로 실행하세요.','Insert the command, then press Enter to run.','コマンドを入れた後、Enterで実行してください。')}</p></>}
   <details className="quest-help"><summary>{tr('작업 방법 보기','View work instructions','作業の手順を見る')}</summary><p>{guide.detail[lang]}</p></details>
   <details className="quest-campaign" data-testid="work-campaign-next"><summary>{tr('이야기 목표 · 다음 의뢰','Story goal · next request','物語の目標 · 次の依頼')}</summary><p>{campaignTitle}</p><button className="outline-button small" onClick={props.onFollow}>{tr('이야기 작업으로 이동','Go to the story task','物語の作業へ移動')}<ArrowRight size={14}/></button>{!compact&&<ProgressTrail progress={questProgress(props.state,props.edition)}/>}</details>
  </div>
  <button className="primary-button small" style={compact?{alignSelf:'flex-start',position:'sticky',top:0}:undefined} data-testid="work-task-action" onClick={perform}><span>{guide.actionLabel[lang]}</span><ArrowRight size={16}/></button>
 </section>;
}
export function QuestTracker(props:QuestProps&{onClose:()=>void}){
 const {state,onFollow}=props,lang=useLanguage(),tr=(ko:string,en:string,ja:string,zh?:string)=>localizedCopy(ko,en,ja,zh)[lang];
 if(props.guide)return <aside id="mission-sidebar" className="mission-sidebar quest-tracker quest-compact" aria-label={tr('현재 작업','Current work','現在の作業')}><div className="mission-sidebar-heading"><span><Flag size={16}/>{tr('현재 작업','Current work','現在の作業')}</span><button className="panel-close" onClick={props.onClose} aria-label={tr('작업 상세 접기','Close work details','作業の詳細を閉じる')}><X size={18}/></button></div><ContextGuide props={props} guide={props.guide}/></aside>;
 const task=taskForWindow(props,lang);
 const {showAction,target}=questGuidance(task,!!task.cue,props.visibleApps??[],props.browserUrl),progress=questProgress(state,props.edition),job=props.edition==='demo'?CAREER_JOBS.find(job=>job.id===DEMO_SAMPLE_JOB)??null:careerCurrent(state);
 const title=task.localized?.title[lang]??task.title,detail=task.localized?.detail[lang]??task.detail;
 const action=followLabel(task,lang);
 const chapter=task.id==='demo-complete'?tr('데모 이야기 완료','Demo story complete','デモの物語クリア'):task.localized?tr('독립 작업실','Independent studio','独立した作業場'):CHAPTERS[state.mission].title;
 const handoff=task.id==='complete'?(task.next
  ?tr('전달을 마쳤어요. 지우의 새 메시지를 열어 다음 문제를 확인하세요.','Delivered. Read Jiwoo’s new message for your next job.','提出できました。ジウの新着メッセージで次の依頼を確認しましょう。','已交付。打开智友的新消息，查看下一个委托。')
  :tr('성취 창에서 가게 문에 걸린 OPEN 간판을 켜세요. 첫 주문이 주방에 도착해요.','In Achievements, light the OPEN sign on the café door to take your first order.','実績の画面でカフェの入口にある OPEN の看板を点けて、最初の注文を受けましょう。','在成就窗口点亮店门上的 OPEN 招牌，接收第一笔订单。')
 ):undefined;
 const goal=handoff??task.cue??task.localized?.objective?.[lang]??(task.id==='career-ending'?detail:task.id==='demo-complete'?tr('고친 파일과 진행은 저장되어 있어요.','Your edited files and progress are saved.','修正したファイルと進行状況は保存されています。'):task.localized?(progress.kind==='release'?tr('내 프로젝트 1.0을 배포하고 마지막 편지를 받아요.','Release your project 1.0 and receive the final letter.','自分の作品1.0を公開し、最後の手紙を受け取ります。'):(job?.brief[lang]??detail)):CHAPTERS[state.mission].goal);
 const reward=task.localized&&progress.kind==='career'&&job&&!state.gameplay.career.completed.includes(job.id)?job:null;
 const chapterCount=props.edition==='demo'&&task.localized
  ?state.gameplay.career.completed.includes(DEMO_SAMPLE_JOB)?'1 / 1':'0 / 1'
  :task.localized&&state.gameplay.career.ending&&state.gameplay.career.release.published?state.gameplay.career.completed.length+' / '+CAREER_JOBS.length
  :task.localized?careerRouteCount(state.gameplay.career.completed)+' / 12':state.mission+1+' / 3';
 return localizeUI(<aside id="mission-sidebar" className="mission-sidebar quest-tracker quest-compact" aria-label={tr('현재 퀘스트','Current quest','現在のクエスト')}>
  <div className="mission-sidebar-heading">
   <span><Flag size={16}/>{tr('현재 퀘스트','Current quest','現在のクエスト')}</span>
   <button className="panel-close" onClick={props.onClose} aria-label={tr('퀘스트 상세 접기','Close quest details','クエスト詳細を閉じる')}><X size={18}/></button>
  </div>
  <section key={task.id} className="quest-next quest-priority" aria-label={tr('현재 작업','Current task','現在の作業')} data-testid={!showAction?'quest-current-work':undefined}>
   <small>{tr('현재 작업','Current task','現在の作業')}</small>
   <strong>{title}</strong>
   <TaskTarget task={task} target={target}/>
   {showAction&&<button className="primary-button" data-testid={task.localized?'quest-open-app':'quest-task-action'} onClick={onFollow}>{action}<ArrowRight size={16}/></button>}
   {!task.exampleCommand&&<p className="quest-goal" data-testid={handoff?'quest-handoff':task.cue?'quest-cue':undefined}>{goal}</p>}
   <WorkDetails task={task} detail={detail}/>
  </section>
  <div className="quest-chapter">{chapter} · {chapterCount}</div>
  {task.id==='career-next'
   ?<DistrictStamps completed={state.gameplay.career.completed}/>
   :<ProgressTrail progress={progress}/>}
  {!handoff&&task.id!=='demo-complete'&&(!task.localized||reward)&&<div className="sidebar-reward">
   <Coins size={18}/><b>+{reward?.credits??MISSIONS[state.mission].reward} cr</b><span>+{reward?.xp??MISSIONS[state.mission].xp} XP</span>
  </div>}
  <CampaignSummary state={state} edition={props.edition}/>
 </aside>);
}
export function QuestRibbon(props:QuestProps){
 const {onFollow,visibleApps=[],browserUrl}=props;
 const lang=useLanguage(),tr=(ko:string,en:string,ja:string,zh?:string)=>localizedCopy(ko,en,ja,zh)[lang];
 if(props.guide)return <ContextGuide props={props} guide={props.guide} compact/>;
 const task=taskForWindow(props,lang);
 const title=task.localized?.title[lang]??task.title,detail=task.localized?.detail[lang]??task.detail;
 const {showAction,target}=questGuidance(task,!!task.cue,visibleApps,browserUrl);
 if(!showAction)return <CurrentWork title={title} detail={detail} task={task} target={target}/>;
 return localizeUI(<section className="task-guidance quest-ribbon-compact" aria-label={tr('현재 행동 안내','Current action guidance','現在の行動案内')}>
  <div className="task-icon">{task.command?<TerminalSquare size={20}/>:<Flag size={20}/>}</div>
  <div className="task-instruction" aria-live="polite">
   <small>{tr('현재 작업','Current task','現在の作業')}</small>
   <strong>{title}</strong>
   <TaskTarget task={task} target={target}/>
   {task.cue?<p className="quest-goal" data-testid="quest-cue">{task.cue}</p>:<WorkDetails task={task} detail={detail}/>}
  </div>
  <button className="primary-button small" onClick={onFollow} data-testid="follow-task">
   {followLabel(task,lang)}<ArrowRight size={16}/>
  </button>
 </section>);
}
