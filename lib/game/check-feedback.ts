import {projectFiles,sourceHash,type Check,type GameState} from './engine.ts';
import {MISSIONS} from './content.ts';
import {checkedOrderDetail,type CheckedOrder} from './cafe-calculation.ts';

export type FailedMissionCheck=Check&{file:string;index:number;order?:CheckedOrder};

export function displayMissionCheck(check:Check,mission:number,index:number):Check&{order?:CheckedOrder}{
 const receipt=mission===1?checkedOrderDetail(check.detail,index):null;
 return receipt?{...check,...receipt}:check;
}

/** Only show failures from the current saved files, with a concrete repair destination. */
export function currentMissionChecks(state:GameState){
 const tests=state.tests;
 return tests&&tests.mission===state.mission&&tests.hash===sourceHash(projectFiles(state))?tests:null;
}

export function failedMissionChecks(state:GameState,activeFile?:string):FailedMissionCheck[]{
 const tests=currentMissionChecks(state);
 if(!tests)return [];
 const failures=tests.checks.flatMap((check,index)=>check.passed?[]:[{...displayMissionCheck(check,state.mission,index),index,file:state.mission===0?(index===0?'index.html':'style.css'):MISSIONS[state.mission].file}]);
 // The coach expands the first failure. Keep every check and its original index.
 if(activeFile)failures.sort((a,b)=>Number(b.file===activeFile)-Number(a.file===activeFile));
 return failures;
}
