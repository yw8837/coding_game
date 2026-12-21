import type {CAREER_CODE_IDS} from './career-code.ts';
import {L,type Localized} from './career-content.ts';
import type {CodeValue} from './code-lab-runtime.ts';

export type CustomerProbe={label:Localized;input:CodeValue};
type Pair=readonly [CustomerProbe,CustomerProbe];
const probe=(label:Localized,input:CodeValue):CustomerProbe=>({label,input});

// Each pair includes a working example and a counterexample to the starter.
// Nothing here is a delivery check, and the UI does not mark either in advance.
const pairs:Record<typeof CAREER_CODE_IDS[number],Pair>={
 'bakery-price':[
  probe(L('아침 빵 5개','5 breakfast rolls','朝のパン5個','早餐面包 5 个'),{quantity:5}),
  probe(L('한 상자와 낱개 1개','A box and a spare','1箱と単品1個','一盒再加一个'),{quantity:7}),
 ],
 'library-loans':[
  probe(L('두 권을 빌린 손님','Two books out','2冊貸出中','已借两本'),{borrowed:2,requested:1,overdueDays:0}),
  probe(L('처음 온 손님','First visit','初めての貸出','第一次借书'),{borrowed:0,requested:1,overdueDays:0}),
 ],
 'contacts-clean':[
  probe(L('루나의 두 신청서','Luna signed up twice','ルナが2回申込','露娜报名两次'),{emails:[' Luna@example.test ','luna@example.test']}),
  probe(L('첫 구독자','First subscriber','最初の購読者','第一位订阅者'),{emails:['jun@example.test']}),
 ],
 'market-filter':[
  probe(L('마지막 당근','Last carrot','最後のニンジン','最后一根胡萝卜'),{products:[{name:'carrot',stock:1,fresh:true}]}),
  probe(L('어제 남은 사탕','Yesterday’s candy','昨日の飴','昨天的糖果'),{products:[{name:'candy',stock:5,fresh:false}]}),
 ],
 'school-sort':[
  probe(L('동점으로 마친 결승','A tie in the final','決勝で同点','决赛同分'),{scores:[{name:'Mina',score:95},{name:'Ari',score:95}]}),
  probe(L('첫 참가자','First entry','最初の参加者','首位参赛者'),{scores:[{name:'Jo',score:90}]}),
 ],
 'delivery-fees':[
  probe(L('마지막 배달 구역','Edge of town','配達エリアの端','配送范围边缘'),{km:10,total:20000}),
  probe(L('골목 건너 작은 주문','Across the street','向かいからの注文','街对面的小单'),{km:0.5,total:5000}),
 ],
 'bookstore-invoice':[
  probe(L('한 권에 14,999원','One book at 14,999','1冊14,999ウォン','一本 14,999 韩元'),{items:[{quantity:1,unit:14999}]}),
  probe(L('5,000원짜리 세 권','Three at 5,000 each','5,000ウォンを3冊','三本各 5,000 韩元'),{items:[{quantity:3,unit:5000}]}),
 ],
 'photo-cache':[
  probe(L('옆자리의 비공개 사진','A private photo','隣の席の非公開写真','邻座的私密照片'),{cacheControl:'private, max-age=60',vary:'Authorization',age:5,sameUser:false}),
  probe(L('방금 본 공개 로고','Reopen a public logo','公開ロゴをもう一度','再次打开公开标志'),{cacheControl:'public, max-age=60',vary:'',age:5,sameUser:true}),
 ],
 'transit-logs':[
  probe(L('첫차에 난 오류','First bus error','始発のエラー','首班车报错'),{logs:[{time:'06:10',level:'ERROR',route:'/arrivals',status:503}],level:'ERROR',status:503,from:'06:00',to:'07:00'}),
  probe(L('조용했던 새벽','A quiet morning','静かな早朝','安静的清晨'),{logs:[],level:'ERROR',status:503,from:'06:00',to:'07:00'}),
 ],
 'archive-backup':[
  probe(L('비어 있는 서랍','An empty drawer','空の引き出し','空抽屉'),{copies:[],maxDays:7}),
  probe(L('일주일 전 사본','One week old','1週間前の控え','一周前的备份'),{copies:[{name:'album',daysOld:7,sizeMB:14}],maxDays:7}),
 ],
 'tutor-timezone':[
  probe(L('자정을 넘기는 수업','A class past midnight','日付をまたぐ授業','跨过午夜的课程'),{utc:'23:30',offsetMinutes:540}),
  probe(L('오후 수업','Afternoon class','午後の授業','下午的课'),{utc:'05:00',offsetMinutes:540}),
 ],
 'festival-report':[
  probe(L('전액 환불한 주문','Full refund','全額返金','全额退款'),{sales:[{booth:'tea',quantity:3,unit:1200,status:'refunded'}]}),
  probe(L('마지막 유료 주문','Last paid order','最後の支払い','最后一笔付款'),{sales:[{booth:'tea',quantity:3,unit:1200,status:'paid'}]}),
 ],
};

export function customerProbes(id:string):Pair|null{
 return Object.hasOwn(pairs,id)?pairs[id as keyof typeof pairs]:null;
}
