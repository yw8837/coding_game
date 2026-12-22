import {localizedCopy} from './zh.ts';
import {menuSelection} from './menu-selection.ts';
import {inlineBackendTarget} from './cafe-backend.ts';
import {dirtyFiles,projectFiles,sourceHash,type GameState} from './engine.ts';
import {lessonFacts} from './lesson.ts';
import {PROJECT,REPO_URL,MISSIONS} from './content.ts';
import {setupReadiness} from './setup.ts';
import {careerCurrent,careerFresh,careerNext,careerFiles} from './career.ts';
import {careerCodeModeSafe,careerCodeSpec,CAREER_CODE_FILE} from './career-code.ts';
import {careerRouteReady,careerActCount,CAREER_ACT_TARGET} from './career-progress.ts';
import {releaseReadiness} from './release.ts';
import {projectGoal,projectBuildGoal} from './release-guidance.ts';
import type {Localized} from './career-content.ts';
import {DEMO_SAMPLE_JOB,isDemoCafeComplete,isDemoComplete} from './edition.ts';

export type Task={id:string;phase:number;title:string;detail:string;app:'career'|'messages'|'browser'|'computer'|'editor'|'terminal'|'server'|'api'|'achievements';command?:string;url?:string;file?:string;find?:string;discover?:boolean;next?:boolean;localized?:{title:Localized;detail:Localized;objective?:Localized}};
export const PHASES=['의뢰 읽기','작업 준비','문제 고치기','결과 확인','의뢰 전달'];
const step=(id:string,phase:number,title:string,detail:string,app:Task['app'],extra:Partial<Task>={}):Task=>({id,phase,title,detail,app,...extra});
const shell=(id:string,phase:number,title:string,detail:string,command:string)=>step(id,phase,title,detail,'terminal',{command});
/** The map is a choice, so a suggested client is never an active contract. */
function chooseClient(completed:readonly string[],district:number):Task{
 const remaining=CAREER_ACT_TARGET-careerActCount(completed,district);
 const title=localizedCopy(
  `${district}구역에서 고객 고르기`,`Choose a client in District ${district}`,
  `エリア${district}で依頼を選ぶ`,`在第 ${district} 区选择委托`
 );
 const objective=localizedCopy(
  `이 구역에서 ${remaining}건을 더 해결하면 ${district===3?'내 프로젝트를 시작할 수 있어요.':'다음 구역이 열려요.'} 어떤 가게부터 도울지는 자유예요.`,
  `Complete ${remaining} more ${remaining===1?'job':'jobs'} here to ${district===3?'start your own project':'open the next district'}. You choose who to help.`,
  `このエリアであと${remaining}件。好きな依頼を選んで${district===3?'自分の作品作りを始めよう。':'次のエリアを開こう。'}`,
  `在这里再完成 ${remaining} 单就能${district===3?'开始自己的项目':'解锁下一区'}。由你决定先帮谁。`
 );
 const detail=localizedCopy(
  '지도에서 번호를 눌러 의뢰를 비교하세요. 의뢰를 열어도 수락하기 전에는 시작되지 않아요.',
  'Select map pins to compare requests. Open one to read it, then accept when you’re ready.',
  '地図の番号を選んで依頼を比べよう。内容を開いても、引き受けるまでは始まりません。',
  '点击地图上的编号比较委托。可以先查看详情，接受后才会开始。'
 );
 return step('career-next',0,title.ko,detail.ko,'career',{localized:{title,detail,objective}});
}

function upload(s:GameState,phase:number):Task|null{
 const r=s.repo!,fs=projectFiles(s),dirty=dirtyFiles(s);
 if(!dirty.length&&r.remote.id===r.commits.at(-1)!.id)return null;
 if(s.machine!=='local')return shell('exit',phase,'내 PC로 돌아오기','exit는 서버 접속을 끝내요. 수정한 파일은 내 PC에 있어요.','exit');
 if(s.machines.local.cwd!==r.root)return shell('cd',phase,'프로젝트 폴더로 이동','cd는 폴더를 여는 명령이에요. 아래 명령을 넣고 Enter를 누르세요.','cd "'+r.root+'"');
 if(dirty.length){
  if(dirty.some(k=>r.staged[k]!==(fs[k]??null))||Object.keys(r.staged).some(k=>r.staged[k]!==(fs[k]??null)))return shell('stage',phase,'수정한 파일을 기록에 담기','git add .은 바꾼 파일을 다음 기록에 담아요. 아직 다른 사람에게 전달되지는 않아요.','git add .');
  return shell('commit',phase,'수정 내용을 기록하기','commit은 지금의 파일을 한 묶음으로 기록해요. 따옴표 안에는 수정한 내용을 적을 수 있어요.','git commit -m "Fix cafe chapter '+(s.mission+1)+'"');
 }
 if(r.remote.id!==r.commits.at(-1)!.id)return shell('push',phase,'CatHub에 수정본 보내기','push는 내 기록을 CatHub로 보내요. 전송 뒤 브라우저에서 검토할 수 있어요.','git push');
 return null;
}
export function testFiles(file:string){
 return step('test',3,'수정한 결과 검사하기','에디터의 검사 실행을 누르세요. 실패한 항목은 이유를 읽고 고친 뒤 다시 검사할 수 있어요.','editor',{file});
}

/** Measurements guide navigation only. Only a saved, explicitly checked solution can advance. */
export function menuRepairTask(facts:{sign:boolean;size:boolean}):Task|null{
 if(!facts.sign)return step('sign',2,'index.html에서 카페 이름 바꾸기','손님이 우리 가게를 알아볼 수 있도록 간판을 고쳐 주세요. 지우의 메시지와 index.html의 큰 제목을 비교해 보세요.','editor',{file:'index.html',find:'heading'});
 if(!facts.size)return step('size',2,'style.css에서 메뉴 너비 고치기','휴대폰에서도 음료 세 개를 모두 볼 수 있어야 해요. style.css의 .menu-grid 너비를 살펴보고 작은 화면과 큰 화면에서 확인해 보세요.','editor',{file:'style.css',find:'width'});
 return null;
}

export function currentTask(s:GameState,edition:import('./edition.ts').GameEdition='full'):Task{
 if(edition==='demo'&&isDemoCafeComplete(s)){
  const l=localizedCopy,c=s.gameplay.career,file=careerCodeModeSafe(careerFiles(s,DEMO_SAMPLE_JOB))==='javascript'?'solution.js':'pricing.json';
  const sample=(id:string,phase:number,title:Localized,detail:Localized,app:Task['app']='career'):Task=>({id,phase,title:title.ko,detail:detail.ko,app,...(phase>=2&&phase<4?{file}:{}),localized:{title,detail}});
  if(isDemoComplete(s))return sample('demo-complete',5,l('카페와 첫 고객 의뢰 완료!','Café and first client case complete!','カフェと最初の顧客の依頼をクリア！'),l('새벽빵집에도 고친 파일과 답장을 전달했어요. 작업을 돌아보거나 설정에서 저장 파일을 백업하세요.','Your repaired files and reply reached Dawn Bakery too. Revisit your work or back up your save in Settings.','夜明けベーカリーにも修正したファイルと返事を届けました。仕事を振り返ったり設定でセーブを保存できます。'),'achievements');
  if(!c.accepted.includes(DEMO_SAMPLE_JOB))return sample('demo-sample-accept',0,l('첫 새 고객: 새벽빵집의 부탁','First new client: Dawn Bakery','最初の新しい顧客：夜明けベーカリー'),l('카페를 연 소문이 퍼졌어요. 여섯 개 상자 가격이 틀린 새벽빵집의 파일을 받아 독립 의뢰에 도전하세요.','Word of the café’s opening has spread. Take Dawn Bakery’s files and solve its incorrect six-roll box pricing.','カフェ開店のうわさが広まりました。夜明けベーカリーのファイルを受け取り、6個箱の価格の間違いを解決しましょう。'));
  if(!c.inspected.includes(DEMO_SAMPLE_JOB))return sample('demo-sample-inspect',1,l('상자와 낱개 가격 비교하기','Compare box and single prices','箱と単品の価格を比べる'),l('0개, 6개, 8개를 비교해 보세요. 추적할 주문을 고른 뒤 파일을 여세요.','Compare orders of zero, six and eight rolls. Pick one to track and open the files.','0個・6個・8個の注文を比べ、追跡する注文を選んでファイルを開きましょう。','比较 0、6、8 个面包的订单。选择要跟踪的订单，打开文件。'));
  if(!careerFresh(s,DEMO_SAMPLE_JOB))return sample('demo-sample-edit',2,l('내 가격 설정을 고치고 검사하기','Repair your pricing and run checks','価格設定を直して検査する'),l('pricing.json을 직접 수정하거나 JavaScript 함수로 해결하세요. 다른 주문에서도 맞는지 검사하고, 막히면 힌트를 여세요.','Edit pricing.json or solve it with a JavaScript function. Check changed orders; open a hint if you need a clue.','pricing.jsonを直接直すかJavaScript関数で解決します。別の注文でも検査し、困ったらヒントを開きましょう。'));
  return sample('demo-sample-deliver',4,l('해나에게 결과와 답장 전달하기','Deliver your result and reply to Hana','ハナに結果と返事を届ける'),l('검사를 통과했어요. 고객에게 보낼 답장을 고르고 직접 만든 파일을 전달하세요.','Your checks passed. Choose a client reply and deliver your repaired files.','検査に合格しました。返信を選び、自分で直したファイルを届けましょう。'));
 }
 if(s.gameplay.openingCelebrated){
  const c=s.gameplay.career,job=careerCurrent(s),next=careerNext(s);
  const career=(id:string,phase:number,title:Localized,detail:Localized):Task=>({id,phase,title:title.ko,detail:detail.ko,app:'career',localized:{title,detail}});
  const l=(ko:string,en:string,ja:string,zh?:string)=>localizedCopy(ko,en,ja,zh);
  if(careerRouteReady(c.completed)&&(!job||c.completed.includes(job.id))){
   const release=c.release;
   if(!release.started)return career('release-start',0,l('최종 프로젝트 시작하기','Start your final project','最後の作品を始める'),l('각 구역에서 의뢰 4개를 마쳤어요. 내 프로젝트를 완성하고 1.0을 배포하세요. 남은 의뢰는 원할 때 이어 할 수 있어요.','Four jobs in each district are done. Build your own project and release version 1.0. The remaining jobs are optional.','各エリアで4件を終えました。自分の作品を完成させ、1.0を公開しましょう。残りの依頼は任意です。'));
   if(!release.published){
    const status=releaseReadiness(s);
    if(!status.fresh)return career('release-check',2,l('내 프로젝트 수정하고 검사하기','Edit and check your project','自分の作品を修正・検査する','编辑并检查自己的作品'),projectGoal(status));
    if(!status.built)return career('release-build',3,l('첫 1.0.0 버전 기록하기','Build your first version 1.0.0','最初の1.0.0を記録する','构建首个 1.0.0 版本'),projectBuildGoal(status));
    return career('release-publish',4,l('내 첫 버전 배포하기','Release your first version','最初の版を公開する','发布首个版本'),l('검사한 버전을 동네에 배포하고 마지막 편지를 받아 보세요.','Release your checked version to the neighborhood to receive the final letter.','検査した版をまちに公開し、最後の手紙を受け取ろう。','将已检查的版本发布到街区，收取最后一封信。'));
   }
   if(c.ending)return career('career-finished',5,l('첫 정식 배포 · 이야기 완료','First release · story complete','初の正式公開 · 物語クリア'),l('내 프로젝트 1.0과 마지막 편지가 남았어요. 배포한 프로그램을 써 보거나 동네의 작업 기록을 돌아보세요.','Your project 1.0 and final letter are saved. Try your released app or revisit the neighborhood records.','自分の作品1.0と最後の手紙が残りました。公開したアプリを試したり、まちの記録を振り返れます。'));
   return career('career-ending',5,l('마지막 편지 읽기','Read the final letter','最後の手紙を読む'),l('내 첫 프로젝트를 배포했어요. 지우와 민서가 보낸 편지로 이야기를 마무리하세요.','Your first project is released. Finish the story with the letter from Jiwoo and Minseo.','初めての作品を公開しました。ジウとミンソの手紙で物語を締めくくりましょう。'));
  }
  if(!job||c.completed.includes(job.id))return chooseClient(c.completed,next?.act??1);
  if(!c.inspected.includes(job.id))return career('career-inspect',1,l('현재 결과에서 문제 찾기','Inspect the current result','現在の結果を確認する'),l('의뢰 센터에서 손님이 겪은 상황을 재현하세요. 추적할 상황을 고르고 파일을 여세요.','In Contracts, reproduce the customer’s problem. Pick a case to track and open the files.','依頼センターで問題を再現し、追跡する場面を選んでファイルを開きましょう。','在委托中心重现顾客遇到的问题。选择要跟踪的情境，然后打开文件。'));
  const javascript=!!careerCodeSpec(job.id)&&careerCodeModeSafe(careerFiles(s,job.id))==='javascript';
  const fresh=careerFresh(s,job.id);
  if(javascript&&!fresh){
   const title=l('두 손님 결과 비교하기','Compare two cases','2つの結果を比べる','对比两种结果');
   const detail=l('초안으로 손님 두 명의 결과를 비교해 보세요. 고친 코드를 저장하고 의뢰 검사를 실행하면 다른 주문도 확인해요.',
    'Try both cases on your draft. Save your changes and check the job to test other orders.',
    '下書きで2つの結果を比べよう。コードを保存し、依頼検査で他のケースも確かめられます。',
    '用草稿对比两种情况。保存代码后运行委托检查，还会测试其他订单。');
   return step('career-edit',2,title.ko,detail.ko,'career',{file:CAREER_CODE_FILE,localized:{title,detail,objective:job.programBrief}});
  }
  if(!fresh)return career('career-edit',2,l('파일을 고치고 결과 검사하기','Edit the files and run checks','ファイルを直して検査する'),l('의뢰 센터에서 파일을 수정한 뒤 검사 실행을 누르세요. 막히면 단계별 힌트를 볼 수 있어요.','Edit the files in Contracts and run checks. Step-by-step hints are available if you get stuck.','依頼センターでファイルを編集して検査しましょう。困ったら段階別のヒントを使えます。'));
  const deliver=career('career-deliver',4,l('고객에게 답하고 전달하기','Reply and deliver','返信して納品する'),l('검사를 통과했어요. 의뢰 센터에서 고객에게 보낼 답장을 고르고 전달하세요.','Checks passed. Choose your reply to the client and deliver in Contracts.','検査に合格しました。依頼センターで返信を選んで納品しましょう。'));
  if(deliver.localized)deliver.localized.objective=deliver.localized.detail;
  return deliver;
 }
 const m=s.mission,r=s.repo,server=s.machines.server,fs=projectFiles(s),facts=lessonFacts(s);
 if(s.completed.includes(m))return step('complete',5,m<2?'지우의 다음 메시지 받기':s.gameplay.openingCelebrated?'동네 해결사 엔딩 달성!':'마지막 할 일 · OPEN 간판 켜기',m<2?'의뢰가 전달됐어요. 다음 메시지를 열어 이어서 도와주세요.':s.gameplay.openingCelebrated?'카페가 문을 열었어요. 성취를 확인하거나 연습 의뢰에 도전해 보세요.':'카페의 세 가지 준비가 끝났어요. 초대장을 열고 문을 열어 주세요.',m<2?'messages':'achievements',{next:m<2});
 const message=['welcome','chapter-two','chapter-three'][m];
 if(!s.gameplay.readMessages.includes(message)||!s.accepted)return step('message',0,'지우의 의뢰 읽고 수락하기','메시지 앱에서 부탁을 읽고 의뢰 수락 버튼을 누르세요.','messages');
 if(!s.discovered.repo)return step('repo',1,'브라우저에서 프로젝트 열기','지우가 보낸 CatHub에는 카페 파일이 모여 있어요. 먼저 열어 보세요.','browser',{url:'https://cathub.dev/mono/menu-site'});
 if(!r||!setupReadiness(s).ready)return step('setup',1,'내 PC에서 카페 사이트 준비하기','컴퓨터에서 프로젝트 복사 → 준비물 받기 → 미리보기 켜기를 차례로 누르세요.','computer');
 // Setup is complete; terminal users can keep their current folder and machine.
 // Source edits always target the local project, and upload restores its cwd.
 if(m<2&&!s.gameplay.inspected.includes(m))return step('inspect',2,m===0?'브라우저에서 고장 난 메뉴판 보기':'계산대에서 커피 3잔 담아 보기',m===0?'360px 버튼을 눌러 휴대폰 화면을 보세요. 이름과 잘린 메뉴를 확인한 뒤 문제 확인 버튼을 누르세요.':'수량의 + 버튼으로 3잔을 담아 보세요. 13,500원이 나오는지 확인하고 문제 확인 버튼을 누르세요.','browser',{url:'http://localhost:5173'});
 if(m===0){const repair=menuRepairTask(facts);if(repair)return repair;}
 // From the second request on, the player finds the file from the client's clue (no file name, no auto-open).
 if(m===1&&!facts.rule)return step('rule',2,'합계를 계산하는 코드 찾아 고치기','가격이나 잔 수가 달라져도 영수증 합계가 맞아야 해요. 컴퓨터 앱의 파일 설명으로 계산 담당 파일을 찾고 price와 quantity가 결과에 어떻게 쓰이는지 살펴보세요.','editor',{file:'app.js',find:'operator',discover:true});
 if(m===2&&!facts.route)return step('route',2,'주문 서버 코드에서 메뉴 주소 연결','손님이 요청한 주소에서 메뉴를 받을 수 있어야 해요. 메뉴와 주문을 맡은 서버 파일을 찾아 손님의 요청 주소와 MENU_PATH를 비교해 보세요.','editor',{file:'server.py',find:'route',discover:true});
 if(m===2&&!facts.keep)return step('keep',2,'주문 서버 코드에서 주문 보관 켜기','응답을 보낸 뒤에도 지우가 주문 내용을 볼 수 있어야 해요. 서버 파일의 SAVE_ORDERS와 주문 보관 조건을 살펴보고 새 주문이 주문함에 남는지 확인해 보세요.','editor',{file:'server.py',find:'keep',discover:true});
 if(m===2){
  const transfer=upload(s,3);if(transfer)return transfer;
  if(!s.serverReady)return step('server',3,'서버 앱에서 컴퓨터 준비','내 PC 밖에서 주문을 받으려면 다른 컴퓨터가 필요해요. 서버 앱의 Ubuntu 설치를 누르세요.','server');
  const needsServer=!server.updated||!server.tools.includes('python3-pip')||!server.cloned||server.files[PROJECT+'/server.py']!==fs['server.py']||!server.pythonDeps.includes(PROJECT)||!server.processes.backend||server.backendSource!==fs['server.py'];
  if(needsServer){
   if(s.machine!=='server')return shell('ssh',3,'카페 서버에 접속하기','ssh는 다른 컴퓨터에 접속하는 명령이에요. 실행 뒤 터미널의 이름이 mono-server로 바뀌어요.','ssh dev@mono-server');
   if(!server.updated)return shell('server-update',3,'서버의 도구 목록 받기','새 컴퓨터에도 도구가 필요해요. 설치할 수 있는 목록부터 받아요.','sudo apt update');
   if(!server.tools.includes('python3-pip'))return shell('python',3,'서버 실행 도구 설치','Python은 주문 프로그램을 실행하고, pip는 필요한 준비물을 받아요.','sudo apt install git python3 python3-pip');
   if(!server.cloned&&server.cwd!=='/home/dev')return shell('server-home',3,'서버의 프로젝트 폴더 열기','서버에도 menu-site 폴더가 생겼어요. 그 안으로 이동하세요.','cd ~');
   if(!server.cloned)return shell('server-clone',3,'서버로 카페 파일 가져오기','CatHub에 보낸 수정본을 이 컴퓨터에도 복사해요.','git clone '+REPO_URL);
   if(server.cwd!==PROJECT)return shell('server-cd',3,'서버의 프로젝트 폴더 열기','서버에도 menu-site 폴더가 생겼어요. 그 안으로 이동하세요.','cd '+PROJECT);
   if(server.files[PROJECT+'/server.py']!==fs['server.py'])return shell('pull',3,'서버의 파일을 최신으로 받기','git pull은 CatHub의 최신 기록을 가져와요.','git pull');
   if(!server.pythonDeps.includes(PROJECT))return shell('pip',3,'주문 프로그램 준비물 받기','requirements.txt에 적힌 준비물을 설치해요.','pip install -r requirements.txt');
   if(server.processes.backend&&server.backendSource!==fs['server.py'])return shell('stop-api',3,'이전 주문 프로그램 종료','수정한 파일로 다시 켜기 위해 이전 프로그램을 종료해요.','pkill python3');
   return shell('start-api',3,'주문 프로그램 실행','python3 server.py를 실행하세요. 8000번 주소에서 주문을 기다리기 시작해요.','python3 server.py');
  }
  if(!s.apiEvidence.menu||!s.apiEvidence.order||!s.orders.length)return step('api',3,!s.apiEvidence.menu?'API 앱에서 메뉴 요청 보내기':'API 앱에서 주문 한 건 보내기',!s.apiEvidence.menu?'메뉴 가져오기를 선택하고 전송을 누르세요. 200 OK는 메뉴를 받았다는 뜻이에요.':'주문 보내기를 선택하고 전송을 누르세요. 201 Created와 서버 주문 기록을 확인해 보세요.','api');
 }
 const tested=s.tests?.mission===m&&s.tests.hash===sourceHash(fs)&&s.tests.checks.length===MISSIONS[m].checkNames.length&&s.tests.checks.every(c=>c.passed);
 if(!tested)return testFiles(MISSIONS[m].file);
 const transfer=upload(s,4);if(transfer)return transfer;
 const pr=r.pr;
 if(!pr||pr.commit.id!==r.remote.id||pr.status==='changes-requested')return step('review',4,'브라우저에서 검토 요청','CatHub의 PR 만들기 · 검토 요청을 누르세요. 지우에게 보낼 버전이 조건을 만족하는지 확인해요.','browser',{url:'https://cathub.dev/mono/menu-site?tab=pr'});
 if(pr.status==='approved')return step('merge',4,'승인된 수정본 확정하기','PR 병합을 누르면 검토한 수정본이 공개할 버전으로 정해져요.','browser',{url:'https://cathub.dev/mono/menu-site?tab=pr'});
 return step('deploy',4,'카페에 수정본 전달하기','검토한 버전 배포를 누르세요. 카페에 수정본이 전달되면 의뢰 보상을 받아요.','browser',{url:'https://cathub.dev/mono/menu-site?tab=pr'});
}

/** Finds a small editable token without changing or solving the source. */
export function taskSelection(task:Task,source:string):[number,number]|null{
 if(task.find==='heading'||task.find==='width')return menuSelection(task.find,source);
 const inline=inlineBackendTarget(task.find,source);
 if(inline){
  const start=inline.index+inline[1].length,quotes=task.find==='route'?1:0;
  return [start+quotes,start+inline[2].length-quotes];
 }
 const patterns:Record<string,RegExp>={operator:/return\s+price\s*([+*\/-])\s*quantity/,route:/^MENU_PATH\s*=\s*["']([^"']+)["']/m,keep:/^SAVE_ORDERS\s*=\s*(True|False)/m};
 const pattern=patterns[task.find??''];if(!pattern)return null;const match=pattern.exec(source);if(!match)return null;
 const start=match.index+match[0].lastIndexOf(match[1]);return [start,start+match[1].length];
}
