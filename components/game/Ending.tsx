'use client';
import {localizedCopy} from '@/lib/game/zh';
import {localizeUI,useLanguage} from '@/lib/game/i18n';
import {useEffect,useMemo,useRef,useState} from 'react';
import {Check,Coffee,Trophy,Download} from 'lucide-react';
import {CampaignGoal} from './CampaignGoal';
import {DemoGoal} from './DemoBoundary';
import {openingReceipt} from '@/lib/game/opening-receipt';
import styles from './OpeningEnding.module.css';
import {CafeScene} from './CafeScene';
import {CHAPTERS} from '@/lib/game/story';
import {cafeExportFiles,buildCafeExport} from '@/lib/game/cafe-export';
import {desktopBridge} from '@/lib/game/platform';
import type {GameProps} from './types';

export function OpeningEnding({state,onAction,onOpen,onNavigate,onFollow,edition}:GameProps){
 const lang=useLanguage(),tr=(ko:string,en:string,ja:string,zh?:string)=>localizedCopy(ko,en,ja,zh)[lang];
 const opened=state.gameplay.openingCelebrated;
 const returning=state.gameplay.career.accepted.length>0;
 const [burst,setBurst]=useState(false),[exported,setExported]=useState('');
 const root=useRef<HTMLDivElement>(null);
 const title=useRef<HTMLHeadingElement>(null);
 const deployed=opened?cafeExportFiles(state):null;
 const sale=useMemo(()=>openingReceipt(deployed),[deployed]);
 useEffect(()=>{
  root.current?.closest('.app-surface')?.scrollTo(0,0);
  if(opened&&root.current?.closest('.pc-window[data-active="true"]:not([hidden])'))title.current?.focus({preventScroll:true});
 },[opened]);
 useEffect(()=>{if(!burst)return;const timer=setTimeout(()=>setBurst(false),2800);return()=>clearTimeout(timer);},[burst]);
 const exportSite=async()=>{
  const files=cafeExportFiles(state);
  if(!files)return;
  try{
   const html=buildCafeExport(files,lang),bridge=desktopBridge();
   if(bridge){
    const res=await bridge.exportApp(html,'my-mono-cafe.html');
    if(res.ok)setExported(tr('HTML 파일을 저장했습니다! 브라우저에서 열어보세요.','Saved HTML file! Open it in your browser.','HTMLファイルを保存しました！ブラウザで開けます。'));
   }else{
    const blob=new Blob([html],{type:'text/html;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download='my-mono-cafe.html';document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),10000);
    setExported(tr('HTML 다운로드를 시작했습니다!','HTML download started!','HTMLのダウンロードを開始しました！'));
   }
  }catch{setExported(tr('파일 내보내기에 실패했습니다.','Export failed.','ファイルの書き出しに失敗しました。'));}
 };
 return localizeUI(<div ref={root} className={'opening-ending '+styles.intro+' '+(opened?'celebrated':'')}>
  {burst&&<div className="opening-confetti" aria-hidden="true">{Array.from({length:22},(_,i)=><i key={i} style={{left:(i*47%100)+'%',animationDelay:(i%5)*.09+'s',background:['#f4bf78','#72e4bf','#d0b0ef'][i%3]}}/>)}</div>}
  <header className={styles.heading}>
   <div>
    <span className="eyebrow-text">{opened?tr('첫 이야기 완료 · 동네 해결사','Introduction complete · Neighborhood helper','最初の物語完了 · 街の助っ人'):tr('카페 이야기 · 오픈 초대장','Cafe story · Opening invitation','カフェの物語 · 開店への招待')}</span>
    <h1 ref={title} tabIndex={-1}>{opened?'모노 카페가 문을 열었습니다.':'오픈 준비가 끝났어요.'}</h1>
    {!opened&&<p>{tr('지우가 기다려요. 가게 문에 걸린 간판을 켜 주세요.','Jiwoo is waiting. Switch on the sign on the café door.','ジウが待っています。入口の看板を点けましょう。','智友在等你。点亮店门上的招牌吧。')}</p>}
    {opened&&sale&&<p className={styles.receipt} data-testid="opening-receipt" data-no-translate>
     <span><Check size={15} aria-hidden="true"/>{tr('첫 주문 · 주방 접수','First order · In the kitchen','最初の注文が厨房に到着','首笔订单已送达后厨')}</span>
     <span>{sale.drink} × {sale.quantity}</span><b>₩{sale.total.toLocaleString('en-US')}</b>
    </p>}
   </div>
   {opened&&<button className="primary-button" data-testid="opening-first-client" onClick={onFollow}>{returning?tr('현재 작업으로 돌아가기','Return to your current task','今の作業に戻る','返回当前任务'):edition==='demo'?tr('빵집 의뢰 읽기','Read the bakery request','パン屋の依頼を読む','查看面包店委托'):tr('지도에서 고객 고르기','Choose a client on the map','地図で依頼を選ぶ','在地图上选择委托')} →</button>}
  </header>
  <CafeScene completed={state.completed} opened={opened} onLight={()=>{setBurst(true);onAction({type:'celebrate-opening'});}}/>
  {!opened?<><blockquote>지우: “혼자였다면 시작도 못 했을 거예요.<br/>우리 카페의 첫 오픈, 당신이 해 주실래요?”</blockquote>
   <small>{edition==='demo'?tr('OPEN을 켜면 데모의 첫 새 고객 의뢰가 열려요.','Turn on OPEN to unlock the demo’s first new client case.','OPENを点けるとデモの最初の新しい顧客の依頼が届きます。'):tr('OPEN을 켜면 새로운 고객의 의뢰가 열려요.','Turn on OPEN to unlock jobs from new clients.','OPENを点けると新しい顧客の依頼が届きます。')}</small>
  </>:<>
   <div className="ending-dialogue" aria-live="polite"><p><b>첫 손님</b>“메뉴가 잘 보이네요. 커피 두 잔, 9,000원 맞죠?”</p><p><b>지우</b>“네! 주문도 잘 들어왔어요. 따뜻하게 내려 드릴게요.”</p><p><b>민서</b>“처음엔 몰라도 괜찮았지? 보고, 바꾸고, 다시 해보면 돼.”</p></div>
   <div className="ending-medal"><Trophy size={36}/><div><small>{tr('첫 이야기 배지','Introduction badge','最初の物語のバッジ')}</small><strong>동네 해결사</strong><span>끝까지 함께한 당신에게.</span></div></div>
   <div className="ending-recap">{CHAPTERS.map((c,i)=><div key={c.title}><Check size={17}/><span>{c.unlock}</span><small>{i===0?'화면을 고치다':i===1?'규칙을 만들다':'컴퓨터를 연결하다'}</small></div>)}</div>
   <div className="career-summary"><div><span>해결한 의뢰</span><strong>3<small> / 3</small></strong></div><div><span>누적 경험치</span><strong>{state.xp}<small> XP</small></strong></div><div><span>모은 배지</span><strong>{state.badges.length}<small> 개</small></strong></div></div>
   <div className="earned-badges">{state.badges.map(b=><span key={b}><Trophy size={15}/>{b}</span>)}</div>
   <p className="ending-credit">{tr("내가 바꾼 화면 글자, 계산 규칙, 연결과 보관이 카페를 움직였어요.","Your heading, calculation rule, connection and storage made the cafe work.","自分で変えた見出し・計算ルール・接続・保存でカフェが動きました。")}<br/><span>{returning
    ?tr('이 카페에서 시작한 이야기를 이어 가세요.','Continue the story you started at the café.','カフェから始まった物語の続きを見よう。','继续从咖啡馆开始的故事。')
    :edition==='demo'
    ?tr('다음 손님은 새벽빵집이에요. 빵을 낱개로 살 때와 상자에 담을 때 영수증이 어떻게 달라질까요?','Dawn Bakery is next. How does the receipt change when you buy a full box instead of loose rolls?','次は夜明けベーカリー。パンをばらで買う時と箱で買う時で、レシートはどう変わるかな？','下一站是黎明面包店。单买面包和整盒购买，收据会有什么不同？')
    :tr('골목에서 여섯 곳이 연락해 왔어요. 누구부터 도울까요? 이 중 네 곳을 도우면 다음 구역이 열려요.','Six neighbors have written to you. Who will you help first? Help any four to open the next district.','ご近所の6か所から連絡が来たよ。最初は誰を手伝う？ 好きな4件を終えると次のエリアが開くよ。','街区里有六位邻居发来消息。你想先帮谁？任选四单完成，就能解锁下一区。')}</span></p>
   {edition==='demo'?<DemoGoal state={state}/>:<CampaignGoal state={state}/>}
   <div className="ending-actions">
    <button className="outline-button" data-testid="export-cafe-site" onClick={()=>void exportSite()}><Download size={18}/>{tr("내 카페 사이트 파일로 내보내기 (.html)","Export my cafe site (.html)","カフェのサイトを保存 (.html)")}</button>
    <button className="primary-button" onClick={()=>onOpen('desktop')}><Coffee size={18}/>나의 바탕화면으로</button>
    <button className="outline-button" onClick={()=>onOpen('workbench')}>남은 보너스 즐기기</button>
    <button className="text-button" onClick={()=>onNavigate('https://mono.cafe')}>내가 완성한 카페 보기 →</button>
   </div>
   {exported&&<p className="ending-export-status" role="status" style={{textAlign:'center',color:'#72e4bf',fontSize:13,margin:'8px 0 0'}}>{exported}</p>}
  </>}
 </div>);
}
