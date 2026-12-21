import {L,type Localized} from './career-content.ts';
import type {CodeValue} from './code-lab-runtime.ts';
import type {Invoice,InvoiceItem,Product,Score} from './career-shop-scenes.ts';

export const SHOP_CODE_IDS=['market-filter','school-sort','bookstore-invoice'] as const;
export type ShopId=typeof SHOP_CODE_IDS[number];
export const shopCodeId=(id:string):id is ShopId=>SHOP_CODE_IDS.some(name=>name===id);

export const shopCodeSpecs={
 'market-filter':{
  contract:L(
   'input.products는 최대 20개 상품입니다. name은 영문 소문자 1~16자로 서로 다르고, stock은 0~999의 정수, fresh는 참·거짓입니다. 지금 살 수 있는 상품의 이름만 원래 순서의 배열로 돌려주세요.',
   'input.products holds up to 20 products. Each name uses 1–16 lowercase letters and is unique. stock is an integer from 0 to 999 and fresh is a boolean. Return an array of names customers can buy, in shelf order.',
   'input.products は最大20商品。name は重複しない半角英小文字1〜16字、stock は0〜999の整数、fresh は真偽値です。今買える商品の名前だけを、棚の順番で配列にして返します。',
   'input.products 最多有 20 种商品。name 由 1 到 16 个小写英文字母组成，商品名不重复。stock 为 0 到 999 的整数，fresh 为布尔值。按货架原顺序返回目前可以买到的商品名数组。'),
  hint:L('재고가 하나 남은 상품과 유통기한이 지난 상품을 따로 시험해 보세요.','Try a last item and an expired one separately.','最後の1個と期限切れの商品を別々に試してみよう。','分别试试只剩一件的商品和已过期的商品。'),
  starter:'function solve(input) {\n  const shelf = input.products.filter(p => p.stock > 0);\n  return shelf.map(p => p.name);\n}\n',
  sample:{products:[{name:'apple',stock:1,fresh:true},{name:'candy',stock:5,fresh:false},{name:'milk',stock:0,fresh:true}]},
 },
 'school-sort':{
  contract:L(
   'input.scores는 최대 12명입니다. name은 첫 글자만 대문자인 서로 다른 영문 이름(1~16자), score는 0~100의 정수입니다. 높은 점수부터 이름 배열을 반환하세요. 동점은 이름의 알파벳순입니다.',
   'input.scores holds up to 12 students. Each unique name uses 1–16 English letters with just the first capitalized. score is an integer from 0 to 100. Return an array of names ranked by highest score, then alphabetically for ties.',
   'input.scores は最大12人。name は先頭だけ大文字で重複しない英字1〜16字、score は0〜100の整数です。得点の高い人から名前を配列で返し、同点は名前のアルファベット順にします。',
   'input.scores 最多有 12 人。name 由 1 到 16 个英文字母组成，只有首字母大写，姓名不重复。score 为 0 到 100 的整数。按分数从高到低返回姓名数组，同分时按姓名字母顺序排列。'),
  hint:L(
   'toSorted에서 비교 결과가 음수면 왼쪽 사람이 먼저예요. 점수 차가 0일 때는 두 이름을 비교해 보세요.',
   'A negative comparison in toSorted puts the left student first. When scores tie, compare the two names.',
   'toSorted の比較結果が負なら左の人が先。同点のときは2人の名前を比較してみよう。',
   'toSorted 的比较结果为负时，左边的人排在前面。分数相同时试着比较两人的姓名。'),
  starter:'function solve(input) {\n  const ranked = input.scores.toSorted((a, b) => a.score - b.score);\n  return ranked.map(row => row.name);\n}\n',
  sample:{scores:[{name:'Zed',score:80},{name:'Ari',score:80},{name:'Nari',score:94}]},
 },
 'bookstore-invoice':{
  contract:L(
   'input.items는 최대 12개 항목입니다. quantity(0~100)와 unit(0~100,000)은 정수예요. 상품 합계 subtotal, 할인액 discount, 과세 금액 taxBase, 원 미만을 버린 세금 tax, 최종 청구액 total을 담은 객체를 반환하세요. 빈 주문도 계산합니다.',
   'input.items holds up to 12 lines. quantity (0–100) and unit (0–100,000) are integers. Return {subtotal, discount, taxBase, tax, total}. taxBase is the taxable amount. Round tax down to whole won. Handle an empty order too.',
   'input.items は最大12行。quantity は0〜100、unit は0〜100,000の整数。小計 subtotal、割引額 discount、課税額の基準 taxBase、端数切り捨ての税額 tax、請求額 total を持つオブジェクトを返します。空の注文も扱います。',
   'input.items 最多有 12 行。quantity 是 0 到 100 的整数，unit 是 0 到 100,000 的整数。返回包含小计 subtotal、折扣额 discount、计税金额 taxBase、向下取整的税额 tax 和应付金额 total 的对象。也要处理空订单。'),
  hint:L(
   '쿠폰을 적용할 수 있는 첫 금액과 바로 1원 전을 비교하세요. 세금을 계산할 때 어느 금액을 썼나요?',
   'Compare the first eligible bill with one won less. Which amount did you use to calculate the tax?',
   'クーポンが使える最低額と1ウォン少ない額を比較しよう。どの金額に税金を掛けましたか？',
   '比较刚好能用券的金额与少一韩元的金额。计算税额时用了哪个金额？'),
  starter:'function solve(input) {\n  const subtotal = input.items.reduce((sum, row) => sum + row.quantity * row.unit, 0);\n  const discount = 0;\n  const taxBase = subtotal;\n  const tax = Math.floor(taxBase / 10);\n  return { subtotal, discount, taxBase, tax, total: taxBase + tax };\n}\n',
  sample:{items:[{quantity:2,unit:7000},{quantity:1,unit:1000}]},
 },
};

const record=(v:unknown):v is Record<string,unknown>=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const count=(v:unknown,max:number)=>typeof v==='number'&&Number.isInteger(v)&&v>=0&&v<=max;
export function validShopInput(id:ShopId,input:Record<string,unknown>):boolean{
 if(id==='bookstore-invoice')return Array.isArray(input.items)&&input.items.length<=12
  &&input.items.every(row=>record(row)&&count(row.quantity,100)&&count(row.unit,100000));
 const market=id==='market-filter',rows=market?input.products:input.scores;
 if(!Array.isArray(rows)||rows.length>(market?20:12))return false;
 const names=new Set<string>();
 return rows.every(row=>{
  if(!record(row)||typeof row.name!=='string'||names.has(row.name))return false;
  names.add(row.name);
  return market
   ?/^[a-z]{1,16}$/.test(row.name)&&count(row.stock,999)&&typeof row.fresh==='boolean'
   :/^[A-Z][a-z]{0,15}$/.test(row.name)&&count(row.score,100);
 });
}

export function shopExpected(id:ShopId,input:Record<string,CodeValue>):CodeValue{
 if(id==='market-filter')return (input.products as Product[]).filter(p=>p.stock>0&&p.fresh).map(p=>p.name);
 if(id==='school-sort')return [...input.scores as Score[]].sort((a,b)=>b.score-a.score||(a.name<b.name?-1:a.name>b.name?1:0)).map(p=>p.name);
 const subtotal=(input.items as InvoiceItem[]).reduce((sum,row)=>sum+row.quantity*row.unit,0);
 const discount=subtotal>=15000?2000:0,taxBase=subtotal-discount,tax=Math.floor(taxBase/10);
 return {subtotal,discount,taxBase,tax,total:taxBase+tax};
}

export function isInvoice(value:unknown):value is Invoice{
 return record(value)&&['subtotal','discount','taxBase','tax','total'].every(k=>typeof value[k]==='number'&&Number.isFinite(value[k]));
}

export function shopDiagnosis(id:ShopId,input:Record<string,CodeValue>,want:CodeValue,actual:CodeValue):Localized{
 const hint=shopCodeSpecs[id].hint;
 if(id==='bookstore-invoice'){
  if(!isInvoice(actual)||!isInvoice(want))return L(
   '영수증의 숫자 다섯 개를 모두 반환했나요?','Did you return all five numbers on the receipt?',
   '領収書の5つの数値を全部返しましたか？','收据上的五个数字都返回了吗？');
  if(actual.subtotal!==want.subtotal)return L('수량이 0이거나 두 개 이상인 줄을 다시 보세요.','Check lines with zero or multiple copies.','数量が0や2以上の行を確認しよう。','检查数量为零或多件的行。');
  if(actual.discount!==want.discount)return hint;
  if(actual.taxBase!==want.taxBase)return L('쿠폰으로 내지 않은 금액에도 세금을 붙였나요?','Is the shop taxing the part paid by the coupon?','クーポン分にも課税していませんか？','优惠券抵扣的部分也被征税了吗？');
  if(actual.tax!==want.tax)return L('세금에서 1원 미만은 버려야 해요.','Drop fractions of a won when computing tax.','税額の1ウォン未満は切り捨てます。','计算税额时要舍去不足一韩元的部分。');
  return L('청구액은 할인된 금액과 세금의 합이에요. 필드 이름도 확인해요.','Add tax to the discounted amount. Check the field names, too.','割引後の金額に税金を足します。項目名も確認しよう。','应付金额是折后金额加上税额。也要检查字段名。');
 }
 if(!Array.isArray(actual)||!actual.every(v=>typeof v==='string'))return L(
  '이름만 담은 배열을 반환하세요. 결과가 없으면 빈 배열이에요.','Return an array of names only, or an empty array when there are none.',
  '名前だけの配列を返します。該当がなければ空の配列です。','只返回名称数组，没有结果时返回空数组。');
 if(id==='market-filter'){
  const rows=input.products as Product[];
  if(rows.some(p=>p.stock===0&&actual.includes(p.name)))return L('품절인 상품이 아직 매대에 있어요.','An item with no stock is still on the shelf.','売り切れの商品がまだ棚にあります。','缺货商品仍在货架上。');
  if(rows.some(p=>!p.fresh&&actual.includes(p.name)))return L('남아 있는 상품도 유통기한이 지날 수 있어요.','Some items are in stock but past their use-by date.','在庫があっても期限切れの商品があります。','有库存的商品也可能已经过期。');
  if(rows.some(p=>p.stock===1&&p.fresh&&!actual.includes(p.name)))return L('마지막 한 개도 살 수 있어야 해요.','Customers should be able to buy the last one.','最後の1個も買えるようにしよう。','剩最后一个时也应该能买。');
  return L('매대 순서대로 한 상품당 이름 하나만 반환하세요.','Keep shelf order and return one name per available product.','棚の順番で、買える商品ごとに名前を1つ返そう。','按货架顺序返回可售商品名，每种商品只出现一次。');
 }
 const scores=input.scores as Score[];
 if(actual.length!==scores.length||new Set(actual).size!==scores.length||!scores.every(row=>actual.includes(row.name)))
  return L('한 명당 이름을 한 번씩만 넣어 주세요.','List every student exactly once.','一人の名前を1回ずつ入れてください。','每个学生的名字都应出现且只出现一次。');
 const points=actual.map(name=>scores.find(row=>row.name===name)!.score);
 if(points.some((score,i)=>i>0&&points[i-1]<score))return L('낮은 점수가 높은 점수보다 위에 있어요.','A lower score is ahead of a higher one.','低い点数が高い点数よりも上にあります。','低分排在了高分前面。');
 return hint;
}
