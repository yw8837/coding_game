import {L, type Localized} from './career-content.ts';

// A witness describes an incident. The full contract, including constraints on
// source data, stays in the quest. These notes never participate in grading.
export const customerNotes: Record<string, Localized> = {
 'bakery-price': L(
  '낱개로 살 땐 맞았어요. 그런데 한 상자를 사니까 매대 가격보다 더 나왔어요.',
  'One roll rang up fine. A whole box cost more than the sign said.',
  'ばらで買うと合っていたのに、ひと箱だと値札より高くなりました。',
  '单买一个时价格没错，可买一整盒却比标价贵。'),
 'library-loans': L(
  '친구는 네 번째 책이라서 안 된대요. 전 아직 두 권밖에 안 빌렸는데 왜 안 되죠?',
  'My friend got turned away with a fourth book. Why did they stop me too? I only have two out.',
  '友達は4冊目だから借りられないんだって。私はまだ2冊なのに、どうして？',
  '朋友借第四本被拒了，可我才借了两本，为什么也借不了？'),
 'florist-stock': L(
  '백합은 전부 예약해 뒀는데, 매대에선 아직 살 수 있대요. 제 꽃은 남아 있겠죠?',
  'I reserved every lily. The shop still says they’re for sale. Will mine be there?',
  'ユリは全部取り置きしてもらったのに、まだ買えると出ます。私の分は大丈夫ですか？',
  '我预订了所有百合，店里却还显示有货。我的花还在吗？'),
 'bike-hours': L(
  '수리에 한 시간이 걸린다는데 오후 6시에 맡겨도 된대요. 그때 문 닫는 거 아닌가요?',
  'It takes an hour to fix a bike. Why can I book a repair right when the shop closes?',
  '修理には1時間かかるのに、閉店時刻の18時にも予約が取れるんです。',
  '修车要一个小时，怎么能约在下午六点关门的时候呢？'),
 'contacts-clean': L(
  '가입은 한 번 했는데 소식지가 두 통 왔어요. 주소가 어떻게 적혀 있는지 봐 주실래요?',
  'I signed up once and got two newsletters. Could you check how my address is listed?',
  '一度しか登録していないのに、お知らせが2通届きました。登録アドレスを見てもらえますか？',
  '我只订阅了一次，却收到了两封邮件。能帮我查查地址是怎么记的吗？'),
 'clinic-form': L(
  '이름표를 눌러도 입력이 안 돼요. 이름을 직접 써 넣어도 예약은 안 들어가고요.',
  'Tapping the name label does nothing. Even when I type my name, the booking never arrives.',
  '「名前」を押しても入力欄に移りません。直接書いても予約が届かないんです。',
  '点“姓名”没反应，手动填好名字后预约也没送到。'),
 'market-filter': L(
  '마지막 당근은 살 수 있었어요. 그런데 이미 다 팔린 우유도 장바구니에 들어가요.',
  'I could buy the last carrot. But the milk was sold out, and I could add that too.',
  '最後のニンジンは買えました。でも売り切れの牛乳までカゴに入るんです。',
  '最后一根胡萝卜能买，可卖完的牛奶也能放进购物车。'),
 'school-sort': L(
  '최고 점수를 받은 미나가 첫 줄에 없어요. 동점인 친구들 순서도 확인해 주세요.',
  'Mina got the highest score. Why isn’t she first? Could you check the tie as well?',
  '最高点のミナが一番上にいません。同点の二人の順番も見てください。',
  '米娜分数最高，却没排在第一。也请看看同分的人是怎么排的。'),
 'workshop-slots': L(
  'B반 수업을 시작하려는데 A반이 아직 방을 쓰고 있었어요. 두 반이 얼마나 겹치나요?',
  'When class B arrived, class A was still in the room. How long were both booked for?',
  'B組が来たとき、まだA組が部屋を使っていました。何分重なっていますか？',
  'B 班到时 A 班还在上课。两个班的时间重叠了多久？'),
 'delivery-fees': L(
  '친구는 저보다 멀리 사는데 배달비가 없대요. 전 무료 기준을 딱 채우고도 냈거든요.',
  'My friend lives farther away and paid no fee. I spent exactly the minimum and still got charged.',
  'もっと遠い友達は配達料が無料でした。私はちょうど条件を満たしたのに有料です。',
  '朋友住得更远却没付运费。我刚好够免运费的金额，反而被收费了。'),
 'museum-layout': L(
  '휴대폰에서 작품 설명의 오른쪽이 잘려요. 큰 화면에서도 끝이 어긋나는지 봐 주실래요?',
  'The right edge of the caption is cut off on my phone. Does it line up on a bigger screen?',
  'スマホで作品解説の右端が切れます。大きな画面でもずれていませんか？',
  '手机上作品说明的右边被截掉了。大屏幕上也没对齐吗？'),
 'bookstore-invoice': L(
  '쿠폰을 썼는데 청구액이 너무 커요. 쿠폰을 쓸 수 있는 가장 작은 주문부터 확인해 주세요.',
  'I used a coupon, but the bill looks too high. Could you try the smallest order that qualifies?',
  'クーポンを使ったのに請求額が高いんです。使える最低額で試してもらえますか？',
  '用了优惠券，账单却还是很高。能试试刚好够用券的那一单吗？'),
 'community-api': L(
  '신청이 됐다고 떴어요. 그런데 다시 열어 보니 명단에 제 이름이 없어요.',
  'It said I was signed up. When I came back, my name was gone.',
  '申し込み完了と出たのに、開き直すと名簿に私の名前がありません。',
  '明明提示报名成功，重新打开后名单上却没有我。'),
 'photo-cache': L(
  '미나가 로그아웃하고 제가 Lio로 들어왔어요. 지금 사진첩에 누구 사진이 보여야 할까요?',
  'Mina signed out and I signed in as Lio. Whose photos should I be seeing?',
  'ミナがログアウトして、リオのアカウントで入りました。誰の写真が見えるはずですか？',
  '米娜退出后，我用 Lio 的账号登录了。现在应该看到谁的相册？'),
 'transit-logs': L(
  '버스 도착 시간을 두 번 확인했는데 두 번 다 멈췄어요. 보고서에도 기록됐나요?',
  'I checked the arrivals board twice. It froze both times. Did those outages make the report?',
  'バスの到着時刻を2回調べて、2回とも止まりました。報告に残っていますか？',
  '我查了两次到站时间，两次都卡住了。报告里记下来了吗？'),
 'archive-backup': L(
  '지난주 오늘 만든 사본이 필요해요. 그 전날 사본과 함께 지워진 건 아니겠죠?',
  'I need the copy from this day last week. Did it get cleared out with the older one?',
  '先週の今日のコピーが必要です。前日の分と一緒に消えていませんか？',
  '我要找上周今天的备份。它是不是和更早那份一起被删了？'),
 'tutor-timezone': L(
  '선생님이 밤늦게 올린 수업인데 서울에서도 같은 날 밤이라고 나와요. 제 달력엔 언제죠?',
  'My teacher posted a late-night class. The calendar in Seoul shows that same night. When should I join?',
  '先生のところでは深夜の授業です。東京でも同じ日の夜と出ます。いつ参加すればいいですか？',
  '老师那边是深夜的课，首尔的日历却也显示当天深夜。我该什么时候上课？'),
 'festival-report': L(
  '공연 표를 환불했는데 매출에 잡힌 것 같아요. 실제로 돈을 받은 주문은 몇 건인가요?',
  'We refunded the concert tickets, but I think they still count as sales. How many orders were paid?',
  '公演のチケットを返金したのに売上に入っているようです。入金済みの注文は何件ですか？',
  '演出门票已经退款，好像却还算在销售额里。真正付清的订单有几笔？'),
};
