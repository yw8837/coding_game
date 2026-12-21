'use client';

import {useState} from 'react';
import {Check,ChevronRight,Play,RotateCcw} from 'lucide-react';
import {runCareerCode,type CareerCodeRun} from '@/lib/game/career-code';
import {customerProbes} from '@/lib/game/career-probes';
import {useLanguage} from '@/lib/game/i18n';
import {localizedCopy} from '@/lib/game/zh';
import {playGameFeedback} from './useGameFeedback';
import styles from './CustomerProbes.module.css';

type Session={source:string;selected:number;results:Record<number,CareerCodeRun>};

export function CustomerProbes({jobId,source,dirty}:{jobId:string;source:string;dirty:boolean}){
 const lang=useLanguage(),tr=(ko:string,en:string,ja:string,zh:string)=>localizedCopy(ko,en,ja,zh)[lang];
 const [last,setLast]=useState<Session|null>(null);
 const examples=customerProbes(jobId);
 if(!examples)return null;
 const session=last?.source===source?last:null;
 const selected=session?.selected;
 const current=session&&session.results[session.selected];
 const run=(index:number)=>{
  const result=runCareerCode(jobId,source,JSON.stringify(examples[index].input));
  setLast({source,selected:index,results:{...session?.results,[index]:result}});
  playGameFeedback(result.passed?'eval-pass':'retry');
 };
 return <section className={styles.probes} data-testid="customer-probes">
  <header>
   <strong>{tr('두 손님에게 시험해 보기','Try two customer cases','2つのケースを試す','试试两种顾客情况')}</strong>
   <span>{dirty?tr('초안 실행 · 저장 안 함','Draft · no save','下書きを保存せずに実行','试跑草稿 · 不保存'):tr('연습 · 보상 없음','Practice · no reward','練習・報酬なし','试跑 · 无奖励')}</span>
  </header>
  <div className={styles.choices}>
   {examples.map((example,index)=>{
    const passed=session?.results[index]?.passed;
    const Icon=passed===undefined?Play:passed?Check:RotateCcw;
    return <button type="button" key={index} disabled={!source.trim()}
     data-testid={'customer-probe-'+index} aria-pressed={selected===index}
     data-result={passed===undefined?'untested':passed?'pass':'retry'}
     onClick={()=>run(index)}>
     <Icon size={15} aria-hidden="true"/>{example.label[lang]}
     {passed!==undefined&&<span className={styles.sr}>{passed?tr('통과','Passed','合格','通过'):tr('다시 확인','Retry','要確認','再检查')}</span>}
    </button>;
   })}
  </div>
  <div role="status" aria-live="polite" aria-atomic="true">
   {current&&<div className={styles.outcome} data-testid="customer-probe-result" data-passed={current.passed}>
    <dl>
     <div><dt>{tr('내 코드의 결과','Your output','コードの結果','代码结果')}</dt>
      <dd><code>{current.error?.message??JSON.stringify(current.actual)}</code></dd></div>
     {!current.passed&&<div><dt>{tr('손님이 바란 결과','Customer expected','お客さんの希望','顾客期望')}</dt>
      <dd><code>{JSON.stringify(current.expected)}</code></dd></div>}
    </dl>
    <p>{!current.passed?current.diagnosis?.[lang]:
     Object.values(session.results).filter(item=>item.passed).length===2?
      tr('둘 다 맞았어요. 의뢰 검사에서는 다른 주문도 들어와요.','Both worked. The full job checks more cases.','両方成功！ 依頼検査では他のケースも試します。','两种情况都通过了。委托检查还会测试其他情况。'):
      tr('이 손님은 만족했어요. 다른 손님도 그럴까요?','This one worked. What about the other customer?','このケースは成功。もう一方はどうかな？','这位顾客满意了。另一位呢？')}</p>
    <details key={selected}><summary><ChevronRight aria-hidden="true" size={14}/>{tr('입력 데이터','Input data','入力データ','输入数据')}</summary><code>{JSON.stringify(current.input)}</code></details>
   </div>}
  </div>
 </section>;
}
