'use client';
import {useMemo,useState} from 'react';
import {localizedCopy} from '@/lib/game/zh';
import {useLanguage} from '@/lib/game/i18n';
import {isDemoComplete,DEMO_SAMPLE_JOB} from '@/lib/game/edition';
import {deliveredWork,type DeliveredWork} from '@/lib/game/neighborhood-followthrough';
import {CafeGuestVisit} from './CafeReturn';
import styles from './CafeReturn.module.css';
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription,DialogTrigger,DialogClose} from '@/components/ui/dialog';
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
function useDemoBakery(state:GameState){
 // A full-edition save may contain other delivered jobs. Offer only the demo repair.
 return useMemo(()=>isDemoComplete(state)?deliveredWork(state,[DEMO_SAMPLE_JOB])[0]:null,[state]);
}

type BakeryProps=Pick<GameProps,'state'|'onAction'>;
function DemoBakeryCounter({bakery,state,onAction}:{bakery:DeliveredWork}&BakeryProps){
 const {tr}=useDemoCopy();
 return <DialogContent className={styles.scene+' '+styles.demoVisit} data-testid="demo-bakery-counter" closeLabel={tr('닫기','Close','閉じる','关闭')} data-no-translate>
   <DialogHeader>
    <DialogTitle>{tr('새벽빵집 · 단골 세 팀','Dawn Bakery · Three regulars','夜明けベーカリー · 常連さん3組','黎明面包店 · 三组熟客')}</DialogTitle>
    <DialogDescription>
     {tr('예산 안에서 최대한 많이, 한 팀에 8개까지 담아 보세요. 첫 팀을 응대하면 자동 주문에 도전할 수 있어요.',
      'Pack as many rolls as each budget allows, up to eight. Serve one group to try automatic orders.',
      '予算内で1組8個まで、できるだけ多く詰めましょう。1組を接客すると自動化に挑戦できます。',
      '每组最多 8 个，在预算内尽量多装。接待一组后就能尝试自动接单。')}
    </DialogDescription>
   </DialogHeader>
   <CafeGuestVisit work={bakery} tr={tr} book={state.gameplay.career.counterRules} onStore={onAction}/>
   <DialogClose className="outline-button" data-testid="demo-bakery-finish">
    {tr('작업실로 돌아가기','Back to the workspace','作業場に戻る','返回工作室')}
   </DialogClose>
  </DialogContent>;
}

function DemoBakeryVisit({state,onAction}:BakeryProps){
 const {tr}=useDemoCopy();
 const bakery=useDemoBakery(state);
 if(!bakery)return <p data-testid="demo-bakery-unavailable">{tr(
  '주문을 받으려면 작업실에서 빵집 파일과 가격 검사를 먼저 확인하세요.',
  'Before taking orders, check your bakery files and pricing tests in the workspace.',
  '注文を受けるには、作業場でベーカリーのファイルと価格テストを確認してください。',
  '请先在工作室检查面包店文件和计价测试，再来接单。')}</p>;
 return <Dialog>
  <DialogTrigger asChild>
   <button type="button" className="primary-button" data-testid="demo-bakery-visit">
    {tr('내 코드로 빵 주문 세 건 받기','Take three orders with my code','自分のコードでパンの注文を3組分受ける','用自己的代码接三组面包订单')}
   </button>
  </DialogTrigger>
  <DemoBakeryCounter bakery={bakery} state={state} onAction={onAction}/>
 </Dialog>;
}

export function DemoSummary(props:GameProps){
 const {tr}=useDemoCopy();
 return <div className="campaign-ending" data-testid="demo-summary" data-no-translate>
  <span className="eyebrow-text">{tr('카페와 첫 고객 의뢰 완료','CAFÉ & FIRST CLIENT COMPLETE','カフェと最初の顧客の依頼をクリア','咖啡馆和首个客户委托已完成')}</span>
  <h1>{tr('모노 카페가 문을 열었습니다.','Mono Café is open.','モノカフェが開店しました。','莫诺咖啡馆开业了。')}</h1>
  <p>{tr('메뉴판, 계산대, 주문함을 고쳐 카페를 열었어요. 새벽빵집에는 단골손님이 기다리고 있어요.',
   'Your menu, checkout and order box opened the café. Three groups are waiting at Dawn Bakery.',
   'メニュー、レジ、注文箱を直してカフェを開きました。夜明けベーカリーでは常連さんが待っています。',
   '你修好了菜单、收银台和订单箱，咖啡馆开业了。黎明面包店里还有三组熟客在等你。')}</p>
  <DemoBakeryVisit state={props.state} onAction={props.onAction}/>
  <CafeScene completed={props.state.completed} opened/>
  <DemoGoal state={props.state}/>
  <div className="ending-actions">
   <button className="primary-button" data-testid="demo-revisit-sample" onClick={()=>props.onOpen('career')}>
    {tr('내가 고친 새벽빵집 파일과 답장 보기','Revisit my bakery files and reply','直したベーカリーのファイルと返事を見る','查看我修好的面包店文件和回复')}
   </button>
   <button className="primary-button" onClick={()=>props.onNavigate('https://mono.cafe')}>{tr('완성한 카페 다시 보기','Revisit your café','完成したカフェを見る','回到修好的咖啡馆')}</button>
   <button className="outline-button" onClick={props.onBackup}>{tr('저장 파일 백업','Back up your save','セーブをバックアップ','备份存档')}</button>
   <button className="outline-button" onClick={()=>props.onOpen('desktop')}>{tr('바탕화면으로','Back to desktop','デスクトップへ','返回桌面')}</button>
   <DemoFinishLinks/>
  </div>
 </div>;
}
export type DemoFinish = 'resume' | {credits:number;xp:number};

export function DemoComplete({state,onAction,finish,onClose,onBackup}:BakeryProps&{
 finish:DemoFinish;onClose:()=>void;onBackup:()=>void;
}){
 const {tr}=useDemoCopy();
 const bakery=useDemoBakery(state);
 const [serving,setServing]=useState(false);
 return <Dialog open onOpenChange={value=>{if(!value)onClose();}}>
  {serving&&bakery?<DemoBakeryCounter bakery={bakery} state={state} onAction={onAction}/>:(
   <DialogContent className={'reward-dialog '+styles.finish} data-testid="demo-complete"
    closeLabel={tr('닫기','Close','閉じる','关闭')} data-no-translate>
    <DialogHeader>
     <DialogTitle data-testid="demo-badge">{tr(
      '카페도 빵집도 영업 중!','The café and bakery are open!','カフェもパン屋も営業中！','咖啡馆和面包店都开张了！')}</DialogTitle>
     {finish!=='resume'&&<strong className={styles.payout} data-testid="demo-earned">
      {tr('빵집 의뢰 완료','Bakery job complete','パン屋の依頼達成','面包店委托完成')} · +{finish.credits} cr · +{finish.xp} XP
     </strong>}
     <DialogDescription>{bakery?tr(
      '단골 세 팀이 기다려요. 내가 고친 계산식으로 예산 안에서 빵을 최대한 많이 담아 볼까요?',
      'Three groups are waiting. How many rolls can you pack for each budget using your new pricing rule?',
      '常連さんが3組、待っています。直した計算式で、それぞれの予算内にパンをいくつ詰められるかな？',
      '三组熟客正在等你。用你修好的计价规则算一算，每组的预算最多能买几个面包？')
      :tr('데모를 완주했어요. 작업실에서 빵집 파일과 답장을 확인하세요.',
       'Demo complete. Revisit the bakery files and reply in your workspace.',
       '体験版クリア！ 作業場でパン屋のファイルと返事を確認しましょう。',
       '试玩完成！回到工作室查看面包店文件和回复。')}</DialogDescription>
    </DialogHeader>
    {bakery&&<button type="button" className="primary-button" data-testid="demo-serve-now" onClick={()=>setServing(true)}>
     {tr('단골 세 팀 주문 받기','Serve three groups','3組の注文を受ける','接待三组熟客')}
    </button>}
    <div className={styles.exitActions}>
     <button type="button" className={bakery?'outline-button':'primary-button'} data-testid="demo-workspace" onClick={onClose}>
      {tr('작업실로 돌아가기','Back to workspace','作業場に戻る','返回工作室')}
     </button>
     <button type="button" className="outline-button" onClick={onBackup}>
      {tr('저장 파일 백업','Back up save','セーブをバックアップ','备份存档')}
     </button>
    </div>
    <aside className="demo-next-case" data-testid="demo-next-case">
     <strong>{tr('정식판에서 고를 수 있는 의뢰 · 동네도서관','A job you can choose in the full game · Neighborhood Library','製品版で選べる依頼 · まちの図書館','正式版可选委托 · 社区图书馆')}</strong>
     <p>{tr('“두 권 빌렸는데 세 번째 책을 못 빌려요.” 세 권까지 빌려주되 연체 중이면 막으려면 어떻게 할까요? 정식판에선 구역마다 여섯 곳 중 네 곳을 직접 골라 도와주세요.',
     '“I’ve got two books. Why can’t I borrow a third?” Can you allow exactly three books and still block overdue loans? In the full game, choose any four of six jobs in each district.',
     '「2冊借りてるんだけど、3冊目が借りられないよ」3冊まで貸し出せて、延滞中は断れるようにするには？ 製品版では各エリアの6件から好きな4件を選べます。',
     '“我只借了两本，为什么不能借第三本？” 如何允许借满三本，同时拦住有逾期记录的读者？在正式版中，每个街区都能从六个委托中任选四个。')}</p>
    </aside>
    <DemoFinishLinks/>
   </DialogContent>
  )}
 </Dialog>;
}
