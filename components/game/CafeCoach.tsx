'use client';
import {localizedCopy} from '@/lib/game/zh';
import {useDeferredValue,useEffect,useRef,useState} from 'react';
import {Check,Coffee,ArrowRight,Code2,Plus,Minus,TerminalSquare,ChevronDown,ChevronUp} from 'lucide-react';
import {useLanguage,t} from '@/lib/game/i18n';
import {act,projectFiles,calculateTotal,parseBackend} from '@/lib/game/engine';
import {coachStage,coachRepair,COACH_COPY,type CoachStage} from '@/lib/game/coach';
import {lessonFacts} from '@/lib/game/lesson';
import {PRACTICE_CUSTOMERS} from '@/lib/game/customers';
import {coachDraftEdit,coachRepairSelection} from '@/lib/game/coach-edit';
import {receiptGoal,menuFromResponse} from '@/lib/game/coach-display';
import {nextCoachCommand,SETUP_GOALS,setupMilestones,exploreCommands} from '@/lib/game/terminal-coach';
import {starterFiles} from '@/lib/game/starter-files';
import {previewDocument} from '@/lib/game/preview';
import {MenuFit} from './MenuFit';
import {CharacterPortrait} from './StoryArt';
import {TerminalView} from './Terminal';
import {SmartCodeInput,type SmartCodeHandle} from './SmartCodeInput';
import type {GameProps} from './types';

import {failedMissionChecks} from '@/lib/game/check-feedback';

export function CafeCoach(props:GameProps){
 const {state,onAction,onAssist,onTest,testing}=props,lang=useLanguage(),tr=(ko:string,en:string,ja:string,zh?:string)=>localizedCopy(ko,en,ja,zh)[lang];
 const fs=projectFiles(state),facts=lessonFacts(state);
 const [firstRepair,setFirstRepair]=useState<'sign'|'size'>('sign');
 const suggestedStage=coachStage(state);
 const stage=suggestedStage==='sign'&&firstRepair==='size'&&!facts.size?'size':suggestedStage;
 const [review,setReview]=useState<{code:string;why:string;file:string;content:string}|null>(null),[error,setError]=useState(''),[quantity,setQuantity]=useState(0);
 const currentReview=review&&fs[review.file]===review.content?review:null;
 const [menuResponse,setMenuResponse]=useState<{name:string;price:number}[]>([]);
 const heading=useRef<HTMLHeadingElement>(null);
 const [queued,setQueued]=useState(''),[shellOpen,setShellOpen]=useState(false);
 const next=stage==='prepare'?nextCoachCommand(state):null,milestones=setupMilestones(state),explore=exploreCommands(state,stage);
 // 터미널에서 직접 준비해도 의뢰 수락과 저장소 확인은 버튼 경로와 똑같이 기록한다.
 const runInTerminal=(command:string)=>{if(!state.accepted)onAction({type:'accept'});if(!state.discovered.repo)onAction({type:'discover',what:'repo'});props.onCommand(command);};
 const [manualSetup,setManualSetup]=useState(false);
 const firstBrief=stage==='prepare'&&state.mission===0;
 const [commandHelp,setCommandHelp]=useState<string|null>(null);
 const showCommand=!!next&&commandHelp===next.command;
 const shell=<TerminalView {...props} onCommand={runInTerminal} queued={queued} onQueued={()=>setQueued('')} compact expected={showCommand?next.command:undefined}/>;
 const title=localizedCopy(...COACH_COPY[stage])[lang];
 const customer=PRACTICE_CUSTOMERS[state.gameplay.servedCustomers],receipt=receiptGoal(stage,quantity,customer);
 let total:number|null=null;try{total=calculateTotal(fs['app.js']??'',receipt.price,receipt.prepared);}catch{}
 let backend={route:'?',save:false};try{backend=parseBackend(fs['server.py']??'');}catch{}
 const serverSource=fs['server.py'];
 // eslint-disable-next-line react-hooks/set-state-in-effect -- A changed server source invalidates the displayed menu returned by the previous request.
 useEffect(()=>{setMenuResponse([]);},[serverSource]);
 const repair=coachRepair(stage);
 const [edit,setEdit]=useState<{stage:CoachStage;source:string;draft:string}|null>(null);
 const pending=useDeferredValue(edit);
 const previewDraft=repair&&pending?.stage===stage&&pending.source===fs[repair.file]&&pending.draft!==pending.source?pending.draft:null;
 const livePhone=previewDraft!==null&&repair&&(stage==='sign'||stage==='size');
 const phoneFiles=livePhone?{...fs,[repair.file]:previewDraft}:fs;
 // eslint-disable-next-line react-hooks/set-state-in-effect -- Background progress must not interrupt source or terminal typing.
 useEffect(()=>{setError('');if(stage==='serve')setQuantity(0);const active=document.activeElement;if(active instanceof HTMLButtonElement&&heading.current?.closest('.pc-window')?.contains(active))heading.current.focus({preventScroll:true});},[stage]);
 const saveRepair=(draft:string)=>{
  const action=coachDraftEdit(state,stage,draft);if(!action)return;
  const next=act(state,action,props.edition);onAction(action);
  if(projectFiles(next)[action.path]!==action.content){setError(next.notice?t(next.notice):tr('파일을 저장하지 못했어요.','Could not save the file.','ファイルを保存できませんでした。'));return;}
  const selection=coachRepairSelection(stage,action.content);
  const nextStage=coachStage(next);
  // Editing the name invalidates the prior layout test. Keep the active repair open for retries.
  if(stage==='sign')setFirstRepair('sign');
  if(stage==='sign'&&!lessonFacts(next).sign){
   setReview(null);
   setError(tr('파일은 저장됐어요. 휴대폰에 뜬 큰 제목과 지우가 부탁한 가게 이름을 비교해 보세요.','File saved. Compare the heading on the phone with the shop name Jiwoo asked for.','保存しました。スマホの大見出しとジウが頼んだ店名を見比べましょう。','文件已保存。对比手机上的大标题和智友要的店名。'));
   return;
  }
  setReview({code:selection?action.content.slice(...selection):action.path,why:stage==='size'&&!facts.sign&&lessonFacts(next).size?tr('지우: 세 음료가 다 보여요! 이제 맨 위에 우리 가게 이름을 달아 줄래요?','Jiwoo: All three drinks fit! Could you put our shop name at the top now?','ジウ：ドリンクが3つとも見える！今度は上にうちの店名を出せる？','智友：三款饮品都能看到了！现在能把店名放到顶部吗？'):stage==='sign'&&nextStage==='size'?tr('지우: 이제 우리 가게인 줄 알겠어요! 손님 휴대폰에서도 음료 세 개가 다 보이는지 봐 줄래요?','Jiwoo: That’s our name! Can you check whether all three drinks fit on the phone?','ジウ：うちの店名だ！スマホでドリンクが3つとも見えるか確かめてくれる？','智友：这下店名对了！能再看看手机上是不是三款饮品都能看到吗？'):tr('직접 작성한 코드가 저장됐어요. 결과를 보고 검사해 보세요.','Your source change is saved. Inspect the output and run the checks.','自分で書いたコードを保存しました。結果を見て検査しましょう。'),file:action.path,content:action.content});
  setError('');
 };
 const inspect=()=>{onAction({type:'inspect-preview',mobile:true,quantity});if(state.mission===1&&quantity!==3)setError(tr('세 잔 주문이에요. +로 세 잔을 준비한 뒤 주문을 보내 보세요.','This order is for three cups. Prepare three with +, then send the order.','3杯の注文です。+で3杯用意して注文しましょう。'));};
 const goal=repair?tr(...repair.goal):stage==='serve'?tr('주문서의 잔 수와 목표 금액은 고정이에요. +와 −로 준비한 잔 수를 맞추고 음료를 건네 주세요.','The order count and target total stay fixed. Prepare the requested cups with + and −, then serve.','注文の杯数と目標金額は固定です。+と−で杯数をそろえて渡しましょう。'):stage==='prepare'&&state.mission===0?tr('지우예요. 손님 폰에 가게 이름이 잘못 나오고 메뉴가 옆으로 잘려요. 카페가 열기 전에 봐 줄래요?','It’s Jiwoo. Our name is wrong on a customer’s phone, and the menu runs off the edge. Can you take a look before we open?','ジウです。お客さんのスマホで店名が違って、メニューも端で切れています。開店前に見てもらえますか？','我是智友。顾客手机上的店名错了，菜单也超出了屏幕。能在开店前帮我看看吗？'):stage==='prepare'?tr('먼저 카페 파일을 열어요. 준비가 끝나면 실제 코드를 고쳐 손님의 문제를 해결합니다.','Open the café files first. Then repair the source to solve the customer’s problem.','まずカフェのファイルを開き、実際のコードを直してお客さんの問題を解決します。'):tr('내 파일로 나온 화면과 손님의 부탁을 비교하며 확인해요.','Compare the output from your files with the customer request.','自分のファイルの結果とお客さんの依頼を比べて確かめましょう。');
 const networkError=(status:number)=>status===0?tr('카페 서버에 연결할 수 없어요. 서버를 켠 뒤 다시 요청해 주세요.','The cafe server is unreachable. Start it and send the request again.','カフェのサーバーにつながりません。起動してから再送してください。'):status===404?tr('메뉴 주소를 찾지 못했어요. 손님 주소와 저장한 카페 주소를 비교해 주세요.','The menu address was not found. Compare the customer address with your saved cafe address.','メニューのアドレスが見つかりません。お客さんと保存したカフェのアドレスを比べてください。'):tr('요청을 처리하지 못했어요. 현재 서버 설정과 검사 결과를 확인해 주세요.','The request could not be processed. Check the current server settings and test results.','リクエストを処理できませんでした。現在のサーバー設定と検査結果を確認してください。')+' ('+status+')';
 return <article className="cafe-coach" data-testid="cafe-coach" data-no-translate>
  <header className="coach-heading"><div><small>{tr('모노 카페','MONO CAFE','モノカフェ')} · {state.mission+1}/3</small><h1 ref={heading} tabIndex={-1}>{title}</h1></div><button className="coach-code-link" onClick={()=>props.onOpen('editor')}><Code2 size={15}/>{tr('전체 코드 보기','View full code','コード全体を見る')}</button></header>
  <p className="coach-goal" data-testid="coach-goal">{goal}</p>
  {state.mission===0&&<ul className="coach-client-brief" data-testid="client-brief" aria-label={tr('지우의 요청','Jiwoo’s request','ジウの依頼','智友的委托')}>
   <li data-done={facts.sign}><span>{facts.sign?'✓':'○'}</span>{tr('가게 이름 표시','Show the shop name','店名を表示','显示店名')}</li>
   <li data-done={facts.size}><span>{facts.size?'✓':'○'}</span>{tr('휴대폰에서 메뉴 3개 보기','Fit three drinks on a phone','スマホにメニューを3つ表示','手机上能看到三款饮品')}</li>
  </ul>}
  <div className="coach-layout">{firstBrief&&!manualSetup?<section className="coach-play">
   <div className="coach-character"><CharacterPortrait name="지우"/><p>{tr('손님이 방금 보내 준 사진이에요. 이걸 보고 우리 가게인 줄 몰랐대요.','A customer just sent me this. They couldn’t tell it was our cafe.','お客さんからこの画面が届きました。うちの店だと分からなかったそうです。','顾客刚发来这张图，说看不出这是我们店。')}</p></div>
   <div className="coach-phone"><iframe className="coach-saved-preview" data-testid="customer-before-screen" title={tr('수정 전 손님 화면','Customer screen before repair','修正前のお客さんの画面','修复前的顾客画面')} sandbox="" srcDoc={previewDocument(starterFiles(lang),lang)}/></div>
  </section>:stage==='prepare'?<section className="coach-play coach-shell" data-testid="coach-terminal" aria-label={tr('내 PC 터미널','Your PC terminal','自分のPCのターミナル')}><header><TerminalSquare size={16}/><strong>{tr('내 PC 터미널','YOUR PC TERMINAL','自分のPCのターミナル')}</strong><span>{tr('직접 입력 · Enter로 실행','Type it · Enter to run','自分で入力 · Enterで実行')}</span></header>{shell}</section>:<section className="coach-play"><div className="coach-character"><CharacterPortrait name={state.mission===0?'지우':'민서'}/><p>{state.mission===0?(facts.sign&&facts.size?tr('간판과 화면 너비가 부탁과 맞아요. 현재 화면을 확인하고 지우에게 전달해 주세요.','The sign and width match the request. Check the current screen and send it to Jiwoo.','看板と画面幅は依頼どおりです。現在の画面を確かめてジウに届けましょう。'):tr('가게 이름은 모노 카페예요. 손님 휴대폰에서도 세 메뉴를 다 볼 수 있게 직접 고쳐 주세요.','The shop name is Mono Cafe. Repair the screen so all three drinks fit on a customer phone.','店名はモノカフェです。お客さんのスマホで3つのメニューが見えるよう、自分で直してください。')):state.mission===1?(facts.rule?tr('계산은 이제 맞아요. 손님의 주문과 파일 검사로 확인하고 지우에게 전달해 주세요.','The calculation is correct now. Verify it with customer orders and file checks, then send it to Jiwoo.','計算はもう合っています。お客さんの注文とファイル検査で確かめ、ジウに届けましょう。'):tr('세 잔 주문이에요. 한 잔 4,500원이라 정상 합계는 13,500원인데 계산대는 다르게 보여요.','Three cups at 4,500 each should cost 13,500. Your checkout shows something else.','3杯の注文です。1杯4,500なので正しい合計は13,500。でもレジの表示が違います。')):facts.route&&facts.keep?tr('주소와 주문 보관 설정이 맞아요. 실제 메뉴와 주문 요청으로 확인한 뒤 전달해 주세요.','The address and order storage settings match. Verify the menu and order requests, then deliver.','アドレスと注文保存設定は合っています。実際のメニューと注文で確かめて提出しましょう。'):tr('메뉴가 손님에게 가고, 주문은 카페에 남아야 해요. 길과 주문함을 하나씩 고쳐 봐요.','The menu needs to reach the customer, and orders need to stay at the cafe. Fix one at a time.','メニューはお客さんへ、注文はお店へ。道と注文箱を1つずつ直しましょう。')}</p></div>
   {state.mission===0?<div className="coach-phone"><span>{livePhone?tr('초안 미리보기','Draft preview','下書きプレビュー','草稿预览'):'9:41 · MONO'}</span><iframe className="coach-saved-preview" data-testid="coach-saved-preview" data-draft={livePhone} title={livePhone?tr('휴대폰 초안','Phone draft','スマホの下書き','手机草稿'):tr('저장한 카페 휴대폰 화면','Saved café phone preview','保存したカフェのスマホ画面')} sandbox="" srcDoc={previewDocument(phoneFiles,lang)}/></div>:state.mission===1?<div className="coach-receipt"><Coffee size={30}/><small>{tr('카페 계산대','CAFE CHECKOUT','カフェのレジ')}</small><h2>{stage==='serve'&&customer?tr(`손님 ${state.gameplay.servedCustomers+1}: ${customer.quantity}잔 부탁해요.`,`Customer ${state.gameplay.servedCustomers+1}: ${customer.quantity} cups, please.`,`お客さん${state.gameplay.servedCustomers+1}：${customer.quantity}杯ください。`,`顾客${state.gameplay.servedCustomers+1}：请给我${customer.quantity}杯。`):tr('커피 세 잔 주세요.','Three coffees, please.','コーヒーを3杯ください。')}</h2><p>{receipt.price.toLocaleString()} × {receipt.prepared}</p><span data-testid="coach-order-target">{tr('주문서 목표 금액','Order target total','注文の目標金額')}: {receipt.total.toLocaleString()}</span><strong data-testid="coach-total">{total===null?'—':total.toLocaleString()}</strong><span>{tr('현재 파일로 계산한 합계','Total calculated by your current file','現在のファイルで計算した合計')}</span>{(stage==='serve'||stage==='inspect')&&<div className="coach-counter"><button aria-label={tr('한 잔 빼기','Remove one cup','1杯減らす')} onClick={()=>setQuantity(q=>Math.max(0,q-1))}><Minus/></button><b>{quantity}</b><button aria-label={tr('한 잔 더하기','Add one cup','1杯増やす')} data-testid="coach-add-cup" onClick={()=>setQuantity(q=>Math.min(9,q+1))}><Plus/></button></div>}</div>:<div className="coach-route"><div><span>{tr('손님 휴대폰','CUSTOMER PHONE','お客さんのスマホ')}</span><code>/api/menu</code>{menuResponse.length>0&&<ul className="coach-returned-menu" data-testid="coach-returned-menu">{menuResponse.map((item,i)=><li key={i}><strong>{t(item.name)}</strong><span>{item.price.toLocaleString()}</span></li>)}</ul>}</div><ArrowRight className={facts.route?'connected':''}/><div><span>{tr('카페 메뉴판','CAFE MENU','カフェのメニュー')}</span><code data-testid="coach-address">{backend.route}</code></div><section className={'coach-order-box '+(backend.save?'on':'')}><strong>{tr('카페 주문함','Cafe order box','カフェの注文箱')} · {backend.save?'ON':'OFF'}</strong>{state.orders.length?state.orders.map(o=><p key={o.id}>#{o.id} · {tr('커피','Coffee','コーヒー')} × {o.quantity}</p>):<p>{tr('아직 주문서가 없어요.','No order slips yet.','注文票はまだありません。')}</p>}</section></div>}
   <small className="coach-live-note">{livePhone
    ?tr('내 초안이에요. 손님에게 보여 주려면 저장하고 검사하세요.','Only you can see this draft. Save it, then check the result.','自分だけに見える下書きです。保存してから結果を確認しましょう。','草稿仅自己可见。请保存后检查结果。')
    :tr('저장한 파일의 결과예요.','This is the result of your saved code.','保存済みのコードの結果です。','这是已保存代码的运行结果。')}</small>
  </section>}<section className="coach-action" aria-label={tr('지금 해 볼 일','Try this now','今やってみること')}>
   {currentReview&&<aside className="coach-discovery" role="status"><Check size={20}/><strong>{tr('내가 저장한 변경','Your saved change','保存した変更')}</strong><pre>{currentReview.code}</pre><p>{currentReview.why}</p></aside>}
   <small>{tr('직접 고치고 손님처럼 확인해요','REPAIR IT, THEN TRY IT AS A CUSTOMER','自分で直し、お客さんとして確かめよう')}</small><h2>{title}</h2>
   {firstBrief&&!manualSetup&&<>
    <button className="primary-button" data-testid="coach-prepare" onClick={()=>onAssist?.('prepare')}>{tr('민서와 카페 파일 열기','Open the cafe files with Minseo','ミンソとカフェのファイルを開く','和敏序一起打开咖啡店文件')}</button>
    <button className="coach-text-button" data-testid="coach-manual-setup" onClick={()=>setManualSetup(true)}>{tr('터미널로 직접 준비하기','Set up in the terminal myself','ターミナルで自分で準備する','自己在终端中准备')}</button>
   </>}
   {stage==='prepare'&&(!firstBrief||manualSetup)&&<><p>{tr('지우의 카페 파일을 내 PC로 가져와 켜 볼 차례예요. 왼쪽 터미널에 명령을 직접 입력하고 Enter를 누르세요. 앞 글자만 치고 Tab을 누르면 자동완성돼요.','Time to bring Jiwoo’s cafe files to your PC and switch them on. Type each command in the terminal on the left and press Enter. Type the first letters and press Tab to autocomplete.','ジウのカフェのファイルを自分のPCに持ってきて動かしましょう。左のターミナルにコマンドを入力してEnter。最初の数文字でTabを押すと補完されます。')}</p><ol className="coach-milestones" data-testid="coach-milestones">{milestones.map(m=><li key={m.id} data-done={m.done}>{m.done?<Check size={13}/>:<span/>}{m.label[lang]}</li>)}</ol>{next&&<div className="coach-next-command" data-testid="coach-next-command"><p>{SETUP_GOALS[next.concept][lang]} {next.concept==='cd'&&<strong>{next.command.slice(3)}</strong>}</p><button type="button" className="coach-text-button" data-testid="coach-command-help" aria-expanded={showCommand} onClick={()=>setCommandHelp(showCommand?null:next.command)}>{tr('명령 예시와 설명','Command example and explanation','コマンド例と説明','命令示例和说明')}</button>{showCommand&&<><code data-no-translate>$ {next.command}</code><p>{next.lesson[lang]}</p></>}</div>}<button className="coach-text-button coach-delegate" data-testid="coach-prepare" onClick={()=>onAssist?.('prepare')}>{tr('명령이 낯설면 민서에게 한 번에 맡기기','New to commands? Let Minseo run them all','コマンドが不安ならミンソにまとめて任せる')}</button></>}
   {stage==='inspect'&&state.mission===0&&<>
    <p>{tr('손님 화면에서 먼저 조사할 문제를 골라요. 두 가지 모두 고치면 지우에게 보낼 수 있어요.','Which problem will you investigate first? Fix both before sending the menu to Jiwoo.','お客さんの画面で先に調べる問題を選ぼう。両方直したらジウに送れます。','先调查顾客手机上的哪个问题？两处都修好后就可以交给智友。')}</p>
    <button className="primary-button" data-testid="coach-inspect" onClick={()=>{setFirstRepair('sign');inspect();}}>{tr('가게 이름 조사하기','Investigate the shop name','店名を調べる','检查店名')}</button>
    <button className="outline-button" data-testid="coach-inspect-menu" onClick={()=>{setFirstRepair('size');inspect();}}>{tr('잘린 메뉴 조사하기','Investigate the clipped menu','見切れたメニューを調べる','检查被截断的菜单')}</button>
   </>}
   {stage==='inspect'&&state.mission!==0&&<><p>{tr('계산대의 +로 세 잔을 준비한 뒤 주문을 보내 보세요. 정상 13,500원과 현재 합계를 비교해요.','Prepare three cups with + on the checkout, then send the order. Compare the correct 13,500 with the current total.','レジの+で3杯用意して注文しましょう。正しい13,500と今の合計を比べます。')}</p><button className="primary-button" data-testid="coach-inspect" onClick={inspect}>{tr('계산대에 주문 보내기','Send order to checkout','レジに注文を送る')}</button></>}

   {repair&&<><CafeSourceEditor html={fs['index.html']} key={stage} stage={stage} file={repair.file} source={fs[repair.file]??''} hints={repair.hints} onPreview={draft=>setEdit({stage,source:fs[repair.file],draft})} onSave={saveRepair} onTest={onTest} testing={testing}/>{state.tests?.mission===state.mission&&<ul className="coach-check-feedback" data-testid="coach-check-feedback">{state.tests.checks.map(c=><li key={c.name}>{c.passed&&facts.fresh?'✓':'·'} {t(c.name)}{c.detail&&<small>{facts.fresh?t(c.detail):tr('수정 전 검사예요. 다시 검사해 보세요.','These checks precede your change. Run them again.','変更前の検査です。再検査してください。')}</small>}</li>)}</ul>}</>}
   {stage==='serve'&&customer&&<><p>{tr('주문서의 잔 수만큼 +를 누르고 건네 보세요. 고친 규칙이 다른 주문에도 맞을까요?','Use + to prepare the requested cups, then serve. Does your rule work for a different order?','注文の杯数だけ+を押して渡しましょう。別の注文でもルールは使えるかな？')}</p><button className="primary-button" data-testid="coach-serve" onClick={()=>{if(quantity!==customer.quantity){setError(tr('주문서의 잔 수와 준비한 잔 수를 비교해 봐요.','Compare the requested cups with the cups you prepared.','注文の杯数と用意した杯数を比べましょう。'));return;}onAction({type:'serve-customer',customer:state.gameplay.servedCustomers,quantity});setQuantity(0);setError('');}}>{tr('음료 건네기','Serve the drinks','飲み物を渡す')}</button><p>{state.gameplay.servedCustomers}/3 {tr('손님 응대','customers served','接客済み')}</p></>}
   {stage==='connect'&&<><p>{tr('내 PC를 꺼도 주문을 받을 컴퓨터가 필요해요. 민서와 카페 서버를 켜 볼까요?','The cafe needs a computer that takes orders even when yours is off. Start it with Minseo.','自分のPCを消しても注文を受けるコンピューターが必要です。ミンソと起動しましょう。')}</p><button className="primary-button" data-testid="coach-connect" onClick={()=>onAssist?.('trial')}>{tr('카페 서버 켜기','Start the cafe server','カフェのサーバーを起動')}</button></>}
   {stage==='menu'&&<><p>{tr('손님이 메뉴를 찾습니다. 실제 응답이 오는지 눌러 보세요.','The customer asks for the menu. Send the request and check the response.','お客さんがメニューを探しています。送って応答を確かめましょう。')}</p><button className="primary-button" data-testid="coach-menu" onClick={()=>{const r=props.onRequest('GET','http://mono-server:8000/api/menu','');if(r.status===200){setMenuResponse(menuFromResponse(r.data));setReview({file:'server.py',content:serverSource,code:'GET /api/menu → 200 OK',why:tr('손님이 부탁하고 카페가 메뉴를 돌려줬어요. 이 주고받기를 요청과 응답이라고 해요.','The customer asked; the cafe returned a menu. This exchange is a request and response.','お客さんが頼み、お店がメニューを返しました。これがリクエストとレスポンスです。')});}else {setMenuResponse([]);setError(networkError(r.status));}}}>{tr('손님에게 메뉴 보내기','Send the menu','メニューを届ける')}</button></>}
   {stage==='order'&&<><p>{tr('커피 두 잔 주문을 보내고, 왼쪽 주문함에 남는지 확인해 보세요.','Send an order for two coffees. Look for its slip in the order box.','コーヒー2杯を注文し、左の注文箱に残るか確かめましょう。')}</p><button className="primary-button" data-testid="coach-order" onClick={()=>{const r=props.onRequest('POST','http://mono-server:8000/api/orders',JSON.stringify({item:'아메리카노',quantity:2}));if(r.status===201)setReview({file:'server.py',content:serverSource,code:'POST /api/orders → 201 Created',why:tr('보낸 주문이 카페에 남았어요. 화면, 연결, 저장이 함께 작동한 거예요.','Your order stayed at the cafe. The screen, connection and storage worked together.','送った注文がお店に残りました。画面・接続・保存が一緒に動きました。')});else setError(networkError(r.status));}}>{tr('커피 두 잔 주문하기','Order two coffees','コーヒーを2杯注文')}</button></>}
   {stage==='trial'&&<><p>{tr('다른 화면 크기와 주문에서도 잘 될까요? 손님 테스트로 확인해 봐요.','Will it work for other sizes and orders? Try the customer checks.','別の画面サイズや注文でも動くかな？お客さんテストで確かめましょう。')}</p><button className="primary-button" data-testid="coach-test" disabled={testing} onClick={onTest}>{testing?tr('확인 중…','Checking…','確認中…'):tr('손님 불러 보기','Invite test customers','お客さんを呼んでみる')}</button>{!facts.trial&&failedMissionChecks(state).length>0&&<section className="coach-check-feedback" data-testid="coach-check-feedback" role="alert"><h3>{tr('의뢰 검사 결과','Job test results','依頼の検査結果')}</h3><ul>{failedMissionChecks(state).map(c=><li key={c.index}><strong>{t(c.name)}</strong>{c.detail&&<p>{t(c.detail)}</p>}<button type="button" className="outline-button small" data-testid={'coach-repair-check-'+c.index} onClick={()=>props.openFile(c.file)}><Code2 size={14}/>{c.file} · {tr('고칠 파일 열기','Open file to repair','修正するファイルを開く')}</button></li>)}</ul></section>}</>}
   {stage==='deliver'&&<><div className="coach-discovery"><Check/><p>{tr('손님 테스트 통과! 지금 파일을 한 버전으로 남기고 지우에게 전달해요.','Customer checks passed! Record these files as a version and send them to Jiwoo.','お客さんテスト合格！このファイルを1つの版として残し、ジウに届けましょう。')}</p></div>{state.mission===0&&<div className="coach-ship-summary" data-testid="coach-ship-summary"><p>{tr('버튼 하나로 세 단계가 차례로 일어나요: 기록 → 보내기 → 공개','One button runs three steps in order: Record → Send → Release','ボタン1つで3つの段階が順に進みます：記録 → 送る → 公開')}</p><ol><li><b>{tr('기록','Record','記録')}</b>{' '}{tr('손님 테스트를 통과한 지금 파일을 한 버전으로 남겨요.','Saves the files that passed customer checks as one version.','お客さんテストに合格した今のファイルを1つの版として残します。')}</li><li><b>{tr('보내기','Send','送る')}</b>{' '}{tr('그 버전을 지우의 프로젝트로 보내 합쳐요.','Sends that version to Jiwoo’s project and merges it.','その版をジウのプロジェクトへ送って合わせます。')}</li><li><b>{tr('공개','Release','公開')}</b>{' '}{tr('손님이 실제로 볼 수 있게 화면을 열어요.','Opens the page so customers can really see it.','お客さんが実際に見られるよう画面を開きます。')}</li></ol></div>}<button className="primary-button" data-testid="coach-deliver" onClick={()=>onAssist?.('publish')}>{tr('지우에게 보내기','Send to Jiwoo','ジウに届ける')}</button></>}
   {stage==='complete'&&<button className="primary-button" onClick={props.onFollow}>{tr('다음 이야기로','Next chapter','次のお話へ')}</button>}
   {error&&<p className="coach-retry" role="status">{error}</p>}
  </section></div>
  {stage!=='prepare'&&<section className="coach-terminal" data-testid="coach-terminal" aria-label={tr('터미널','Terminal','ターミナル')}><header><TerminalSquare size={16}/><strong>{tr('터미널에서 직접 확인하기','Check it yourself in the terminal','ターミナルで確かめる')}</strong><button type="button" aria-expanded={shellOpen} onClick={()=>setShellOpen(x=>!x)}>{shellOpen?<ChevronUp size={15}/>:<ChevronDown size={15}/>}{shellOpen?tr('접기','Hide','閉じる'):tr('펼치기','Show','開く')}</button></header>{shellOpen&&<>{explore.length>0&&<div className="coach-explore"><span>{tr('눌러서 입력창에 채우기','Click to fill the prompt','クリックで入力欄へ')}</span>{explore.map(c=><button type="button" key={c} onClick={()=>setQueued(c)}><code data-no-translate>{c}</code></button>)}</div>}<p className="coach-terminal-note">{tr('code 파일명으로 에디터를 열고 저장하면 위 화면이 바로 바뀌어요. 작업 표시줄의 나란히 정렬 버튼으로 터미널 창을 옆에 둘 수도 있어요.','Open a file with code <file>; saving it updates the screen above right away. The taskbar tile button puts a full terminal beside this window.','code ファイル名でエディターを開き、保存すると上の画面がすぐ変わります。タスクバーの並べるボタンでターミナルを横に置けます。')}</p>{shell}</>}</section>}
 </article>;
}

function CafeSourceEditor({html,stage,file,source,hints,onPreview,onSave,onTest,testing}:{html:string;stage:CoachStage;file:string;source:string;hints:[[string,string,string],[string,string,string]];onPreview:(draft:string)=>void;onSave:(source:string)=>void;onTest:()=>void;testing:boolean}){
 const lang=useLanguage(),tr=(ko:string,en:string,ja:string,zh?:string)=>localizedCopy(ko,en,ja,zh)[lang];
 const [draft,setDraft]=useState(source),[hintLevel,setHintLevel]=useState(0),[draftBase,setDraftBase]=useState(source);
 const smart=useRef<SmartCodeHandle>(null),lines=useRef<HTMLDivElement>(null);
 const dirty=draft!==source,externalChange=source!==draftBase&&draft!==source,selection=coachRepairSelection(stage,draft);
 const starter=starterFiles(lang)[file];
 const line=selection?draft.slice(0,selection[0]).split('\n').length:null;
 // eslint-disable-next-line react-hooks/set-state-in-effect -- Accept a saved or externally changed source only when no local draft would be lost.
 useEffect(()=>{if(draft===draftBase||draft===source){setDraft(source);setDraftBase(source);}},[source,draft,draftBase]);
 return <section className="coach-source-editor" data-testid="coach-source-editor" aria-label={tr('직접 고치는 코드','Source to repair','自分で直すコード')}>
  <header><Code2 size={16}/><strong>{file}</strong><span>{dirty?tr('저장 전 변경','Unsaved changes','未保存の変更'):tr('저장한 파일','Saved file','保存したファイル','已保存的文件')}</span></header>
  <p>{stage==='sign'||stage==='size'?tr('아래 코드에서 고칠 부분을 찾아 직접 입력해요. 위치 찾기는 글자를 선택해 줍니다.','Locate the faulty part below and type your change. Locate selects the existing text.','下のコードで直す部分を探して入力します。場所を探すと今の文字が選ばれます。'):tr('현재 코드와 손님이 원하는 결과를 비교해 보세요. 단서가 필요하면 도움말을 열 수 있어요.','Compare this source with the customer’s expected result. Open a hint if you need a clue.','今のコードとお客さんが望む結果を比べましょう。手掛かりが必要ならヒントを開けます。')}</p>
  <div className="coach-source-tools"><button className="coach-text-button" data-testid="coach-locate" disabled={!selection} onClick={()=>{if(selection)smart.current?.select(...selection);}}>{tr('고칠 부분 찾기','Locate the faulty part','直す場所を探す')}{line!==null?' · '+tr(`줄 ${line}`,`line ${line}`,`${line}行`,`第${line}行`):''}</button><button className="coach-text-button" onClick={()=>smart.current?.undo()}>{tr('실행 취소','Undo','元に戻す')}</button><button className="coach-text-button" onClick={()=>smart.current?.redo()}>{tr('다시 실행','Redo','やり直す')}</button>
   {starter!==undefined&&<button type="button" className="coach-text-button" data-testid="restore-starter" disabled={draft===starter} onClick={()=>smart.current?.replace(starter)}>{tr('원본을 초안에 불러오기','Load original into draft','下書きを元の内容に戻す','将原始内容载入草稿')}</button>}
  </div>
  {stage==='size'&&<MenuFit html={html} css={draft}/>}
  <div className="coach-code-surface" data-testid="coach-source-input"><div ref={lines} className="coach-code-lines" aria-hidden="true">{draft.split('\n').map((_,i)=><div key={i}>{i+1}</div>)}</div><div className="coach-code-field"><SmartCodeInput ref={smart} file={file} value={draft} onChange={value=>{setDraft(value);if(stage==='sign'||stage==='size')onPreview(value);}} onTest={()=>{if(!dirty)onTest();}} onScroll={e=>{if(lines.current)lines.current.scrollTop=e.currentTarget.scrollTop;}}/></div></div>
  {externalChange&&<p role="status">{tr('다른 에디터에서 파일이 바뀌었어요. 내 초안을 저장하면 그 파일을 덮어씁니다.','Another editor changed this file. Saving your draft will replace that file.','別のエディターでファイルが変わりました。下書きを保存すると上書きします。')}</p>}
  <div className="coach-source-actions"><button className="primary-button" data-testid="coach-apply" disabled={!dirty} onClick={()=>onSave(draft)}>{tr('내 코드를 파일에 저장','Save my code to the file','自分のコードを保存')}</button><button className="outline-button" data-testid="coach-source-test" disabled={dirty||testing} onClick={onTest}>{testing?tr('확인 중…','Checking…','確認中…'):tr('결과 검사','Check the result','結果を検査','检查结果')}</button></div>
  <small>{dirty?tr('저장한 다음 검사해요. 초안은 아직 손님에게 반영되지 않아요.','Save before checking. Customers still see the saved source.','保存してから検査します。下書きはまだお客さんに反映されません。'):tr('Tab 들여쓰기 · Ctrl+Z 취소 · Ctrl+Enter 검사','Tab indent · Ctrl+Z undo · Ctrl+Enter check','Tabで字下げ · Ctrl+Zで戻す · Ctrl+Enterで検査')}</small>
  <button className="coach-text-button" data-testid="coach-hint-toggle" aria-expanded={hintLevel>0} onClick={()=>setHintLevel(hintLevel?0:1)}>{hintLevel?tr('도움말 닫기','Hide the hint','ヒントを閉じる'):tr('도움말 보기','Show a hint','ヒントを見る')}</button>
  {hintLevel>0&&<div className="coach-hint" data-testid="coach-hint"><p>{tr(...hints[0])}</p>{hintLevel===1?<button className="coach-text-button" data-testid="coach-hint-code" onClick={()=>setHintLevel(2)}>{tr('코드 단서도 보기','Show a code clue too','コードの手掛かりも見る')}</button>:<p>{tr(...hints[1])}</p>}</div>}
 </section>;
}
