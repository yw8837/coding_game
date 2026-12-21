import type {Language} from './translations.ts';

const copy={
 ko:['테스트 장바구니','비우기'],
 en:['Test basket','Clear'],
 ja:['テスト用カート','空にする'],
 zh:['试用购物车','清空'],
} as const;

/** Native controls only. A styled rectangle does not make an order possible. */
export function orderControl(el:Element):boolean {
 return el.matches('button:not(:disabled),input[type=button]:not(:disabled)')&&
  !el.closest('[inert],[aria-disabled="true" i]');
}

/**
 * This is a one-item trial in the phone, never a game order. The isolated
 * preview has no script privileges and the grader sees only the original HTML.
 * The bottom of the iframe stays on screen even when the phone pans to a card.
 */
export function attachTestBaskets(doc:Document,language:Language,selected:number){
 const cards=doc.querySelectorAll('.menu-card');
 if(cards.length!==3||!('popover' in doc.body))return;
 const [title,clear]=copy[language];
 cards.forEach((card,index)=>{
  const order=card.querySelector('.order-button');
  const name=card.querySelector('h2')?.textContent?.trim();
  const price=card.querySelector('strong')?.textContent?.trim();
  const id='mono-test-basket-'+index;
  if(!order||!name||!orderControl(order)||order.hasAttribute('popovertarget')||doc.getElementById(id))return;
  const basket=doc.createElement('div');
  basket.id=id;
  basket.setAttribute('popover','auto');
  basket.setAttribute('role','status');
  basket.style.cssText='position:fixed;inset:auto 12px 10px;margin:0 auto;width:auto;padding:10px 12px;border:1px solid #617c66;border-radius:10px;color:#fbfcf4;background:#203d30;box-shadow:0 4px 18px #17322633;font:600 15px/1.4 sans-serif;text-align:left;overflow:hidden';
  const reset=doc.createElement('button');
  reset.type='button';
  reset.setAttribute('popovertarget',id);
  reset.setAttribute('popovertargetaction','hide');
  reset.style.cssText='float:right;margin-left:8px;border:1px solid #abc4ac;border-radius:6px;background:#f6f2e5;color:#284533;padding:0 10px;font:600 13px sans-serif;min-height:44px;min-width:44px;cursor:pointer';
  reset.textContent=clear;
  const caption=doc.createElement('small');
  caption.style.cssText='display:block;color:#f6d896;font:600 12px/1.7 sans-serif';
  caption.textContent=title+(price?' · '+price:'');
  const line=doc.createElement('div');
  line.style.cssText='overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
  line.textContent='1 × '+name;
  for(const child of [reset,caption,line])basket.appendChild(child);
  doc.body.appendChild(basket);
  order.setAttribute('popovertarget',id);
  // The other two cards are outside the phone's panned view. Keep Tab on the chosen drink.
  if(index!==selected)order.setAttribute('tabindex','-1');
 });
}
