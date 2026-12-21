import {localizedCopy as t} from './zh.ts';
import type {LabId,LabCopy} from './code-lab.ts';
import type {CodeValue} from './code-lab-runtime.ts';

type Letter={delivery:string;story:LabCopy;reply:LabCopy};

/** Optional follow-ups use the same people as the map without consuming a campaign slot. */
export const LAB_LETTERS:Record<LabId,Letter>={
 receipt:{
  delivery:'bakery-price',
  story:t('오늘은 빵집에서 커피도 팔아요. 세 잔을 눌렀는데 한 잔 값에 3원만 더 붙었어요.',
   'We’re serving coffee at the bakery today. Three cups rang up as one cup plus three coins.',
   '今日はパン屋でコーヒーも出してます。3杯頼んだのに1杯分に3ウォン足しただけなんです。',
   '今天面包店也卖咖啡。点了三杯，收银机却只在一杯的价格上加了 3 韩元。'),
  reply:t('이제 잔 수와 영수증이 딱 맞아요. 식기 전에 가져가세요!',
   'The bill matches the cups. Take yours while it’s hot!',
   'レシートと杯数がぴったりです。熱いうちにどうぞ！','杯数和小票对上了。趁热喝吧！')
 },
 discount:{
  delivery:'bookstore-invoice',
  story:t('책방 주말 행사예요. 만 원부터 천 원 할인인데 딱 만 원짜리 책을 산 손님만 빠졌어요.',
   'Our weekend offer takes 1,000 off at 10,000. The reader who spent exactly 10,000 missed out.',
   '週末の書店では10,000以上で1,000引き。でも、ちょうど10,000の方だけ対象外でした。',
   '书店周末满 10,000 减 1,000。刚好买了 10,000 的读者却没享受到优惠。'),
  reply:t('아까 그 독자분께 천 원 돌려드렸어요.','I gave that reader their 1,000 back.',
   'さっきの読者に1,000をお返しできました。','刚才那位读者拿到了应退的 1,000。')
 },
 stock:{
  delivery:'florist-stock',
  story:t('꽃집에서 쿠키를 곁들여 파는데 0개짜리 주문서가 와요. 재고보다 많은 주문도 막아 주세요.',
   'The florist sells cookies with bouquets. We’re getting orders for zero cookies and more than we have.',
   '花束に添えるクッキーに、0個の注文が。手元にある分を超える注文も止めてください。',
   '花店给花束配了饼干，订单里却有零份，甚至还有超出库存的数量。'),
  reply:t('이제 손님이 주문한 만큼만 포장하면 되겠어요.','Now I can pack exactly what they ordered.',
   '注文どおりの数を包めるようになりました。','现在照着订单包装就可以了。')
 },
 fallback:{
  delivery:'delivery-fees',
  story:t('무료 배달을 약속한 도시락에 기본 배달비가 붙었어요. 0원과 빈칸은 다른데 말이죠.',
   'I promised free lunch delivery. A fee of zero turned into the default charge. A blank fee is different.',
   '無料配達のお弁当に通常料金が付いています。0と未設定は別なのに。','说好免配送费的便当又收了钱。零元和没填可不一样。'),
  reply:t('영수증에 배달비 0원이 그대로 찍혔어요.','The receipt still says zero for delivery.',
   'レシートに配達料0と出ました。','小票上终于写着配送费为零。')
 },
 sum:{
  delivery:'school-sort',
  story:t('방과후교실에서 간식을 모아 주문했는데 마지막 친구 몫만 장부에 남아요.',
   'The after-school club ordered snacks together. Only the last order made it into our total.',
   '放課後教室でおやつをまとめて頼んだのに、最後の子の分しか合計に残りません。',
   '课后班一起订了点心，账单里却只算了最后一个同学的。'),
  reply:t('아이들이 모아 온 돈과 합계가 맞아요.','That matches the money the kids collected.',
   'みんなが集めた金額と合いました。','和孩子们凑的钱对上了。')
 },
 catalog:{
  delivery:'market-filter',
  story:t('장터 메뉴에 다 팔린 빵이 또 보여요. 줄 선 손님들에게 남은 메뉴만 순서대로 보여 주세요.',
   'Sold-out bread is back on the market board. Keep the remaining items in the order people saw them.',
   '市場の看板に売り切れたパンがまた出ています。残った品だけ元の順番で見せてください。',
   '集市的牌子上又出现了卖完的面包。请按原顺序只列出还有货的商品。'),
  reply:t('줄 앞에서 품절 소식을 듣고 돌아가는 손님이 없어졌어요.',
   'People can see what’s left before they get to the front.',
   '並ぶ前に残っている品が分かりますね。','客人不用排到跟前才知道卖光了。')
 },
 dedupe:{
  delivery:'contacts-clean',
  story:t('동네 모임 명찰을 뽑는데 Mina와 mina가 따로 나왔어요. 첫 신청 순서는 지켜 주세요.',
   'I printed name tags for the club. Mina and mina got one each. Can we keep the original signup order?',
   '町内会の名札が Mina と mina で2枚に。最初に申し込んだ順は残してください。',
   '社团名牌上 Mina 和 mina 各印了一张。合并时请保留第一次报名的顺序。'),
  reply:t('이번엔 한 사람당 명찰이 한 장씩이에요.','One name tag each this time.',
   '今度は一人に1枚ずつです。','这下每人正好一张名牌。')
 },
 report:{
  delivery:'festival-report',
  story:t('축제 뒤 카페에서 장부를 맞추고 있어요. 취소한 주문까지 매출에 잡혀요.',
   'I’m closing the festival books at the café. Canceled orders still count as sales.',
   'カフェで祭りの帳簿を締めています。取り消した注文まで売上になっています。','我在咖啡馆给庆典结账，取消的订单也算进了销售额。'),
  reply:t('결제 건수도 금액도 맞아요. 이제 문 닫고 쉴게요!','Count and total both match. I can close up!',
   '件数も金額も合いました。やっと閉店できます！','笔数和金额都对上了。终于能打烊了！')
 },
 endpoint:{
  delivery:'community-api',
  story:t('주민센터 식단표는 보는 용도인데 쓰기 요청도 통과해요. 다른 주소로 온 요청도 구분해 주세요.',
   'The community menu is read-only. It’s accepting writes. Requests to the wrong address need a different reply.',
   'センターの献立は閲覧用なのに書き込みも通ります。別の宛先には違う応答をお願いします。','社区食谱本应只读，现在却能写入。地址不对时也要给出不同的回复。'),
  reply:t('이제 주소를 고칠지 요청 방식을 고칠지 알겠어요.',
   'Now we know when to fix the address and when to change the method.',
   '宛先と方法、どちらを直すか分かります。','现在知道该改地址还是请求方式了。')
 },
 retry:{
  delivery:'bike-hours',
  story:t('수리비 결제 화면이 느려 손님이 다시 눌렀어요. 다른 주문 뒤에 재시도가 들어올 수도 있어요.',
   'A cyclist tapped Pay twice when the screen froze. Another order might arrive between those taps.',
   '修理代の支払いが遅くてお客さんがもう一度押しました。間に別の注文が来ることもあります。','修车付款页面卡住，顾客又按了一次。两次之间可能还有别的订单。'),
  reply:t('다시 눌러도 수리비는 한 번만 찍혀요.','A second tap no longer bills the same repair twice.',
   '押し直しても修理代は1回分です。','再按一次也只收一笔修车费。')
 },
 atomic:{
  delivery:'workshop-slots',
  story:t('공방 단체 예약이 안 됐는데 앞사람 자리만 사라졌어요. 다 같이 오거나 다 같이 미루기로 했대요.',
   'A group booking failed but the first seats disappeared. The group wants all the seats or none.',
   '工房の団体予約が失敗したのに最初の数席だけ消えました。全員一緒に予約したいそうです。','工坊团体预约失败，前几个人的座位却被扣了。大家要么一起订，要么都不订。'),
  reply:t('자리가 모자라면 다음 모임이 그대로 쓸 수 있겠네요.','A failed booking leaves the seats free for someone else.',
   '入れなかったときは次の方がそのまま使えますね。','预约失败时，座位还能完整地留给下一组。')
 },
 cache:{
  delivery:'photo-cache',
  story:t('사진 모임이 카페 메뉴를 새로 찍었어요. 임시 저장본의 기한이 끝났는데도 어제 사진이 떠요.',
   'We shot new café menu photos. Yesterday’s version still appears after the saved copy expires.',
   '写真部でカフェのメニューを撮り直したのに、保存期限が切れても昨日の写真が出ます。','摄影社给咖啡馆重拍了菜单，缓存过期后却还在显示昨天的照片。'),
  reply:t('딱 바뀌어야 할 때 오늘 사진으로 바뀌네요.','Today’s photo appears right on time.',
   '期限ちょうどで新しい写真になりました。','到了该换的时候，今天的照片就出现了。')
 }
};

export function labFollowUp(delivery:string):LabId|undefined{
 return (Object.keys(LAB_LETTERS) as LabId[]).find(id=>LAB_LETTERS[id].delivery===delivery);
}

type Example={body:string;inputs:[CodeValue,CodeValue]};
export const LAB_EXPERIMENTS:Record<LabId,Example>={
 receipt:{body:'return input.rows * input.seats;',inputs:[{rows:2,seats:4},{rows:3,seats:4}]},
 discount:{body:'return input.age >= 12;',inputs:[{age:11},{age:12}]},
 stock:{body:'return input.hour >= 9 && input.hour < 18;',inputs:[{hour:9},{hour:18}]},
 fallback:{body:'return input.volume ?? 50;',inputs:[{volume:null},{volume:0}]},
 sum:{body:'let km = 0;\nfor (const trip of input.trips) {\n  km += trip;\n}\nreturn km;',inputs:[{trips:[3,4]},{trips:[]}]},
 catalog:{body:'return input.days\n  .filter(day => day.sunny)\n  .map(day => day.name);',inputs:[{days:[{name:'Mon',sunny:true}]},{days:[{name:'Mon',sunny:false}]}]},
 dedupe:{body:'const tags = [];\nfor (const word of input.words) {\n  if (!tags.includes(word)) tags.push(word);\n}\nreturn tags;',inputs:[{words:['Sun','Sun']},{words:['Sun','sun']}]},
 report:{body:'let pages = 0;\nfor (const book of input.books) {\n  if (book.done) pages += book.pages;\n}\nreturn {pages: pages};',inputs:[{books:[{done:true,pages:20}]},{books:[{done:false,pages:20}]}]},
 endpoint:{body:'if (!input.open) return "closed";\nif (!input.ticket) return "ticket";\nreturn "enter";',inputs:[{open:false,ticket:false},{open:true,ticket:false}]},
 retry:{body:'const visitors = [];\nfor (const name of input.guests) {\n  if (!visitors.includes(name)) visitors.push(name);\n}\nreturn visitors.length;',inputs:[{guests:['A','B','A']},{guests:['A','B','C']}]},
 atomic:{body:'let weight = 0;\nfor (const bag of input.bags) {\n  if (bag < 0) return false;\n  weight += bag;\n}\nreturn weight <= input.limit;',inputs:[{bags:[3,4],limit:7},{bags:[3,5],limit:7}]},
 cache:{body:'const minute = input.now - input.start;\nreturn minute >= 0 && minute < 30;',inputs:[{start:5,now:34},{start:5,now:35}]}
};

export function experimentSource(id:LabId){
 return 'function solve(input) {\n  '+LAB_EXPERIMENTS[id].body.replaceAll('\n','\n  ')+'\n}';
}
