'use client';
import {useState} from 'react';
import './lab-experiment.css';
import {useLanguage} from '@/lib/game/i18n';
import {localizedCopy} from '@/lib/game/zh';
import {experimentSource,LAB_EXPERIMENTS} from '@/lib/game/lab-neighbors';
import type {LabId,LabJob} from '@/lib/game/code-lab';
import {runCode} from '@/lib/game/code-lab-runtime';

/** A reversible comparison. These controls have no reference to the player's editor or actions. */
export function OperatorTrial({job}:{job:LabJob}){
 const lang=useLanguage();
 const tr=(ko:string,en:string,ja:string,zh:string)=>localizedCopy(ko,en,ja,zh)[lang];
 const [trial,setTrial]=useState<string|null>(null);
 const receipt=job.id==='receipt';
 const options=receipt?[
  {op:'+',id:'add',label:tr('더하기','Add','足す','加法')},
  {op:'*',id:'multiply',label:tr('곱하기','Multiply','掛ける','乘法')}
 ]:[
  {op:'>',id:'greater',label:tr('초과','Greater than','より大きい','大于')},
  {op:'>=',id:'inclusive',label:tr('이상','At least','以上','大于等于')}
 ];
 const source=trial?job.starter.replace(receipt?' + ':' > ',' '+trial+' '):null;
 const result=source?runCode(source,job.sample):null;
 return <details className="lab-operator" open>
  <summary>{tr('처음 코드로 기호 비교하기','Try two operators on the starter','最初のコードで記号を比べる','用初始代码比较运算符')}</summary>
  <p>{tr('기호를 누르면 손님 한 명의 결과만 보여요. 아래 편집기에서 직접 고쳐 다른 손님도 확인하세요.',
   'Try one customer here. Your code stays as it is. Edit it below and test the other customers.',
   'ここで試せるのは1人分。下のコードはそのままです。自分で直して他のお客さんの結果も確かめよう。',
   '这里仅试算一位顾客的结果，不会改动代码。请在下面亲手修改，再测试其他顾客。')}</p>
  <div>{options.map(({op,id,label})=>
   <button key={op} type="button" data-testid={'lab-operator-'+id} aria-pressed={trial===op} onClick={()=>setTrial(op)}>
    <code>{op}</code><small>{label}</small>
   </button>)}</div>
  {result&&<output className="lab-sample-output" data-testid="lab-operator-result">
   {JSON.stringify(job.sample)} → {JSON.stringify(result.value)}
  </output>}
 </details>;
}

export function LabExperiment({id,onEdit}:{id:LabId;onEdit:()=>void}){
 const language=useLanguage();
 const tr=(ko:string,en:string,ja:string,zh:string)=>localizedCopy(ko,en,ja,zh)[language];
 const [second,switchCase]=useState(false);
 const code=experimentSource(id);
 const input=LAB_EXPERIMENTS[id].inputs[second?1:0];
 const output=runCode(code,input);
 return <div className="lab-example" data-testid="lab-experiment">
  <p>{tr('다른 문제로 원리를 볼게요. 입력을 바꾸고 결과를 비교해 보세요. 내 코드는 바뀌지 않아요.',
   'Try the idea on a different problem. Switch inputs and compare results. Your code stays untouched.',
   '別の問題で考え方を試そう。入力を切り替えて結果を比べてみて。自分のコードは変わりません。',
   '用另一个问题试试这个思路。切换输入，比较结果，不会改动你的代码。')}</p>
  <pre>{code}</pre>
  <output className="lab-sample-output" data-testid="lab-sample-output">{JSON.stringify(input)} → {JSON.stringify(output.value)}</output>
  <div className="lab-edit-actions">
   <button type="button" className="lab-secondary" data-testid="lab-switch-input" onClick={()=>switchCase(!second)}>
    {tr('다른 입력 시험하기','Try the other input','別の入力を試す','切换输入')}
   </button>
   <button type="button" className="lab-text-button" data-testid="lab-return-source" onClick={onEdit}>
    {tr('내 코드로 돌아가기','Back to my code','自分のコードに戻る','返回我的代码')}
   </button>
  </div>
 </div>;
}
