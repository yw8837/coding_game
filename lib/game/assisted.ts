import {act,runCommand,cafeChecksPassed,dirtyFiles,isProjectServerRunning,type GameState} from './engine.ts';
import {REPO_URL,PROJECT} from './content.ts';
import type {GameEdition} from './edition.ts';
import type {Language} from './translations.ts';

// The coach can set up tools, run the server and send checked work. Only edits change source.
export type AssistAction = 'prepare'|'trial'|'publish';

function command(s:GameState,line:string,edition:GameEdition,language:Language='ko'):GameState {
 const result=runCommand(s,line,edition,language);
 if(result.error)throw new Error(result.output);
 return result.state;
}
export function prepareWorkspace(state:GameState,edition:GameEdition='full',language:Language='ko'):GameState {
 let s=act(state,{type:'accept'},edition);
 if(s.machine==='server')s=command(s,'exit',edition);
 s=act(s,{type:'discover',what:'repo'},edition);
 if(!s.repo){s=command(s,'cd ~',edition);s=command(s,'git clone '+REPO_URL,edition,language);}
 if(!s.machines.local.updated)s=command(s,'sudo apt update',edition);
 if(!s.machines.local.tools.includes('npm'))s=command(s,'sudo apt install nodejs npm',edition);
 s=command(s,'cd "'+s.repo!.root+'"',edition);
 if(!s.machines.local.dependencies.includes(s.repo!.root))s=command(s,'npm install',edition);
 if(!isProjectServerRunning(s)){
  if(s.machines.local.processes.frontend)s=command(s,'pkill node',edition);
  s=command(s,'npm run dev',edition);
 }
 s.notice='수리 도구가 준비됐어요. 카페 화면에서 직접 고쳐 보세요.';
 return s;
}
function sendWork(state:GameState,edition:GameEdition):GameState {
 let s=state;
 if(s.machine==='server')s=command(s,'exit',edition);
 s=command(s,'cd "'+s.repo!.root+'"',edition);
 // Stage the whole current snapshot even when an earlier staged edit was reverted.
 s=command(s,'git add .',edition);
 if(dirtyFiles(s).length)s=command(s,'git commit -m "Complete chapter '+(s.mission+1)+'"',edition);
 return command(s,'git push',edition);
}
export function prepareTrial(state:GameState,edition:GameEdition='full',language:Language='ko'):GameState {
 let s=prepareWorkspace(state,edition,language);
 if(s.mission!==2)return s;
 s=sendWork(s,edition);s=act(s,{type:'install-server'},edition);
 s=command(s,'ssh dev@mono-server',edition);
 if(!s.machines.server.updated)s=command(s,'sudo apt update',edition);
 s=command(s,'sudo apt install git python3 python3-pip',edition);
 if(!s.machines.server.cloned){s=command(s,'cd ~',edition);s=command(s,'git clone '+REPO_URL,edition,language);}
 s=command(s,'cd '+PROJECT,edition);s=command(s,'git pull',edition);
 if(!s.machines.server.pythonDeps.includes(PROJECT))s=command(s,'pip install -r requirements.txt',edition);
 if(s.machines.server.processes.backend)s=command(s,'pkill python3',edition);
 s=command(s,'python3 server.py',edition);
 return command(s,'exit',edition);
}
export function assist(state:GameState,action:AssistAction,edition:GameEdition='full',language:Language='ko'):GameState {
 if(action==='prepare')return prepareWorkspace(state,edition,language);
 if(action==='trial')return prepareTrial(state,edition,language);
 if(!state.repo)return {...state,notice:'먼저 의뢰를 시작해 주세요.'};
 if(action==='publish'){
  if(!cafeChecksPassed(state))return {...state,notice:'손님 테스트를 모두 통과하면 전달할 수 있어요.'};
  let s=sendWork(state,edition);
  for(const type of ['open-pr','merge-pr','deploy'] as const)s=act(s,{type},edition);
  return s;
 }
 // Ignore retired button actions, including any dispatched by an older UI.
 return state;
}
