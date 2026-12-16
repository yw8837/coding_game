'use client';
import {useMemo,useState} from 'react';
import {useLanguage} from '@/lib/game/i18n';
import {localizedCopy} from '@/lib/game/zh';
import {cafeReturns,runCafeReturn} from '@/lib/game/neighborhood-followthrough';
import type {GameState} from '@/lib/game/engine';
import './neighborhood-followthrough.css';

export function CafeReturn({state,onBack}:{state:GameState;onBack:()=>void}){
 const language=useLanguage(),tr=(ko:string,en:string,ja:string,zh:string)=>localizedCopy(ko,en,ja,zh)[language];
 const works=useMemo(()=>cafeReturns(state),[state]),[selected,setSelected]=useState(works[0]?.job.id??''),[quantity,setQuantity]=useState(6),[seats,setSeats]=useState(1),[attempt,setAttempt]=useState<{source:string;value:number|boolean|null}|null>(null);
 const work=works.find(item=>item.job.id===selected)??works[0],bakery=work?.job.id==='bakery-price';
 const source=useMemo(()=>JSON.stringify(work?.files??{}),[work]);
 const result=attempt?.source===source?attempt.value:null;
 return <section className="cafe-return" data-testid="cafe-return">
  <span className="career-section-label">{tr('선택 방문 · 모노 카페','OPTIONAL VISIT · MONO CAFE','寄り道 · モノカフェ','可选拜访 · 莫诺咖啡馆')}</span>
  <h2>{tr('고친 규칙이 카페까지 왔어요.','Your repair has reached the café.','直したルールがカフェにも届きました。','修好的规则也来到咖啡馆了。')}</h2>
  <p>{tr('지우: “동네에서 네가 고친 도구 이야기를 들었어. 우리 카페에서도 한번 써 볼래?”','Jiwoo: “I heard about your work around town. Want to try your repaired tools here?”','ジウ「まちで直した道具の話を聞いたよ。カフェでも使ってみない？」','智友：“听说了你为街区修好工具的事。要不要在咖啡馆也试试看？”')}</p>
  <div className="cafe-return-choices" role="group" aria-label={tr('카페에서 해 볼 일','Things to try at the café','カフェで試すこと','在咖啡馆体验')}>
   {works.map(({job})=><button key={job.id} type="button" className="outline-button" data-testid={'cafe-return-'+job.id} aria-pressed={work?.job.id===job.id} onClick={()=>{setSelected(job.id);setAttempt(null);}}>{job.id==='bakery-price'?tr('빵 세트 주문','Order a bread set','パンセットを注文','点一份面包套餐'):tr('독서 모임 자리 예약','Book a reading table','読書会の席を予約','预订读书会座位')}</button>)}
  </div>
  {work?<>
   <p className="cafe-return-source">{tr('내가 전달한 파일','My delivered files','自分が提出したファイル','我交付的文件')}: {work.job.client[language]} · {Object.keys(work.files).filter(file=>!file.startsWith('.')).join(', ')}</p>
   <p>{bakery?tr('해나의 상자 가격을 그대로 사용해요. 빵 6개 한 상자는 10,000원, 낱개는 1,800원입니다. 카페의 가상 주문이며 게임 크레딧은 쓰지 않아요.','Use Hana’s repaired box pricing: six rolls cost 10,000, singles cost 1,800. This café order is simulated and uses no game credits.','ハナの直した箱価格です。6個入りは10,000、単品は1,800。カフェの仮想注文で、ゲーム内クレジットは使いません。','试试你为哈娜修好的计价规则。每盒 6 个，售价 10,000 韩元，散装每个 1,800 韩元。模拟下单不会扣除游戏积分。'):tr('준의 “한도와 같아도 허용” 규칙을 3인 독서 테이블에 빌려 왔어요. 이미 2명이 앉아 있고 연체 조건은 0으로 두었어요. 한 명과 두 명을 더할 때를 비교해 보세요.','We borrowed Jun’s inclusive-limit rule for a three-seat reading table. Two people are seated; the overdue input stays at zero. Compare adding one person with adding two.','ジュンの「上限ちょうども可」のルールを3人用読書テーブルに応用。2人が着席済みで、延滞の入力は0です。1人追加と2人追加を比べましょう。','把俊的“等于上限也允许”规则用在三人读书桌上。已有两人就座，逾期输入固定为零。比较再加一人和两人的结果。')}</p>
   <label>{bakery?tr('빵 개수','Number of rolls','パンの個数','面包数量'):tr('추가할 사람 수','People to add','追加する人数','增加人数')}
    <select data-testid="cafe-return-amount" value={bakery?quantity:seats} onChange={event=>{if(bakery)setQuantity(Number(event.target.value));else setSeats(Number(event.target.value));setAttempt(null);}}>
     {(bakery?[1,3,6,8]:[1,2]).map(value=><option key={value} value={value}>{value}</option>)}
    </select>
   </label>
   <button type="button" className="primary-button" data-testid="cafe-return-run" onClick={()=>setAttempt({source,value:runCafeReturn(work,bakery?quantity:seats)})}>{bakery?tr('이 구성으로 주문','Place this order','この内容で注文','按此组合下单'):tr('이 인원으로 예약','Reserve these seats','この人数で予約','按此人数预订')}</button>
   <div className="cafe-return-result" role="status" data-testid="cafe-return-result">{result===null?tr('구성을 골라 실제 결과를 확인하세요.','Choose an option and try the repaired rule.','内容を選んで直したルールを試しましょう。','选择一种组合，试试修好的规则。'):typeof result==='number'?tr(`지우: “${quantity}개 주문 받았어. 합계 ${result.toLocaleString()}원! 해나가 알려 준 상자 가격이 맞네.”`,`Jiwoo: “${quantity} rolls ordered. Total: ${result.toLocaleString()}. Hana’s box pricing works!”`,`ジウ「${quantity}個、注文できたよ。合計${result.toLocaleString()}！ ハナの箱価格どおりだね」`,`智友：“收到 ${quantity} 个面包的订单啦，一共 ${result.toLocaleString()} 韩元！这次算对了，跟哈娜说的盒装价一样。”`):result?tr(`예약 허용 · 2명 + ${seats}명 = ${2+seats}명. 테이블 한도는 3명이에요.`,`Reservation accepted · 2 + ${seats} = ${2+seats} people. This table has three seats.`,`予約可 · 2人 + ${seats}人 = ${2+seats}人。テーブルの上限は3人です。`,`允许预订 · 2 + ${seats} = ${2+seats} 人。桌子上限为三人。`):tr(`예약 거절 · 2명 + ${seats}명 = ${2+seats}명. 테이블 한도는 3명이에요. 인원을 바꿔 비교해 보세요.`,`Reservation declined · 2 + ${seats} = ${2+seats} people. This table has three seats. Change the number and compare.`,`予約不可 · 2人 + ${seats}人 = ${2+seats}人。上限は3人です。人数を変えて比べましょう。`,`拒绝预订 · 2 + ${seats} = ${2+seats} 人。桌子上限为三人。改变人数后比较结果。`)}</div>
  </>:<p className="cafe-return-empty">{tr('먼저 빵집이나 도서관에 수정한 파일을 전달하면 여기서 써 볼 수 있어요.','Deliver a repaired bakery or library job to try it here.','パン屋か図書館に修正したファイルを提出すると試せます。','先向面包店或图书馆交付修好的文件，就能在这里体验。')}</p>}
  <div className="cafe-return-actions"><button type="button" className="outline-button" data-testid="cafe-return-skip" onClick={onBack}>{tr('지도에서 다음 일 직접 고르기 (추천)','Choose my next job on the map (Recommended)','地図で次の仕事を選ぶ（おすすめ）','在地图上自行选择下一份工作（推荐）')}</button></div>
  <small>{tr('이 방문은 선택입니다. 언제든 돌아갈 수 있고 진행 조건이나 보상은 바뀌지 않아요.','This visit is optional. Leave whenever you like; progress and rewards stay the same.','寄り道は任意です。いつでも戻れます。進行条件や報酬は変わりません。','拜访是可选的，随时可以返回，不改变进度条件或奖励。')}</small>
 </section>;
}
