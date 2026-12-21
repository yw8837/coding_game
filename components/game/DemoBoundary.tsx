'use client';
import {localizedCopy} from '@/lib/game/zh';
import {useLanguage} from '@/lib/game/i18n';
import {isDemoComplete,DEMO_SAMPLE_JOB} from '@/lib/game/edition';
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import type {GameState} from '@/lib/game/engine';
import type {GameProps} from './types';
import {CafeScene} from './CafeScene';
import {DemoStoreLink} from './DemoStoreLink';

function useDemoCopy(){const lang=useLanguage();return {lang,tr:(ko:string,en:string,ja:string,zh?:string)=>localizedCopy(ko,en,ja,zh)[lang]};}
function DemoFinishLinks(){
 const {lang,tr}=useDemoCopy();
 return (
  <div className="demo-finish-links">
   <DemoStoreLink language={lang} campaign="demo_complete" className="demo-store-link"/>
   <a className="text-button" href={lang==='ko'?'/about':'/about/'+lang} target="_blank" rel="noopener noreferrer">
    {tr('게임 소개와 자주 묻는 질문','Game details & FAQ','ゲーム紹介とよくある質問','游戏介绍与常见问题')}<span aria-hidden="true">↗</span>
   </a>
  </div>
 );
}

export function DemoGoal({state}:{state:GameState}){
 const {tr}=useDemoCopy();
 return <section className="campaign-goal demo-goal" data-no-translate><small>{tr('무료 웹 데모','FREE WEB DEMO','無料ウェブデモ')}</small><h3>{tr('카페 OPEN과 첫 새 고객 의뢰 해결','Open the café and solve a new client’s case','カフェ開店と最初の新しい顧客の依頼を解決')}</h3><p>{tr('메뉴판, 계산대, 주문함을 고친 뒤 새벽빵집의 가격 오류까지 직접 해결해요.','Repair the menu board, checkout and order box, then solve Dawn Bakery’s pricing error yourself.','メニュー、レジ、注文箱を直し、夜明けベーカリーの価格の間違いまで自分で解決。')}</p><strong>{Math.min(4,state.completed.filter(i=>[0,1,2].includes(i)).length+(state.gameplay.career.completed.includes(DEMO_SAMPLE_JOB)?1:0))} / 4 · {isDemoComplete(state)?tr('데모 완료','Demo complete','デモ完了'):tr('의뢰 진행 중','Cases in progress','依頼進行中')}</strong><p>{tr('다른 새 고객의 의뢰, 최종 배포, 코드 랩과 연습은 전체판에서 이어집니다.','Further client contracts, the final release, Code Lab and practice jobs continue in the full edition.','ほかの新規顧客の依頼、最終公開、コードラボ、練習は製品版に続きます。')}</p></section>;
}
export function DemoBoundary(){const {tr}=useDemoCopy();return <div className="campaign-ending" data-no-translate><h1>{tr('전체판에서 이어지는 이야기','Continue in the full edition','製品版へ続く物語')}</h1><p>{tr('웹 데모는 카페 3장과 OPEN 행사, 새벽빵집 첫 의뢰를 플레이할 수 있어요. 바탕화면에서 지금 의뢰를 이어가세요.','The web demo includes three café chapters, OPEN and Dawn Bakery’s first case. Continue your current case from the desktop.','ウェブデモではカフェ全3章、OPENセレモニー、夜明けベーカリーの最初の依頼を遊べます。デスクトップから今の依頼を続けましょう。')}</p></div>;}
export function DemoSummary(props:GameProps){
 const {tr}=useDemoCopy();
 return <div className="campaign-ending" data-testid="demo-summary" data-no-translate><span className="eyebrow-text">{tr('카페와 첫 고객 의뢰 완료','CAFÉ & FIRST CLIENT COMPLETE','カフェと最初の顧客の依頼をクリア')}</span><h1>{tr('모노 카페가 문을 열었습니다.','Mono Café is open.','モノカフェが開店しました。')}</h1><p>{tr('내 화면, 계산 규칙과 서버로 카페가 열리고, 새벽빵집의 상자 가격도 고쳤어요. 직접 쓴 파일과 고객에게 보낸 답장이 저장돼 있어요.','Your source repairs opened the café, and your pricing repair helped Dawn Bakery. Your authored files and client reply remain saved.','自分で直したコードでカフェが開き、夜明けベーカリーの箱の価格も直しました。自分のファイルと顧客への返事が保存されています。')}</p><CafeScene completed={props.state.completed} opened/><DemoGoal state={props.state}/><div className="ending-actions"><button className="primary-button" data-testid="demo-revisit-sample" onClick={()=>props.onOpen('career')}>{tr('내가 고친 새벽빵집 파일과 답장 보기','Revisit my bakery files and reply','直したベーカリーのファイルと返事を見る')}</button><button className="primary-button" onClick={()=>props.onNavigate('https://mono.cafe')}>{tr('완성한 카페 다시 보기','Revisit your café','完成したカフェを見る')}</button><button className="outline-button" onClick={props.onBackup}>{tr('저장 파일 백업','Back up your save','セーブをバックアップ')}</button><button className="outline-button" onClick={()=>props.onOpen('desktop')}>{tr('바탕화면으로','Back to desktop','デスクトップへ')}</button><DemoFinishLinks/></div></div>;
}
export function DemoComplete({open,onClose,onBackup}:{open:boolean;onClose:()=>void;onBackup:()=>void}){
 const {tr}=useDemoCopy();
 return <Dialog open={open} onOpenChange={value=>{if(!value)onClose();}}><DialogContent className="reward-dialog" data-testid="demo-complete" closeLabel={tr('닫기','Close','閉じる')} data-no-translate><DialogHeader><DialogTitle data-testid="demo-badge">{tr('카페와 첫 새 고객 의뢰를 완주했어요!','You completed the café and first client case!','カフェと最初の新しい顧客の依頼をクリアしました！')}</DialogTitle><DialogDescription>{tr('카페 세 의뢰, OPEN과 새벽빵집 독립 의뢰를 마쳤어요. 내가 만든 파일과 고객 답장을 돌아보고 저장을 백업할 수 있어요.','Three café cases, OPEN and Dawn Bakery’s independent case are complete. Revisit your files and client reply, or back up your save.','カフェの3つの依頼、OPEN、夜明けベーカリーの独立した依頼を終えました。自分のファイルと顧客の返事を振り返ったりセーブを保存できます。')}</DialogDescription></DialogHeader>
  <aside className="demo-next-case" data-testid="demo-next-case">
   <strong>{tr('정식판에서 고를 수 있는 의뢰 · 동네도서관','A job you can choose in the full game · Neighborhood Library','製品版で選べる依頼 · まちの図書館','正式版可选委托 · 社区图书馆')}</strong>
   <p>{tr('“두 권 빌렸는데 세 번째 책을 못 빌려요.” 세 권까지 빌려주되 연체 중이면 막으려면 어떻게 할까요? 정식판에선 구역마다 여섯 곳 중 네 곳을 직접 골라 도와주세요.',
   '“I’ve got two books. Why can’t I borrow a third?” Can you allow exactly three books and still block overdue loans? In the full game, choose any four of six jobs in each district.',
   '「2冊借りてるんだけど、3冊目が借りられないよ」3冊まで貸し出せて、延滞中は断れるようにするには？ 製品版では各エリアの6件から好きな4件を選べます。',
   '“我只借了两本，为什么不能借第三本？” 如何允许借满三本，同时拦住有逾期记录的读者？在正式版中，每个街区都能从六个委托中任选四个。')}</p>
  </aside>
  <button className="primary-button" onClick={onClose}>{tr('카페와 작업실 다시 보기','Revisit the café and workspace','カフェと作業場を振り返る')}</button><button className="outline-button" onClick={onBackup}>{tr('설정에서 저장 백업','Back up your save in Settings','設定でセーブをバックアップ')}</button><DemoFinishLinks/></DialogContent></Dialog>;
}
