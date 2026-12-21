import {localizedCopy as c} from './zh.ts';
import type {Language} from './translations.ts';
import type {RushId,RushProblem,Stop} from './cafe-rush.ts';

type Copy=Record<Language,string>;
export const shiftNames:Record<RushId,Copy>={
 bus:c('첫차','First bus','始発','早班车'),
 rain:c('소나기','Rain','夕立','阵雨'),
 festival:c('축제 밤','Festival','祭りの夜','节日夜晚'),
 day:c('하루 영업','All day','一日通し','全天营业'),
};
export const stopNames:Record<Stop,Copy>={
 bookshop:c('책방','Books','本屋','书店'),
 bus:c('정류장','Bus stop','バス停','车站'),
 flowers:c('꽃집','Florist','花屋','花店'),
 clinic:c('진료소','Clinic','診療所','诊所'),
 museum:c('박물관','Museum','博物館','博物馆'),
 bakery:c('빵집','Bakery','パン屋','面包店'),
};
export const shiftBriefs:Record<RushId,Copy>={
 bus:c('첫차가 곧 와요. 한 잔에 1분씩, 세 주문을 약속 시각까지 건네주세요.',
  'The bus is coming. Each cup takes one minute. Get all three orders out by their deadlines.',
  'もうすぐ始発です。1杯に1分かかります。3件とも約束の時刻までに渡しましょう。',
  '早班车快到了。每杯要做 1 分钟，让三份订单都准时送到。'),
 rain:c('비가 와서 배달에 시간이 걸려요. 이웃이 배달하는 동안 다음 음료를 만들 수 있어요.',
  'Rain slows deliveries. A neighbor walks each order over while you brew the next one.',
  '雨で配達に時間がかかります。近所の人が届ける間に次の注文を作れます。',
  '下雨了，送单更慢了。邻居帮你送单时，你可以接着做下一份。'),
 festival:c('공연 시작 전까지 여섯 곳에 커피를 보내주세요. 한 잔에 1분씩, 배달은 동시에 출발할 수 있어요.',
  'Six stops before the show. A cup takes one minute. Deliveries can overlap.',
  '開演前に6か所へ。1杯に1分。配達は同時に進められます。',
  '开演前有六处要送。每杯要做 1 分钟，配送可以同时进行。'),
 day:c('세 번의 영업에 쓸 규칙 하나를 만들어 주세요. 매번 0분부터 새로 시작해요.',
  'Write one rule for all three shifts. The clock starts at zero for each shift.',
  '3回の営業すべてに使えるルールを作ろう。各回の時計は0分から始まります。',
  '用同一个规则应对三个班次。每个班次都从第 0 分钟重新计时。'),
};
export const shiftHints:Record<RushId,Copy>={
 bus:c('모두 같은 점수면 위에서부터 만들어요. 맨 앞 주문을 다 만들면 몇 분이 지나죠? 그때 정류장 손님은 얼마나 더 기다릴 수 있을까요?',
  'Ties keep the order shown. How long does the first ticket take? Can the passenger wait for their cup after that?',
  '同点なら上から順番です。最初の注文に何分かかるかな？ そのあとに作ってもバスに間に合うかな？',
  '分数相同就从上往下做。第一份要花几分钟？之后再做，车站的客人还来得及吗？'),
 rain:c('진료소는 9분 안에 받아야 하고 걸어서 6분 거리예요. 주방에서는 늦어도 몇 분까지 준비해야 할까요?',
  'The clinic needs its order by minute 9. The walk takes 6 minutes. When must the cups leave the counter?',
  '診療所へは徒歩6分。9分目までに届けるには、何分目までに店を出ればいいかな？',
  '诊所要在第 9 分钟前收到，走过去花 6 分钟。最晚什么时候要做好？'),
 festival:c('늦은 주문의 배달 시간을 먼저 빼 보세요. 여유가 비슷한 두 주문은 적은 잔을 먼저 만들 때 대기 합이 어떻게 바뀔까요?',
  'Work back from the late delivery. For two similar deadlines, what happens to total wait if the smaller order goes first?',
  '遅れた注文の配達時間から逆算してみよう。余裕が近い2件は、杯数の少ない方を先に作ると合計待ち時間はどう変わるかな？',
  '从迟到订单的送达时间往回推。两单时间差不多时，先做杯数少的，总等待时间会怎样变化？'),
 day:c('세 시간대에 같은 식을 써요. 조건에 따라 점수를 바꾸려면 조건 연산자를 써 보세요.',
  'Each shift uses the same expression. Try a conditional expression to adjust a score for a particular kind of order.',
  'どの時間帯でも同じ式を使います。特定の注文だけ点数を変えるなら、条件演算子を試してみよう。',
  '三个班次都用同一个表达式。试试条件运算符，为特定的订单调整分数。'),
};
export const rushProblems:Record<RushProblem,Copy>={
 empty:c('return 뒤에 숫자를 계산하는 식을 적어 보세요.','Write an expression after return.','return の後に数値を計算する式を書こう。','在 return 后写一个计算数字的表达式。'),
 syntax:c('식 한 줄만 적어요. 기호와 괄호 짝을 확인하세요.','Use one expression. Check the operators and parentheses.','式を1つだけ書きます。記号とかっこを確認しよう。','只写一个表达式。请检查运算符和括号。'),
 name:c('변수 이름을 확인해요. cups, due, walk 모두 소문자예요.','Check spelling. cups, due and walk are lowercase.','変数名を確認しよう。cups、due、walk は小文字です。','请检查变量名。cups、due 和 walk 都用小写。'),
 number:c('각 주문은 숫자 점수가 필요해요. 참·거짓이나 0으로 나눈 값은 쓸 수 없어요.','Return a number for every ticket. Check for booleans or division by zero.','各注文に数値が必要です。真偽値やゼロでの割り算を確認しよう。','每一单都需要数字分数。检查是否返回了布尔值或除以零。'),
 unsupported:c('숫자와 변수로 짧은 계산식을 써 보세요.','Use a short expression with numbers and variables.','数値と変数で短い計算式を書こう。','请使用由数字和变量组成的简短表达式。'),
};
