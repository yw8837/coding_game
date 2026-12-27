'use client';

import {Check,Play,RotateCcw,ArrowRight,TriangleAlert} from 'lucide-react';
import {inspectionState,type CaseRun,type careerScenarios} from '@/lib/game/career-playground';
import {customerNotes} from '@/lib/game/career-customer-notes';
import {customerCaseName,customerOutcome} from '@/lib/game/career-display';
import type {Language} from '@/lib/game/translations';
import {localizedCopy} from '@/lib/game/zh';

type Props={
 jobId:string;
 lang:Language;
 scene:NonNullable<ReturnType<typeof careerScenarios>>;
 source:string;
 index:number;
 run:CaseRun|null;
 attempts:CaseRun[];
 chooseCase:boolean;
 guided:boolean;
 value:(raw:string)=>string;
 onSelect:(n:number)=>void;
 onRun:(n:number)=>void;
 onInspect?:()=>void;
};

export function CareerCaseControls({jobId,lang,scene,source,index,run,guided,value,onSelect,onRun,onInspect,attempts,chooseCase}:Props){
 const tr=(ko:string,en:string,ja:string,zh?:string)=>localizedCopy(ko,en,ja,zh)[lang];
 const check=scene.cases[index];
 const fresh=run?.source===source&&run.selected===index;
 const status=inspectionState(scene,source,index,run);
 const needsCase=status==='choose'||status==='compare';
 // Direct Work can combine a trial and inspection. A passing control is only a trial.
 const quickTrial=!guided&&status==='choose';
 const canOpen=!needsCase||quickTrial;
 const discovery=chooseCase&&status!=='repair'&&status!=='clear';
 const compare=status==='compare'&&!!onInspect;
 // History is de-duplicated by case. Only show an observation from this exact
 // revision, and use its own units (one job can mix money and order counts).
 const previous=discovery&&fresh?attempts.at(-2):undefined;
 const prior=previous?.source===source?scene.cases[previous.selected]:undefined;
 const track=()=>{
  if(!canOpen||!onInspect)return;
  if(quickTrial){
   onRun(index);
   if(check.passed)return;
  }
  onInspect();
 };
 const next=()=>onRun((index+1)%scene.cases.length);
 // On a mismatch, the very next Tab should trace the evidence the player just found.
 const repairFirst=!!onInspect&&canOpen;
 const another=!discovery&&fresh&&scene.cases.length>1&&<button type="button" className={compare?'primary-button':'coach-text-button'} data-testid="next-trial" onClick={next}>
  {tr('다음 상황 시험','Try next case','次の条件も試す','测试下一种情况')}<ArrowRight size={14} aria-hidden="true"/>
 </button>;
 const problem=tr('손님이 겪은 문제를 찾아보세요.','Reproduce the customer’s problem.','お客さんの困りごとを再現しましょう。','重现顾客遇到的问题。');
 return <>
  <div className="career-scenario-controls">
   {discovery?<div className="case-options" data-testid="case-options" role="group" aria-label={problem}>
    <strong>{tr('어느 때 문제가 생길까요?','Which case goes wrong?','どの場面で問題が起きますか？','哪种情况会出错？')}</strong>
    {scene.cases.map((item,i)=>{
     const observation=attempts.find(attempt=>attempt.source===source&&attempt.selected===i);
     return <button type="button" data-testid={'try-case-'+i} key={i} aria-pressed={fresh&&index===i}
      data-result={!observation?'unknown':observation.passed?'match':'difference'} onClick={()=>onRun(i)}>
      {observation?observation.passed?<Check size={15} aria-label={tr('정상','Matches','一致','符合')}/>:<TriangleAlert size={15} aria-label={tr('차이 발견','Mismatch','不一致','不符')}/>:<Play size={14} aria-hidden="true"/>}
      {customerCaseName(item.name,lang)}
     </button>;
    })}
   </div>:<>
    <label htmlFor={'scenario-'+jobId}>{onInspect?problem:tr('시험할 상황','Situation to try','試す場面')}</label>
    <select id={'scenario-'+jobId} data-testid="career-scenario-select" value={index} disabled={scene.unavailable}
     onChange={event=>onSelect(Number(event.target.value))}>
     {scene.cases.map((item,i)=><option key={i} value={i}>{customerCaseName(item.name,lang)}</option>)}
    </select>
    <div className="case-actions">
     {!scene.unavailable&&<button type="button" className={fresh?'outline-button':'primary-button'} data-testid="career-scenario-run" onClick={()=>onRun(index)}>
      <Play size={15}/>{scene.action[lang]}
     </button>}
     {!repairFirst&&another}
    </div>
   </>}
   {onInspect&&<button type="button" className={canOpen&&(fresh||quickTrial)?'primary-button':'outline-button'} data-testid="career-inspect" disabled={!canOpen} onClick={track}>
    {status==='repair'?tr('파일 형식 고치기','Repair the file format','ファイル形式を直す','修复文件格式')
     :status==='clear'?tr('파일 열고 전체 검사하기','Open files for a full check','ファイルを開いて全体を検査','打开文件进行完整检查')
     :quickTrial?tr('실행하고 차이 추적하기','Run and trace a mismatch','実行して違いを追う','运行并追踪差异')
     :tr('이 상황을 보며 파일 열기','Track this case · open files','この場面を見ながらファイルを開く','跟踪此情境并打开文件')}<ArrowRight size={14}/>
   </button>}
   {repairFirst&&another}
  </div>
  <div className={'career-scenario-ticket '+(fresh?(run.passed?'matched':'mismatched'):'')} data-testid="career-scenario-result" aria-live="polite">
   {discovery&&!fresh?<><small>{tr('손님이 남긴 말','Customer note','お客さんの声','顾客留言')}</small><p className="case-brief" data-testid="customer-note">{customerNotes[jobId][lang]}</p></>:<>
    {!onInspect||discovery||scene.unavailable?<small>{customerCaseName(check.name,lang)}</small>:null}
    <div><span>{tr('고객이 기대하는 결과','Client expects','お客さんの期待')}</span><strong>{value(check.expected)}</strong></div>
    <div><span>{tr('현재 파일의 결과','Your file returns','現在のファイルの結果')}</span><strong data-testid="career-scenario-actual">{fresh?value(run.actual):'—'}</strong></div>
    {previous&&prior&&<p className="case-comparison" data-testid="case-comparison" data-result={previous.passed?'match':'difference'}>
     {previous.passed?<Check size={15} aria-label={tr('정상','Matches','一致','符合')}/>:<TriangleAlert size={15} aria-label={tr('차이 발견','Mismatch','不一致','不符')}/>}
     <span>{tr('직전','Previous','直前','上一次')} · {customerCaseName(prior.name,lang)} → <b>{customerOutcome(jobId,previous.selected,previous.actual,lang,prior.unit,prior.expected)}</b></span>
    </p>}
    <p>{scene.unavailable?tr('파일을 읽을 수 없어요. 편집 화면에서 파일 형식을 먼저 고쳐 주세요.','The file could not be read. Repair its format in the editor first.','ファイルを読めません。編集画面で形式を先に直してください。')
     :discovery&&compare?tr('이때는 정상이에요. 다른 조건을 골라 보세요.','This one works. Try another case.','ここは正常です。別の条件を試しましょう。','这次正常，再换个条件试试。')
     :discovery&&fresh?tr('차이를 찾았어요. 파일을 열어 원인을 찾아보세요.','Mismatch found. Open the file to find out why.','違いを発見。ファイルを開いて原因を探しましょう。','发现差异。打开文件找出原因。')
     :compare?tr('이 경우는 맞아요. 다른 조건에서 손님이 겪은 차이를 찾아보세요.','This case works. Try another input to find what went wrong.','ここは合っています。別の条件で違いを見つけましょう。','这个情境正常。换个条件找出顾客遇到的问题。')
     :fresh&&run.passed?<><Check size={16}/>{tr('이 상황은 해결됐어요. 다른 상황과 전체 검사도 확인하세요.','This situation works. Try the others and run all checks.','この場面は直りました。他の場面と全体の検査も確認しましょう。')}</>
     :fresh?tr('요청과 달라요. 파일을 고친 뒤 같은 상황을 다시 실행해 보세요.','The result differs. Edit the file, then run this same situation again.','依頼と違います。ファイルを直して同じ場面をもう一度実行しましょう。')
     :run?<><RotateCcw size={15}/>{tr('파일이나 상황이 바뀌었어요. 다시 실행해 주세요.','The file or situation changed. Run it again.','ファイルか場面が変わりました。再実行してください。')}</>
     :onInspect&&guided&&needsCase?tr('실행 결과가 요청과 다르면 파일을 열 수 있어요.','Run a case. When the results differ, open the files.','実行結果が依頼と違うとファイルを開けます。','运行情境。结果与委托不同时即可打开文件。')
     :tr('상황을 고르고 실행하면 여기에 결과가 나와요.','Choose a situation and run it to see the result here.','場面を選んで実行するとここに結果が出ます。')}</p>
   </>}
  </div>
 </>;
}
