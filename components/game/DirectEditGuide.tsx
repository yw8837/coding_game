'use client';
import {localizedCopy,useLanguage} from '@/lib/game/i18n';
import {MenuFitNote,useMenuInspection} from './MenuFit';
import styles from './Editor.module.css';

type Props={
 html?:string;
 css?:string;
 file:string;
 passed:boolean;
 missing:boolean;
 locate:()=>void;
 restore:()=>void;
};

/** Show measurements beside the player's own declaration. Only a full mission check counts. */
export function DirectEditGuide({html,css,file,passed,missing,locate,restore}:Props){
 const lang=useLanguage();
 const tr=(ko:string,en:string,ja:string,zh:string)=>localizedCopy(ko,en,ja,zh)[lang];
 const {fit}=useMenuInspection(html,css);
 const heading=file==='index.html';
 const title=fit?.phone.title&&fit.desktop.title;
 const layout=fit&&!fit.phone.issue&&!fit.desktop.issue;
 const phase=passed?'passed':!html||!css?'incomplete':fit===undefined?'measuring':!fit?'unavailable':title&&layout?'ready':'repair';
 const activeOk=heading?title:layout;
 const reset=missing&&!activeOk&&!passed&&(phase==='repair'||phase==='incomplete');
 function message(){
  if(passed)return tr('간판과 두 화면 통과! 퀘스트에서 전달을 이어가세요.','Both screens and the sign passed. Follow the quest to deliver.','看板と両画面の検査に合格！クエストからお届けに進もう。','招牌和两个屏幕均已通过检查。跟随任务交付吧。');
  if(phase==='incomplete')return tr('index.html과 style.css에 내용이 있어야 비교할 수 있어요.','Add content to both index.html and style.css to compare.','index.html と style.css の両方に内容が必要です。','需要 index.html 和 style.css 的内容才能对比。');
  if(!fit)return fit===null?tr('측정할 수 없어요. 검사 결과를 확인해 보세요.','Preview unavailable. Run a check for details.','測定できません。検査で詳細を確認しよう。','无法测量，请运行检查看详情。'):tr('두 화면에서 확인 중…','Checking both screens…','両方の画面を確認中…','正在检查两个屏幕…');
  if(heading&&!title)return tr('손님이 찾는 가게는 ‘모노 카페’예요. h1 안에 가게 이름이 보이나요?','Customers need to see “Mono Cafe”. Is the name visible inside the h1?','お客さんが探しているのは「モノカフェ」。h1 にお店の名前が見えるかな？','顾客在找“莫诺咖啡馆”。能在 h1 标题中看到店名吗？');
  if(heading&&!layout)return tr('간판이 보여요. style.css에서 잘린 메뉴를 살펴보세요.','The sign is up. Look for the clipped menu in style.css.','看板が見えた！ 次は style.css でメニューの幅を見てみよう。','招牌出现了。接下来在 style.css 中查看菜单宽度。');
  if(!layout)return <MenuFitNote fit={fit} draft={false}/>;
  if(!title)return tr('메뉴가 두 화면에 맞아요. index.html에서 간판을 확인하세요.','The menu fits both screens. Check the sign in index.html.','メニューは両方に収まったよ。index.html の看板も確認しよう。','菜单适合两个屏幕了。再检查 index.html 中的招牌。');
  return tr('간판과 메뉴가 모두 보여요. Ctrl+Enter로 저장된 코드를 검사하세요.','The sign and menu fit. Press Ctrl+Enter to test your saved code.','看板もメニューも見えた！ Ctrl+Enter で保存したコードを検査しよう。','招牌和菜单都显示了。按 Ctrl+Enter 检查已保存的代码。');
 }
 const label=reset?tr('이 파일 처음 상태로','Restore file','このファイルを元に戻す','恢复此文件')
  :missing?tr('코드로 이동','Focus code','コードへ移動','定位代码')
  :heading?tr('간판 글자 선택','Select sign text','看板の文字を選択','选中招牌文字'):tr('너비 값 선택','Select width','幅の値を選択','选中宽度值');
 return <div className={'demo-file-help token-help '+styles.guide} data-no-translate>
  {missing&&phase==='measuring'
   ?<button type="button" className="outline-button small" disabled aria-busy="true">…</button>
   :<button type="button" className={reset?'outline-button small':'primary-button small'} title={reset?'Ctrl+Z':undefined} onClick={reset?restore:locate}>{label}</button>}
  <div className={styles.note} role="status" aria-atomic="true" aria-busy={phase==='measuring'} data-testid="editor-menu-fit" data-fit={phase}>
   {reset&&(phase==='incomplete'||heading)?tr('고칠 위치를 찾지 못했어요. 초기 파일로 복원해도 Ctrl+Z로 취소할 수 있어요.','Target not found. Edit by hand or restore the file. Ctrl+Z undoes a restore.','修正箇所が見つかりません。初期ファイルに戻しても Ctrl+Z で取り消せます。','未找到修改位置。可手动编辑或恢复初始文件。Ctrl+Z 可撤销恢复。'):message()}
  </div>
 </div>;
}
