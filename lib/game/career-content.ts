import {localizedCopy} from './zh.ts';
/** Authored local cases. All money, people and records below belong to the simulation. */
export type Localized = {ko:string;en:string;ja:string;zh:string};
export type CareerChoice = {id:string;label:Localized;reply:Localized;style:'care'|'craft'};
export type CareerJob = {id:string;act:1|2|3;client:Localized;title:Localized;request:Localized;brief:Localized;programBrief:Localized;files:Record<string,string>;fileDescriptions:Record<string,Localized>;hints:Localized[];solutionNote:Localized;credits:number;xp:number;kind:string;choices:CareerChoice[]};
export const L=(ko:string,en:string,ja:string,zh?:string):Localized=>localizedCopy(ko,en,ja,zh);
function job(id:string,act:1|2|3,client:Localized,title:Localized,brief:Localized,files:Record<string,string>,fileDescriptions:Record<string,Localized>,notes:[Localized,Localized,Localized],kind:string):CareerJob {
 const sourceRule=SOURCE_RULES[id];
 // Keep the customer's request independent of the chosen implementation.
 const request=brief;
 const programBrief=L(
  request.ko+' 원본은 그대로 두고 solution.js의 solve 함수를 고쳐 주세요.',
  request.en+' Keep the original data and fix solve in solution.js.',
  request.ja+' 元のデータは残し、solution.js の solve 関数を直してください。',
  request.zh+' 请保留原始数据，修改 solution.js 中的 solve 函数。'
 );
 if(sourceRule){
  brief=L(brief.ko+' '+sourceRule.copy.ko,brief.en+' '+sourceRule.copy.en,brief.ja+' '+sourceRule.copy.ja,brief.zh+' '+sourceRule.copy.zh);
  const original=fileDescriptions[sourceRule.file];
  fileDescriptions={...fileDescriptions,[sourceRule.file]:L(original.ko+' '+sourceRule.copy.ko,original.en+' '+sourceRule.copy.en,original.ja+' '+sourceRule.copy.ja,original.zh+' '+sourceRule.copy.zh)};
 }
 return {id,act,client,title,request,brief,programBrief,files,fileDescriptions,hints:notes.slice(0,2),solutionNote:notes[2],kind,credits:({1:200,2:350,3:550})[act],xp:({1:80,2:130,3:200})[act],choices:DIALOGUE[id]};
}
const SOURCE_RULES:Record<string,{file:string;copy:Localized}>={
 'florist-stock':{file:'inventory.csv',copy:L('꽃 3종의 이름과 총 재고는 유지하고 reserved 열만 고쳐 주세요.','Keep the three flower names and stock totals; edit only reserved.','3種の花名と総在庫を残し、reserved列だけを直してください。')},
 'contacts-clean':{file:'contacts.csv',copy:L('원본 4행의 이름·이메일·공백은 유지하고 clean.json만 고쳐 주세요.','Keep the four source names, emails and spaces; edit clean.json.','元の4行の名前・メール・空白は残し、clean.jsonを直してください。')},
 'market-filter':{file:'products.csv',copy:L('품절·오래된 상품도 원본 5행에서 지우지 말고 filter.json으로 제외하세요.','Keep all five source rows, including sold-out/expired items; exclude them with filter.json.','売り切れ・期限切れも元の5行から消さず、filter.jsonで除外します。')},
 'school-sort':{file:'scores.csv',copy:L('원본 3명의 이름과 점수는 유지하고 sort.json으로 순서를 고치세요.','Keep the three original names and scores; fix ordering in sort.json.','元の3人の名前と点数は残し、sort.jsonで並び順を直します。')},
 'bookstore-invoice':{file:'items.csv',copy:L('원본 3상품의 수량·단가는 유지하고 invoice.json을 고쳐 주세요.','Keep the three original item quantities/prices; edit invoice.json.','元の3商品の数量・単価は残し、invoice.jsonを直してください。')},
 'transit-logs':{file:'service.log',copy:L('원본 로그 6줄을 모두 유지하고 report.json으로 골라 주세요.','Keep all six original log lines; select entries through report.json.','元ログ6行をすべて残し、report.jsonで選んでください。')},
 'archive-backup':{file:'copies.csv',copy:L('사본 4개의 이름·나이·크기는 유지하고 retention.json만 고쳐 주세요.','Keep the four copy names, ages and sizes; edit retention.json.','4つのコピーの名前・日数・サイズは残し、retention.jsonを直してください。')},
 'festival-report':{file:'sales.csv',copy:L('원본 결제 기록 5행의 값은 유지하고 summary.json으로 집계하세요.','Keep all values in the five payment records; aggregate with summary.json.','元の支払記録5行の値は残し、summary.jsonで集計します。')},
};
function dialogue(careLabel:Localized,careReply:Localized,craftLabel:Localized,craftReply:Localized):CareerChoice[]{return [{id:'care',style:'care',label:careLabel,reply:careReply},{id:'craft',style:'craft',label:craftLabel,reply:craftReply}];}
const DIALOGUE:Record<string,CareerChoice[]>={
 'bakery-price':dialogue(
  L('상자 가격이 맞아서 여섯 개를 고르는 손님도 안심할 수 있어요.','Customers choosing six can now trust the box price.','6個を選ぶお客さんも箱の価格を安心して見られます。'),
  L('아침에 상자를 다시 계산하느라 줄이 길어졌는데, 이제 바로 건넬 수 있겠어요.','Recalculating boxes slowed the morning queue. Now I can hand them straight over.','朝は箱を計算し直して列が延びました。もうすぐ渡せます。'),
  L('0개, 한 상자, 남는 빵까지 같은 계산기로 확인했어요.','I checked zero rolls, one box and leftover singles with the same calculator.','0個、1箱、余る単品を同じ計算機で確認しました。'),
  L('8개가 13,600원으로 나와요. 상자에 두 개를 더해도 맞네요.','Eight shows 13,600. Adding two singles to a box works too.','8個が13,600です。箱に単品を2個足しても合っています。')),
 'library-loans':dialogue(
  L('세 번째 책을 빌릴 자리를 돌려드렸어요.','There is room for that third book again.','3冊目を借りる枠が戻りました。'),
  L('아이가 골라 둔 마지막 책도 빌려 갔어요. 이제 세 권을 같이 읽겠네요.','The reader took the last book they had chosen. All three can go home together.','子どもが選んだ最後の本も借りていきました。3冊一緒に読めますね。'),
  L('3권은 허용하고 4권과 연체 중 대출은 거절하는지 확인했어요.','I checked that three books pass while four and overdue loans are blocked.','3冊は可、4冊と延滞中は不可と確認しました。'),
  L('한도와 연체가 따로 적용되네요. 창구에서 예외를 고칠 필요가 없어졌어요.','The cap and overdue rule now work separately. We no longer need desk overrides.','上限と延滞が別に適用されます。窓口で修正する必要がなくなりました。')),
 'florist-stock':dialogue(
  L('예약한 장미와 백합은 판매 목록에서 빠졌어요.','The reserved roses and lilies are out of the available stock.','予約済みのバラとユリは販売数から外れました。'),
  L('예약 손님 몫은 그대로 남아 있어요. 오후 꽃다발을 준비할 수 있겠어요.','The reserved flowers are still here. I can prepare the afternoon bouquets.','予約のお客さんの分が残っています。午後の花束を用意できます。'),
  L('총수량에서 예약을 뺀 장미 7, 튤립 8, 백합 0을 확인했어요.','I checked stock minus reservations: roses 7, tulips 8, lilies 0.','在庫から予約を引き、バラ7、チューリップ8、ユリ0と確認しました。'),
  L('표를 보고 바로 팔 수 있는 수량이 보여요. 백합 추가 주문도 막혔네요.','The table shows what I can sell immediately. Extra lily orders are blocked too.','表ですぐ売れる本数が分かります。ユリの追加注文も止まりました。')),
 'bike-hours':dialogue(
  L('일요일과 늦은 접수를 막아 헛걸음을 줄였어요.','Closed Sundays and late drop-offs are blocked so customers avoid a wasted trip.','日曜と遅い受付を止め、無駄足を減らしました。'),
  L('쉬는 날 예약이 사라졌어요. 17시 손님까지 받고 문을 닫으면 되겠네요.','Closed-day bookings are gone. I can finish with the 17:00 customer.','休業日の予約がなくなりました。17時のお客さんまで受けて閉められます。'),
  L('08시, 17시, 18시와 일요일을 따로 검사했어요.','I tested 08:00, 17:00, 18:00 and Sunday separately.','08時、17時、18時、日曜を別々に検査しました。'),
  L('17시는 들어오고 18시는 막혀요. 마지막 접수 시간이 정확해졌어요.','17:00 is accepted and 18:00 is blocked. The final drop-off time is correct.','17時は入り18時は止まります。最終受付が正確になりました。')),
 'contacts-clean':dialogue(
  L('같은 사람에게 안내가 두 번 가지 않게 정리했어요.','The list now avoids sending the same person two notices.','同じ人に案内が2回行かないよう整理しました。'),
  L('제 주소가 하나만 남았어요. 빈 주소도 빠져서 모임 안내를 준비할 수 있겠네요.','My address appears once. The blank is gone, so the club notice list is ready.','私のアドレスが1つになりました。空欄も消え、集まりの案内を準備できます。'),
  L('공백·대소문자를 맞춘 뒤 중복과 빈 주소를 검사했어요.','I normalized spaces and case before checking duplicates and blanks.','空白と大小文字を揃えてから重複と空欄を検査しました。'),
  L('대문자로 적었던 주소도 같은 것으로 잡히네요. 두 명의 명단이 정확해요.','The uppercase version is recognized as the same address. The two-person list is right.','大文字のアドレスも同じと判定されます。2人の名簿が正確です。')),
 'clinic-form':dialogue(
  L('이름 라벨을 누르면 입력칸으로 가고 빈 예약은 막혀요.','The name label now focuses its field, and empty-name bookings are blocked.','名前ラベルで入力欄に移り、空の予約は止まります。'),
  L('이름을 어디에 쓰는지 바로 찾을 수 있어요. 접수 이름이 빠지는 일도 줄겠어요.','People can find where to enter their name. Fewer bookings should arrive without one.','名前を書く場所をすぐ見つけられます。名前の抜けた予約も減りそうです。'),
  L('라벨 연결, 필수 입력, 제출 버튼 세 조건을 확인했어요.','I verified label linkage, required input and the submit button.','ラベル接続、必須入力、送信ボタンの3条件を確認しました。'),
  L('예약 버튼이 이제 제출용이에요. 이름 칸 연결도 검사에서 통과했네요.','The booking button now submits. The name-field link passed the check too.','予約ボタンが送信用になりました。名前欄の接続も検査を通りました。')),
 'market-filter':dialogue(
  L('지금 살 수 있는 신선한 상품만 남겼어요.','Only fresh items customers can buy now remain.','今買える新鮮な商品だけを残しました。'),
  L('품절 우유가 빠졌고 마지막 당근은 남았네요. 없는 물건을 찾는 손님이 줄겠어요.','Sold-out milk is gone and the last carrot remains. Fewer shoppers will ask for unavailable items.','売り切れの牛乳は消え、最後のニンジンは残りました。ない品を探す人が減りそうです。'),
  L('재고와 신선 조건을 함께 적용해 세 상품을 확인했어요.','I applied stock and freshness together and checked the three remaining items.','在庫と鮮度を一緒に適用し、残る3商品を確認しました。'),
  L('재고 1개도 나오고 0개와 오래된 상품은 제외됐어요. 필터가 맞네요.','Stock one appears; stock zero and expired items do not. The filter is correct.','在庫1は出て、0と期限切れは除外されました。フィルターが合っています。')),
 'school-sort':dialogue(
  L('점수가 높은 학생이 앞에 보이도록 순위를 정리했어요.','The ranking now shows higher-scoring students first.','高い点の生徒が先に見えるよう順位を整理しました。'),
  L('Mina가 첫 줄에 보여요. 발표할 때 표를 거꾸로 읽지 않아도 되겠네요.','Mina appears first. We no longer need to read the list backwards at the presentation.','Minaが先頭です。発表で表を逆から読まなくて済みます。'),
  L('숫자 내림차순과 이름 동점 순서를 함께 확인했어요.','I checked numeric descending order and the name tie-break together.','数字の降順と名前の同点順を確認しました。'),
  L('동점 예도 Ari, Zed 순서예요. 같은 점수의 순서도 일정해졌네요.','The tie example is Ari, Zed. Equal scores now have a stable order too.','同点の例もAri、Zedです。同点の順も安定しました。')),
 'workshop-slots':dialogue(
  L('앞 수업이 끝난 뒤 다음 수업이 시작하도록 맞췄어요.','Each class now starts after the previous one has finished.','前の講座が終わってから次が始まるよう合わせました。'),
  L('두 모임이 같은 방을 기다리던 시간이 없어졌어요. 세 수업을 차례로 열 수 있어요.','Two groups no longer wait for the same room. All three classes can run in sequence.','2組が同じ部屋を待つ時間がなくなりました。3講座を順に開けます。'),
  L('각 60분과 경계가 닿는 일정의 겹침 0분을 검사했어요.','I checked 60-minute durations and zero overlap at touching boundaries.','各60分と境界が接する予定の重複0分を検査しました。'),
  L('B가 10시에 시작하고 11시에 끝나요. C와도 겹치지 않네요.','B starts at 10:00 and ends at 11:00. It does not overlap C either.','Bは10時開始、11時終了です。Cとも重なりません。')),
 'delivery-fees':dialogue(
  L('무료배달 기준을 맞추고 먼 주문은 받지 않도록 했어요.','The free-delivery threshold is right, and distant orders are blocked.','無料配達の基準を合わせ、遠い注文は受けないようにしました。'),
  L('2만원 손님이 무료로 표시돼요. 11km 주문을 받고 취소하던 일도 없어졌어요.','A 20,000 order now shows free delivery. We no longer accept then cancel 11km orders.','20,000の注文が無料です。11kmを受けて後から取消すこともなくなりました。'),
  L('10km와 2만원 경계를 포함하고 11km는 제외하는지 확인했어요.','I checked that 10km and 20,000 are included, while 11km is excluded.','10kmと20,000の境界を含み、11kmは除くと確認しました。'),
  L('3km 요금도 2,900원으로 맞아요. 무료와 일반 요금이 함께 통과했네요.','The 3km fee is 2,900 too. Both free and regular delivery passed.','3kmの料金も2,900です。無料と通常の両方が通りました。')),
 'museum-layout':dialogue(
  L('휴대폰에서도 전시가 화면 안에 들어오게 했어요.','The gallery now fits within a phone screen.','スマホでも展示が画面内に収まるようにしました。'),
  L('옆으로 밀지 않아도 전시 목록을 읽을 수 있겠어요. 넓은 화면도 너무 길지 않네요.','Visitors can read the list without sliding sideways. Wide screens stay readable too.','横に動かさず展示一覧を読めそうです。広い画面でも長すぎません。'),
  L('여백을 포함한 전체 너비와 900px 상한을 계산했어요.','I calculated total width including padding and the 900px cap.','余白を含む全幅と900px上限を計算しました。'),
  L('320과 768에서는 화면만큼, 1200에서는 900으로 나와요. 계산값이 맞아요.','It reports 320 and 768 at those widths, and 900 at 1200. The calculated values match.','320と768では画面分、1200では900です。計算値が合っています。')),
 'bookstore-invoice':dialogue(
  L('학급이 약속한 할인 뒤 금액으로 결제할 수 있어요.','The class can now pay the amount after its promised discount.','クラスは約束の割引後の金額で支払えます。'),
  L('청구서가 17,160원으로 바뀌었어요. 선생님께 다시 계산해 달라고 할 필요가 없겠네요.','The invoice is now 17,160. The teacher will not need to ask for a recalculation.','請求が17,160になりました。先生に再計算を頼まなくて済みます。'),
  L('소계에서 할인을 먼저 빼고 세금을 계산하는 순서를 확인했어요.','I verified the order: subtract the discount from subtotal, then calculate tax.','小計から先に割引を引き、税を計算する順を確認しました。'),
  L('15,000원 경계도 할인되고 빈 주문은 0원이네요. 청구 순서가 정확해요.','The 15,000 boundary receives its discount and an empty order costs zero. The pipeline is right.','15,000の境界も割引され、空の注文は0です。請求順序が正確です。')),
 'community-api':dialogue(
  L('행사를 보고 신청한 주민의 기록이 남도록 연결했어요.','Residents can view events and keep a record of their registration.','住民が行事を見て申し込んだ記録が残るよう接続しました。'),
  L('목록이 보이고 신청 한 건도 저장됐어요. 같은 내용을 다시 적을 필요가 없어졌네요.','The list is visible and a registration is stored. Residents need not enter it again.','一覧が見え、申込1件も保存されました。同じ内容をもう一度書かなくて済みます。'),
  L('주소·GET/POST·보관과 잘못된 요청 거절을 검사했어요.','I checked paths, GET/POST, persistence and rejection of wrong requests.','アドレス、GET/POST、保存、誤った要求の拒否を検査しました。'),
  L('목록 200과 신청 201이 나와요. 목록에 POST를 보내는 실수도 막히네요.','The list returns 200 and registration 201. Accidental POSTs to the list are blocked too.','一覧200、申込201です。一覧へPOSTする間違いも止まります。')),
 'photo-cache':dialogue(
  L('Lio에게 Lio의 개인 화면이 보이도록 구분했어요.','Lio now sees Lio’s own private screen.','LioにLio自身の個人画面が見えるよう区別しました。'),
  L('다른 회원의 화면이 남지 않아요. 공개 로고는 계속 빨리 불러올 수 있네요.','Another member’s screen no longer remains. The public logo can still load from cache.','別の会員の画面が残りません。公開ロゴは引き続き速く読めます。'),
  L('공개 보관 86,400초, 개인 0초, 사용자 구분을 확인했어요.','I checked public 86,400 seconds, private zero and user separation.','公開86,400秒、個人0秒、利用者区別を確認しました。'),
  L('공개와 개인 설정이 나뉘었어요. 두 사용자 전환 결과도 맞습니다.','Public and private rules are separated. Switching the two users gives the right result.','公開と個人の設定が分かれました。2人の切替結果も合っています。')),
 'transit-logs':dialogue(
  L('장애가 난 주소를 골라 담당자에게 넘길 수 있게 했어요.','The failed routes are now ready to hand to the service maintainer.','障害のアドレスを選び、担当へ渡せるようにしました。'),
  L('도착 안내 두 건과 표 판매 한 건이 보이네요. 어디부터 살펴볼지 알겠어요.','I see two arrival failures and one ticket failure. I know where to look first.','到着案内2件と券売1件が見えます。どこから調べるか分かります。'),
  L('ERROR와 503을 함께 고르고 주소별 합계 3건을 확인했어요.','I filtered ERROR and 503 together and checked three failures grouped by route.','ERRORと503を一緒に選び、アドレス別の合計3件を確認しました。'),
  L('WARN과 다른 500 오류는 빠졌어요. 이번 장애만 정확히 모였네요.','WARN and the unrelated 500 error are excluded. This outage is isolated correctly.','WARNと別の500エラーは除外されました。今回の障害だけを正確に集めています。')),
 'archive-backup':dialogue(
  L('일주일째 사본을 보관 목록에 다시 넣었어요.','The seventh-day copy is back in the retained list.','7日目のコピーを保管一覧に戻しました。'),
  L('지난주 사본이 남아 있어요. 찾으러 온 주민에게 목록을 보여 줄 수 있겠네요.','Last week’s copy is still listed. I can show it to the resident looking for it.','先週のコピーが残っています。探しに来た住民に一覧を見せられます。'),
  L('0일과 7일 포함, 8일 제외, 총 39MB를 확인했어요.','I checked ages zero and seven included, eight excluded and 39MB total.','0日と7日を含み、8日を除き、計39MBと確認しました。'),
  L('보관할 목록과 크기가 맞아요. 실제 사본은 건드리지 않고 기준을 고쳤네요.','The retained list and size match. The policy is fixed without touching real copies.','保管一覧とサイズが合っています。実際のコピーに触らず基準を直しました。')),
 'tutor-timezone':dialogue(
  L('한국과 일본의 수업 날짜·시각이 맞게 표시돼요.','The lesson date and time now display correctly in Korea and Japan.','韓国と日本の授業日と時刻が正しく表示されます。'),
  L('UTC 23시는 다음 날 아침 8시네요. 학생에게 전날 밤을 기다리라고 하지 않아도 돼요.','UTC 23:00 is 08:00 the next morning. Students no longer wait the night before.','UTC23時は翌朝8時ですね。生徒が前夜に待つ必要はなくなりました。'),
  L('9시간을 더한 세 사례에서 자정 넘김까지 검사했어요.','I checked the nine-hour offset and midnight carry in all three cases.','9時間加算の3例で、日付の繰越まで検査しました。'),
  L('02시는 당일 11시, 18시는 다음 날 3시예요. 날짜 경계도 맞습니다.','02:00 becomes same-day 11:00 and 18:00 next-day 03:00. The day boundary is right too.','02時は当日11時、18時は翌日3時です。日付境界も合っています。')),
 'festival-report':dialogue(
  L('실제로 받은 돈만 모아 가게들에 전달할 수 있어요.','Only received money is counted for the stalls’ settlement.','実際に受け取ったお金だけを集め、店に渡せます。'),
  L('빵 가게 8,000원, 공예 10,000원이네요. 주민들과 결산을 마칠 수 있겠어요.','Bread has 8,000 and crafts 10,000. We can settle the festival with our neighbors.','パン店8,000、工芸10,000ですね。住民と決算を終えられます。'),
  L('paid 세 행을 곱셈한 뒤 가게별·전체 합계를 확인했어요.','I multiplied the three paid rows, then checked stall totals and the overall sum.','paidの3行を掛け算し、店別と全体の合計を確認しました。'),
  L('환불과 미결제는 제외되고 전체가 18,000원이에요. 표와 결산이 일치합니다.','Refunds and pending payments are excluded; total is 18,000. Records and settlement agree.','返金と未払いは除かれ、全体18,000です。表と決算が一致します。')),
};
export const CAREER_JOBS:CareerJob[]=[
 job('bakery-price',1,L('해나 · 새벽빵집','Hana · Dawn Bakery','ハナ · 夜明けベーカリー'),L('빵집의 두 영수증','Two bakery receipts','パン屋の2枚のレシート','面包店的两张小票'),
 L(
  '아침부터 영수증이 안 맞아요. 한 분은 상자 하나만, 다음 분은 같은 상자에 낱개 두 개를 더해 빵 8개를 사셨어요. 낱개는 1,800원이고 두 번째 손님이 내실 금액은 13,600원이에요. 두 주문 모두 제값이 나오게 고쳐 주실래요?',
  'Two receipts came out wrong this morning. One customer bought a box. The next bought the same box plus two loose rolls, eight rolls in all. A single costs 1,800 and the second order should cost 13,600. Can you fix both totals?',
  '今朝、2枚のレシートの金額が合いませんでした。1人目は1箱、次のお客さんは同じ箱に単品を2個足して全部で8個。単品は1個1,800で、2人目のお会計は13,600のはずです。どちらも正しい金額に直せますか？',
  '今天早上两张小票都算错了。第一位顾客买了一盒。第二位买了同样的一盒，另加两个散装，一共八个。单个售价 1,800，第二单应收 13,600。能帮我把两单的总价都改对吗？',
 ),
 {'pricing.json':'{\n  "unitPrice": 1800,\n  "packSize": 5,\n  "packPrice": 10800\n}\n'},
 {'pricing.json':L('unitPrice는 낱개 가격, packSize는 한 상자에 담는 빵 개수, packPrice는 한 상자 가격입니다. 숫자 세 개가 계산기에 들어가요.','unitPrice is the single price, packSize the box size, packPrice the box price. The calculator reads these three numbers.','unitPriceは単品価格、packSizeは1箱に入るパンの個数、packPriceは箱の価格です。計算機はこの3つの数を使います。','unitPrice 是单价，packSize 是每盒的面包数量，packPrice 是一盒的价格。收银机会用这三个数字算账。')},
 [L('6개와 8개의 결과를 비교해 보세요. 8개에는 상자 하나와 낱개 둘이 있어요.','Compare six and eight. Eight means one box and two singles.','6個と8個を比べましょう。8個は1箱と単品2個です。'),L('상자의 개수와 가격이 요청과 같은지 살펴보세요. 낱개 가격은 이미 맞아요.','Check the box size and price against the request. The single price is already right.','箱の個数と価格を依頼と比べましょう。単品価格は合っています。'),L('답을 보려면: packSize를 6, packPrice를 10000으로 바꾸세요.','Optional answer: set packSize to 6 and packPrice to 10000.','答えを見る場合: packSizeを6、packPriceを10000にします。')],'bundle-pricing'),
 job('library-loans',1,L('준 · 동네도서관','Jun · Neighborhood Library','ジュン · まちの図書館'),L('마지막 한 권의 자리','Room for one last book','あと1冊の席'),
 L('두 권을 빌린 아이가 세 번째 책을 못 빌려요. 최대 3권이며 딱 3권도 됩니다. 연체가 있으면 새 대출을 막아 주세요. 3권 뒤 추가 1권도 거절해야 해요.','A reader with two books cannot borrow a third. The limit is three, including exactly three. Block new loans when any book is overdue, and a fourth book too.','2冊借りている子が3冊目を借りられません。上限3冊で、ちょうど3冊も可です。延滞がある場合と4冊目は断ってください。'),
 {'policy.json':'{\n  "limit": 3,\n  "inclusive": false,\n  "allowOverdue": true\n}\n'},
 {'policy.json':L('limit는 총 대출 한도. inclusive가 true면 한도와 같아도 허용합니다. allowOverdue는 연체 중 허용 여부예요. true/false는 예/아니오입니다.','limit is the total loan cap. inclusive true allows the cap itself. allowOverdue controls loans while overdue. true/false means yes/no.','limitは総貸出上限。inclusiveがtrueなら上限ちょうども可。allowOverdueは延滞中の許可です。true/falseははい/いいえです。')},
 [L('현재 책 수에 새 책 수를 더해 한도와 비교해요.','Add existing and requested books before comparing with the cap.','今の冊数に新しい冊数を足して上限と比べます。'),L('딱 3권을 포함하는 설정과 연체를 막는 설정을 따로 확인하세요.','Check the inclusive boundary and overdue restriction separately.','3冊ちょうどの設定と延滞を断る設定を別々に確認します。'),L('답: inclusive는 true, allowOverdue는 false, limit는 3입니다.','Answer: inclusive true, allowOverdue false, limit 3.','答え: inclusiveはtrue、allowOverdueはfalse、limitは3です。')],'loan-policy'),
 job('florist-stock',1,L('솔 · 꽃가게','Sol · Flower Shop','ソル · 花屋'),L('예약된 꽃은 남겨 두기','Keep the reserved flowers','予約の花を残す'),
 L('오늘 매대에 내놓을 수 있는 장미는 일곱 송이예요. 백합은 전부 예약 손님 몫이고 튤립은 모두 팔아도 돼요. 그런데 화면만 보면 예약 꽃까지 팔게 생겼어요. 입고한 꽃 수는 장부에 그대로 남겨 주세요.','I can sell seven roses today. Every lily is promised to a customer, and every tulip can go on the stand. The screen would let me sell the reserved flowers too. Please keep the original stock count in the ledger.','今日店頭に出せるバラは7本です。ユリは全部予約分で、チューリップは全部売れます。でも画面では予約分まで売れそうです。入荷数は帳簿に残してください。','今天可以卖七枝玫瑰。百合全被预订了，郁金香都可以摆上摊位。现在屏幕上连预订的花也能卖。请保留账本上的原始库存。'),
 {'inventory.csv':'name,stock,reserved\nrose,12,1\ntulip,8,0\nlily,3,0\n'},
 {'inventory.csv':L('CSV는 쉼표로 나눈 표입니다. name은 꽃 이름, stock은 총 수량, reserved는 이미 예약한 수량이에요.','CSV is a comma-separated table. name identifies flowers, stock is total quantity, reserved is already booked.','CSVはカンマで区切った表です。nameは花名、stockは総数、reservedは予約済み数です。')},
 [L('표에 장미·튤립·백합이 각각 한 줄씩 있어요.','There is one row each for roses, tulips and lilies.','バラ・チューリップ・ユリに1行ずつあります。'),L('입고한 양에서 매대에 놓을 양을 빼면 예약 손님 몫이 남아요. 꽃마다 따로 계산해 보세요.','Subtract the flowers for the stall from the stock on hand. The rest belong to customers with reservations. Work it out for each flower.','入荷数から店頭に出す数を引くと予約分が残ります。花ごとに計算しましょう。','从进货量中减去能摆上摊位的数量，剩下的就是预留量。每种花分别计算。'),L('답: rose의 reserved는 5, lily는 3, tulip은 0입니다.','Answer: reserved is 5 for rose, 3 for lily and 0 for tulip.','答え: reservedはroseが5、lilyが3、tulipが0です。')],'stock-ledger'),
 job('bike-hours',1,L('도윤 · 자전거수리점','Doyun · Bike Repair','ドユン · 自転車修理店'),L('닫기 전에 맡기기','Drop off before closing','閉店前に預ける'),
 L('문 닫을 때 자전거를 맡길 수 있다고 떠요. 수리는 한 대에 한 시간 걸려요. 월요일부터 토요일까지 09:00~18:00에 일하고, 마감에 딱 맞춰 끝나는 수리까지 받습니다. 쉬는 날에는 접수를 막아 주세요.','A rider booked a repair just as we closed. Each bike takes an hour. We work Monday to Saturday, 09:00–18:00. A repair can finish right at closing time. Can you keep bookings inside those hours and protect our day off?','閉店時刻に修理の予約が入ってしまいました。1台に1時間かかります。営業時間は月曜から土曜の09:00〜18:00。閉店ちょうどに終わる修理まで受け付けます。休みの日は予約できないようにしてください。','有人预约在关门时送修。修一辆车需要一小时。我们周一到周六 09:00–18:00 营业，正好在关门时修完也可以。休息日请不要接单。'),
 {'hours.json':'{\n  "opens": 9,\n  "closes": 18,\n  "lastEntry": 18,\n  "closedDays": []\n}\n'},
 {'hours.json':L('시간은 24시간제 숫자입니다. lastEntry는 포함되는 마지막 접수 시각. closedDays의 "sun"은 일요일이에요.','Hours use 24-hour numbers. lastEntry is the inclusive last drop-off hour. "sun" in closedDays means Sunday.','時間は24時間の数です。lastEntryは受付できる最終時刻。closedDaysの"sun"は日曜です。')},
 [L('아침 전, 마지막 접수, 폐점, 휴무일을 각각 검사해요.','Check before opening, last drop-off, closing and a closed day.','開店前、最終受付、閉店、休業日を別々に調べます。'),L('lastEntry와 closedDays 두 곳을 요청대로 바꿔 보세요.','Change lastEntry and closedDays to match the request.','lastEntryとclosedDaysを依頼に合わせます。'),L('답: lastEntry를 17, closedDays를 ["sun"]으로 바꾸세요.','Answer: lastEntry 17 and closedDays ["sun"].','答え: lastEntryを17、closedDaysを["sun"]にします。')],'opening-hours'),
 job('contacts-clean',1,L('루나 · 동네모임','Luna · Neighborhood Club','ルナ · まちの集まり'),L('한 사람에게 한 번만','One message per person','1人に1回だけ'),
 L('안내 명단에 같은 연락처가 두 번 나오고 빈 주소도 있어요. 앞뒤 공백을 지우고 이메일을 소문자로 맞춘 뒤 중복을 합쳐 주세요. 빈 주소는 보내지 않아요. 원본 표는 유지해요.','The mailing list duplicates contacts and includes a blank address. Trim spaces, lowercase emails, merge duplicates and skip blanks. Keep the source table.','名簿に同じ連絡先が2回と空のアドレスがあります。前後の空白を取り、メールを小文字にし、重複と空欄を除きます。元の表は残してください。'),
 {'contacts.csv':'name,email\nLuna, LUNA@example.test \nLuna again,luna@example.test\nJun,jun@example.test\nNo address,\n','clean.json':'{\n  "trim": false,\n  "lowercase": false,\n  "deduplicate": false,\n  "dedupeBy": "name",\n  "skipBlank": false\n}\n'},
 {'contacts.csv':L('예시용 가상 주소입니다. 공백·대소문자·중복·빈 칸이 있는 원본 표예요.','Fictional example addresses. This source table has spaces, mixed case, duplicates and a blank.','架空の例のアドレスです。空白・大小文字・重複・空欄のある元表です。'),'clean.json':L('dedupeBy는 두 행이 같은 수신자인지 비교할 CSV 열 이름입니다. 루나가 두 번 등록한 행을 대조해 보세요.','dedupeBy names the CSV column used to match recipients. Compare Luna’s two registrations.','dedupeBy は同じ宛先かを照合する CSV 列名です。ルナの2件の登録を見比べましょう。','dedupeBy 是用于匹配收件人的 CSV 列名。对照露娜的两条登记记录。')},
 [L('다른 글자 모양이어도 같은 주소일 수 있어요.','Different-looking text may be the same email address.','見た目の文字が違っても同じアドレスのことがあります。'),L('공백과 대소문자를 먼저 맞춰야 중복을 찾을 수 있어요.','Normalize spaces and case before detecting duplicates.','空白と大小文字を揃えてから重複を探します。'),L('루나는 두 이름으로 등록했지만 정리한 이메일은 같아요. email 열을 비교해야 한 통만 갑니다.','Luna registered under two names. Comparing normalized email values merges both registrations into one delivery.','ルナは2つの名前で登録しています。整えたメールアドレスで照合すると1通だけ届きます。','露娜用两个名字登记。按整理后的邮箱匹配，两条记录才会合并为一封邮件。')],'contact-normalization'),
 job('clinic-form',1,L('지민 · 작은진료소','Jimin · Small Clinic','ジミン · 小さな診療所'),L('이름을 찾는 예약칸','A booking field with a name','名前のある予約欄'),
 L('환자가 이름표를 눌러도 커서가 안 옮겨 가요. 이름을 비워 둔 예약은 막아 주세요. 이름을 적고 예약 버튼을 누르면 접수가 끝나야 해요.','A patient tapped the Name label and the cursor stayed put. Do not take a booking without a name. Once they enter one, pressing Book should send the form.','患者さんが「名前」を押しても入力欄にカーソルが移りません。名前が空の予約は止めてください。名前を入力して予約ボタンを押したら、受付が完了するようにしたいです。','患者点击姓名标签时，光标没有移到输入框。姓名为空时应阻止预约。填好姓名后，点击预约按钮就能提交表单。'),
 {'booking.html':'<form>\n  <label for="guest">Name</label>\n  <input id="name" name="name" type="text">\n  <button type="button">Book</button>\n</form>\n'},
 {'booking.html':L('label의 for와 input의 id가 같으면 연결됩니다. required는 필수 입력, type="submit"은 제출 버튼입니다.','Matching label for and input id links them. required makes input mandatory; type="submit" submits.','labelのforとinputのidが同じなら接続されます。requiredは必須入力、type="submit"は送信です。')},
 [L('이름 라벨, 입력칸, 예약 버튼의 세 태그를 보세요.','Look at the label, input and booking button tags.','名前ラベル、入力、予約ボタンの3タグを見ます。'),L('for 값을 id와 맞추고 input에 required를 붙여요. 버튼 종류도 확인해요.','Match for to id and add required to input. Check the button type too.','forをidと合わせ、inputにrequiredを付けます。ボタン種類も確認します。'),L('답: for="name", input의 required, button의 type="submit"을 사용하세요.','Answer: use for="name", required on input, and type="submit" on button.','答え: for="name"、inputにrequired、buttonにtype="submit"を使います。')],'accessible-form'),
 job('market-filter',2,L('유리 · 동네장터','Yuri · Neighborhood Market','ユリ · まちの市場'),L('살 수 있는 상품만','Only items you can buy','買える商品だけ'),
 L('우유는 다 팔렸는데 손님이 주문할 수 있었어요. 사탕은 다섯 개 남았지만 유통기한이 지났고요. 반면 마지막 당근 한 개는 아직 멀쩡하니 팔 수 있어야 해요. 주문 화면을 확인해 주실래요?','A customer could order milk after we sold the last carton. We have five candies left, but they have expired. The last carrot is still good and someone should be able to buy it. Can you fix what appears on the order screen?','牛乳は売り切れなのに注文できました。飴は5個残っていますが期限切れです。最後のニンジン1本はまだ新鮮なので売りたいです。注文画面を直せますか？','最后一盒牛奶卖完后，顾客仍能下单。糖果还有五颗，但已经过期。最后一根胡萝卜很新鲜，应该还能买。能帮我修一下订购页面吗？'),
 {'products.csv':'name,stock,fresh\napple,3,true\ncarrot,1,true\nbread,2,true\nmilk,0,true\ncandy,5,false\n','filter.json':'{\n  "field": "stock",\n  "operator": ">=",\n  "value": 0,\n  "requireFresh": false\n}\n'},
 {'products.csv':L('상품 이름, 재고 수, 신선 여부 표입니다. 원본 기록을 유지하고 필터만 고쳐요.','The product, stock and freshness table. Keep its source records and fix the filter.','商品名、在庫、鮮度の表です。元の記録を残しフィルターを直します。'),'filter.json':L('field는 비교할 열, operator는 > 또는 >=, value는 기준값입니다. requireFresh는 신선한 상품만 남깁니다.','field selects the column, operator is > or >=, value the cutoff. requireFresh keeps fresh products only.','fieldは比較する列、operatorは>か>=、valueは基準。requireFreshは新鮮な商品だけ残します。')},
 [L('재고 조건과 신선 조건은 둘 다 만족해야 해요.','Both stock and freshness conditions must hold.','在庫と鮮度の両方を満たす必要があります。'),L('0도 포함하는 >= 대신 0을 제외하는 비교를 써 보세요.','Replace >=, which includes zero, with a comparison excluding zero.','0も含む>=を、0を除く比較に替えます。'),L('답: operator는 ">", value는 0, requireFresh는 true입니다.','Answer: operator ">", value 0, requireFresh true.','答え: operatorは">"、valueは0、requireFreshはtrueです。')],'csv-filter'),
 job('school-sort',2,L('나리 · 방과후교실','Nari · After-school Club','ナリ · 放課後教室'),L('높은 점수가 먼저','Highest scores first','高い点から先に'),
 L('사진동아리 미나와 온라인교실 아리가 대회에 나왔어요. 그런데 점수가 가장 낮은 사람이 맨 위라 다들 고개를 갸웃하네요. 높은 점수부터, 동점이면 이름의 알파벳 순으로 올려 주세요.','Mina from the photo club and Ari from the online class entered our contest. Everyone looks puzzled. Why is the lowest score on top? Put the highest scores first and break ties alphabetically by name.','写真部のミナとオンライン教室のアリも大会に参加しました。ところが、一番低い点が先頭でみんな困っています。高得点から順に、同点なら名前のアルファベット順に並べてください。'),
 {'scores.csv':'name,score\nAri,80\nMina,95\nJo,90\n','sort.json':'{\n  "field": "score",\n  "direction": "asc",\n  "tie": "name"\n}\n'},
 {'scores.csv':L('이름과 점수 원본 표예요. 점수를 바꾸지 말고 정렬 설정을 고쳐요.','Source names and scores. Fix ordering, not the scores.','名前と点数の元表です。点数を替えず、並び方を直します。'),'sort.json':L('asc는 작은 값부터, desc는 큰 값부터입니다. tie는 동점일 때 비교할 열이에요.','asc is smallest first, desc largest first. tie selects the tie-break column.','ascは小さい順、descは大きい順。tieは同点で比べる列です。')},
 [L('현재 결과의 첫 이름과 요청의 첫 이름을 비교해요.','Compare the first current name with the requested first name.','今の先頭と依頼の先頭の名前を比べます。'),L('점수와 동점 기준은 맞아요. direction만 확인해요.','The score and tie fields are right. Check direction.','点数と同点基準は合っています。directionを見ます。'),L('답: direction을 "desc"로 바꾸고 field="score", tie="name"을 유지하세요.','Answer: direction "desc"; keep field "score" and tie "name".','答え: directionを"desc"にし、field="score"、tie="name"を残します。')],'csv-sort'),
 job('workshop-slots',2,L('태오 · 공방','Taeo · Craft Workshop','テオ · 工房'),L('겹치지 않는 세 수업','Three classes without overlap','重ならない3講座'),
 L('같은 방에서 A와 B 수업이 겹쳐요. 09:00~13:00 안에 A→B→C 순서로 각 60분씩, 겹치지 않게 배치해 주세요. 쉬는 시간을 두거나 전체를 늦춰도 괜찮아요.','A and B overlap in one room. Schedule A, B, then C within 09:00–13:00, each for 60 minutes without overlap. You may add breaks or start later.','同じ部屋のAとBが重なっています。09:00〜13:00の間にA→B→Cの順で各60分、重ならないよう配置してください。休憩を入れたり全体を遅らせても構いません。'),
 {'schedule.csv':'id,start,end\nA,09:00,10:00\nB,09:45,11:00\nC,11:00,12:00\n'},
 {'schedule.csv':L('start와 end는 HH:MM 시각입니다. 수업 ID별 시작·끝을 적는 한 방의 일정표예요.','start/end use HH:MM. Each class ID has its start and end in one room.','startとendはHH:MM時刻です。講座IDごとに開始と終了を記す1部屋の予定です。')},
 [L('B는 A가 끝난 뒤 시작해야 해요.','B needs to start when A has finished.','BはAの終了後に始めます。'),L('B의 시작을 늦추면 길이가 60분인지 다시 검사해요.','After moving B, check that its duration is 60 minutes.','Bを遅らせたら長さが60分か再検査します。'),L('한 가지 풀이: B의 start를 10:00으로 바꾸면 돼요. 전체 코드에서 다른 시간표를 만들어도 조건을 만족하면 통과해요.','One solution: change B start to 10:00. You can also make another valid timetable in the full editor.','解法の一例: Bのstartを10:00にします。全体編集で条件を満たす別の時間割を作っても合格です。')],'schedule-overlap'),
 job('delivery-fees',2,L('예린 · 도시락배달','Yerin · Lunch Delivery','イェリン · 弁当配達'),L('배달 경계선','Delivery boundaries','配達の境界'),
 L(
  '도시락 배달비가 이상해요. 19,999원 주문에는 기본 2,000원과 km당 300원이 붙고, 1원만 더 담으면 무료예요. 그런데 11km 떨어진 집은 배달 구역을 1km 벗어나요. 경계까지는 배달하고, 그 너머는 아무리 큰 주문도 거절해 주세요.',
  'Our lunch delivery fees are wrong. A 19,999 order costs 2,000 plus 300 per km to deliver. Spend one more won and delivery is free. The house 11 km away is 1 km past our limit. We deliver right up to the boundary, but no order goes beyond it.',
  'お弁当の配達料がおかしいです。19,999ウォンの注文なら基本の2,000ウォンに1kmあたり300ウォンがかかり、あと1ウォン買えば無料です。11km先の家は配達範囲を1km超えています。境界までは届けますが、それより遠くは大口注文でも断ってください。',
  '便当配送费算错了。订单金额为 19,999 韩元时，配送费为 2,000 韩元加每公里 300 韩元。再多买一韩元就免配送费。十一公里外的房子超出配送范围一公里。边界上的订单可以送，超出范围的订单再大也不能接。',
 ),
 {'delivery.json':'{\n  "base": 2000,\n  "perKm": 300,\n  "freeAt": 25000,\n  "maxKm": 20\n}\n'},
 {'delivery.json':L('base는 기본료, perKm는 1km 요금, freeAt는 무료 기준, maxKm는 포함되는 최대 거리입니다.','base is the fixed fee, perKm the distance rate, freeAt the inclusive free threshold, maxKm the inclusive distance cap.','baseは基本料、perKmは1km料金、freeAtは無料になる金額、maxKmは含まれる最大距離です。')},
 [L("배달 가능한 곳인지 먼저 보고, 그다음 무료 배달인지 확인하세요. 주문 금액이 커도 먼 곳까지 배달할 수는 없어요.","Check the delivery area first, then the free-delivery rule. A large order cannot make an out-of-area address reachable.","先に配達区域、次に無料配達の条件を確認します。高額注文でも区域外には配達できません。"),L("freeAt는 무료가 시작되는 주문 금액, maxKm는 배달할 수 있는 마지막 거리입니다. 안내문의 경계 금액과 거리를 각 칸에 대응시켜 보세요.","freeAt is the order amount where free delivery starts; maxKm is the last accepted distance. Match each boundary in the notice to its setting.","freeAtは無料になる注文額、maxKmは配達できる最長距離です。案内の境界金額と距離をそれぞれの設定に対応させます。"),L('답: freeAt를 20000, maxKm를 10으로 바꾸세요.','Answer: freeAt 20000, maxKm 10.','答え: freeAtを20000、maxKmを10にします。')],'delivery-policy'),
 job('museum-layout',2,L('라온 · 작은박물관','Raon · Small Museum','ラオン · 小さな博物館'),L('넓어져도 읽기 좋은 전시','A readable gallery at every size','広くても読みやすい展示'),
 L('휴대폰에서 전시가 옆으로 넘쳐요. 갤러리는 화면 안에 맞고 넓은 화면에서는 최대 900px이어야 합니다. 16px 안쪽 여백도 전체 너비 안에 들어가게 해 주세요.','The gallery overflows on phones. Fit within its available width and cap it at 900px on wide screens. Include 16px inner padding inside the total width.','スマホで展示がはみ出します。使用可能な幅に収め、広い画面では最大900pxにします。内側16pxの余白も全幅に含めてください。'),
 {'gallery.css':'.gallery {\n  width: 960px;\n  max-width: 900px;\n  padding: 16px;\n  box-sizing: content-box;\n}\n'},
 {'gallery.css':L('width는 기본 너비, max-width는 상한, padding은 안쪽 여백. border-box는 여백을 너비 안에 포함합니다. 제한된 이 네 속성을 계산해요.','width is base width, max-width the cap, padding inner space. border-box includes padding. The simulator calculates these four supported properties.','widthは基本幅、max-widthは上限、paddingは内側余白。border-boxは余白を幅に含めます。この4つの対応属性を計算します。')},
 [L('320px, 768px, 1200px의 결과를 비교해 보세요.','Compare results at 320px, 768px and 1200px.','320px、768px、1200pxの結果を比べます。'),L('화면 비율 너비와 여백 포함 방식을 고쳐요. 최대 너비는 이미 맞아요.','Fix the proportional width and padding model. The cap is already right.','画面比率の幅と余白の方式を直します。最大幅は合っています。'),L('답: width: 100%; box-sizing: border-box; 나머지는 유지하세요.','Answer: width: 100%; box-sizing: border-box; keep the rest.','答え: width: 100%; box-sizing: border-box; 他は残します。')],'responsive-box'),
 job('bookstore-invoice',2,L('세아 · 책방','Sea · Bookshop','セア · 書店'),L('할인 뒤 세금 계산','Tax after the discount','割引してから税金'),
 L(
  '우리 반 책값이 너무 많이 청구됐어요. 쿠폰을 쓸 수 있는 최소 금액으로 주문하면 2,000원짜리 쿠폰을 빼고 세금 전 상품값이 13,000원이에요. 세금은 실제로 낼 상품값의 10%예요. 주문표는 그대로 두고 영수증을 고쳐 주세요.',
  'Our class was overcharged. On the smallest order that qualifies for the coupon, the 2,000 coupon leaves 13,000 before tax. Tax is 10% of what we actually pay for the goods. Please fix the receipt and keep our order as it is.',
  'クラスの本代が高すぎます。クーポンが使える最低金額で注文すると、2,000ウォンのクーポンを引いて税抜きで13,000ウォンになります。税金は実際に払う商品代金の10%です。注文表はそのままで、レシートを直してください。',
  '班里的书费收多了。刚好达到用券门槛的订单，扣除 2,000 韩元优惠券后，税前商品金额是 13,000 韩元。税额是实际支付商品金额的 10%。请保留原订单，修正收据。',
 ),
 {'items.csv':'item,quantity,unit\npen,3,1200\nbook,2,7000\ncard,0,500\n','invoice.json':'{\n  "discountMin": 18000,\n  "discount": 2000,\n  "taxRate": 0.1,\n  "discountBeforeTax": false\n}\n'},
 {'items.csv':L('상품별 quantity×unit를 합쳐 소계를 구합니다. card의 0개도 올바르게 계산해야 해요.','Sum quantity×unit per item. The zero-count card must contribute zero.','商品ごとのquantity×unitを合計します。cardの0個は0です。'),'invoice.json':L('discountMin 이상이면 discount를 빼요. taxRate는 세율, discountBeforeTax는 할인 후 세금을 계산할지 여부예요. 세금의 소수점은 버립니다.','discount applies at discountMin or above. taxRate is the rate; discountBeforeTax controls calculation order. Tax rounds down.','discountMin以上ならdiscountを引きます。taxRateは税率、discountBeforeTaxは割引後に税を計算する設定。税の小数は切り捨てます。')},
 [L("쿠폰을 쓰기 전 상품 합계로 자격을 확인하고, 쿠폰을 쓴 뒤의 금액으로 세금을 계산합니다.","Use the subtotal before the coupon to check eligibility, then use the amount after the coupon to calculate tax.","クーポン適用前の商品小計で対象かを確認し、適用後の金額で税金を計算します。"),L("discountMin은 쿠폰을 쓸 수 있는 최소 금액입니다. discountBeforeTax는 할인과 세금 중 무엇을 먼저 계산할지 정합니다. 할인액과 세율은 이미 맞아요.","discountMin is the minimum subtotal for the coupon. discountBeforeTax controls whether the discount comes before tax. The discount amount and tax rate are already correct.","discountMinはクーポン対象の最低金額。discountBeforeTaxは割引と税金の計算順を決めます。割引額と税率はすでに合っています。"),L('답: discountMin=15000, discountBeforeTax=true입니다.','Answer: discountMin=15000, discountBeforeTax=true.','答え: discountMin=15000、discountBeforeTax=trueです。')],'invoice-pipeline'),
 job('community-api',3,L('은호 · 주민센터','Eunho · Community Center','ウノ · 住民センター'),L('보기와 신청을 다른 문으로','Separate reading and registration','閲覧と申込を別の入口に'),
 L("행사 목록을 누르면 찾을 수 없다는 답이 오고, 신청은 성공했다고 뜨는데 다시 열면 사라져요. 목록 보기는 내용을 바꾸지 않아야 하고, 받은 신청은 나중에도 확인할 수 있어야 합니다. 요청 기록과 연결 설정을 비교해 주세요. 잘못된 주소나 방식의 요청은 거절해야 해요.","Opening the events list returns “not found.” Registration says it succeeded, but disappears when reopened. Viewing must not change the list, and accepted registrations must remain available. Compare the request records with the connection settings. Reject requests using a wrong address or method.","行事一覧を開くと「見つかりません」。申込は成功と出ても開き直すと消えます。閲覧では一覧を変更せず、受け付けた申込は後からも確認できる必要があります。要求記録と接続設定を比べてください。違うアドレスや方法の要求は断ります。"),
 {'routes.json':'{\n  "read": {"path": "/events", "method": "POST"},\n  "write": {"path": "/api/rsvp", "method": "POST"},\n  "persist": false\n}\n'},
 {'routes.json':L('read는 보기 연결, write는 신청 연결입니다. path는 주소, method는 GET(읽기)/POST(추가), persist는 신청 보관이에요.','read connects viewing, write registration. path is the address, method GET(read)/POST(add), persist stores registrations.','readは閲覧、writeは申込。pathはアドレス、methodはGET(読む)/POST(追加)、persistは申込保存です。')},
 [L("고객 화면의 목록 요청은 GET /api/events입니다. GET은 읽기, POST는 보내기예요. 주소뿐 아니라 방식도 서버의 연결과 같아야 합니다.","The client requests GET /api/events for its list. GET reads; POST sends. Both the address and method must match the server connection.","顧客画面の一覧要求はGET /api/eventsです。GETは読む、POSTは送る方法。アドレスと方法の両方がサーバー側と一致する必要があります。"),L("routes.json의 read에는 목록 주소와 방식이 있습니다. 신청에 성공했다는 응답과 신청을 보관하는 일은 달라요. persist의 뜻도 확인하세요.","The read entry in routes.json contains the list address and method. A successful registration reply is different from keeping the registration. Check what persist controls.","routes.jsonのreadには一覧のアドレスと方法があります。申込への成功応答と保存は別です。persistの意味も確認しましょう。"),L('답: read는 {"path":"/api/events","method":"GET"}, persist는 true입니다.','Answer: read {"path":"/api/events","method":"GET"}; persist true.','答え: readは{"path":"/api/events","method":"GET"}、persistはtrueです。')],'api-routing'),
 job('photo-cache',3,L('미나 · 사진동아리','Mina · Photo Club','ミナ · 写真クラブ'),L('다른 사람 사진이 보인 날','The wrong person’s photo','別の人の写真が見えた日'),
 L("Lio가 로그인했는데 Mina의 개인 사진이 보여요. 개인 화면은 열 때마다 새로 받아야 하고, 같은 주소를 써도 로그인한 사람이 바뀌면 사진이 섞이면 안 됩니다. 모두에게 같은 공개 로고는 하루 동안 빠르게 다시 보여 주세요.","Lio signs in and sees Mina’s private photos. Fetch private pages fresh each time, and never mix photos when a different person uses the same address. The public logo is identical for everyone; keep it quick to reopen throughout the day.","LioがログインするとMinaの個人写真が見えます。個人画面は開くたびに新しく取得し、同じアドレスでも利用者が変わったら写真を混ぜないでください。全員共通の公開ロゴは1日間すぐに再表示できるようにします。"),
 {'cache.json':'{\n  "assetMaxAge": 86400,\n  "privateMaxAge": 86400,\n  "varyAuth": false\n}\n'},
 {'cache.json':L('MaxAge는 보관할 초 수입니다. asset은 공개 파일, private는 개인 화면. varyAuth가 true면 사용자별로 구분합니다.','MaxAge is cache seconds. asset is public content, private personal pages. varyAuth true separates users.','MaxAgeは保存秒数。assetは公開ファイル、privateは個人画面。varyAuthのtrueは利用者を区別します。')},
 [L("공개 로고는 모두 같은 파일이지만 개인 화면은 사람마다 달라요. 하루는 86,400초이고, 보관 시간이 0이면 지난 화면을 다시 쓰지 않습니다.","The public logo is shared; private pages differ by person. A day is 86,400 seconds. A cache lifetime of zero means not reusing a previous page.","公開ロゴは全員共通ですが個人画面は人ごとに異なります。1日は86,400秒。保存時間0は前の画面を再利用しないという意味です。"),L("privateMaxAge는 개인 화면의 보관 시간, varyAuth는 로그인 사용자별 구분입니다. 공개 로고의 assetMaxAge는 이미 하루로 설정돼 있어요.","privateMaxAge is the private-page lifetime; varyAuth separates authenticated users. The public logo’s assetMaxAge is already set to one day.","privateMaxAgeは個人画面の保存時間、varyAuthはログイン利用者別の区別です。公開ロゴのassetMaxAgeはすでに1日です。"),L('답: privateMaxAge=0, varyAuth=true. assetMaxAge=86400은 유지해요.','Answer: privateMaxAge=0, varyAuth=true; keep assetMaxAge=86400.','答え: privateMaxAge=0、varyAuth=true。assetMaxAge=86400を残します。')],'cache-isolation'),
 job('transit-logs',3,L('하루 · 마을버스','Haru · Village Bus','ハル · 村のバス'),L('어디에서 세 번 실패했을까','Where did three requests fail?','3回の失敗はどこ？'),
 L("버스 도착 조회와 승차권 조회가 잠시 멈췄는데, 보고서에는 주의 알림만 잡혔어요. 단순 주의나 다른 종류의 서버 오류를 빼고, 서비스를 잠시 사용할 수 없었던 실패만 주소별로 모아 주세요. 로그의 등급과 상태 번호 설명을 함께 읽어 보세요.","Arrival and ticket lookups briefly stopped, but the report only shows a warning. Group the failures caused by temporary service unavailability by address, excluding warnings and other server errors. Read the explanations for both log level and status code.","到着案内と乗車券の検索が一時停止したのに、報告には注意しか出ません。単なる注意や別のサーバーエラーを除き、一時的にサービスが使えなかった失敗をアドレス別にまとめてください。等級と状態番号の説明を両方読んでみましょう。"),
 {'service.log':'09:00 INFO /arrivals 200\n09:01 ERROR /arrivals 503\n09:02 WARN /tickets 404\n09:03 ERROR /tickets 503\n09:04 ERROR /arrivals 503\n09:05 ERROR /other 500\n','report.json':'{\n  "level": "WARN",\n  "status": 404,\n  "groupBy": "route"\n}\n'},
 {'service.log':L('각 행은 시각, 등급, 주소, 상태 숫자 순서입니다. ERROR는 실패 등급, 503은 잠시 사용할 수 없음이에요.','Each line is time, level, route and numeric status. ERROR is a failure level; 503 means temporarily unavailable.','各行は時刻、等級、アドレス、状態番号です。ERRORは失敗、503は一時利用不可です。'),'report.json':L('level과 status 두 조건을 모두 만족한 행만 셉니다. groupBy="route"는 같은 주소끼리 묶어요.','Only rows matching both level and status count. groupBy="route" groups matching routes.','levelとstatusの両方に合う行だけを数えます。groupBy="route"は同じアドレスでまとめます。')},
 [L("로그 설명에서 ERROR는 실제 실패, 503은 일시적으로 사용할 수 없음입니다. WARN이나 다른 상태 번호의 ERROR까지 세면 다른 사건이 섞여요.","The log key says ERROR is a failure and 503 means temporarily unavailable. WARN entries and ERROR entries with other statuses describe different incidents.","ログの説明ではERRORは実際の失敗、503は一時利用不可です。WARNや別の状態番号のERRORまで数えると別の出来事が混ざります。"),L("report.json의 level과 status는 동시에 만족해야 하는 필터입니다. 원본을 지우지 않고 조건에 맞는 행을 주소별로 묶어 보세요.","The level and status filters in report.json must both match. Group matching entries by address while leaving the source log intact.","report.jsonのlevelとstatusは両方を満たすフィルターです。元ログを消さず、条件に合う行をアドレス別にまとめます。"),L('답: level="ERROR", status=503, groupBy="route"입니다.','Answer: level="ERROR", status=503, groupBy="route".','答え: level="ERROR"、status=503、groupBy="route"です。')],'log-inference'),
 job('archive-backup',3,L('온 · 기록보관소','On · Local Archive','オン · 記録保管所'),L('일주일째 사본도 남기기','Keep the seventh-day copy','7日目のコピーも残す'),
 L("지난주 같은 요일에 만든 사본이 보관 목록에서 빠졌어요. 오늘부터 지난 일주일까지는 필요하고, 그보다 오래된 사본은 목록에서 빼면 됩니다. 경계에 있는 사본이 선택되는지 확인하고 남은 사본의 크기도 합쳐 주세요.","The copy made on this weekday last week is missing from the retained list. We need copies from today through the past week, including that final day, but not older ones. Check the boundary copy and total the sizes of the copies kept.","先週の同じ曜日に作ったコピーが保管一覧から消えています。今日から過去1週間の最終日まで必要ですが、それより古いものは除きます。境界にあるコピーの選択と、残したコピーの合計サイズを確認してください。"),
 {'copies.csv':'name,daysOld,sizeMB\ntoday,0,12\nyesterday,1,13\nweekly,7,14\nold,8,15\n','retention.json':'{\n  "maxDays": 7,\n  "inclusive": false\n}\n'},
 {'copies.csv':L('daysOld는 며칠 전 사본인지, sizeMB는 크기입니다. 원본 표에서 보관할 목록만 계산합니다.','daysOld is the age in days; sizeMB the size. Only a retained list is calculated from this table.','daysOldは何日前か、sizeMBはサイズです。この表から保管一覧だけを計算します。'),'retention.json':L('maxDays는 보관 나이 한도. inclusive가 true면 딱 한도인 사본도 남겨요.','maxDays is the age cap. inclusive true keeps copies exactly at the cap.','maxDaysは保管する日数上限。inclusiveがtrueなら上限ちょうども残します。')},
 [L("지난주 같은 요일은 7일 전입니다. 7일 미만과 7일 이하 중 어느 쪽이 그 사본을 남길까요?","The same weekday last week is seven days ago. Which includes that copy: younger than seven days or at most seven days?","先週の同じ曜日は7日前です。「7日未満」と「7日以下」のどちらならそのコピーを残せますか？"),L("maxDays는 보관 기간의 한도이고 inclusive는 그 경계도 포함할지 정합니다. 오늘·7일 전·8일 전 사본을 각각 확인해 보세요.","maxDays is the age limit; inclusive determines whether the boundary counts. Check today’s copy, the seven-day copy and the eight-day copy.","maxDaysは保管日数の上限、inclusiveは境界も含めるかを決めます。今日、7日前、8日前を別々に確認しましょう。"),L('답: maxDays=7을 유지하고 inclusive=true로 바꾸세요.','Answer: keep maxDays=7, set inclusive=true.','答え: maxDays=7を残し、inclusive=trueにします。')],'backup-retention'),
 job('tutor-timezone',3,L('아리 · 온라인교실','Ari · Online Classroom','アリ · オンライン教室'),L('내일 아침의 수업','Tomorrow morning’s lesson','明日の朝の授業'),
 L("강사는 UTC로 수업을 올리고 학생은 한국·일본에서 들어요. 그런데 학생 화면에도 강사 시각이 그대로 나와 늦은 밤 수업을 놓쳤어요. 학생이 사는 곳의 시계로 보여 주고, 자정을 넘어가는 수업은 날짜도 확인해 주세요.","The teacher schedules lessons in UTC; students join from Korea and Japan. Their screens show the teacher’s time unchanged, and someone missed a late-night lesson. Show the time on the students’ local clocks and check the date when a lesson crosses midnight.","先生はUTCで授業を登録し、生徒は韓国・日本から参加します。ところが生徒にも先生の時刻がそのまま表示され、深夜の授業を逃しました。生徒の地域の時計で表示し、午前0時を越える授業は日付も確認してください。"),
 {'timezone.json':'{\n  "offsetHours": 0,\n  "carryDay": false\n}\n'},
 {'timezone.json':L('offsetHours는 UTC에 더할 시간, carryDay는 24시간이 넘을 때 날짜도 옮길지 여부입니다.','offsetHours is added to UTC; carryDay changes the date when hours cross midnight.','offsetHoursはUTCに足す時間、carryDayは24時間を超えた時に日付も変える設定です。')},
 [L("한국과 일본은 UTC보다 9시간 빠릅니다. 시간만 옮기고 날짜를 그대로 두면 자정 근처 수업이 다른 날로 표시돼요.","Korea and Japan are nine hours ahead of UTC. Moving only the clock time can put a lesson near midnight on the wrong date.","韓国と日本はUTCより9時間進んでいます。時刻だけ変えて日付を残すと、午前0時付近の授業が別の日になります。"),L("offsetHours로 시차를 더하고 carryDay로 날짜 이동을 처리합니다. 더한 시간이 24 이상이면 다음 날이며, 시각은 24로 나눈 나머지입니다.","offsetHours adds the time difference; carryDay handles the date change. A sum of 24 or more crosses into the next day; the hour is the remainder after division by 24.","offsetHoursで時差を足し、carryDayで日付の移動を扱います。合計24以上なら翌日で、時刻は24で割った余りです。"),L('답: offsetHours=9, carryDay=true로 바꾸세요.','Answer: offsetHours=9, carryDay=true.','答え: offsetHours=9、carryDay=trueにします。')],'timezone-carry'),
 job('festival-report',3,L('지우와 주민들 · 동네축제','Jiwoo and neighbors · Local Festival','ジウと住民 · まちのお祭り'),L('받은 돈만 모은 결산','Count only money received','受け取ったお金だけの決算'),
 L("지우가 축제 결산을 맡겼어요. 환불한 표와 아직 돈을 받지 않은 주문까지 매출로 잡혀 있어요. 실제 결제가 끝난 판매만 골라 각 부스가 받은 금액과 전체 수입을 계산해 주세요. 주문 건수와 판매 금액을 혼동하지 않아야 해요.","Jiwoo needs the festival accounts. Refunded tickets and unpaid orders are being counted as income. Use completed payments to work out the money received by each stall and the festival total. An order count is not a sales amount.","ジウから祭りの決算を頼まれました。返金した券や未払いの注文も売上に入っています。支払いが完了した販売だけで、各店の受取額と全体の収入を計算してください。注文件数と売上金額は別です。"),
 {'sales.csv':'booth,quantity,unit,status\nbread,3,2000,paid\ncraft,2,5000,paid\nmusic,4,1500,refunded\nbread,1,2000,paid\ncraft,1,5000,pending\n','summary.json':'{\n  "includeStatus": "all",\n  "operation": "add",\n  "groupBy": "booth"\n}\n'},
 {'sales.csv':L('booth는 가게, quantity는 수량, unit는 한 개 가격입니다. paid=결제됨, pending=미결제, refunded=환불됨이에요.','booth identifies a stall, quantity the count, unit the item price. paid is received, pending unpaid, refunded returned.','boothは店、quantityは数、unitは単価。paidは支払済、pendingは未払、refundedは返金済です。'),'summary.json':L('includeStatus로 행을 고르고 operation은 add(더하기)/multiply(곱하기), groupBy는 묶을 열입니다.','includeStatus selects rows; operation is add/multiply; groupBy selects the grouping column.','includeStatusは行選択、operationはadd(加算)/multiply(乗算)、groupByはまとめる列です。')},
 [L("결제 기록의 paid는 받은 돈, pending은 미결제, refunded는 돌려준 돈입니다. 세 상태를 모두 매출로 잡으면 안 돼요.","In the payment records, paid means received, pending means unpaid and refunded means returned. They cannot all count as income.","支払記録のpaidは受取済、pendingは未払、refundedは返金済。すべてを売上にはできません。"),L("한 행의 판매 금액은 수량과 단가로 구합니다. 먼저 결제 상태로 고른 다음 각 행의 금액을 구하고, 같은 booth끼리 합쳐 보세요.","Find each sale’s amount from quantity and unit price. Select the payment status first, calculate each row, then sum matching booth values.","1行の売上金額は数量と単価から求めます。先に支払状態で選び、各行の金額を計算して同じboothごとに合計します。"),L('답: includeStatus="paid", operation="multiply", groupBy="booth"입니다.','Answer: includeStatus="paid", operation="multiply", groupBy="booth".','答え: includeStatus="paid"、operation="multiply"、groupBy="booth"です。')],'grouped-report'),
];
