import type {ReportId} from '@/lib/game/counter-reports';

export type TranslateReport=(ko:string,en:string,ja:string,zh:string)=>string;

// The customer describes a symptom. A separate, optional clue suggests an
// experiment without giving a ticket number, quantity or replacement rule.
export function reportLine(bakery:boolean,issue:ReportId,tr:TranslateReport){
 switch(issue){
  case 'strict':return bakery
   ?tr('돈을 딱 맞게 가져갔는데 주문이 취소됐어요.','I had exact change, but the till turned me away.','ぴったり用意したのに、会計で断られました。','我带的钱刚刚好，收银台却拒绝了订单。')
   :tr('마지막 자리까지 쓰면 되는데 못 앉는대요.','We’d fill the last seat, but they said we wouldn’t fit.','最後の席まで使えば座れるのに、断られました。','用上最后一个座位明明就够，却说我们坐不下。');
  case 'missing':return bakery
   ?tr('주문은 됐는데 포장할 돈이 모자랐어요.','They took my order, then I couldn’t pay for the wrapping.','注文できたのに、包装代が足りませんでした。','订单接了，结账时却不够付包装费。')
   :tr('예약석에 다른 모임을 안내했대요.','They gave our reserved seats to another group.','予約した席に別のグループが案内されました。','我们的预留座位被安排给了另一个读书会。');
  case 'onlyExact':return bakery
   ?tr('거스름돈이 생기면 주문을 안 받아 줘요.','They won’t sell me bread if I’m due any change.','おつりが出る注文は受けてもらえません。','只要需要找零，他们就不接单。')
   :tr('자리가 남는다는 이유로 거절당했어요.','They said no because we’d leave a seat empty.','空席が残るからと断られました。','就因为坐完还有空位，我们被拒绝了。');
  case 'twice':return bakery
   ?tr('한 번만 포장하는데 돈을 더 내래요.','I only asked for one wrapping. Why do I need more money?','包装は一度だけなのに、お金が足りないそうです。','只打包一次，怎么还要加钱？')
   :tr('예약한 인원보다 자리를 더 비워 둬요.','They kept more seats empty than we reserved.','予約した人数より多く席を空けているみたいです。','他们留的空位比我们预订的还多。');
  case 'fixed':return bakery
   ?tr('포장 종류를 바꿔도 똑같은 요금으로 계산해요.','Every kind of wrapping rings up at the same price.','包装の種類を変えても料金が変わりません。','换了包装，收银台算的包装费还是一样。')
   :tr('여럿이 예약해도 한 자리만 남겨 둬요.','They hold just one seat, even for a group reservation.','何人で予約しても1席しか空けてくれません。','不管约了几个人，他们都只留一个座位。');
  case 'oneMore':return bakery
   ?tr('잔액이 마이너스 1원인데 결제가 됐어요.','My balance went down to minus one won and the sale went through.','残高がマイナス1ウォンなのに会計できました。','余额都变成负 1 韩元了，居然还能结账。')
   :tr('세 자리뿐인데 한 사람이 서 있어요.','There are only three seats. One of us is standing.','3人席なのに、1人立っています。','明明只有三个座位，还有一位站着。');
 }
}

export function reportClue(bakery:boolean,issue:ReportId,tr:TranslateReport){
 switch(issue){
  case 'strict':return tr('두 값이 같을 때 < 는 어떻게 될까요?','What does < do when both sides are equal?','両側が同じ値のとき、< はどうなる？','两边的值相等时，< 会怎样判断？');
  case 'missing':return bakery
   ?tr('빵만 살 수 있고 포장은 못 하는 경우를 찾아보세요.','Find a tray you can afford only without wrapping.','パンだけなら買える注文を探しましょう。','试试只够买面包、不够付包装费的订单。')
   :tr('앉을 수는 있지만 예약석을 침범하는 인원은요?','Which group would have to sit in a reserved seat?','予約席を使わないと座れない組は？','哪一组必须占用预留座位才能坐下？');
  case 'onlyExact':return tr('두 값에 차이가 나면 === 는 항상 거절해요.','Any gap makes === say no.','少しでも差があると === は断ります。','只要有差值，=== 就不会通过。');
  case 'twice':return tr('2를 곱한 항목을 한 번만 세면 어떤 팀이 들어올까요?','What would fit if the doubled item counted just once?','2倍の項目を1回だけ数えたらどうなる？','把乘了 2 的那一项只算一次，哪一组就能通过？');
  case 'fixed':return bakery
   ?tr('포장비가 500원보다 비싼 표를 골라 보세요.','Look for wrapping that costs more than ₩500.','包装料が₩500より高い伝票を探しましょう。','找一张包装费超过 500 韩元的订单。')
   :tr('예약석이 여러 개인 표를 골라 보세요.','Look for a ticket with more than one reserved seat.','予約席が複数ある伝票を探しましょう。','找一张预留了多个座位的票。');
  case 'oneMore':return bakery
   ?tr('포장까지 마친 값에서 1원을 빼 보세요.','Subtract one won from the wrapped price.','包装込みの金額から1ウォン引いてみましょう。','从含包装费的总价里减去 1 韩元试试。')
   :tr('착석과 예약도 합쳐서 한 명이 초과해야 해요.','Count occupied and reserved seats. Go one over capacity.','着席中と予約も含めて、1人だけ定員を超えてみましょう。','算上已坐和预留的座位，试试刚好多一个人。');
 }
}
