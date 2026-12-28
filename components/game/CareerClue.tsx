'use client';

import {useLayoutEffect, useRef} from 'react';
import type {CareerJob} from '@/lib/game/career-content';
import {customerCaseName, customerOutcome} from '@/lib/game/career-display';
import type {CareerCheck} from '@/lib/game/career-evaluation';
import {learningFormatHint, type CareerLearningStep} from '@/lib/game/career-learning';
import {LEARNING_CLUES} from '@/lib/game/career-step-clues';
import {useLanguage} from '@/lib/game/i18n';
import {clueObservations} from '@/lib/game/learning-display';
import {localizedCopy} from '@/lib/game/zh';

type Props = {
  job: CareerJob;
  step: CareerLearningStep;
  files: Record<string, string>;
  checks: readonly CareerCheck[];
  open: boolean;
  showFormat: boolean;
  onToggle: () => void;
};

export function CareerClue({job, step, files, checks, open, showFormat, onToggle}:Props) {
  const lang = useLanguage();
  const toggle = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const observation = useRef<HTMLDivElement>(null);
  const id = 'career-clue-' + job.id;
  const hint = LEARNING_CLUES[job.id][step.id];
  const rows = open ? clueObservations(job.id, checks, hint.cases) : [];

  // Move only on disclosure. Leave typing, source inspection and the focus
  // change after a successful repair to the player and the editor.
  useLayoutEffect(() => {
    if (!open || !toggle.current || !panel.current) return;
    const top = toggle.current.getBoundingClientRect().top;
    const available = panel.current.closest('.career-main')?.clientHeight ?? 0;
    const fits = (node:HTMLElement) => node.getBoundingClientRect().bottom - top <= available - 8;
    const target = fits(panel.current) ? panel.current
      : observation.current && fits(observation.current) ? observation.current : toggle.current;
    target.scrollIntoView({block:target === toggle.current ? 'start' : 'nearest', inline:'nearest', behavior:'instant'});
  }, [open]);

  return <>
    {!open && <p className="career-learning-safe">{localizedCopy(
      '다른 값을 써도 괜찮아요. 보상이 줄지 않고 언제든 다시 바꿀 수 있어요.',
      'Trying another value is safe. Rewards stay the same and you can change it again.',
      '別の値も試せます。報酬は減らず、いつでも変えられます。',
      '可以放心试其他值。奖励不会减少，随时都能再修改。',
    )[lang]}</p>}
    <button type="button" ref={toggle} className="career-text-button" data-testid="career-learning-help"
      aria-expanded={open} aria-controls={open ? id : undefined} onClick={onToggle}>
      {open
        ? localizedCopy('단서 닫고 입력으로 돌아가기','Close clue and return to input','手がかりを閉じて入力に戻る','收起线索，返回输入框')[lang]
        : localizedCopy('단서 · 어디를 볼까?','Clue · where should I look?','手がかり · どこを見よう？','线索 · 从哪里看起？')[lang]}
    </button>
    {open && <div ref={panel} id={id} className="career-learning-help" data-testid="career-learning-clue" data-step={step.id}>
      <div ref={observation} className="clue-observation">
        <p data-testid="career-learning-evidence">{hint.question[lang]}</p>
        {rows.length > 0 && <>
          <strong className="clue-source" id={id+'-source'}>
            {localizedCopy('저장된 파일로 계산한 결과','Current results from saved files','保存済みファイルでの結果','已保存文件的当前结果')[lang]}
          </strong>
          <dl className="clue-readings" data-testid="career-clue-readings" aria-labelledby={id+'-source'}>
            {rows.map(row => <div key={row.name.en}>
              <dt>{customerCaseName(row.name,lang)}</dt>
              <dd>{customerOutcome(job.id,row,row.actual,lang)}</dd>
            </div>)}
          </dl>
        </>}
      </div>
      {showFormat && <p>{learningFormatHint(step,job.act)[lang]}</p>}
      <details>
        <summary>{localizedCopy('손님이 보낸 파일 살펴보기','Inspect the client’s files','依頼人のファイルを見る','查看客户的文件')[lang]}</summary>
        {Object.entries(files).map(([name,source]) =>
          <div key={name}><strong>{name}</strong><p>{job.fileDescriptions[name]?.[lang]}</p><pre>{source}</pre></div>
        )}
      </details>
    </div>}
  </>;
}
