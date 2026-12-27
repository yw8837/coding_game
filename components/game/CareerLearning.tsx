'use client';
import {localizedCopy} from '@/lib/game/zh';

import {useEffect,useRef,useState} from 'react';
import {useLanguage} from '@/lib/game/i18n';
import type {CareerJob} from '@/lib/game/career-content';
import {evaluateCareer,type CareerCheck} from '@/lib/game/career-evaluation';
import {applyLearningStep,learningFormatHint,learningProgress,restoreLearningFile} from '@/lib/game/career-learning';
import {changedSource,learningChanges,retryCustomer} from '@/lib/game/learning-display';
import {careerDisplayValue,customerCaseName,customerOutcome,receiptValue} from '@/lib/game/career-display';
import {CAREER_SCENARIOS} from '@/lib/game/career-playground';
import {bakeryPacking,packingSummary} from '@/lib/game/bakery-packing';
import {shopTrialForCase} from '@/lib/game/shop-trials';
import type {CustomerFocus} from './CareerPlayground';
import {TrackedOrder} from './ShopTrial';
import {alignCareerField,focusCareerField} from './career-focus';

type RetryGuest=NonNullable<ReturnType<typeof retryCustomer>>;

function CustomerRetry({guest,jobId,files}:{guest:RetryGuest;jobId:string;files:Record<string,string>}){
 const lang=useLanguage();
 const format=(value:string)=>customerOutcome(jobId,guest.index,value,lang,guest.current.unit,guest.current.expected);
 const visit=shopTrialForCase(jobId,guest.index);
 const packing=visit?.id==='bakery-price'?bakeryPacking(files,visit.input.quantity).current:null;
 return <div className="retry-customer" data-testid="retry-customer">
  <b>{customerCaseName(guest.current.name,lang)}</b>
  <span>{guest.changed?<>{format(guest.old.actual)} → </>:localizedCopy('그대로예요 · ','Unchanged · ','変化なし · ','未变化 · ')[lang]}
   <strong>{format(guest.current.actual)}</strong></span>
  {packing&&<span data-testid="retry-packing">{packingSummary(packing)[lang]}</span>}
  <span>{localizedCopy('손님 요청','Client needs','お客さんの希望','顾客需要')[lang]} <strong>{format(guest.current.expected)}</strong></span>
 </div>;
}

export function CareerLearning({job,files,onEdit,onTest,onReply,onCodeMode,simple=false,focus}:{focus?:CustomerFocus;job:CareerJob;simple?:boolean;files:Record<string,string>;onEdit:(file:string,content:string)=>void;onTest:()=>void;onReply?:()=>void;onCodeMode:()=>void}){
 const language=useLanguage(),tr=(ko:string,en:string,ja:string,zh?:string)=>localizedCopy(ko,en,ja,zh)[language];
 const field=useRef<HTMLInputElement>(null);
 const task=useRef<HTMLElement>(null);
 const progress=learningProgress(job.id,files),evaluation=evaluateCareer(job.id,files);
 const [index,setIndex]=useState(()=>Math.max(0,progress.states.findIndex(state=>!state.done))),[input,setInput]=useState(''),[help,setHelp]=useState(false),[notice,setNotice]=useState<'wrong'|'correct'|'input'|'format'|'restored'|'rejected'|'same'|null>(null);
 const [pending,setPending]=useState<{file:string;content:string;code:string;correct:boolean;before?:CareerCheck[];restored?:boolean}|null>(null),[saved,setSaved]=useState<{file:string;content:string;code:string;correct:boolean;before?:CareerCheck[]}|null>(null);
 // eslint-disable-next-line react-hooks/set-state-in-effect -- Confirm a submitted change against the actual source received from the engine before reporting a save.
 useEffect(()=>{if(!pending)return;if(files[pending.file]===pending.content){setSaved(pending);setNotice(pending.restored?'restored':pending.correct?'correct':'wrong');}else {setSaved(null);setNotice('rejected');}setPending(null);},[files,pending]);
 useEffect(()=>{
  if(!task.current||!notice)return;
  const action=task.current.querySelector<HTMLElement>('[data-testid="career-learning-next"], [data-testid="career-learning-test"]');
  const feedback=task.current.querySelector<HTMLElement>('[data-testid="career-learning-feedback"]');
  if(notice==='correct'&&action){
   action.focus({preventScroll:true});
   action.scrollIntoView({block:'nearest',behavior:'instant'});
   return;
  }
  if(field.current&&notice!=='restored')focusCareerField(field.current);
  feedback?.scrollIntoView({block:'nearest',behavior:'instant'});
 },[notice,saved]);
 const savedCode=saved&&files[saved.file]===saved.content?saved.code:'';
 const tracked=focus&&evaluation.checks[CAREER_SCENARIOS[job.id]?.cases[focus.index]];
 const changes=savedCode&&saved?.before?learningChanges(saved.before,evaluation.checks,focus?.trial?undefined:tracked):[];
 const step=progress.steps[index],state=progress.states[index];
 if(!step||!state)return null;
 const resultText=(value:string,expected:string)=>careerDisplayValue(value,language,expected);
 const display=(value:unknown)=>typeof value==='string'?value:JSON.stringify(value);
 const move=(next:number)=>{
  setIndex(next);setInput('');setHelp(false);setNotice(null);setSaved(null);
  requestAnimationFrame(()=>{if(field.current)focusCareerField(field.current);});
 };
 const apply=(value:string)=>{const result=applyLearningStep(job.id,step.id,files,value);if(!result.ok){setNotice(result.reason==='format'?'format':'input');setSaved(null);return;}if(result.content===files[result.file]){setNotice('same');setSaved(null);return;}setPending({file:result.file,content:result.content,code:changedSource(files[result.file]??'',result.content),correct:result.correct,before:evaluation.checks});onEdit(result.file,result.content);};
 const restore=(file:string)=>{const starter=restoreLearningFile(job.id,file);if(starter!==null){setPending({file,content:starter,code:'',correct:false,restored:true});onEdit(file,starter);setInput('');}};
 const next=progress.states.findIndex((item,i)=>i>index&&!item.done);
 const remaining=progress.states.findIndex(item=>!item.done);
 const allDone=progress.done===progress.steps.length;
 const actions=onReply?<div className="career-learning-checked">
  <strong>{tr('저장한 파일이 검사를 통과했어요.','These files passed the checks.','保存したファイルは検査に合格しました。','已保存的文件通过了检查。')}</strong>
  <button type="button" className="primary-button" data-testid="career-learning-reply" onClick={onReply}>
   {tr('고객에게 보낼 답장 고르기','Choose a reply','お客さんへの返事を選ぶ','选择给客户的回复')}
  </button>
 </div>:<button type="button" className="primary-button" data-testid="career-learning-test" onClick={onTest}>
  {tr('현재 파일 검사','Check current files','現在のファイルを検査','检查当前文件')}
 </button>;
 // A valid custom timetable, for example, can satisfy every client check without matching the guided edit.
 if(evaluation.passed&&!allDone)return <section className="career-learning" data-testid="career-learning">
  <div className="career-learning-complete" data-testid="career-learning-alternate">
   <strong>{tr('내 풀이로 손님의 요청을 모두 맞췄어요.','Your solution meets every client requirement.','自分の解き方ですべての依頼条件を満たしました。','你用自己的方案满足了客户的所有要求。')}</strong>
   {actions}
  </div>
 </section>;
 const questionId='career-question-'+job.id;
 const feedbackId='career-feedback-'+job.id;
 const retry=state.supported&&(notice==='input'||notice==='same'||notice==='wrong'||notice==='rejected');
 const guest=notice==='wrong'&&savedCode&&saved?.before
  ?retryCustomer(job.id,saved.before,evaluation.checks,focus?.trial?undefined:focus?.index)
  :undefined;
 const changeInput=(value:string)=>{
  setInput(value);
  if(!notice)return;
  setNotice(null);
  // The first edit after a verdict brings the customer back into view once.
  // Ordinary typing, including IME composition, never moves the caret.
  requestAnimationFrame(()=>{
   if(field.current&&field.current===document.activeElement)alignCareerField(field.current);
  });
 };
 const feedback=<div role="status" id={feedbackId} data-retry={retry}
  className={'career-learning-feedback '+(state.done&&!retry?'done':'')} data-testid="career-learning-feedback">
  {notice==='same'?tr('저장된 값과 같아요. 현재 결과와 요청을 비교해 보세요.','This is already the saved value. Compare the current result with the request.','すでに保存されている値です。現在の結果と依頼を比べましょう。')
   :notice==='rejected'?tr('파일이 저장되지 않았어요. 수정 가능한 의뢰인지 확인해 주세요. 이전 파일은 그대로입니다.','The file was not saved. Check that this job can be edited. Your previous file is unchanged.','ファイルを保存できませんでした。この依頼が編集可能か確認してください。前のファイルはそのままです。')
   :notice==='input'?learningFormatHint(step,job.act)[language]
   :notice==='format'?tr('현재 파일을 읽을 수 없어요. 복구하거나 직접 편집해 주세요.','The current file cannot be read. Restore it or edit it directly.','現在のファイルを読めません。復元するか直接編集してください。')
   :notice==='restored'?tr('이 파일을 처음 받은 상태로 돌렸어요. 하나씩 다시 해 보세요.','This file is back to its original state. Try each small change again.','このファイルを受け取った状態に戻しました。1つずつ試しましょう。')
   :guest?<CustomerRetry guest={guest} jobId={job.id} files={files}/>
   :notice==='wrong'?tr('값을 바꿨어요. 아래 결과를 보고 다른 값을 시험해 보세요.','The value changed. Look at the result below and try another value.','値が変わりました。下の結果を見て別の値を試しましょう。')
   :state.done?tr('이 부분은 요청과 맞아요.','This part matches the request.','この部分は依頼に合っています。'):tr('값을 바꿔 아래 결과가 어떻게 달라지는지 보세요.','Change a value and see how the result below responds.','値を変えて下の結果の変化を見ましょう。')}
  {state.done&&!retry&&<p>{step.why[language]}</p>}
 </div>;
 const parts=<nav className="career-learning-progress" aria-label={tr('수정할 부분','Parts to fix','修正する部分')}>{progress.steps.map((item,i)=><button type="button" key={item.id} aria-current={i===index?'step':undefined} data-testid={'career-learning-step-'+i} onClick={()=>move(i)} aria-label={`${i+1}. ${item.title[language]}`}>{progress.states[i].done?'✓':i+1}</button>)}</nav>;
 return <section ref={task} className="career-learning" data-testid="career-learning" data-simple={simple} aria-label={tr('한 부분씩 고치기','Fix one part at a time','1つずつ直す')}>
  <header><div><span>{tr(`${job.act}장 · ${job.act<3?'직접 값 쓰기':'한 줄 써 보기'}`,`Act ${job.act} · ${job.act<3?'Type a value':'Write one line'}`,`${job.act}章 · ${job.act<3?'値を自分で書く':'1行を書く'}`,`第${job.act}章 · ${job.act<3?'亲手输入数值':'试写一行代码'}`)}</span>{!simple&&<h3>{tr('지금은 한 가지만 고쳐요.','One small change at a time.','今は1つだけ直しましょう。')}</h3>}</div>{simple&&parts}<strong aria-label={tr('고친 부분','Parts fixed','直した部分')}>{progress.done} / {progress.steps.length}</strong></header>
  {!simple&&parts}
  <div className="career-learning-task">
   <details key={step.id} className="career-step-source" data-testid="career-step-source"
    onToggle={()=>{if(field.current)alignCareerField(field.current);}}>
    <summary className="career-learning-meta">
     <span className="career-learning-file">
      <span><span aria-hidden="true">▸</span> {step.file}</span><code>{step.id}</code>
     </span>
     <span className="career-learning-current">{tr('현재 저장된 값','Currently saved value','現在保存されている値')}: <code data-testid="career-learning-current">{state.supported?display(state.current):tr('읽을 수 없음','Unreadable','読み取れません')}</code></span>
    </summary>
    <pre tabIndex={0} aria-label={step.file}>{files[step.file]}</pre>
   </details>
   <h4 id={questionId}>{step.title[language]}</h4>
   {!state.supported?<div className="career-learning-recovery"><p>{tr('이 파일은 한 부분씩 고치기 어려운 모양이 됐어요. 처음 받은 파일로 되돌리거나 직접 편집할 수 있습니다.','This file has a shape that this small edit cannot handle. Restore the original client file or edit it directly.','このファイルは部分修正が難しい形です。受け取った状態に戻すか直接編集できます。')}</p><button type="button" data-testid="career-learning-restore" onClick={()=>restore(step.file)}>{tr('이 파일만 처음으로 되돌리기','Restore only this file','このファイルだけ最初に戻す')}</button><button type="button" onClick={onCodeMode}>{tr('코드 직접 편집','Edit code directly','コードを直接編集')}</button></div>:<>
    <form className="career-learning-input" onSubmit={event=>{event.preventDefault();apply(input);}}><label htmlFor={'learning-'+job.id+'-'+step.id}>{step.addressRule?tr('email을 바꾸는 JavaScript 식','JavaScript expression using email','email を変換する JavaScript 式','转换 email 的 JavaScript 表达式'):job.act<3?tr('파일에 저장할 값 직접 입력','Type the value to save in the file','ファイルに保存する値を入力'):step.expression?tr('조건·계산 식 연습','Practice a condition or calculation','条件・計算式の練習'):tr('파일 안에 들어갈 JSON 한 줄','One JSON property for the file','ファイルに入れるJSON1行')}</label><div><input ref={field} id={'learning-'+job.id+'-'+step.id} data-testid="career-learning-input" aria-describedby={retry?questionId+' '+feedbackId:questionId} aria-invalid={notice==='input'} value={input} maxLength={100} spellCheck={false} autoComplete="off" placeholder={job.act<3?'___':step.expression?'___':JSON.stringify(step.id.split('.').at(-1))+': ___'} onChange={event=>changeInput(event.target.value)}/><button type="submit" data-testid="career-learning-apply" disabled={!input.trim()||!!pending}>{tr('내 값을 파일에 적용','Apply my value to the file','自分の値をファイルに適用')}</button></div></form>
    {retry&&feedback}
    {step.addressRule&&<p className="career-learning-safe" data-testid="address-example"><code>{step.addressRule==='trim'?'" LUNA@example.test " → "LUNA@example.test"':'"Jun@Example.test" → "jun@example.test"'}</code><br/>{tr('email은 명단의 각 주소예요. 식이 여러 주소에서 예시처럼 작동하면 설정이 켜져요.','email stands for each address. The switch turns on when your expression works across the list.','email は各行のアドレスです。式が複数のアドレスで例のように動くと設定が有効になります。','email 表示每行的地址。表达式在多个地址上都能正确转换时，对应设置就会开启。')}</p>}
    {step.expression&&<p className="career-learning-safe">{tr('식을 바꾸면 그 뜻에 맞게 다음 설정이 저장돼요.','Your expression sets the following property.','式の意味に合わせて次の設定が保存されます。','输入的表达式会转换为下面的设置。')} <code>{JSON.stringify(step.id)+': '+JSON.stringify(state.current)}</code></p>}
    <p className="career-learning-safe">{tr('다른 값을 써도 괜찮아요. 보상이 줄지 않고 언제든 다시 바꿀 수 있어요.','Trying another value is safe. Rewards stay the same and you can change it again.','別の値も試せます。報酬は減らず、いつでも変えられます。')}</p>
    <button type="button" className="career-text-button" data-testid="career-learning-help" aria-expanded={help} onClick={()=>setHelp(!help)}>{tr('단서 · 어디를 볼까?','Clue · where should I look?','手がかり · どこを見よう？','线索 · 从哪里看起？')}</button>
    {help&&<div className="career-learning-help" data-testid="career-learning-clue">
     <p>{job.hints[0][language]}</p><p>{learningFormatHint(step,job.act)[language]}</p>
     <details><summary>{tr('손님이 보낸 파일 살펴보기','Inspect the client’s files','依頼人のファイルを見る','查看客户的文件')}</summary>{Object.entries(files).map(([name,source])=><div key={name}><strong>{name}</strong><p>{job.fileDescriptions[name]?.[language]}</p><pre>{source}</pre></div>)}</details>
    </div>}
   </>}
   {!retry&&feedback}
   {savedCode&&<div className="career-learning-saved" data-testid="career-learning-saved">
    <strong>{tr('내 파일에 저장된 변경','Change saved in my file','ファイルに保存した変更')}</strong>
    <pre>{savedCode}</pre>
    {focus?.trial&&<TrackedOrder job={job} files={files} trial={focus.trial} unsaved={false} feedback/>}
    {changes.slice(0,focus?.trial?1:2).map(({old,current,changed},i)=>{
     const format=(value:string)=>receiptValue(job.id,value,language,current.unit,current.expected);
     return <p key={current.name.en} data-testid={i===0&&!focus?.trial?'career-learning-impact':'career-learning-comparison'} data-changed={changed}>
      {customerCaseName(current.name,language)} · {changed?<>{format(old.actual)} → </>:tr('변동 없음 ','Unchanged ','変化なし ','未变化 ')}
      <strong>{format(current.actual)}</strong>
      {!current.passed&&<> ({tr('요청','Expected','依頼','预期')} {format(current.expected)})</>}
     </p>;
    })}
   </div>}
   {state.done&&!allDone&&<button type="button" className="primary-button" data-testid="career-learning-next" onClick={()=>move(next>=0?next:remaining)}>{tr('다음 부분으로','Next part','次の部分へ')}</button>}
  </div>
  {allDone&&<div className="career-learning-complete">
   {!onReply&&<>
    <strong>{tr('한 부분씩 모두 고쳤어요.','Every small part is fixed.','すべての部分を直しました。','每个步骤都已修好。')}</strong>
    <p>{tr('마지막으로 현재 파일을 검사한 뒤 고객에게 답장하고 전달하세요.','Check the current files, then reply to the client and deliver.','最後に現在のファイルを検査し、お客さんに返事をして提出しましょう。','检查当前文件，然后选择回复并交付。')}</p>
   </>}
   {actions}
   {!evaluation.passed&&<div className="career-learning-recovery"><p>{tr('다른 부분도 요청과 달라요. 직접 편집하거나 아래 파일을 하나씩 복구할 수 있어요. 복구하면 이 파일의 수정도 처음부터 합니다.','Another part differs from the request. Edit directly or restore a file below. Restoring starts that file’s edits over.','他の部分も依頼と違います。直接編集するか下のファイルを復元できます。復元するとそのファイルの修正をやり直します。')}</p><button type="button" onClick={onCodeMode}>{tr('코드 직접 편집','Edit code directly','コードを直接編集')}</button>{Object.keys(job.files).map(file=><button type="button" key={file} onClick={()=>restore(file)}>{file} · {tr('처음으로','Restore','最初に戻す')}</button>)}</div>}
  </div>}
  <details className="career-learning-output" open={!simple}><summary>{tr('지금 파일로 나온 결과','Results from the current files','現在のファイルから出た結果')}</summary><div className="career-table-scroll"><table><thead><tr><th scope="col">{tr('확인할 것','Check','確認すること')}</th><th scope="col">{tr('요청','Expected','依頼')}</th><th scope="col">{tr('지금 결과','Now','現在')}</th></tr></thead><tbody>{evaluation.checks.map((check,i)=><tr key={i} className={check.passed?'passed':'failed'}><th scope="row">{check.name[language]}</th><td>{resultText(check.expected,check.expected)}</td><td>{resultText(check.actual,check.expected)}</td></tr>)}</tbody></table></div></details>
 </section>;
}
