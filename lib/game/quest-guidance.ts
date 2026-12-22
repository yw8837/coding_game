import {windowRect,type Bounds,type Rect,type WindowState} from './windows.ts';
import {menuRepairTask,testFiles,type Task} from './workflow.ts';
import type {MenuInspection} from './preview.ts';
import type {GameState} from './engine.ts';
import {localizedCopy as copy} from './zh.ts';
import {nextCoachCommand,SETUP_GOALS} from './terminal-coach.ts';
import type {Language} from './translations.ts';

export type WindowTask=Task&{exampleCommand?:string};

/** Retain valid alternatives before saving a test result. A projection must
 * never supersede a fresh failure, advance the plot or expose a guided answer. */
export function directMenuTask(task:Task,fit:Record<'phone'|'desktop',Pick<MenuInspection['phone'],'title'|'issue'>>|null|undefined,hasCheck:boolean):Task{
 if(!fit||hasCheck||task.app!=='editor'||!['sign','size','test'].includes(task.id))return task;
 const sign=fit.phone.title&&fit.desktop.title;
 const size=!fit.phone.issue&&!fit.desktop.issue;
 return menuRepairTask({sign,size})??testFiles(task.file??'style.css');
}

export function editorDestination(task:Task){
 if(task.app!=='editor'||!task.file||task.discover)return;
 if(task.id==='test')return 'test' as const;
 if(task.find==='heading'||task.find==='width')return 'source' as const;
}

/** Keep the Computer shortcut, unless the player is already setting up by hand.
 * A hint is only revealed in details. It never pre-fills or runs a command. */
export function terminalSetupTask(state:GameState,task:Task,visibleApps:readonly string[],lang:Language):WindowTask {
 if(task.id!=='setup'||visibleApps.at(-1)!=='terminal')return task;
 const next=nextCoachCommand(state);
 if(!next)return task;
 const folder=next.concept==='cd'?next.command.slice(3).replace(/^"|"$/g,''):'';
 const tools=next.command.endsWith(' git')?'Git':'Node.js · npm';
 const titles={
  exit:copy('내 PC로 돌아가기','Return to your PC','自分のPCに戻る','返回本机'),
  clone:copy('CatHub에서 카페 파일 가져오기','Get the café files from CatHub','CatHubからカフェのファイルを取得','从 CatHub 获取咖啡馆文件'),
  cd:copy(`${folder} 폴더로 이동`,`Open the ${folder} folder`,`${folder} に移動`,`进入 ${folder} 目录`),
  'apt-update':copy('설치할 프로그램 목록 갱신','Refresh the package list','パッケージ一覧を更新','更新软件包列表'),
  'apt-install':copy(`${tools} 설치`,`Install ${tools}`,`${tools} をインストール`,`安装 ${tools}`),
  'npm-install':copy('카페가 쓰는 라이브러리 설치','Install the café’s libraries','カフェ用のライブラリを導入','安装咖啡馆项目的依赖'),
  'npm-dev':copy('카페 미리보기 시작','Start the café preview','カフェのプレビューを起動','启动咖啡馆预览'),
  pkill:copy('다른 미리보기 서버 멈추기','Stop the other preview server','別のプレビューを停止','停止另一个预览服务器'),
 };
 const why=next.concept==='apt-install'&&tools==='Git'
  ?copy('CatHub에서 프로젝트를 가져오려면 Git이 필요해요.','Git is needed to copy the project from CatHub.','CatHubからプロジェクトを取得するにはGitが必要です。','从 CatHub 获取项目需要 Git。')
  :SETUP_GOALS[next.concept];
 return {...task,id:'terminal-setup-'+next.concept,app:'terminal',title:titles[next.concept][lang],detail:why[lang],exampleCommand:next.command};
}

export function unreadWelcome(state:Pick<GameState,'mission'|'accepted'|'gameplay'>){
 return state.mission===0&&!state.accepted&&!state.gameplay.readMessages.includes('welcome');
}

function subtract(rect:Rect,cover:Rect):Rect[]{
 const left=Math.max(rect.x,cover.x),top=Math.max(rect.y,cover.y),right=Math.min(rect.x+rect.width,cover.x+cover.width),bottom=Math.min(rect.y+rect.height,cover.y+cover.height);
 if(left>=right||top>=bottom)return [rect];
 return [
  {x:rect.x,y:rect.y,width:rect.width,height:top-rect.y},
  {x:rect.x,y:bottom,width:rect.width,height:rect.y+rect.height-bottom},
  {x:rect.x,y:top,width:left-rect.x,height:bottom-top},
  {x:right,y:top,width:rect.x+rect.width-right,height:bottom-top},
 ].filter(piece=>piece.width>0&&piece.height>0);
}

/** The same window order/geometry used by DesktopOS, including snapped windows. */
export function visibleQuestApps(windows:readonly WindowState[],bounds:Bounds,compact:boolean):string[]{
 const open=windows.filter(window=>!window.closed&&!window.minimized);
 if(compact)return open.length?[open.at(-1)!.id]:[];
 return open.filter((window,index)=>{
  const rect=windowRect(window,bounds);
  // pc-titlebar is 38px tall, with a 1px window border. A title bar or
  // narrow uncovered edge cannot expose enough content to do the task.
  let remaining=[{x:rect.x+1,y:rect.y+39,width:Math.max(0,rect.width-2),height:Math.max(0,rect.height-40)}];
  for(const above of open.slice(index+1))remaining=remaining.flatMap(rect=>subtract(rect,windowRect(above,bounds)));
  return remaining.some(piece=>piece.width>=120&&piece.height>=80);
 }).map(window=>window.id);
}

export function questGuidance(task:Task,guidedActive:boolean,visibleApps:readonly string[],browserUrl?:string){
 const target=guidedActive&&task.app!=='messages'&&task.app!=='career'&&!task.next?'repair':task.app;
 // Opening an app is navigation, not completion. Commands and next-chapter
 // actions still need their buttons even while their destination is visible.
 const targetVisible=visibleApps.includes(target);
 // Direct editor file selection is local to the editor, so an open window
 // does not prove the requested file is selected. Keep its switch-file action.
 // Browser navigation is also needed when the window shows a different URL.
 // A contract shows the working filename for orientation, but opening the
 // contract again can't switch the selected file inside its own work pane.
 const needsDestination=!guidedActive&&((target==='editor'&&!!task.file)||(!!task.url&&task.url!==browserUrl));
 return {target,targetVisible,showAction:!targetVisible||needsDestination||(!guidedActive&&!!task.command)||!!task.next};
}
