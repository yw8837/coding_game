/** The same customer's ticket is priced at the counter and sent to the kitchen. */
export const CAFE_TICKET={item:'아메리카노',quantity:3,price:4500} as const;

export function receiptGoal(stage:string,prepared:number,customer?:{price:number;quantity:number}){
 const order=stage==='serve'&&customer?customer:CAFE_TICKET;
 return {price:order.price,requested:order.quantity,prepared:stage==='serve'||stage==='inspect'?prepared:order.quantity,total:order.price*order.quantity};
}
export function menuFromResponse(data:unknown):{name:string;price:number}[]{
 if(!Array.isArray(data))return [];
 return data.filter((item):item is {name:string;price:number}=>!!item&&typeof item==='object'&&typeof item.name==='string'&&typeof item.price==='number'&&Number.isFinite(item.price)).map(item=>({name:item.name,price:item.price}));
}
