import {clinicField,clinicId} from './career-clinic.ts';
import {galleryField,validGalleryInput} from './career-gallery.ts';
import {runCode} from './code-lab-runtime.ts';
import {CAREER_JOBS,L,type Localized} from './career-content.ts';

type Value=string|number|boolean|string[];
type Target={kind:'json';path:string[]}|{kind:'csv';key:string;row:string;column:string}|{kind:'html';tag:'label'|'input'|'button';attribute:string}|{kind:'css';property:string};
export type CareerLearningStep={id:string;file:string;target:Target;correct:Value;choices:Value[];title:Localized;why:Localized;addressRule?:'trim'|'lowercase';expression?:{correct:string;wrong:string}};
const j=(file:string,key:string,correct:Value,wrong:Value,title:Localized,why:Localized,expression?:CareerLearningStep['expression']):CareerLearningStep=>({id:key,file,target:{kind:'json',path:key.split('.')},correct,choices:[wrong,correct],title,why,expression});
const c=(file:string,key:string,row:string,column:string,correct:Value,wrong:Value,title:Localized,why:Localized):CareerLearningStep=>({id:row+'-'+column,file,target:{kind:'csv',key,row,column},correct,choices:[correct,wrong],title,why});
const h=(tag:'label'|'input'|'button',attribute:string,correct:Value,wrong:Value,title:Localized,why:Localized):CareerLearningStep=>({id:tag+'-'+attribute,file:'booking.html',target:{kind:'html',tag,attribute},correct,choices:[wrong,correct],title,why});
const css=(property:string,correct:string,wrong:string,title:Localized,why:Localized):CareerLearningStep=>({id:property,file:'gallery.css',target:{kind:'css',property},correct,choices:[correct,wrong],title,why});

/** Authored one-value edits, never a whole answer applied behind a button. */
export const CAREER_LEARNING:Record<string,CareerLearningStep[]>={
 'bakery-price':[
  j('pricing.json','packSize',6,5,L('상자 하나에 빵을 몇 개 담을까요?','How many rolls fit in one box?','1箱にパンを何個入れますか？'),L('6개씩 묶으면 8개는 상자 하나와 낱개 둘이 됩니다. packSize는 묶는 개수예요.','Boxes of six turn eight rolls into one box and two singles. packSize is the number in a box.','6個ずつなら8個は1箱と単品2個です。packSizeは箱の個数です。')),
  j('pricing.json','packPrice',10000,10800,L('한 상자에 낱개 두 개를 더하면 13,600원. 낱개가 1,800원이면 한 상자는 얼마일까요?','A box plus two singles costs 13,600. Each single costs 1,800. How much is the box?','1箱と単品2個で13,600。単品が1個1,800なら、1箱はいくら？','一盒加两个散装共 13,600。散装每个 1,800，一盒多少钱？'),L('상자 가격 10,000원에 남은 낱개 가격만 더합니다. packPrice는 낱개 가격과 별도예요.','Start with the 10,000 box price and add only the remaining singles. packPrice is separate from the single price.','箱の10,000に残りの単品だけを足します。packPriceは単品価格とは別です。')),
 ],
 'library-loans':[
  j('policy.json','inclusive',true,false,L('딱 3권도 빌릴 수 있게 할까요?','Allow exactly three books too?','ちょうど3冊も借りられるようにしますか？'),L('true는 이 규칙을 켭니다. inclusive를 켜면 총 3권까지 허용해요.','true turns this rule on. inclusive includes the limit of three.','trueはこのルールを有効にします。inclusiveなら上限3冊も含みます。')),
  j('policy.json','allowOverdue',false,true,L('연체 중에도 새 책을 빌려 줄까요?','Allow new loans while overdue?','延滞中も新しく貸し出しますか？'),L('false는 허용하지 않는다는 뜻입니다. 연체 중 새 대출을 막되 기존 기록은 남아요.','false means do not allow it. It blocks new overdue loans while keeping the records.','falseは許可しないという意味です。延滞中の新しい貸出を防ぎ、記録は残します。')),
 ],
 'florist-stock':[
  c('inventory.csv','name','rose','reserved',5,1,L('장미 12송이 중 7송이만 매대에 내놔요. 몇 송이가 예약분일까요?','We have 12 roses and can put 7 on the stand. How many are reserved?','バラは12本。店頭に出せるのは7本です。予約分は何本？','玫瑰共 12 枝，能摆上摊位的有 7 枝。预留了几枝？'),L('판매 가능한 수량은 stock에서 reserved를 뺍니다. 12 − 5 = 7송이예요.','Available stock is stock minus reserved: 12 − 5 = 7.','販売可能数はstockからreservedを引きます。12 − 5 = 7本です。')),
  c('inventory.csv','name','lily','reserved',3,0,L('백합은 전부 예약됐어요. 장부의 lily 행에서 몇 송이를 남겨야 할까요?','Every lily is spoken for. Check the lily row in the ledger. How many do you reserve?','ユリはすべて予約済みです。帳簿の lily 行を見て、何本残しますか？','百合全部被预订了。查看账本中的 lily 行，需要预留几枝？'),L('3 − 3 = 0. 총 재고를 지우지 않고 예약 칸만 바꾸면 예약과 판매를 구분할 수 있어요.','3 − 3 = 0. Changing reservations keeps total stock and separates reserved flowers from sales.','3 − 3 = 0。総在庫を消さず予約欄だけを変えると、予約と販売を分けられます。')),
 ],
 'bike-hours':[
  j('hours.json','lastEntry',17,18,L('18:00에 문을 닫아요. 한 시간 걸리는 수리는 몇 시까지 받을까요?','We close at 18:00. How late can a one-hour repair start?','18:00に閉店します。1時間かかる修理は何時まで受け付けますか？','18:00 关门，修车需要一小时。最晚几点可以接单？'),L('17은 오후 5시입니다. lastEntry를 바꾸면 18시에 접수하지 않고 17시까지 받습니다.','17 means 5 pm. lastEntry accepts arrivals through 17:00 and stops 18:00 drop-offs.','17は午後5時です。lastEntryを変えると17時まで受付し、18時は断ります。')),
  j('hours.json','closedDays',['sun'],[],L('월요일부터 토요일까지 일해요. 쉬는 날은 언제일까요?','We work Monday to Saturday. Which day is the shop closed?','営業日は月曜から土曜です。定休日は何曜日でしょう？','周一到周六营业，哪一天休息？'),L('목록에 sun을 넣으면 일요일의 모든 접수가 닫힙니다. 다른 요일은 그대로예요.','Putting sun in the list closes every Sunday drop-off. Other days stay open.','一覧にsunを入れると日曜の受付が閉じます。他の曜日はそのままです。')),
 ],
 'contacts-clean':[
  {addressRule:'trim',...j('clean.json','trim',true,false,L('주소 앞뒤의 공백만 지우는 식을 써 보세요.','Write an expression that removes only the padding around an address.','アドレスの前後の空白だけを取り除く式を書きましょう。','写一个表达式，只去掉地址两端的空格。'),L('trim은 앞뒤 공백만 지웁니다. 주소 안의 글자는 그대로 남아요.','trim removes only surrounding spaces. Characters inside the address stay unchanged.','trimは前後の空白だけを消します。中の文字は変わりません。'))},
  {addressRule:'lowercase',...j('clean.json','lowercase',true,false,L('받는 사람의 주소를 소문자로 바꾸는 식을 써 보세요.','Write an expression that converts the recipient address to lowercase.','宛先のアドレスを小文字に変える式を書きましょう。','写一个表达式，把收件地址转换成小写。'),L('소문자로 맞추면 LUNA와 luna를 같은 연락처로 비교할 수 있어요.','Lowercasing lets LUNA and luna compare as the same contact.','小文字にそろえるとLUNAとlunaを同じ連絡先として比べられます。'))},
  j('clean.json','deduplicate',true,false,L('같은 주소에는 한 번만 보낼까요?','Send just once to the same address?','同じアドレスには1回だけ送りますか？'),L('deduplicate는 정리한 주소가 겹치면 한 개만 남깁니다. 원본 명단은 지우지 않아요.','deduplicate keeps one normalized address per contact. The source list is not deleted.','deduplicateは同じ整理済みアドレスを1つだけ残します。元の名簿は消しません。')),
  j('clean.json','dedupeBy','email','name',L('루나의 두 신청서를 한 수신자로 묶으려면 어느 열을 비교할까요?','Which column links Luna’s two registrations to one recipient?','ルナの2件の登録を同じ宛先としてまとめる列はどれ？','哪一列能把露娜的两条登记识别为同一收件人？'),L('표시 이름은 달라도 정리한 주소는 같습니다.','The display names differ, but the normalized addresses match.','表示名は違っても、整えたアドレスは同じです。','显示名称不同，整理后的邮箱相同。')),
  j('clean.json','skipBlank',true,false,L('주소가 없는 행은 발송에서 뺄까요?','Skip rows without an address?','アドレスのない行を送信から除きますか？'),L('빈 주소를 제외하면 실제 보낼 수 있는 두 사람만 남습니다.','Skipping blanks leaves the two contacts you can actually reach.','空欄を除くと、実際に送れる2人だけが残ります。')),
 ],
 'clinic-form':[
  h('label','for','name','guest',L('이름표를 누르면 커서가 가야 할 입력칸의 id는 무엇인가요?','What is the id of the field that should get the cursor when someone clicks Name?','「名前」を押したとき、カーソルを移す入力欄の id は何ですか？','点击姓名标签时，光标应该移到哪个输入框？请找出它的 id。'),L('label의 for와 input의 id가 같으면 이름표가 해당 칸을 가리킵니다.','Matching label for and input id connects the label to its field.','labelのforとinputのidが同じなら、そのラベルが入力欄を指します。')),
  h('input','required',true,false,L('이름이 비어 있으면 예약을 멈출까요?','Stop bookings when the name is empty?','名前が空なら予約を止めますか？'),L('required는 이 칸이 필수라는 표시입니다. 빈 이름은 제출할 수 없어요.','required marks a mandatory field. An empty name cannot be submitted.','requiredは必須欄の印です。空の名前では送信できません。')),
  h('button','type','submit','button',L(
   "이름을 다 적고 눌렀는데 접수가 안 돼요. 폼을 보내는 버튼의 종류는 무엇일까요?",
   "The patient filled in a name and clicked Book. Which button type will send the form?",
   "名前を入れて予約を押しても受け付けられません。フォームを送るボタンの種類は何でしょう？",
   "患者填好姓名并点击预约后，表单还是没发出去。该用哪种按钮类型？",
  ),L('submit은 폼을 제출합니다. button은 혼자 누를 수 있지만 폼 제출을 맡지 않아요.','submit sends the form. button can be clicked but does not submit it.','submitはフォームを送信します。buttonは押せても送信は担当しません。')),
 ],
 'market-filter':[
  j('filter.json','operator','>','>=',L('마지막 당근과 품절 우유를 구분할 비교 기호는 무엇일까요?','Which comparison separates the last carrot from the sold-out milk?','最後のニンジンと売り切れの牛乳を見分ける比較記号は？','哪种比较符号能区分最后一根胡萝卜和售罄的牛奶？'),L('>는 초과입니다. stock > 0이면 재고 0인 milk가 빠집니다.','> means greater than. stock > 0 excludes milk with no stock.','>はより大きいという意味。stock > 0なら在庫0のmilkを除けます。')),
  j('filter.json','requireFresh',true,false,L('사탕은 재고가 남았는데 왜 진열하면 안 될까요?','The candy is still in stock. What else should decide whether it goes on sale?','飴には在庫があります。売ってよいかは他に何で決まりますか？','糖果还有库存。还有什么条件会影响它能否出售？'),L('두 조건을 모두 만족해야 합니다. 재고가 있어도 신선하지 않은 candy는 빠져요.','Both conditions must hold. Candy is excluded even with stock because it is not fresh.','両方の条件が必要です。在庫があっても新鮮でないcandyは除きます。')),
 ],
 'school-sort':[
  j('sort.json','direction','desc','asc',L(
   "미나가 가장 높은 점수를 받았는데 꼴찌로 떠요. 어느 방향으로 정렬해야 할까요?",
   "Mina has the highest score but appears last. Which sorting direction would put her first?",
   "ミナが最高得点なのに最下位です。どちらの向きに並べれば1位になりますか？",
   "米娜的分数最高，却排在最后。按哪个方向排序，才能让她排在第一？",
  ),L('desc는 큰 값부터 줄어드는 순서입니다. 동점일 때는 기존 name 규칙을 씁니다.','desc orders large values first. The existing name rule breaks ties.','descは大きい値から減る順です。同点では既存のnameルールを使います。')),
 ],
 'workshop-slots':[
  c('schedule.csv','id','B','start','10:00','09:45',L('앞 수업과 겹치지 않으려면 B를 언제 시작할까요?','When can class B start without overlapping the previous class?','前の授業と重ならないためにBはいつ始めますか？'),L('끝나는 시각과 시작하는 시각이 같으면 겹치지 않습니다. B는 10:00부터 11:00까지 60분이에요.','Matching an end and a start avoids overlap. B runs 60 minutes from 10:00 to 11:00.','終了と開始が同じなら重なりません。Bは10:00から11:00まで60分です。')),
 ],
 'delivery-fees':[
  j('delivery.json','freeAt',20000,25000,L(
   "배달 구역 안에서 배달비가 처음 사라지는 주문 금액은 얼마일까요?",
   "Inside the delivery area, what is the smallest order that gets free delivery?",
   "配達範囲内で、配達料が初めて無料になる注文金額はいくらですか？",
   "在配送范围内，订单金额最低要达到多少才能免配送费？",
  ),L('freeAt 이상인 주문은 배달비가 0입니다. 딱 20,000원도 포함해요.','Orders at or above freeAt cost zero for delivery, including exactly 20,000.','freeAt以上なら配達料は0です。ちょうど20,000も含みます。')),
  j('delivery.json','maxKm',10,20,L(
   "아무리 많이 주문해도 더 멀리 갈 수 없어요. 마지막으로 배달할 수 있는 집은 몇 km 떨어져 있나요?",
   "A bigger order cannot extend the route. How many kilometres away is the furthest house you can serve?",
   "注文金額が増えても配達範囲は広がりません。配達できる一番遠い家は何km先ですか？",
   "再大的订单也不能扩大配送范围。最远能送到多少公里外的住户？",
  ),L('10km까지는 받고 11km는 거절합니다. 무료 주문도 거리 한도를 먼저 확인해요.','Accept through 10km and reject 11km. Check the distance cap even for free orders.','10kmまでは受け、11kmは断ります。無料注文も先に距離上限を確認します。')),
 ],
 'museum-layout':[
  css('width','100%','960px',L('작은 화면과 넓은 화면에 모두 맞는 너비는 어떻게 정할까요?','How can the width adapt to both narrow and wide screens?','狭い画面と広い画面の両方に合う幅はどう指定しますか？'),L('%는 사용할 수 있는 화면 너비의 비율입니다. 작은 화면에서는 작은 너비가 됩니다.','% is a share of available screen width. A smaller screen produces a smaller width.','%は使える画面幅の割合です。小さい画面なら幅も小さくなります。')),
  css('box-sizing','border-box','content-box',L('안쪽 여백 때문에 전시가 화면 밖으로 밀리지 않게 하려면?','How can padding fit without pushing the gallery beyond the screen?','内側の余白で展示が画面からはみ出さないようにするには？'),L('border-box는 여백을 이미 정한 너비에 포함합니다. 여백 때문에 화면 밖으로 더 커지지 않아요.','border-box includes padding in the chosen width. Padding no longer adds extra overflow.','border-boxは余白を指定幅に含めます。余白で画面外に広がらなくなります。')),
 ],
 'bookstore-invoice':[
  j('invoice.json','discountMin',15000,18000,L(
   "쿠폰을 쓸 수 있는 가장 작은 주문의 할인 전 상품값은 얼마일까요?",
   "What is the smallest subtotal that qualifies, before the coupon is taken off?",
   "クーポンを使える最小の注文で、割引前の商品代金はいくらでしょう？",
   "刚好能用券的订单，优惠前商品总额是多少？",
  ),L('15,000원 이상이면 2,000원을 할인합니다. 할인액 자체는 이미 맞아요.','At 15,000 or more, subtract 2,000. The discount amount is already correct.','15,000以上なら2,000引きます。割引額自体は合っています。')),
  j('invoice.json','discountBeforeTax',true,false,L(
   "쿠폰을 쓴 반에 세금이 200원 더 붙었어요. 세금을 계산하기 전에 쿠폰을 뺄까요?",
   "The class paid 200 too much in tax. Should the coupon come off before tax is calculated?",
   "クラスに税金が200ウォン多くかかりました。税金を計算する前にクーポンを引きますか？",
   "班里被多收了 200 韩元税款。应该在算税之前先扣掉优惠券吗？",
  ),L('할인을 먼저 빼야 실제로 낸 금액에 세금이 붙습니다. 계산 순서도 결과를 바꿔요.','Subtract the discount first so tax applies to the paid amount. Calculation order changes results.','先に割引を引くと、支払う額に税が付きます。計算の順序も結果を変えます。')),
 ],
 'community-api':[
  j('routes.json','read.path','/api/events','/events',L('행사 목록 화면은 어느 주소로 요청하고 있나요?','Which address does the event list request?','行事一覧の画面はどのアドレスに要求していますか？'),L('클라이언트가 요청하는 주소와 서버 설정의 주소가 같아야 목록을 찾을 수 있어요.','The requested address must match the server setting to find the list.','要求するアドレスとサーバー設定が同じなら一覧が見つかります。')),
  j('routes.json','read.method','GET','POST',L('목록을 바꾸지 않고 읽으려면 어떤 요청 방식을 쓸까요?','Which request method reads the list without changing it?','一覧を変更せず読むにはどの要求方法を使いますか？'),L('GET은 읽기, POST는 보내기입니다. 같은 주소라도 목적에 맞는 방법을 골라야 해요.','GET reads and POST sends. Even at one address, the method must match the purpose.','GETは読み取り、POSTは送信です。同じアドレスでも目的に合う方法が必要です。')),
  j('routes.json','persist',true,false,L('성공이라고 답한 신청이 다시 열어도 남으려면?','How can an accepted registration still be there after reopening?','受け付けた申込を開き直しても残すには？'),L('응답 성공과 보관 성공은 다릅니다. persist가 켜져야 받은 신청을 남깁니다.','A successful reply is different from storage. persist keeps accepted registrations.','応答成功と保存成功は別です。persistで受けた申込を残します。')),
 ],
 'photo-cache':[
  j('cache.json','privateMaxAge',0,86400,L('다른 사람의 개인 화면을 다시 쓰지 않으려면 얼마나 보관할까요?','How long should a private page be kept to prevent reusing someone else’s screen?','別の人の個人画面を再利用しないために、何秒間保存しますか？'),L('0초는 개인 화면을 재사용하지 않겠다는 뜻입니다. 공개 로고의 86,400초는 그대로 둡니다.','Zero seconds avoids reusing private pages. Keep the public logo at 86,400 seconds.','0秒は個人画面を再利用しないという意味です。公開ロゴの86,400秒はそのままです。')),
  j('cache.json','varyAuth',true,false,L('같은 주소를 여는 두 사람의 사진을 어떻게 구분할까요?','How should two people’s photos stay separate at the same address?','同じアドレスを開く2人の写真をどう区別しますか？'),L('같은 주소라도 사용자별로 결과를 나눠야 다른 사람 사진이 섞이지 않아요.','Separate results by user even at the same address to avoid mixing people’s photos.','同じアドレスでも利用者別に分けると他人の写真が混ざりません。')),
 ],
 'transit-logs':[
  j('report.json','level','ERROR','WARN',L('주의 알림이 아닌 실제 실패는 어느 등급에 기록됐나요?','Which log level records failures rather than warnings?','注意ではなく実際の失敗はどの等級で記録されていますか？'),L('ERROR 행만 세면 단순 경고 WARN과 실제 실패를 구분합니다.','Counting ERROR rows separates real failures from WARN warnings.','ERRORだけを数えると、WARNの注意と実際の失敗を分けられます。')),
  j('report.json','status',503,404,L('잠시 사용할 수 없었던 요청은 어떤 상태 번호를 남겼나요?','Which status marks requests that were temporarily unavailable?','一時的に利用できなかった要求にはどの状態番号が残っていますか？'),L('등급과 상태를 함께 걸러야 찾으려던 세 번의 장애만 남습니다. 원본 로그는 유지해요.','Filter both level and status to keep the three relevant outages. Preserve the original log.','等級と状態の両方で選ぶと、探していた3回の障害だけが残ります。元ログは保持します。')),
 ],
 'archive-backup':[
  j('retention.json','inclusive',true,false,L('보관 마지막 날의 사본도 남기는 조건은 무엇일까요?','Which condition keeps the copy on the final day of retention?','保管期間の最終日のコピーも残す条件は何ですか？'),L('<=는 이하입니다. 일주일째 사본은 남고 8일 전 사본은 빠집니다. 이 식이 inclusive를 켭니다.','<= means at most. Keep the seventh-day copy, exclude day eight. This expression enables inclusive.','<=は以下です。7日前を残し8日前を除きます。この式はinclusiveを有効にします。'),{correct:'daysOld <= 7',wrong:'daysOld < 7'}),
 ],
 'tutor-timezone':[
  j('timezone.json','offsetHours',9,0,L('학생의 시계는 UTC보다 몇 시간 앞서 있나요?','How many hours ahead of UTC is the student’s clock?','生徒の時計はUTCより何時間進んでいますか？'),L('UTC 23시에 9시간을 더하면 32시입니다. 시각만 보면 다음 날 08시가 돼요.','UTC 23 plus nine is 32. On the clock it becomes 08:00 the next day.','UTC23時に9時間を足すと32時です。時計では翌日の08時になります。')),
  j('timezone.json','carryDay',true,false,L('시계가 자정을 넘으면 수업 날짜는 어떻게 해야 할까요?','What should happen to the lesson date when the clock passes midnight?','時計が午前0時を過ぎたら授業の日付はどうしますか？'),L('24시간을 넘겼다면 날짜를 하루 더합니다. 시각과 날짜를 함께 옮겨야 수업을 놓치지 않아요.','Crossing 24 hours advances the date. Shift the hour and date together to keep the lesson time.','24時間を超えたら日付を1日進めます。時刻と日付を一緒に動かすと授業時間が合います。')),
 ],
 'festival-report':[
  j('summary.json','includeStatus','paid','all',L('어떤 결제 상태가 실제로 받은 돈을 뜻하나요?','Which payment status means the money was actually received?','実際にお金を受け取ったことを表す支払状態はどれですか？'),L('환불과 미결제는 받은 돈이 아닙니다. paid 행만 합쳐야 실제 수입이 나와요.','Refunds and pending payments are not received money. Sum paid rows for actual income.','返金と未払いは受取金ではありません。paid行だけで実際の収入を出します。')),
  j('summary.json','operation','multiply','add',L('수량과 한 개 가격으로 한 행의 판매 금액을 어떻게 구할까요?','How do quantity and unit price determine the amount for one sale?','数量と単価から1行の売上金額をどう求めますか？'),L('수량 × 단가가 한 행의 금액입니다. 그 금액을 booth별로 더하면 전체 18,000원이 됩니다.','Quantity × unit price is each row’s amount. Sum by booth to get a total of 18,000.','数量 × 単価が1行の金額です。booth別に足すと全体18,000になります。'),{correct:'quantity * unit',wrong:'quantity + unit'}),
 ],
};

function object(value:unknown):value is Record<string,unknown>{return !!value&&typeof value==='object'&&!Array.isArray(value);}
function csvCells(line:string):string[]{const values:string[]=[];let cell='',quoted=false,closed=false;for(let i=0;i<line.length;i++){const ch=line[i];if(quoted){if(ch==='"'){if(line[i+1]==='"'){cell+='"';i++;}else{quoted=false;closed=true;}}else cell+=ch;}else if(ch===','){values.push(cell);cell='';closed=false;}else if(ch==='"'){if(cell||closed)throw Error('format');quoted=true;}else{if(closed&&ch.trim())throw Error('format');if(!closed)cell+=ch;}}if(quoted)throw Error('format');values.push(cell);return values;}
const csvCell=(value:string)=>/[",\n]/.test(value)?'"'+value.replaceAll('"','""')+'"':value;
function readOrWrite(source:string,step:CareerLearningStep,value?:Value):{value:Value;content:string;correct?:boolean}{
 if(typeof source!=='string'||source.length>20000)throw Error('format');const target=step.target;
 if(target.kind==='json'){const root:unknown=JSON.parse(source);if(!object(root))throw Error('format');let parent=root;for(const part of target.path.slice(0,-1)){if(!object(parent[part]))throw Error('format');parent=parent[part] as Record<string,unknown>;}const key=target.path.at(-1)!;const current=Object.hasOwn(parent,key)?parent[key]:step.file==='clean.json'&&key==='dedupeBy'?'email':undefined;if(Array.isArray(step.correct)?!Array.isArray(current)||!current.every(v=>typeof v==='string'):typeof current!==typeof step.correct)throw Error('format');if(value!==undefined)parent[key]=value;return {value:(value??current) as Value,content:value===undefined?source:JSON.stringify(root,null,2)+'\n'};}
 if(target.kind==='csv'){const lines=source.split(/\r?\n/);if(lines.length>102)throw Error('format');const header=csvCells(lines[0]),key=header.indexOf(target.key),column=header.indexOf(target.column);if(key<0||column<0)throw Error('format');const indexes=lines.map((line,index)=>index&&line&&csvCells(line)[key]===target.row?index:-1).filter(index=>index>=0);if(indexes.length!==1)throw Error('format');const index=indexes[0],cells=csvCells(lines[index]);if(cells.length!==header.length)throw Error('format');const current=typeof step.correct==='number'?Number(cells[column]):cells[column];if(typeof current==='number'&&(!Number.isFinite(current)||!/^\d+$/.test(cells[column])))throw Error('format');if(value!==undefined){cells[column]=String(value);lines[index]=cells.map(csvCell).join(',');}return {value:value??current,content:value===undefined?source:lines.join('\n')};}
 if(target.kind==='css')return galleryField(source,target.property,value===undefined?undefined:String(value));
 if(value!==undefined&&typeof value!=='boolean'&&typeof value!=='string')throw Error('format');
 return clinicField(source,target.tag,target.attribute,value);
}

export function careerLearningSteps(id:string):CareerLearningStep[]{return CAREER_LEARNING[id]??[];}
export function learningFormatHint(step:CareerLearningStep,act:number):Localized {
 if(step.file==='sort.json'&&step.id==='direction')return L(
  'asc는 낮은 점수부터, desc는 높은 점수부터 보여 줘요. 동점 규칙은 그대로 두세요.',
  'asc puts low scores first. desc puts high scores first. Keep the tie rule as it is.',
  'asc は点数の低い順、desc は高い順です。同点のルールはそのままにします。',
  'asc 按分数从低到高排列，desc 从高到低。保留原来的同分规则。',
 );
 if(step.target.kind==='css'&&step.target.property==='width')return L('너비 값만 입력해요. px는 고정 길이이고 %는 화면에 맞춰 바뀌어요. 절반은 50%예요.','Enter only the width. Pixels stay fixed. Percentages follow the screen. Half is 50%.','幅の値だけを書きます。px は固定で、% は画面幅とともに変わります。半分なら 50% です。','只填宽度值。px 表示固定宽度，% 会随屏幕变化。一半是 50%。');
 if(step.target.kind==='css')return L('box-sizing 값만 입력해요. content-box와 border-box 중 어느 쪽이 여백을 포함하는지 비교해 보세요.','Enter only the box-sizing value. Compare content-box and border-box to see which includes padding.','box-sizing の値だけを書きます。content-box と border-box のどちらが内側の余白を含むか、比べてみましょう。','只填 box-sizing 的值。比较 content-box 和 border-box，看看哪个会把内边距算在宽度内。');
 if(step.addressRule==='trim')return L('email에는 매번 다른 주소가 들어와요. 문자열의 trim()은 양끝의 공백만 지워요. 메서드는 변수 뒤에 점을 찍어 호출합니다.','email holds a different address each time. The string method trim() removes surrounding spaces. Call a method after the variable with a dot.','email には毎回別のアドレスが入ります。文字列の trim() は前後の空白を取り除きます。メソッドは変数の後にドットを付けて呼びます。','email 每次代表不同的地址。字符串方法 trim() 会去掉两端的空格。用点号在变量后调用方法。');
 if(step.addressRule==='lowercase')return L('email의 글자만 바꾸세요. 문자열 메서드 toLowerCase()는 대소문자가 섞인 글자를 소문자로 돌려줍니다.','Keep the address itself. The string method toLowerCase() returns its letters in lowercase.','アドレス自体はそのままにします。文字列メソッド toLowerCase() は英字を小文字にします。','保留原地址。字符串方法 toLowerCase() 会返回其小写形式。');
 if(step.id==='inclusive'&&step.expression)return L('daysOld는 사본을 만든 뒤 지난 일수예요. <는 경계 날짜를 빼고, <=는 포함해요. 지난주 같은 요일의 사본으로 시험해 보세요.','daysOld is the age in days. < leaves the boundary out and <= keeps it. Try the copy from this weekday last week.','daysOldは経過日数です。< は境界を除き、<= は含みます。先週の同じ曜日のコピーで試しましょう。','daysOld 是副本的天数。< 排除边界，<= 包含边界。用上周同一天的副本试一试。');
 if(step.expression)return L('quantity는 수량, unit은 한 개 가격이에요. +는 덧셈, *는 곱셈이에요. 같은 물건을 두 개 샀을 때의 금액으로 시험해 보세요.','quantity is the count and unit is the price of one item. + adds and * multiplies. Try a sale of two identical items.','quantityは個数、unitは単価です。+ は足し算、* は掛け算。同じ物を2個買った場合で試しましょう。','quantity 是数量，unit 是单价。+ 表示加法，* 表示乘法。用买两件相同商品的情况试算。');
 if(act===3)return L('입력란에 표시된 키와 콜론 뒤에 값을 써요. 글자는 큰따옴표로 감싸고 숫자와 true 또는 false는 그대로 써요.','Use the key shown in the field, a colon, then your value. Quote text. Leave numbers and true or false unquoted.','欄にあるキーとコロンの後に値を書きます。文字列は二重引用符で囲み、数値とtrue・falseはそのまま書きます。','输入框内显示的键名后写冒号和值。文本用双引号，数字和 true、false 不加引号。');
 if(Array.isArray(step.correct))return L('대괄호 안에 요일 약자를 큰따옴표로 써요. 예를 들어 수요일은 ["wed"]예요.','Put quoted weekday codes in brackets. For example, Wednesday is ["wed"].','角括弧に曜日の略称を二重引用符で書きます。例：水曜は ["wed"] です。','把星期的英文缩写用双引号括起来，放在方括号里。例如星期三写作 ["wed"]。');
 if(typeof step.correct==='boolean')return L('이 규칙을 켜려면 true, 끄려면 false예요. 손님 사례 하나가 어떻게 달라질지 예상해 보세요.','Use true to turn the rule on or false to turn it off. Predict what will change for one customer.','規則を使うならtrue、使わないならfalseです。1人のお客さんの結果を予想しましょう。','true 开启规则，false 关闭规则。先预测一位客户会看到什么变化。');
 if(typeof step.correct==='number')return L('쉼표와 단위를 빼고 숫자만 써요. 직접 계산한 값과 비교해 보세요.','Use digits only. Compare the result with your own calculation.','単位と桁区切りを除いて数字を書きます。結果を1件選び、自分の計算と比べましょう。','输入不带单位和逗号的数字。在结果里选一个例子，和自己的计算比较。');
 return L('파일을 펼쳐 현재 표기를 확인하세요. 바꾸려는 값만 입력한 뒤 요청과 결과를 비교해 보세요.','Open the files to see the current notation. Enter just the value you want to change, then compare the result with the request.','ファイルを開いて現在の表記を確認し、変えたい値だけを入力して結果と依頼を比べましょう。','展开文件查看当前写法，只输入想修改的值，再将结果与客户的要求比较。');
}
export function learningInput(step:CareerLearningStep,value:Value,act:number):string{if(step.addressRule)return value===true?(step.addressRule==='trim'?'email.trim()':'email.toLowerCase()'):'email';if(act===3){if(step.expression)return value===step.correct?step.expression.correct:step.expression.wrong;if(step.target.kind==='json')return JSON.stringify(step.target.path.at(-1))+': '+JSON.stringify(value);if(step.target.kind==='css')return step.target.property+': '+String(value)+';';}return typeof value==='string'?value:JSON.stringify(value);}
export function learningStepState(step:CareerLearningStep,files:Record<string,string>){try{const read=readOrWrite(files[step.file],step);return {supported:true,current:read.value,done:read.correct??JSON.stringify(read.value)===JSON.stringify(step.correct)};}catch{return {supported:false,current:null,done:false};}}
export function learningProgress(id:string,files:Record<string,string>){const steps=careerLearningSteps(id);const states=steps.map(step=>learningStepState(step,files));return {steps,states,done:states.filter(state=>state.done).length,blockedFiles:[...new Set(steps.filter((_,index)=>!states[index].supported).map(step=>step.file))]};}
// Translate the two guided exercises into their settings without executing player code.
function guidedExpression(step:CareerLearningStep,raw:string):Value {
 // Unwrap balanced groups around a single operand or the entire exercise.
 let flat=raw.trim();
 let previous:string;
 do {
  previous=flat;
  flat=flat.replace(/\(\s*(quantity|unit|daysOld|[678])\s*\)/g,' $1 ').trim();
  flat=flat.replace(/^\(\s*([^()]*)\s*\)$/,'$1').trim();
 } while(flat!==previous);
 if(step.id==='inclusive'){
  if(/^(?:daysOld\s*<=\s*7|7\s*>=\s*daysOld|daysOld\s*<\s*8|8\s*>\s*daysOld)$/.test(flat))return true;
  if(/^(?:daysOld\s*<\s*7|7\s*>\s*daysOld|daysOld\s*<=\s*6|6\s*>=\s*daysOld)$/.test(flat))return false;
 }else{
  const pair=/^(quantity|unit)\s*([*+])\s*(quantity|unit)$/.exec(flat);
  if(pair&&pair[1]!==pair[3])return pair[2]==='*'?'multiply':'add';
 }
 throw Error('input');
}
// The guided file stores switches. Test the player's expression on distinct addresses
// before mapping its observed behavior to a switch; leave other edits to the full JS editor.
function addressSwitch(rule:'trim'|'lowercase',expression:string):boolean {
 const samples=[' LUNA@example.test ','Jun@Example.test','  x+y@Example.test','a@b.test  ',''];
 const outputs=samples.map(email=>runCode('function solve(email) { return ('+expression+'); }',email));
 if(outputs.some(out=>out.error||typeof out.value!=='string'))throw Error('input');
 if(outputs.every((out,i)=>out.value===(rule==='trim'?samples[i].trim():samples[i].toLowerCase())))return true;
 if(outputs.every((out,i)=>out.value===samples[i]))return false;
 throw Error('input');
}
function parseInput(step:CareerLearningStep,input:string,act:number):Value{
 let raw=input.trim();if(raw.length>100)throw Error('input');if(step.addressRule)return addressSwitch(step.addressRule,raw);if(act===3){if(step.expression)return guidedExpression(step,raw);if(step.target.kind==='json'){const fragment:unknown=JSON.parse('{'+raw.replace(/,\s*$/,'')+'}'),key=step.target.path.at(-1)!;if(!object(fragment)||Object.keys(fragment).length!==1||!Object.hasOwn(fragment,key))throw Error('input');raw=JSON.stringify(fragment[key]);}else if(step.target.kind==='css'){const match=raw.match(new RegExp('^'+step.target.property+'\\s*:\\s*(.+?);?$'));if(!match)throw Error('input');raw=match[1];}}
 if(typeof step.correct==='boolean'){if(raw==='true')return true;if(raw==='false')return false;throw Error('input');}
 if(typeof step.correct==='number'){if(!/^-?\d+(?:\.\d+)?$/.test(raw))throw Error('input');const value=Number(raw);if(!Number.isFinite(value)||Math.abs(value)>10000000||(Number.isInteger(step.correct)&&!Number.isInteger(value)))throw Error('input');return value;}
 if(Array.isArray(step.correct)){const value:unknown=JSON.parse(raw);if(!Array.isArray(value)||!value.every(v=>typeof v==='string')||value.length>7)throw Error('input');return value;}
 const value=raw.startsWith('"')?JSON.parse(raw):raw;if(typeof value!=='string'||!value||value.length>80||/[\n\r"\\]/.test(value))throw Error('input');if(step.target.kind==='html'&&!(step.target.attribute==='for'?clinicId(value):/^[a-z]+$/i.test(value)))throw Error('input');if(step.target.kind==='css'&&!validGalleryInput(step.target.property,value))throw Error('input');return value;
}
export function applyLearningStep(id:string,stepId:string,files:Record<string,string>,input:string):{ok:true;file:string;content:string;correct:boolean}|{ok:false;reason:'unknown'|'format'|'input'}{
 const job=CAREER_JOBS.find(job=>job.id===id),step=careerLearningSteps(id).find(step=>step.id===stepId);if(!job||!step)return {ok:false,reason:'unknown'};let value:Value;try{value=parseInput(step,input,job.act);}catch{return {ok:false,reason:'input'};}try{const changed=readOrWrite(files[step.file],step,value);if(changed.content.length>20000)return {ok:false,reason:'format'};return {ok:true,file:step.file,content:changed.content,correct:changed.correct??JSON.stringify(value)===JSON.stringify(step.correct)};}catch{return {ok:false,reason:'format'};}
}
export function restoreLearningFile(id:string,file:string):string|null{const job=CAREER_JOBS.find(job=>job.id===id);return job&&Object.hasOwn(job.files,file)?job.files[file]:null;}
