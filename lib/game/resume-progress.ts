import {createGame,type GameState} from './engine.ts';
import {HOME} from './content.ts';

function progressState(state:GameState):GameState {
 // System notices/logs and save-format migrations do not represent player work.
 return {...state,notice:'',logs:[],gameplay:{...state.gameplay,career:{
  ...state.gameplay.career,rulesRevision:2,
  release:{...state.gameplay.career.release,formatRevision:2},
 }}};
}

// Match the stock note first, then compare the entire state. A missing or
// edited file on either machine still counts, even with no terminal history.
const path=HOME+'/welcome.txt';
const initialByNote=new Map<string,GameState>();
for(const lang of ['ko','en','ja','zh'] as const){
 const fresh=createGame(lang);
 initialByNote.set(fresh.machines.local.files[path],progressState(fresh));
}
const legacy=createGame();
const previousNote='CODE:SHIFT 작업실에 오신 것을 환영합니다.\nhelp로 지원 명령을 확인하세요.\n';
legacy.machines.local.files[path]=legacy.machines.server.files[path]=previousNote;
initialByNote.set(previousNote,progressState(legacy));

function equalValue(a:unknown,b:unknown):boolean {
 if(a===b)return true;
 if(a===null||b===null||typeof a!=='object'||typeof b!=='object')return false;
 if(Array.isArray(a)||Array.isArray(b))return Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>equalValue(v,b[i]));
 const left=a as Record<string,unknown>,right=b as Record<string,unknown>;
 const keys=Object.keys(left);
 return keys.length===Object.keys(right).length&&keys.every(key=>Object.hasOwn(right,key)&&equalValue(left[key],right[key]));
}

/** Resume unfinished work too; a completed mission is not required. */
export function hasGameProgress(state:GameState):boolean {
 const initial=initialByNote.get(state.machines.local.files[path]);
 return !initial||!equalValue(progressState(state),initial);
}
