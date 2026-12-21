import {orderControl} from './menu-basket.ts';

/** The content area excludes the parent's padding. This is where percentages resolve. */
export type MenuRoom={available:number;grid:number;left:number;right:number;start:number;end:number};
export type MenuIssue='overflow'|'hidden'|'target'|'overlap'|'row'|'narrow'|null;

export function menuRoom(grid:Element|null,win:Window):MenuRoom|null {
 const parent=grid?.parentElement;
 if(!grid||!parent)return null;
 const style=win.getComputedStyle(parent);
 const bounds=grid.getBoundingClientRect();
 const left=parseFloat(style.paddingLeft)||0,right=parseFloat(style.paddingRight)||0;
 return {
  available:Math.max(0,Math.round(parent.clientWidth-left-right)),
  grid:Math.round(bounds.width),
  start:Math.round(bounds.left),end:Math.round(bounds.right),
  left:Math.round(left),right:Math.round(right),
 };
}

/** Read the customer's page, including clipping by wrappers inside the viewport. */
export function legible(el:Element,win:Window,width:number):boolean {
 const box=el.getBoundingClientRect();
 // Chromium can report a 44px control as 43.988px at fractional zoom.
 if(box.width<43.5||box.height<19.5||box.left< -1||box.right>width+1||box.top< -1)return false;
 for(let node:Element|null=el;node;node=node.parentElement){
  const st=win.getComputedStyle(node);
  if(st.display==='none'||st.visibility==='hidden'||Number(st.opacity)===0||st.contentVisibility==='hidden')return false;
  if(node===el)continue;
  const clipsX=st.overflowX==='hidden'||st.overflowX==='clip';
  const clipsY=st.overflowY==='hidden'||st.overflowY==='clip';
  if(!clipsX&&!clipsY)continue;
  const outer=node.getBoundingClientRect();
  if(clipsX&&(box.left<outer.left-1||box.right>outer.right+1))return false;
  if(clipsY&&(box.top<outer.top-1||box.bottom>outer.bottom+1))return false;
 }
 return true;
}

type Rect=Pick<DOMRect,'left'|'right'|'top'|'bottom'>;
export function overlap(rects:Rect[]):boolean{
 return rects.some((a,i)=>rects.slice(i+1).some(b=>
  Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&
  Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1));
}

export function menuIssue(cards:Element[],buttons:Element[],win:Window,width:number,overflow:boolean):MenuIssue {
 if(overflow)return 'overflow';
 if(cards.length!==3||buttons.length!==3)return 'hidden';
 const labels=cards.map(card=>card.querySelector<Element>('h2'));
 if(!cards.every(card=>legible(card,win,width))||
    !labels.every((el):el is Element=>!!el&&!!el.textContent?.trim()&&legible(el,win,width)))return 'hidden';
 if(buttons.some(el=>!legible(el,win,width)||el.getBoundingClientRect().height<43.5||
     win.getComputedStyle(el).pointerEvents==='none'||!orderControl(el)))return 'target';
 if(overlap([...buttons,...labels].map(el=>el.getBoundingClientRect())))return 'overlap';
 if(width>600){
  const boxes=cards.map(el=>el.getBoundingClientRect());
  if(!boxes.every(b=>Math.abs(b.top-boxes[0].top)<2))return 'row';
  if(boxes.some(b=>b.width<149.5))return 'narrow';
 }
 return null;
}
