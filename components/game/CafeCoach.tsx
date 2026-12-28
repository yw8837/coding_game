'use client';
import {localizedCopy} from '@/lib/game/zh';
import {useDeferredValue,useEffect,useImperativeHandle,useLayoutEffect,useRef,useState,type Ref} from 'react';
import {Check,Coffee,ArrowRight,ArrowLeft,Code2,Plus,Minus,TerminalSquare,ChevronDown,ChevronUp,Smartphone,ReceiptText,CookingPot} from 'lucide-react';
import {useLanguage,t} from '@/lib/game/i18n';
import {act,projectFiles,calculateTotal,missionStarter} from '@/lib/game/engine';
import {cafeService} from '@/lib/game/cafe-backend';
import {CafeKitchen} from './CafeKitchen';
import {CinemaExample} from './CinemaExample';
import {coachStage,coachRepair,COACH_COPY,type CoachRepair,type CoachStage} from '@/lib/game/coach';
import {lessonFacts} from '@/lib/game/lesson';
import {PRACTICE_CUSTOMERS} from '@/lib/game/customers';
import {cafeCustomerChecks,guidedRemainingOrders} from '@/lib/game/guided-checkout';
import {coachDraftEdit,coachRepairSelection} from '@/lib/game/coach-edit';
import {CafeDelivery} from './CafeHandoff';
import {CAFE_TICKET,receiptGoal,menuFromResponse} from '@/lib/game/coach-display';
import {nextCoachCommand,SETUP_GOALS,setupMilestones,exploreCommands} from '@/lib/game/terminal-coach';
import {starterFiles} from '@/lib/game/starter-files';
import type {CafePhoneWidth} from '@/lib/game/preview';
import type {CheckedOrder} from '@/lib/game/cafe-calculation';
import {CounterTrial} from './CounterTrial';
import {CafePhone} from './CafePhone';
import {CafeOpening} from './CafeOpening';
import {MenuFit} from './MenuFit';
import {CharacterPortrait} from './StoryArt';
import {TerminalView} from './Terminal';
import {HistoryButtons,SmartCodeInput,useCodeControls} from './SmartCodeInput';
import type {GameProps} from './types';

import {currentMissionChecks,failedMissionChecks} from '@/lib/game/check-feedback';

// Describe the saved files, including after Continue. A draft is only a preview.
function jiwooRequest({sign,size,trial}:ReturnType<typeof lessonFacts>){
 if(trial)return localizedCopy(
  '휴대폰에서도 PC에서도 다 보여요! 이제 가게에 올려 줄래요?',
  'It works on my phone and my computer! Can we go live?',
  'スマホでもパソコンでも全部見える！お店のサイトに出してくれる？',
  '手机和电脑上都能看全了！能帮我们上线吗？');
 if(sign&&size)return localizedCopy(
  '간판이랑 메뉴판이 바뀌었네요! 손님 폰이랑 PC에서 확인해 볼까요?',
  'I see the new sign and menu! Can we try them on a phone and a computer?',
  '看板とメニューが変わったね！スマホとパソコンで確かめてみようか？',
  '招牌和菜单都改好了！在手机和电脑上试试看吧？');
 if(sign)return localizedCopy(
  '이제 우리 간판이네요! 휴대폰에 음료 세 가지가 다 보이나요?',
  'That’s our name! Can you fit all three drinks on my phone?',
  'うちの店名だ！スマホでドリンクが3つとも見えるようにできる？',
  '这才是我们的店名！能让手机上也看到全部三款饮品吗？');
 if(size)return localizedCopy(
  '메뉴판이 바뀌었네요! 맨 위에 ‘모노 카페’도 달아 줄래요?',
  'I see the new menu! Can you put “Mono Cafe” at the top?',
  'メニューが変わったね！一番上に「モノカフェ」って入れてくれる？',
  '菜单变了！能把“莫诺咖啡馆”也写在最上面吗？');
 return localizedCopy(
  '우리 가게는 모노 카페예요. 손님 폰에서 음료 세 가지가 다 보여야 해요.',
  'We’re Mono Cafe. Customers need to see all three drinks on their phones.',
  '店名はモノカフェです。スマホでもドリンクを3つとも見せたいんです。',
  '我们是莫诺咖啡馆。顾客得能在手机上看到全部三款饮品。');
}

const customerChecksByChapter=[
 {
  goal:localizedCopy('휴대폰에서도 세 음료를 주문할 수 있고, PC에선 한 줄에 보이나요?','Can a customer order all three drinks on a phone and see one row on a computer?','スマホで全3品を注文できて、PCでは横一列に見えるかな？','手机上三款饮品都能下单，电脑上能排成一行吗？'),
  action:localizedCopy('휴대폰과 PC에서 확인','Check phone and desktop','スマホとPCで確認','检查手机和电脑'),
 },
 {
  goal:localizedCopy('마지막 한 잔을 취소하면 0원이어야 해요. 새 가격과 잔 수로 계산대를 확인해 봐요.','Cancel the last cup and the bill should drop to zero. Test new prices and quantities too.','最後の1杯を取り消したら合計は0。違う値段や杯数でも試そう。','取消最后一杯后总额应归零。再试试不同的单价和杯数。'),
  action:localizedCopy('다른 주문으로 계산대 검사','Test more orders','別の注文でレジを確認','用其他订单测试收银台'),
 },
 {
  goal:localizedCopy('손님 폰에 메뉴가 돌아오고, 카페에 주문서가 남았는지 서버 기록과 대조해요.','Check the server log for both the menu response and the ticket in the kitchen.','スマホにメニューが届き、厨房に注文票が残ったかサーバーの記録で確かめよう。','对照服务器记录，确认手机收到了菜单，后厨也留下了订单。'),
  action:localizedCopy('메뉴와 주문 기록 확인','Check menu and order records','メニューと注文記録を確認','检查菜单和订单记录'),
 },
];

// A glanceable label for the first job. Its full test name stays available
// on the file and the failed check still explains the result from the browser.
const menuChecks=[
 localizedCopy('간판','Shop name','店名','店名'),
 localizedCopy('휴대폰 360px','Phone · 360px','スマホ 360px','手机 360px'),
 localizedCopy('PC 한 줄','One row on PC','PCで一列','电脑单行'),
];

export function CafeCoach(props:GameProps){
 const {state,onAction,onAssist,onTest,testing}=props,lang=useLanguage(),tr=(ko:string,en:string,ja:string,zh?:string)=>localizedCopy(ko,en,ja,zh)[lang];
 const fs=projectFiles(state),facts=lessonFacts(state);
 const stage=props.coachDisplayStage??coachStage(state);
 const [review,setReview]=useState<{mission:number;code:string;why:string;file:string;content:string}|null>(null),[error,setError]=useState(''),[quantity,setQuantity]=useState(0);
 const currentReview=stage!=='deliver'&&stage!=='complete'&&review?.mission===state.mission&&fs[review.file]===review.content?review:null;
 const [menuResponse,setMenuResponse]=useState<{name:string;price:number}[]>([]);
 const heading=useRef<HTMLHeadingElement>(null),hadFocus=useRef(false);
 const [queued,setQueued]=useState(''),[shellOpen,setShellOpen]=useState(false);
 const next=stage==='prepare'?nextCoachCommand(state):null,milestones=setupMilestones(state),explore=exploreCommands(state,stage);
 // 터미널에서 직접 준비해도 의뢰 수락과 저장소 확인은 버튼 경로와 똑같이 기록한다.
 const runInTerminal=(command:string)=>{if(!state.accepted)onAction({type:'accept'});if(!state.discovered.repo)onAction({type:'discover',what:'repo'});props.onCommand(command);};
 const [manualSetup,setManualSetup]=useState(false);
 const firstBrief=stage==='prepare'&&state.mission===0;
 const opening=firstBrief&&!manualSetup||stage==='inspect'&&state.mission===0;
 const [commandHelp,setCommandHelp]=useState<string|null>(null);
 const showCommand=!!next&&commandHelp===next.command;
 const shell=<TerminalView {...props} onCommand={runInTerminal} queued={queued} onQueued={()=>setQueued('')} compact expected={showCommand?next.command:undefined}/>;
 const title=localizedCopy(...COACH_COPY[stage])[lang];
 const reviewingCustomers=stage==='serve'&&state.gameplay.servedCustomers>0;
 const customer=PRACTICE_CUSTOMERS[reviewingCustomers?0:state.gameplay.servedCustomers];
 const receipt=receiptGoal(stage,reviewingCustomers?customer?.quantity??0:quantity,customer);
 const customerChecks=reviewingCustomers?cafeCustomerChecks(fs['app.js']??''):[];
 const customerReview=useRef<HTMLHeadingElement>(null);
 const continueReview=useRef<HTMLButtonElement>(null);
 let total:number|null=null;try{total=calculateTotal(fs['app.js']??'',receipt.price,receipt.prepared);}catch{}
 const serverSource=fs['server.py']??'';
 // eslint-disable-next-line react-hooks/set-state-in-effect -- A changed server source invalidates the displayed menu returned by the previous request.
 useEffect(()=>{setMenuResponse([]);},[serverSource]);
 const repair=coachRepair(stage);
 const [phoneWidth,setPhoneWidth]=useState<CafePhoneWidth>(360);
 const pane=useRef<HTMLElement>(null);
 // Reveal both opening choices, the new repair line or the next check even
 // when a narrow window stacks the preview above it. Never scroll as they type.
 useLayoutEffect(()=>{
  const task=pane.current;
  if(!task)return;
  task.scrollTop=0;
  const target=task.querySelector<HTMLElement>(
   '[data-coach-next], .coach-code-lines [data-target="true"], .cafe-ready, .coach-action > button.primary-button'
  );
  if(!target)return;
  const frame=task.getBoundingClientRect(),next=target.getBoundingClientRect();
  if(next.bottom>frame.bottom){
   task.scrollTop=Math.max(0,Math.min(next.top-frame.top-8,next.bottom-frame.bottom+12));
  }
 },[stage]);
 // On resume there is no previous focus in this window. Reveal the action after
 // resetting the task scroll, but only transfer focus after an in-window serve.
 useLayoutEffect(()=>{
  if(!reviewingCustomers)return;
  if(hadFocus.current)customerReview.current?.focus({preventScroll:true});
  continueReview.current?.scrollIntoView({block:'nearest'});
 },[reviewingCustomers]);
 const [replay,setReplay]=useState<CheckedOrder|null>(null);
 const failures=failedMissionChecks(state,repair?.file);
 // One real receipt at a time leaves room for the customer's goal and the
 // active line. Switching orders must not save the draft or rerun a check.
 const orderPages=stage==='rule'&&failures.length>1&&failures.every(check=>check.order);
 const page=orderPages&&replay?Math.max(0,failures.findIndex(({order})=>
  order?.price===replay.price&&order.quantity===replay.quantity
 )):0;
 const showOrder=(step:number)=>{
  const item=failures[(page+step+failures.length)%failures.length];
  if(item?.order)setReplay(item.order);
 };
 const latestFailedCheck=failures.length?state.tests:null;
 const report=useRef<HTMLUListElement>(null);
 const sourceEditor=useRef<CafeSourceHandle>(null);
 const backToCode=useRef<HTMLButtonElement>(null);
 const viewCustomer=()=>{
  backToCode.current?.focus({preventScroll:true});
  backToCode.current?.scrollIntoView({block:'start',inline:'nearest'});
 };
 const jumpStage=useRef<CoachStage|null>(null);
 const checked=state.mission===0?currentMissionChecks(state)?.checks:undefined;
 const phoneOK=checked?.[1]?.passed??facts.size,desktopOK=checked?.[2]?.passed??facts.size;
 const revisit=(file:string)=>{
  if(!repair)return;
  if(repair.file===file){sourceEditor.current?.locate();return;}
  const target=file==='index.html'?'sign':'size';
  if(state.mission===0&&props.onCoachFirstRepair){
   jumpStage.current=target;
   props.onCoachFirstRepair(target);
  }else props.openFile(file);
 };
 // A failed check can point to the other file. Wait for that editor to mount.
 useLayoutEffect(()=>{
  if(jumpStage.current!==stage)return;
  jumpStage.current=null;
  sourceEditor.current?.locate();
 },[stage]);
 useLayoutEffect(()=>{
  const windowPane=pane.current,feedback=report.current;
  if(!latestFailedCheck||!feedback||!windowPane)return;
  feedback.scrollIntoView({block:'nearest'});
  // On short screens, move only this window. Keep the first explanation in
  // view even when there isn't enough room for the entire editor below it.
  const target=windowPane.querySelector('.coach-code-lines [data-target="true"]');
  if(!target)return;
  const line=target.getBoundingClientRect(),bounds=windowPane.getBoundingClientRect();
  // A previous hint or a taller failed order can leave half the title under
  // the window chrome. Reframe only when checking or choosing a receipt.
  const title=heading.current?.getBoundingClientRect();
  if(title&&title.top<bounds.top){
   const reveal=bounds.top-title.top+8;
   if(Math.max(line.bottom,feedback.getBoundingClientRect().bottom)+reveal+8<=bounds.bottom){
    windowPane.scrollTop-=reveal;
    return;
   }
  }
  const need=line.bottom+line.height-bounds.bottom;
  const room=feedback.getBoundingClientRect().top-bounds.top-8;
  if(need>0&&room>0)windowPane.scrollTop+=Math.min(need,room);
 },[latestFailedCheck,replay]);
 const [edit,setEdit]=useState<{stage:CoachStage;source:string;draft:string;showSaved?:boolean}|null>(null);
 const pending=useDeferredValue(edit);
 const previewDraft=repair&&pending?.stage===stage&&pending.source===fs[repair.file]&&pending.draft!==pending.source?pending.draft:null;
 const dirty=!!repair&&edit?.stage===stage&&edit.source===fs[repair.file]&&edit.draft!==edit.source;
 // Comparing versions is local to this edit. The next keystroke creates a new
 // draft and immediately selects it, even after viewing the saved file.
 const menuRepair=stage==='sign'||stage==='size';
 const comparing=menuRepair&&dirty&&edit?.showSaved===true;
 const livePhone=previewDraft!==null&&repair&&menuRepair&&!comparing;
 const chooseSaved=menuRepair&&dirty
  ?(showSaved:boolean)=>setEdit(current=>current&&{...current,showSaved})
  :undefined;
 const retry=useRef<HTMLParagraphElement>(null);
 const retryMessage=error&&!dirty?<p ref={retry} className="coach-retry" role="status">{error}</p>:null;
 useLayoutEffect(()=>{
  if(error&&repair&&!dirty)retry.current?.scrollIntoView({block:'nearest'});
 },[error,dirty,repair]);
 const phoneFiles=livePhone?{...fs,[repair.file]:previewDraft}:fs;
 // eslint-disable-next-line react-hooks/set-state-in-effect -- Background progress must not interrupt source or terminal typing.
 useEffect(()=>{setError('');if(stage==='serve')setQuantity(0);const active=document.activeElement;if(hadFocus.current&&(active===document.body||active instanceof HTMLButtonElement&&heading.current?.closest('.cafe-coach')?.contains(active)))heading.current?.focus({preventScroll:true});},[stage]);
 const saveRepair=(draft:string)=>{
  const action=coachDraftEdit(state,stage,draft);if(!action)return;
  const next=act(state,action,props.edition);onAction(action);
  if(projectFiles(next)[action.path]!==action.content){setError(next.notice?t(next.notice):tr('파일을 저장하지 못했어요.','Could not save the file.','ファイルを保存できませんでした。'));return;}
  setEdit(null);
  const selection=coachRepairSelection(stage,action.content);
  // Editing the name invalidates the prior layout test. Keep the active repair open for retries.
  if(stage==='sign')props.onCoachFirstRepair?.('sign');
  if(stage==='sign'&&!lessonFacts(next).sign){
   setReview(null);
   setError(selection&&selection[0]===selection[1]
    ?tr('제목이 비어 있어요. ‘빈칸 찾기’를 누르고 <h1> 안에 가게 이름을 써 보세요.','The heading is empty. Use “Find the blank” to type the shop name inside <h1>.','見出しが空です。「空欄を探す」を押して <h1> の中に店名を書きましょう。','标题为空。点击“定位空白处”，在 <h1> 内填入店名。')
    :tr('파일은 저장됐어요. 휴대폰에 뜬 큰 제목과 지우가 부탁한 가게 이름을 비교해 보세요.','File saved. Compare the heading on the phone with the shop name Jiwoo asked for.','保存しました。スマホの大見出しとジウが頼んだ店名を見比べましょう。','文件已保存。对比手机上的大标题和智友要的店名。'));
   return;
  }
  setReview({mission:state.mission,code:selection?action.content.slice(...selection):action.path,why:tr('직접 작성한 코드가 저장됐어요. 결과를 보고 검사해 보세요.','Your source change is saved. Inspect the output and run the checks.','自分で書いたコードを保存しました。結果を見て検査しましょう。','代码已保存。请查看效果并运行检查。'),file:action.path,content:action.content});
  setError('');
  return true;
 };
 // The normal Save and Check shortcuts stay independent. This explicit action
 // verifies the exact text on the counter and never serves a customer.
 const checkOrderDraft=(draft:string)=>{
  if(stage!=='rule'||testing||!dirty||edit?.draft!==draft||previewDraft!==draft)return;
  if(!saveRepair(draft))return;
  setReplay(null);
  onTest();
 };
 const inspect=()=>{onAction({type:'inspect-preview',mobile:true,quantity});if(state.mission===1&&quantity!==CAFE_TICKET.quantity)setError(tr('세 잔 주문이에요. +로 세 잔을 준비한 뒤 주문을 보내 보세요.','This order is for three cups. Prepare three with +, then send the order.','3杯の注文です。+で3杯用意して注文しましょう。'));};
 const trial=customerChecksByChapter[state.mission];
 const checkoutRequest=stage==='serve'&&facts.trial&&!reviewingCustomers
  ?tr('네 가지 검사 모두 통과! 첫 손님께 주문대로 음료를 건네 볼까요?',
      'All four checks passed! Can you serve the first order?',
      '4項目とも合格！ 最初のお客さんに注文どおりのドリンクを渡しましょう。',
      '全部 4 项检查通过！按订单把饮品递给第一位顾客吧。')
  :stage==='rule'&&replay
  ?tr('이 주문을 계산대에 올렸어요. 코드를 고치면서 차액이 사라지는지 확인해요.',
      'I put that order back on the counter. Watch the difference as you edit your code.',
      'この注文をレジに戻しました。コードを直しながら、差額がなくなるか見てみましょう。',
      '我把这笔订单放回了收银台。修改代码时，看看差额能不能归零。')
  :stage==='rule'
   ?tr('첫 손님은 아메리카노 세 잔을 주문했어요. 가격이나 잔 수가 달라져도 계산이 맞을까요?',
       'The first customer ordered three Americanos. What happens if the next order has a different price or cup count?',
       '最初の注文はアメリカーノ3杯。値段や杯数が変わっても、合計は合うでしょうか？',
       '第一位顾客点了三杯美式咖啡。换个单价或杯数，总价还对吗？')
   :null;
 const goal=stage==='trial'?trial.goal[lang]:repair?tr(...repair.goal):stage==='serve'?(reviewingCustomers?tr('첫 주문을 받았어요. 고친 코드로 다른 주문도 계산했어요. 영수증을 비교해 보세요.','You served an order. Your repaired code calculated the other orders too. Compare the receipts.','最初の注文を渡しました。直したコードで別の注文も計算しました。レシートを比べましょう。','已完成第一单。修好的代码也计算了其他订单。请对照小票。'):tr('주문서의 잔 수와 목표 금액은 고정이에요. +와 −로 준비한 잔 수를 맞추고 음료를 건네 주세요.','The order count and target total stay fixed. Prepare the requested cups with + and −, then serve.','注文の杯数と目標金額は固定です。+と−で杯数をそろえて渡しましょう。','订单杯数和目标金额固定。用 + 和 − 备好所需杯数，再把饮品递给顾客。')):stage==='prepare'?tr('먼저 카페 파일을 열어요. 준비가 끝나면 실제 코드를 고쳐 손님의 문제를 해결합니다.','Open the café files first. Then repair the source to solve the customer’s problem.','まずカフェのファイルを開き、実際のコードを直してお客さんの問題を解決します。'):tr('내 파일로 나온 화면과 손님의 부탁을 비교하며 확인해요.','Compare the output from your files with the customer request.','自分のファイルの結果とお客さんの依頼を比べて確かめましょう。');
 const networkError=(status:number)=>status===0?tr('카페 서버에 연결할 수 없어요. 서버를 켠 뒤 다시 요청해 주세요.','The cafe server is unreachable. Start it and send the request again.','カフェのサーバーにつながりません。起動してから再送してください。'):status===404?tr('메뉴 주소를 찾지 못했어요. 손님 주소와 저장한 카페 주소를 비교해 주세요.','The menu address was not found. Compare the customer address with your saved cafe address.','メニューのアドレスが見つかりません。お客さんと保存したカフェのアドレスを比べてください。'):tr('요청을 처리하지 못했어요. 현재 서버 설정과 검사 결과를 확인해 주세요.','The request could not be processed. Check the current server settings and test results.','リクエストを処理できませんでした。現在のサーバー設定と検査結果を確認してください。')+' ('+status+')';
 // Keep the first job’s failed checks next to its editor, above the phone.
 // A single-column layout puts the same report directly before the code.
 const failureReport=repair&&failures.length>0&&<ul ref={report} className="coach-check-feedback" data-testid="coach-check-feedback" role="status" data-drafting={dirty}>
  {(orderPages?[failures[page]]:failures).map((c,i)=>{
   const title=<>{i===0&&<span className="coach-check-history">
    {tr('저장본의 마지막 검사','Last check on saved code','前回の検査（保存済み）','上次检查的已保存代码')}
    {orderPages&&<span className="coach-order-pages">
     <button type="button" onClick={()=>showOrder(-1)} disabled={testing} data-testid="previous-failed-order"
      aria-label={tr('이전 실패 주문 재현','Replay previous failed order','前の失敗した注文を再現','重现上一个失败订单')}>‹</button>
     <span data-testid="failed-order-position">{page+1} / {failures.length}</span>
     <button type="button" onClick={()=>showOrder(1)} disabled={testing} data-testid="next-failed-order"
      aria-label={tr('다음 실패 주문 재현','Replay next failed order','次の失敗した注文を再現','重现下一个失败订单')}>›</button>
    </span>}
   </span>}<b className="coach-failure-file" title={t(c.name)}>{c.file}</b>{menuRepair?menuChecks[c.index]?.[lang]??t(c.name):t(c.name)}</>;
   const action=<button type="button" className="coach-revisit" data-testid={'coach-revisit-'+c.index} disabled={testing||(dirty&&c.file!==repair.file)} onClick={()=>{
    if(c.order)setReplay(c.order);
    revisit(c.file);
   }}>
    {c.order?tr('이 주문으로 고치기','Try this order','この注文で試す','用这单试算'):tr('코드로 이동','Go to code','コードへ移動','跳到代码')} <ArrowRight size={13} aria-hidden="true"/>
   </button>;
   return <li key={orderPages?'order':c.index}>{i===0?<>{title} {action}{c.detail&&<small>{t(c.detail)}</small>}</>
    :<details><summary>{title}</summary>{c.detail&&<small>{t(c.detail)}</small>}{action}</details>}</li>;
  })}
 </ul>;
 return <article ref={pane} onFocusCapture={()=>{hadFocus.current=true;}} onBlurCapture={event=>{if(event.relatedTarget&&!event.currentTarget.contains(event.relatedTarget))hadFocus.current=false;}} data-stage={stage} data-opening={opening} className="cafe-coach" data-testid="cafe-coach" data-no-translate>
  <header className="coach-heading"><div><small>{tr('모노 카페','MONO CAFE','モノカフェ')} · {state.mission+1}/3</small><h1 ref={heading} tabIndex={-1}>{title}</h1></div><button className="coach-code-link" onClick={()=>repair?props.openFile(repair.file):props.onOpen('editor')}><Code2 size={15}/>{dirty
   ?tr('저장본 열기','Open saved file','保存版を開く','打开已保存文件')
   :tr('전체 코드 보기','View full code','コード全体を見る')}</button></header>
  {opening?null:stage==='deliver'?<CafeDelivery onDeliver={()=>onAssist?.('publish')}/>:<p className="coach-goal" data-testid="coach-goal">{goal}</p>}
  {state.mission===0&&<ul className="coach-client-brief" data-testid="client-brief" aria-label={tr('지우의 요청','Jiwoo’s request','ジウの依頼','智友的委托')}>
   {(stage==='sign'||stage==='size')&&<li className="coach-brief-status" data-testid="client-brief-state"
    data-evidence={checked?'checked':'saved'} data-dirty={dirty}>
    {checked?tr('마지막 검사','Last check','前回の検査','上次检查')
     :dirty?tr('저장하면 갱신','Save to update','保存後に更新','保存后更新')
     :tr('저장본 · 검사 전','Saved file · unchecked','保存版・未検査','已保存 · 待检查')}
   </li>}
   <li data-done={facts.sign}><span>{facts.sign?'✓':'○'}</span>{tr('가게 이름 표시','Show the shop name','店名を表示','显示店名')}</li>
   <li data-done={phoneOK}><span>{phoneOK?'✓':'○'}</span>{tr('휴대폰에 세 음료','All drinks on phone','スマホで3品を表示','手机上显示三款饮品')}</li>
   <li data-done={desktopOK}><span>{desktopOK?'✓':'○'}</span>{tr('PC에서 한 줄','One row on desktop','PCで横一列','电脑上排成一行')}</li>
  </ul>}
  {opening?<CafeOpening
   files={firstBrief?starterFiles(lang):fs} initial={firstBrief}
   request={firstBrief?tr('첫 손님이 보내 준 화면이에요. 우리 가게 이름이 다르게 떠요. 주문 버튼도 안 보인대요.','Our first customer sent this screenshot. The name is wrong, and they can’t find the Add button.','最初のお客さんから届いた画面です。店名が違うし、追加ボタンも見つからないそうです。','第一位顾客发来了这张截图。店名不对，也找不到加入按钮。'):jiwooRequest(facts)[lang]}
   onSetup={()=>onAssist?.('prepare')}
   onManual={()=>setManualSetup(true)}
   onInvestigate={part=>{jumpStage.current=part;props.onCoachFirstRepair?.(part);inspect();}}
  />:<div className="coach-layout">
   {menuRepair&&failureReport}
   {stage==='prepare'?<section className="coach-play coach-shell" data-testid="coach-terminal" aria-label={tr('내 PC 터미널','Your PC terminal','自分のPCのターミナル')}><header><TerminalSquare size={16}/><strong>{tr('내 PC 터미널','YOUR PC TERMINAL','自分のPCのターミナル')}</strong><span>{tr('직접 입력 · Enter로 실행','Type it · Enter to run','自分で入力 · Enterで実行')}</span></header>{shell}</section>:<section className="coach-play"><div className="coach-character"><CharacterPortrait name={state.mission===0?'지우':'민서'}/><p data-testid="coach-request" role="status">{state.mission===0?jiwooRequest(facts)[lang]:state.mission===1?checkoutRequest??(facts.rule?tr('계산은 이제 맞아요. 손님의 주문과 파일 검사로 확인하고 지우에게 전달해 주세요.','The calculation is correct now. Verify it with customer orders and file checks, then send it to Jiwoo.','計算はもう合っています。お客さんの注文とファイル検査で確かめ、ジウに届けましょう。'):tr('세 잔 주문이에요. 한 잔 4,500원이라 정상 합계는 13,500원인데 계산대는 다르게 보여요.','Three cups at 4,500 each should cost 13,500. Your checkout shows something else.','3杯の注文です。1杯4,500なので正しい合計は13,500。でもレジの表示が違います。')):facts.route&&facts.keep?tr('주소와 주문 보관 설정이 맞아요. 실제 메뉴와 주문 요청으로 확인한 뒤 전달해 주세요.','The address and order storage settings match. Verify the menu and order requests, then deliver.','アドレスと注文保存設定は合っています。実際のメニューと注文で確かめて提出しましょう。'):tr('메뉴가 손님에게 가고, 주문은 카페에 남아야 해요. 길과 주문함을 하나씩 고쳐 봐요.','The menu needs to reach the customer, and orders need to stay at the cafe. Fix one at a time.','メニューはお客さんへ、注文はお店へ。道と注文箱を1つずつ直しましょう。')}</p></div>
   {repair&&<button ref={backToCode} type="button" className="coach-preview-jump" data-testid="coach-back-to-code" onClick={()=>sourceEditor.current?.resume()}>
    <ArrowLeft size={15} aria-hidden="true"/>{tr('코드로 돌아가기','Back to code','コードに戻る','返回代码')}
   </button>}
   {state.mission===0?<CafePhone width={stage==='size'?phoneWidth:360} onWidth={setPhoneWidth} focusMenu={stage==='size'} files={phoneFiles} draft={!!livePhone} onCompare={chooseSaved}/>
    :stage==='rule'?<CounterTrial source={previewDraft??fs['app.js']??''} replay={replay} onReturn={()=>setReplay(null)} onCheckDraft={dirty&&!testing&&previewDraft===edit?.draft?checkOrderDraft:undefined}/>
    :state.mission===1?<div className="coach-receipt"><Coffee size={30}/><small>{tr('카페 계산대','CAFE CHECKOUT','カフェのレジ')}</small><h2>{reviewingCustomers?tr('내가 건넨 첫 주문','Your first served order','渡した最初の注文','你完成的第一单'):stage==='serve'&&customer?tr(`손님 ${state.gameplay.servedCustomers+1}: ${customer.quantity}잔 부탁해요.`,`Customer ${state.gameplay.servedCustomers+1}: ${customer.quantity} cups, please.`,`お客さん${state.gameplay.servedCustomers+1}：${customer.quantity}杯ください。`,`顾客${state.gameplay.servedCustomers+1}：请给我${customer.quantity}杯。`):tr('커피 세 잔 주세요.','Three coffees, please.','コーヒーを3杯ください。')}</h2><p>{receipt.price.toLocaleString()} × {receipt.prepared}</p><span data-testid="coach-order-target">{tr('주문서 목표 금액','Order target total','注文の目標金額')}: {receipt.total.toLocaleString()}</span><strong data-testid="coach-total">{total===null?'—':total.toLocaleString()}</strong><span>{tr('현재 파일로 계산한 합계','Total calculated by your current file','現在のファイルで計算した合計')}</span>{((stage==='serve'&&!reviewingCustomers)||stage==='inspect')&&<div className="coach-counter"><button aria-label={tr('한 잔 빼기','Remove one cup','1杯減らす')} onClick={()=>{setQuantity(q=>Math.max(0,q-1));setError('');}}><Minus/></button><b>{quantity}</b><button aria-label={tr('한 잔 더하기','Add one cup','1杯増やす')} data-testid="coach-add-cup" onClick={()=>{setQuantity(q=>Math.min(9,q+1));setError('');}}><Plus/></button></div>}</div>:<CafeKitchen
      source={previewDraft??serverSource}
      onViewLine={(line,code)=>sourceEditor.current?.viewLine(line,code)}
      mode={repair?(previewDraft===null?'saved':'draft'):stage==='connect'?'connect':'live'}
      menu={menuResponse} orders={state.orders} menuSeen={state.apiEvidence.menu} orderSeen={state.apiEvidence.order}/>}
   {state.mission!==2&&stage!=='rule'&&<small className="coach-live-note">{livePhone
    ?tr('내 초안이에요. 손님에게 보여 주려면 저장하고 검사하세요.','Only you can see this draft. Save it, then check the result.','自分だけに見える下書きです。保存してから結果を確認しましょう。','草稿仅自己可见。请保存后检查结果。')
    :tr('저장한 파일의 결과예요.','This is the result of your saved code.','保存済みのコードの結果です。','这是已保存代码的运行结果。')}</small>}
  </section>}<section className="coach-action" aria-label={tr('지금 해 볼 일','Try this now','今やってみること')}>
   {!reviewingCustomers&&currentReview&&!dirty&&!facts.fresh&&(!repair||currentReview.file===repair.file)&&<aside className="coach-discovery" role="status"><Check size={20}/><strong>{tr('내가 저장한 변경','Your saved change','保存した変更')}</strong><pre>{currentReview.code}</pre><p>{currentReview.why}</p></aside>}
   {stage==='prepare'&&<><p>{tr('지우의 카페 파일을 내 PC로 가져와 켜 볼 차례예요. 왼쪽 터미널에 명령을 직접 입력하고 Enter를 누르세요. 앞 글자만 치고 Tab을 누르면 자동완성돼요.','Time to bring Jiwoo’s cafe files to your PC and switch them on. Type each command in the terminal on the left and press Enter. Type the first letters and press Tab to autocomplete.','ジウのカフェのファイルを自分のPCに持ってきて動かしましょう。左のターミナルにコマンドを入力してEnter。最初の数文字でTabを押すと補完されます。')}</p><ol className="coach-milestones" data-testid="coach-milestones">{milestones.map(m=><li key={m.id} data-done={m.done}>{m.done?<Check size={13}/>:<span/>}{m.label[lang]}</li>)}</ol>{next&&<div className="coach-next-command" data-testid="coach-next-command"><p>{SETUP_GOALS[next.concept][lang]} {next.concept==='cd'&&<strong>{next.command.slice(3)}</strong>}</p><button type="button" className="coach-text-button" data-testid="coach-command-help" aria-expanded={showCommand} onClick={()=>setCommandHelp(showCommand?null:next.command)}>{tr('명령 예시와 설명','Command example and explanation','コマンド例と説明','命令示例和说明')}</button>{showCommand&&<><code data-no-translate>$ {next.command}</code><p>{next.lesson[lang]}</p></>}</div>}<button className="coach-text-button coach-delegate" data-testid="coach-prepare" onClick={()=>onAssist?.('prepare')}>{tr('명령이 낯설면 민서에게 한 번에 맡기기','New to commands? Let Minseo run them all','コマンドが不安ならミンソにまとめて任せる')}</button></>}
   {stage==='inspect'&&<><p>{tr('계산대의 +로 세 잔을 준비한 뒤 주문을 보내 보세요. 정상 13,500원과 현재 합계를 비교해요.','Prepare three cups with + on the checkout, then send the order. Compare the correct 13,500 with the current total.','レジの+で3杯用意して注文しましょう。正しい13,500と今の合計を比べます。')}</p><button className="primary-button" data-testid="coach-inspect" onClick={inspect}>{tr('계산대에 주문 보내기','Send order to checkout','レジに注文を送る')}</button></>}

   {repair&&<>
    {retryMessage}
    {!menuRepair&&failureReport}
    <CafeSourceEditor repairRef={sourceEditor} onViewCustomer={viewCustomer} comparing={comparing} phoneWidth={phoneWidth} starter={missionStarter(state,repair.file)} html={fs['index.html']} key={stage} stage={stage} file={repair.file} source={fs[repair.file]??''} hints={repair.hints} onPreview={draft=>setEdit({stage,source:fs[repair.file],draft})} onSave={saveRepair} onTest={()=>{setPhoneWidth(360);setReplay(null);onTest();}} testing={testing}/></>}
   {stage==='serve'&&customer&&(reviewingCustomers?<section className="coach-customer-review" data-testid="coach-customer-review">
    <h2 ref={customerReview} tabIndex={-1}>{tr('다른 주문에도 맞을까요?','Does it work for other orders?','別の注文でも合うかな？','其他订单也算对了吗？')}</h2>
    <p>{tr('저장한 계산 규칙으로 나온 영수증이에요. 메뉴와 잔 수가 바뀌어도 금액이 맞는지 보세요.','These receipts use your saved rule. See whether the total stays correct when the drink and cup count change.','保存したルールで計算したレシートです。飲み物や杯数が変わっても金額が合うか見てみましょう。','这些小票由你保存的规则计算得出。看看饮品和杯数变化后，金额是否仍然正确。')}</p>
    <ol className="coach-customer-receipts" aria-live="polite">{customerChecks.filter(check=>check.index>0).map(check=><li key={check.index} data-passed={check.passed} data-testid={'coach-customer-receipt-'+check.index}>
     <strong>{check.passed?'✓':'!'} {t(check.name)}</strong>
     <small>{check.index<state.gameplay.servedCustomers?tr('내가 건넨 주문','Order served','渡した注文','已完成的订单'):tr('코드로 자동 확인','Checked with your code','コードで自動確認','用代码自动检查')}</small>
     <code>{check.price.toLocaleString()} × {check.quantity} = {check.value===null?'—':check.value.toLocaleString()}</code>
     <span>{tr('받아야 할 금액','Expected total','本来の金額','应收金额')}: {check.expected.toLocaleString()}</span>
    </li>)}</ol>
    <button ref={continueReview} className="primary-button" data-testid="coach-customers-continue" disabled={!customerChecks.every(check=>check.passed)} onClick={()=>{const actions=guidedRemainingOrders(state);if(!actions.length){setError(tr('저장한 규칙을 다시 확인해 주세요.','Check your saved rule again.','保存したルールをもう一度確認しましょう。','请重新检查已保存的规则。'));return;}for(const action of actions)onAction(action);setQuantity(0);setError('');}}>{tr('영수증 확인 · 전체 검사로','Receipts checked · run full checks','レシート確認・全体の検査へ','小票已核对 · 前往完整检查')}</button>
   </section>:<><p>{tr('주문서의 잔 수만큼 +를 누르고 건네 보세요. 고친 규칙이 다른 주문에도 맞을까요?','Use + to prepare the requested cups, then serve. Does your rule work for a different order?','注文の杯数だけ+を押して渡しましょう。別の注文でもルールは使えるかな？','按 + 备好订单所需杯数，再把饮品递给顾客。修好的规则也适用于其他订单吗？')}</p><button className="primary-button" data-testid="coach-serve" onClick={()=>{if(quantity!==customer.quantity){setError(tr('주문서의 잔 수와 준비한 잔 수를 비교해 봐요.','Compare the requested cups with the cups you prepared.','注文の杯数と用意した杯数を比べましょう。','请对照订单杯数和已准备的杯数。'));return;}onAction({type:'serve-customer',customer:state.gameplay.servedCustomers,quantity});setQuantity(0);setError('');}}>{tr('음료 건네기','Serve the drinks','飲み物を渡す','递出饮品')}</button><p>{state.gameplay.servedCustomers}/3 {tr('손님 응대','customers served','接客済み','位顾客已接待')}</p></>)}
   {stage==='connect'&&<><p>{tr('내 PC를 꺼도 주문을 받을 컴퓨터가 필요해요. 민서와 카페 서버를 켜 볼까요?','The cafe needs a computer that takes orders even when yours is off. Start it with Minseo.','自分のPCを消しても注文を受けるコンピューターが必要です。ミンソと起動しましょう。')}</p><button className="primary-button" data-testid="coach-connect" onClick={()=>onAssist?.('trial')}>{tr('카페 서버 켜기','Start the cafe server','カフェのサーバーを起動')}</button></>}
   {stage==='menu'&&<><p>{tr('손님이 메뉴를 찾습니다. 실제 응답이 오는지 눌러 보세요.','The customer asks for the menu. Send the request and check the response.','お客さんがメニューを探しています。送って応答を確かめましょう。')}</p><button className="primary-button" data-testid="coach-menu" onClick={()=>{const r=props.onRequest('GET','http://mono-server:8000/api/menu','');if(r.status===200){setMenuResponse(menuFromResponse(r.data));setReview({mission:state.mission,file:'server.py',content:serverSource,code:'GET /api/menu → 200 OK',why:tr('손님이 부탁하고 카페가 메뉴를 돌려줬어요. 이 주고받기를 요청과 응답이라고 해요.','The customer asked; the cafe returned a menu. This exchange is a request and response.','お客さんが頼み、お店がメニューを返しました。これがリクエストとレスポンスです。')});}else {setMenuResponse([]);setError(networkError(r.status));}}}>{tr('손님에게 메뉴 보내기','Send the menu','メニューを届ける')}</button></>}
   {stage==='order'&&<><p>{tr('계산을 마친 아메리카노 세 잔을 주방에 다시 보내고 주문표를 확인해요.','Resend the three Americanos from checkout. Look for their ticket in the kitchen.','会計を済ませたアメリカーノ3杯を厨房に再送し、注文票を確認しましょう。','把已结账的三杯美式重新发送到后厨，确认订单。')}</p><button className="primary-button" data-testid="coach-order" onClick={()=>{const r=props.onRequest('POST','http://mono-server:8000/api/orders',JSON.stringify({item:menuResponse[0]?.name??cafeService(serverSource).drink,quantity:CAFE_TICKET.quantity}));if(r.status===201&&r.data&&typeof r.data==='object'&&'stored' in r.data&&r.data.stored===true)setReview({mission:state.mission,file:'server.py',content:serverSource,code:'POST /api/orders → 201 Created',why:tr('보낸 주문이 카페에 남았어요. 화면, 연결, 저장이 함께 작동한 거예요.','Your order stayed at the cafe. The screen, connection and storage worked together.','送った注文がお店に残りました。画面・接続・保存が一緒に動きました。')});else setError(networkError(r.status));}}>{tr('세 잔 주문 다시 보내기','Resend three cups','3杯の注文を再送','重新发送三杯订单')}</button></>}
   {stage==='trial'&&<><button className="primary-button" data-testid="coach-test" disabled={testing} onClick={onTest}>{testing?tr('확인 중…','Checking…','確認中…','正在检查…'):trial.action[lang]}</button>{!facts.trial&&failures.length>0&&<section className="coach-check-feedback" data-testid="coach-check-feedback" role="alert"><h3>{tr('의뢰 검사 결과','Job test results','依頼の検査結果')}</h3><ul>{failures.map(c=><li key={c.index}><strong>{t(c.name)}</strong>{c.detail&&<p>{t(c.detail)}</p>}<button type="button" className="outline-button small" data-testid={'coach-repair-check-'+c.index} onClick={()=>props.openFile(c.file)}><Code2 size={14}/>{c.file} · {tr('고칠 파일 열기','Open file to repair','修正するファイルを開く')}</button></li>)}</ul></section>}</>}
   {stage==='deliver'&&<div className="coach-ship-summary" data-testid="coach-ship-summary">
    <p>{tr('손님이 쓰게 될 버전이에요.','This is the version customers will use.','お客さんが使うバージョンです。','这是顾客将要使用的版本。')}</p>
    <details><summary>{tr('전달 과정 보기','How delivery works','納品の手順を見る','查看交付流程')}</summary>
     <p>{tr('검사를 통과한 파일을 기록하고, 지우의 프로젝트에 보낸 다음 손님에게 공개해요.','Record the tested files, send them to Jiwoo’s project and publish the update for customers.','検査済みのファイルを記録し、ジウのプロジェクトに送ってお客さんに公開します。','记录测试通过的文件，发送到智友的项目，再向顾客发布更新。')}</p>
    </details>
   </div>}
   {stage==='complete'&&<button className="primary-button" onClick={props.onFollow}>{tr('다음 이야기로','Next chapter','次のお話へ')}</button>}
   {!repair&&retryMessage}
  </section></div>}
  {stage!=='prepare'&&<section className="coach-terminal" data-testid="coach-terminal" aria-label={tr('터미널','Terminal','ターミナル')}><header><TerminalSquare size={16}/><strong>{tr('터미널에서 직접 확인하기','Check it yourself in the terminal','ターミナルで確かめる')}</strong><button type="button" aria-expanded={shellOpen} onClick={()=>setShellOpen(x=>!x)}>{shellOpen?<ChevronUp size={15}/>:<ChevronDown size={15}/>}{shellOpen?tr('접기','Hide','閉じる'):tr('펼치기','Show','開く')}</button></header>{shellOpen&&<>{explore.length>0&&<div className="coach-explore"><span>{tr('눌러서 입력창에 채우기','Click to fill the prompt','クリックで入力欄へ')}</span>{explore.map(c=><button type="button" key={c} onClick={()=>setQueued(c)}><code data-no-translate>{c}</code></button>)}</div>}<p className="coach-terminal-note">{tr('code 파일명으로 에디터를 열고 저장하면 위 화면이 바로 바뀌어요. 작업 표시줄의 나란히 정렬 버튼으로 터미널 창을 옆에 둘 수도 있어요.','Open a file with code <file>; saving it updates the screen above right away. The taskbar tile button puts a full terminal beside this window.','code ファイル名でエディターを開き、保存すると上の画面がすぐ変わります。タスクバーの並べるボタンでターミナルを横に置けます。')}</p>{shell}</>}</section>}
 </article>;
}

type CafeSourceHandle={locate:()=>void;resume:()=>void;viewLine:(line:number,code:string)=>void};
function CafeSourceEditor({repairRef,onViewCustomer,comparing,phoneWidth,starter,html,stage,file,source,hints,onPreview,onSave,onTest,testing}:{
 repairRef:Ref<CafeSourceHandle>;onViewCustomer:()=>void;comparing:boolean;phoneWidth:CafePhoneWidth;
 starter:string|undefined;html:string;stage:CoachStage;file:string;source:string;hints:CoachRepair['hints'];
 onPreview:(draft:string)=>void;onSave:(source:string)=>void;onTest:()=>void;testing:boolean;
}){
 const lang=useLanguage(),tr=(ko:string,en:string,ja:string,zh?:string)=>localizedCopy(ko,en,ja,zh)[lang];
 const [draft,setDraft]=useState(source),[hintLevel,setHintLevel]=useState(0),[draftBase,setDraftBase]=useState(source);
 const smart=useCodeControls(),lines=useRef<HTMLDivElement>(null),surface=useRef<HTMLDivElement>(null);
 const dirty=draft!==source,externalChange=source!==draftBase&&draft!==source,selection=coachRepairSelection(stage,draft);
 const [saveReminder,setSaveReminder]=useState(false);
 const save=()=>{if(dirty&&!testing){setSaveReminder(false);onSave(draft);}};
 const check=()=>{if(dirty)setSaveReminder(true);else if(!testing)onTest();};
 const line=selection?draft.slice(0,selection[0]).split('\n').length:null;
 const locateLabel=selection&&selection[0]===selection[1]
  ?tr('빈칸 찾기','Find the blank','空欄を探す','定位空白处')
  :tr('고칠 부분 찾기','Locate the faulty part','直す場所を探す');
 // Reframe after a check without moving an active editor or revealing an answer.
 useLayoutEffect(()=>{
  if(testing)return;
  const input=surface.current?.querySelector('textarea');
  if(input===document.activeElement)return;
  const gutter=lines.current;
  const target=gutter?.querySelector<HTMLElement>('[data-target="true"]');
  if(!input||!gutter||!target)return;
  input.scrollTop=Math.max(0,target.offsetTop-2*target.offsetHeight);
  gutter.scrollTop=input.scrollTop;
  // Opening a hint can push the target below the edge of a laptop window.
  // Only move after an explicit hint action, never while typing.
  if(hintLevel>0){
   const exercise=surface.current?.closest('.coach-source-editor')?.querySelector<HTMLElement>('.coach-hint');
   if(hintLevel===2)exercise?.querySelector('button')?.focus({preventScroll:true});
   target.scrollIntoView({block:'nearest',inline:'nearest'});
   exercise?.scrollIntoView({block:'nearest',inline:'nearest'});
   if(hintLevel===1)exercise?.parentElement?.querySelector('.coach-source-actions')?.scrollIntoView({block:'nearest'});
  }
 },[testing,hintLevel]);
 const locate=()=>{
  if(selection)smart.ref.current?.select(...selection,{preventScroll:true,linesAbove:2});
  else surface.current?.querySelector('textarea')?.focus({preventScroll:true});
  // Reveal the chosen line, not the entire editor. The customer's message
  // should stay in view when the player follows a spot on a short display.
  const target=lines.current?.querySelector<HTMLElement>('[data-target="true"]');
  (target??surface.current)?.scrollIntoView({block:'nearest',inline:'nearest'});
 };
 const viewLine=(number:number,code:string)=>{
  // A deferred preview can be one input behind the editor. Never select stale text.
  const rows=draft.split('\n'),row=rows[number-1];
  if(!row?.trimStart().startsWith(code))return;
  const start=rows.slice(0,number-1).reduce((sum,item)=>sum+item.length+1,0)+row.indexOf(code);
  smart.ref.current?.select(start,start+code.length);
  surface.current?.scrollIntoView({block:'nearest',inline:'nearest'});
 };
 // The draft stays mounted while visiting the result. Don't call locate here:
 // it selects the suggested repair and would replace the player's selection.
 const resume=()=>{
  surface.current?.querySelector('textarea')?.focus({preventScroll:true});
  surface.current?.scrollIntoView({block:'end',inline:'nearest'});
 };
 useImperativeHandle(repairRef,()=>({locate,viewLine,resume}));
 const [ResultIcon,resultLabel]=stage==='rule'?[ReceiptText,tr('영수증 보기','Receipt','レシートを見る','查看小票')] as const
  :stage==='route'||stage==='keep'?[CookingPot,tr('주방 보기','Kitchen','厨房を見る','查看后厨')] as const
  :[Smartphone,tr('손님 화면','Customer phone','お客さんの画面','顾客手机')] as const;
 // eslint-disable-next-line react-hooks/set-state-in-effect -- Accept a saved or externally changed source only when no local draft would be lost.
 useEffect(()=>{if(draft===draftBase||draft===source){setDraft(source);setDraftBase(source);}},[source,draft,draftBase]);
 return <section className="coach-source-editor" data-testid="coach-source-editor" aria-label={tr('직접 고치는 코드','Source to repair','自分で直すコード')}>
  <header><Code2 size={16}/><strong>{file}</strong><span className="coach-file-state" data-dirty={dirty}>{dirty?tr('초안 · 파일 저장 전','Draft · file not saved','下書き・ファイル未保存','草稿 · 文件未保存'):tr('저장한 파일','Saved file','保存したファイル','已保存的文件')}</span></header>
  <div className="coach-source-tools"><button className="coach-text-button" data-testid="coach-locate" disabled={!selection} onClick={locate}>{locateLabel}{line!==null?' · '+tr(`줄 ${line}`,`line ${line}`,`${line}行`,`第${line}行`):''}</button><HistoryButtons controls={smart} className="coach-text-button"/>
   {starter!==undefined&&<button type="button" className="coach-text-button" data-testid="restore-starter" disabled={draft===starter} onClick={()=>smart.ref.current?.replace(starter)}>{tr('원본을 초안에 불러오기','Load original into draft','下書きを元の内容に戻す','将原始内容载入草稿')}</button>}
  </div>
  <div className="coach-source-actions">
   <button className="primary-button" data-testid="coach-apply" aria-keyshortcuts="Control+s Meta+s" disabled={!dirty||testing} onClick={save}>{comparing?tr('초안 저장','Save draft','下書きを保存','保存草稿'):tr('저장','Save','保存','保存')} <kbd>Ctrl S</kbd></button>
   <button className="outline-button" data-testid="coach-source-test" aria-keyshortcuts="Control+Enter Meta+Enter" disabled={dirty||testing} onClick={check}>{testing?tr('확인 중…','Checking…','確認中…','正在检查…'):tr('결과 검사','Check result','結果を検査','检查结果')} <kbd>Ctrl ↵</kbd></button>
   <button type="button" className="coach-preview-jump" data-testid="coach-view-result" onClick={onViewCustomer}>
    <ResultIcon size={15} aria-hidden="true"/>{resultLabel}
   </button>
  <button className="coach-text-button" data-testid="coach-hint-toggle" aria-expanded={hintLevel>0} onClick={()=>setHintLevel(hintLevel?0:1)}>{hintLevel?tr('도움말 닫기','Hide the hint','ヒントを閉じる'):tr('도움말 보기','Show a hint','ヒントを見る')}</button>
  </div>
  {saveReminder&&dirty&&<p role="status" data-testid="coach-save-reminder">{tr('아직 초안이에요. Ctrl+S로 저장한 뒤 다시 검사하세요.','This is a draft. Save with Ctrl+S before checking.','まだ下書きです。Ctrl+Sで保存してから検査しましょう。','当前为草稿。请按 Ctrl+S 保存后再检查。')}</p>}
  {hintLevel>0&&<div className="coach-hint" data-testid="coach-hint">{hintLevel===1?<><p>{tr(...hints[0])}</p><button className="coach-text-button" data-testid="coach-hint-code" onClick={()=>setHintLevel(2)}>{tr('극장 예제로 실험하기','Try a cinema example','映画館の例で試す','用影院的例子试一试')}</button></>:<><CinemaExample stage={stage}/><p>{tr(...hints[1])}</p>
   {stage==='route'&&<p>{tr('다른 길도 있어요. @app.get에 주소를 직접 적어도 돼요.','Another approach is to put the path directly in @app.get.','別解として @app.get に直接パスを書いても動きます。','也可以直接在 @app.get 里填写路径。')}</p>}
   {stage==='keep'&&<p>{tr('조건을 없애고, 주문을 읽은 다음 줄에서 바로 보관해도 돼요. 들여쓰기를 맞춰 보세요.','You can also remove the condition and store every order immediately after reading it. Match the indentation.','条件を外して、注文を読み取った直後に保存する方法もあります。字下げをそろえてね。','也可以去掉条件，在读取订单后直接保存。注意缩进。')}</p>}
  </>}</div>}
  {stage==='size'&&<MenuFit html={html} css={comparing?source:draft} width={phoneWidth} draft={dirty&&!comparing} comparing={comparing}/>}
  <div ref={surface} className="coach-code-surface" data-testid="coach-source-input"><div ref={lines} className="coach-code-lines" aria-hidden="true">{draft.split('\n').map((_,i)=><div key={i} data-target={line===i+1}>{i+1}</div>)}</div><div className="coach-code-field"><SmartCodeInput controls={smart} file={file} value={draft} onChange={value=>{setSaveReminder(false);setDraft(value);onPreview(value);}} onSave={save} onTest={check} onScroll={e=>{if(lines.current)lines.current.scrollTop=e.currentTarget.scrollTop;}}/></div></div>
  {externalChange&&<p role="status">{tr('다른 에디터에서 파일이 바뀌었어요. 내 초안을 저장하면 그 파일을 덮어씁니다.','Another editor changed this file. Saving your draft will replace that file.','別のエディターでファイルが変わりました。下書きを保存すると上書きします。')}</p>}

 </section>;
}
