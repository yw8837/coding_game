'use client';
import {AlertCircle,CheckCircle2,GitBranch,GitCommitHorizontal,GitPullRequest,Rocket} from 'lucide-react';
import {MISSIONS} from '@/lib/game/content';
import {cafeChecksPassed,changedFiles,dirtyFiles,projectFiles,remoteChecksPassed,type GameState} from '@/lib/game/engine';
import {localizedCopy as copy,localizeUI,useLanguage} from '@/lib/game/i18n';
import type {GameProps} from './types';
import styles from './CafeReview.module.css';

const examples=['Fix mobile menu','Correct café totals','Keep orders in the kitchen'];

function reviewStatus(state:GameState){
 const repo=state.repo,pr=repo?.pr;
 if(state.completed.includes(state.mission))return 'delivered';
 if(pr&&pr.commit.id!==repo.remote.id)return 'outdated';
 if(pr?.status==='approved'||pr?.status==='merged')return pr.status;
 if(remoteChecksPassed(state))return 'ready';
 return pr?'changes-requested':'waiting';
}

const approved=[
 copy('민서 · 작은 화면에서도 세 음료를 다 주문할 수 있어요. 이 버전을 병합하세요.',
  'Minseo · All three drinks can be ordered on a phone. Merge this version.',
  'ミンソ：スマホでも3種類とも注文できました。この版をマージしましょう。',
  '敏瑞：手机上三种饮品都能点了。请合并这个版本。'),
 copy('민서 · 세 잔은 13,500원, 마지막 잔을 빼면 0원이에요. 병합해도 돼요.',
  'Minseo · Three coffees cost ₩13,500. Remove all three and the bill drops to zero. Ready to merge.',
  'ミンソ：3杯で13,500ウォン、全部取り消せば0ウォン。マージして大丈夫です。',
  '敏瑞：三杯咖啡共 13,500 韩元，全部取消后归零。可以合并了。'),
 copy('민서 · 메뉴가 열리고 주방에 주문표도 남았어요. 이 버전을 병합하세요.',
  'Minseo · The menu loads and the kitchen has the ticket. Merge this version.',
  'ミンソ：メニューが開き、厨房にも注文票が残りました。マージしましょう。',
  '敏瑞：菜单能打开，厨房也收到了订单。请合并这个版本。')
];

export function CafeReview({state,onAction,onOpen}:Pick<GameProps,'state'|'onAction'|'onOpen'>){
 const lang=useLanguage(),repo=state.repo,pr=repo?.pr;
 const stage=reviewStatus(state),delivered=stage==='delivered';
 const rejected=stage==='changes-requested'||stage==='outdated';
 const mission=MISSIONS[state.mission];
 const canRequest=repo&&repo.remote.id!=='c0000'&&!delivered&&stage!=='approved'&&stage!=='merged';
 const incoming=stage==='outdated'||stage==='ready';
 const commit=incoming?repo?.remote:pr?.commit;
 const pending=(stage==='waiting'||stage==='changes-requested')&&cafeChecksPassed(state);
 const unpushed=pending&&repo?changedFiles(projectFiles(state),repo.remote.files):[];
 const justPush=unpushed.length>0&&!dirtyFiles(state).length;
 const response={
  waiting:null,
  ready:copy('검사를 통과한 파일이 CatHub에 도착했어요. 민서에게 검토를 요청하세요.',
   'CatHub has the files that passed. Ask Minseo to review this commit.',
   '検査に合格したファイルがCatHubに届きました。ミンソにレビューを依頼しましょう。',
   '通过检查的文件已到达 CatHub。请让敏瑞审核这次提交。'),
  'changes-requested':justPush?copy('민서 · 내 PC에 커밋까지 남겼네요. 터미널에서 git push로 보내면 제가 검토할게요.',
   'Minseo · You committed locally. Run git push in the terminal so I can review your version.',
   'ミンソ：手元にはコミット済みです。ターミナルで git push すれば確認できます。',
   '敏瑞：修改已在本地提交。请在终端运行 git push，我就能审核了。')
   :pending?copy('민서 · 내 PC에서는 통과했지만 CatHub는 아직 이전 파일이에요. 수정본을 커밋하고 push해 주세요.',
   'Minseo · Your local files passed, but CatHub still has the old version. Commit and push your changes.',
   'ミンソ：手元のファイルは合格です。CatHubはまだ古い版なので、修正をコミットしてプッシュしてください。',
   '敏瑞：本地文件已经通过了检查，但 CatHub 上还是旧版。请提交并推送修改。')
   :copy('민서 · 이 커밋은 검사 통과 기록이 없어요. 에디터에서 검사하고, 바꾼 파일을 커밋한 뒤 push해 주세요.',
   'Minseo · This commit has no passing check. Run checks in the editor, then commit and push any fixes.',
   'ミンソ：このコミットの合格記録がありません。エディターで検査して、変更したファイルをコミットしてプッシュしましょう。',
   '敏瑞：这次提交没有通过检查的记录。请在编辑器中检查，提交并推送修改过的文件。'),
  outdated:copy('민서 · 검토한 뒤에 새 버전이 왔어요. 아래 커밋으로 검토를 다시 요청하세요.',
   'Minseo · A newer commit arrived after my review. Request another review for the commit below.',
   'ミンソ：レビューの後に新しい版が届きました。下のコミットでもう一度依頼してください。',
   '敏瑞：审核后又有新版本。请对下面的提交重新申请审核。'),
  approved:approved[state.mission],
  merged:copy('민서 · 병합을 마쳤어요. 배포하면 지우의 카페에 이 버전이 적용돼요.',
   'Minseo · Merged. Deploy this version to update Jiwoo’s café.',
   'ミンソ：マージ完了。公開するとジウのカフェにこの版が反映されます。',
   '敏瑞：合并完成。部署后智友的咖啡馆就能用上这个版本了。'),
  delivered:copy('지우의 카페에 이 버전이 적용됐어요.','Jiwoo’s café is running this version.',
   'ジウのカフェにこの版が反映されました。','智友的咖啡馆已在使用这个版本。')
 }[stage];
 const heading=stage==='ready'?copy('검토할 커밋','Ready for review','レビューするコミット','等待审核的提交')[lang]
  :stage==='outdated'?copy('새 커밋 도착','New commit','新しいコミット','新提交')[lang]
  :rejected?'수정 요청':stage==='merged'?'병합 완료':delivered?'배포 완료':'검사 통과 · 승인됨';

 return localizeUI(<div className={'pr-content '+styles.review} data-testid="cafe-review" data-stage={stage} data-local-pass={pending}>
  <div className="pr-heading">
   <div><h2>배포 검토</h2><p>{mission.subject}</p></div>
   <button className="primary-button" disabled={!canRequest} onClick={()=>onAction({type:'open-pr'})}>
    <GitPullRequest size={16}/>{pr?'최신 커밋 다시 검토':'PR 만들기 · 검토 요청'}
   </button>
  </div>
  {response?<div className={'pr-status '+(rejected?'warning':stage==='ready'?'ready':'success')} role="status">
   <span>{rejected?<AlertCircle/>:stage==='ready'?<GitPullRequest/>:<CheckCircle2/>}</span>
   <div><h3>{heading}</h3><p data-testid="review-feedback" data-no-translate>{response[lang]}</p></div>
  </div>:<div className="pr-empty">
   <GitPullRequest size={26}/>
   <p data-no-translate>{pending?copy('내 PC에서 검사를 통과했어요. 터미널에서 수정본을 CatHub로 보내세요.',
    'Local checks passed. Push your changes to CatHub from the terminal.',
    '手元のファイルは合格です。ターミナルから修正をCatHubにプッシュしましょう。',
    '本地检查已通过。请从终端将修改推送到 CatHub。')[lang]:copy('에디터에서 검사를 실행하고 수정한 파일을 CatHub로 보내세요.',
    'Run checks in the editor and push your changes to CatHub.',
    'エディターで検査して、修正をCatHubにプッシュしましょう。',
    '请在编辑器中运行检查，将修改推送到 CatHub。')[lang]}</p>
   <code>{!justPush&&<>git add .<br/>git commit -m &quot;{examples[state.mission]}&quot;<br/></>}git push</code>
  </div>}
  {unpushed.length>0&&<p className={styles.local} data-testid="review-local" data-no-translate>
   <b>{copy('아직 전송 안 됨','Not pushed yet','未プッシュ','尚未推送')[lang]}</b>
   <code>{unpushed.slice(0,3).join(', ')}{unpushed.length>3&&' +'+(unpushed.length-3)}</code>
  </p>}
  {commit&&<div className="pr-commit">
   <GitCommitHorizontal size={18}/><code>{commit.id}</code>
   <strong data-no-translate>{commit.message}</strong><span>main</span>
  </div>}
  {pr&&!delivered&&<div className="pr-actions">
   <button className="outline-button" disabled={stage!=='approved'} onClick={()=>onAction({type:'merge-pr'})}>
    <GitBranch size={16}/>PR 병합
   </button>
   <button className="primary-button" disabled={stage!=='merged'} onClick={()=>onAction({type:'deploy'})}>
    <Rocket size={16}/>검토한 버전 배포
   </button>
  </div>}
  {delivered&&<div className="release-complete">
   <CheckCircle2 size={24}/>
   <div><strong>의뢰 완료! +{mission.reward} cr</strong><p>{mission.badge} 배지를 획득했어요.</p></div>
   <button className="primary-button" onClick={()=>onOpen('missions')}>의뢰 확인</button>
  </div>}
 </div>);
}
