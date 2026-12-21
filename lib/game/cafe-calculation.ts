/** Keep the four saved check names stable while checking fresh prices and counts. */
export const CAFE_CALCULATION_CASES:ReadonlyArray<ReadonlyArray<readonly [number,number]>>=[
 [[4500,3],[1800,4],[7100,7]],
 [[5000,2],[2300,5],[5000,12]],
 [[4500,0],[0,4],[7100,0]],
 [[5500,1],[1800,1],[7100,6]],
];

export type CheckedOrder={price:number;quantity:number};
export function knownCounterOrder(price:number,quantity:number){
 return CAFE_CALCULATION_CASES.some(group=>group.some(([p,q])=>p===price&&q===quantity));
}

// Keep the existing save format. Never round a near miss into the expected total.
export function checkoutAmount(value:number){
 return Number.isInteger(value)&&Number.isSafeInteger(value)
  ? value.toLocaleString('en-US') : String(value);
}

export function checkoutDetail(price:number,quantity:number,value:number){
 return checkoutAmount(price)+' × '+quantity+' · 실제 결과: '+checkoutAmount(value)+'원';
}

/** Old saves store the failing input in the detail, while the name is a fixed
 * example for the whole group. Match only known test orders from that group. */
export function checkedOrderDetail(detail:string|undefined,index:number){
 const match=/^([\d.,\s]+) × (\d+) · 실제 결과: ([-+\d.,eE\s]+)원$/.exec(detail??'');
 if(!match)return null;
 const price=Number(match[1].replace(/[^0-9]/g,'')),quantity=Number(match[2]);
 if(!CAFE_CALCULATION_CASES[index]?.some(([p,q])=>p===price&&q===quantity))return null;
 return {order:{price,quantity},name:checkoutAmount(price)+' × '+quantity+' = '+checkoutAmount(price*quantity)+' ₩',
  detail:'실제 결과: '+match[3]+'원'};
}
