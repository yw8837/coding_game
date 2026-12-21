import {attachTestBaskets} from './menu-basket.ts';
import {isCafeName} from './cafe-name.ts';
import {legible,menuIssue,menuRoom,type MenuIssue,type MenuRoom} from './menu-geometry.ts';
import type {Check,Files} from './engine.ts';
import {MISSIONS} from './content.ts';
import type {Language} from './translations.ts';

function safeHtml(html:string,language:Language,trial?:{drink:number}):string {
 const doc=new DOMParser().parseFromString(html,'text/html');
 doc.querySelectorAll('script,iframe,object,embed,link,meta,base,form,video,audio,source,animate,animateMotion,animateTransform,set').forEach(el=>el.remove());
 doc.querySelectorAll('*').forEach(el=>{for(const attr of Array.from(el.attributes)){if(/^on/i.test(attr.localName)||['src','srcset','href','action','formaction'].includes(attr.localName.toLowerCase()))el.removeAttribute(attr.name);}});
 // Learner-authored text must match the saved source in every UI language.
 // Translating only the rendered page hides the relationship between HTML and output.
 if(trial)attachTestBaskets(doc,language,trial.drink);
 return doc.body.innerHTML;
}

export function previewDocument(files:Files,language:Language='ko',trial?:{drink:number}):string {
 const css=(files['style.css']??'').replace(/<\/style/gi,'<\\/style');
 return '<!doctype html><html lang="'+language+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:; font-src \'none\'; form-action \'none\'; base-uri \'none\'"><style>'+css+'</style></head><body>'+safeHtml(files['index.html']??'',language,trial)+'</body></html>';
}

export type MenuBox={left:number;top:number;width:number;height:number;name:string};
type Measurement={room:MenuRoom|null;issue:MenuIssue;overflow:boolean;cards:number;visible:boolean;row:boolean;scrollWidth:number;title:boolean;colors:string[];width:number;menuTop:number|null;heading:{top:number;height:number}|null;boxes:MenuBox[]};
function measure(files:Files,width:number,language:Language):Promise<Measurement>{return new Promise((resolve,reject)=>{
 const frame=document.createElement('iframe');
 frame.setAttribute('sandbox','allow-same-origin');
 frame.setAttribute('aria-hidden','true');frame.tabIndex=-1;
 frame.style.cssText=`position:fixed;left:-12000px;top:0;width:${width}px;height:1600px;border:0;visibility:hidden;pointer-events:none;`;
 let ended=false;const timer=window.setTimeout(()=>finish(undefined,new Error('페이지 측정 시간이 초과됐어요. HTML/CSS를 확인해 주세요.')),3000);
 const finish=(result?:Measurement,err?:Error)=>{if(ended)return;ended=true;clearTimeout(timer);frame.remove();if(err)reject(err);else resolve(result!);};
 frame.onload=()=>{try{const doc=frame.contentDocument;if(!doc)throw new Error('미리보기를 읽을 수 없습니다.');const win=frame.contentWindow!;const cards=Array.from(doc.querySelectorAll('.menu-card'));const buttons=Array.from(doc.querySelectorAll('.order-button'));
  const boxes=cards.map(el=>el.getBoundingClientRect());
  const scrollWidth=Math.max(doc.documentElement.scrollWidth,doc.body.scrollWidth);
  const overflow=scrollWidth>width+1;
  const heading=doc.querySelector('h1');
  const titleBox=heading?.getBoundingClientRect();
  const issue=menuIssue(cards,buttons,win,width,overflow);
  finish({
   width,overflow,scrollWidth,issue,room:menuRoom(doc.querySelector('.menu-grid'),win),
   menuTop:boxes.length?Math.min(...boxes.map(box=>box.top)):null,
   heading:titleBox&&titleBox.height>0?{top:titleBox.top,height:titleBox.height}:null,
   boxes:boxes.map((box,index)=>({left:box.left,top:box.top,width:box.width,height:box.height,name:cards[index].querySelector('h2')?.textContent?.trim()??''})),
   colors:buttons.map(el=>win.getComputedStyle(el).backgroundColor),
   title:!!heading&&legible(heading,win,width)&&isCafeName(heading.textContent??''),
   cards:cards.length,visible:!issue||issue==='row'||issue==='narrow',row:width>600&&!issue,
  });
 }catch(e){finish(undefined,e as Error);}};
 frame.srcdoc=previewDocument(files,language);document.body.appendChild(frame);
});}

// The phone and comparison read the same draft. Keep only the latest source pair,
// sharing its in-flight measurement without retaining an editing history.
export type CafePhoneWidth=320|360|414;
let menuInspection:{html:string;css:string;language:Language;phoneWidth:CafePhoneWidth;result:Promise<MenuInspection>}|undefined;
export type MenuInspection={overflow:number;visible:boolean;row:boolean;phone:Measurement;desktop:Measurement};
export function inspectMenu(html:string,css:string,language:Language='ko',phoneWidth:CafePhoneWidth=360):Promise<MenuInspection>{
 if(menuInspection?.html===html&&menuInspection.css===css&&menuInspection.language===language&&menuInspection.phoneWidth===phoneWidth)return menuInspection.result;
 const files={'index.html':html,'style.css':css};
 const result=Promise.all([measure(files,phoneWidth,language),measure(files,1024,language)]).then(([phone,desktop])=>({
  overflow:phone.overflow?phone.scrollWidth-phone.width:0,
  visible:phone.visible,
  row:desktop.row&&desktop.visible&&!desktop.overflow,
  phone,desktop,
 }));
 menuInspection={html,css,language,phoneWidth,result};
 void result.catch(()=>{if(menuInspection?.result===result)menuInspection=undefined;});
 return result;
}

function layoutDetail(screen:Measurement,desktop:boolean):string {
 switch(screen.issue){
  case 'overflow':return desktop?'PC에서도 메뉴가 화면 오른쪽으로 잘려요. 넓은 화면에서 세 음료가 한 줄에 들어오는지 확인해 보세요.':'휴대폰에서 메뉴가 화면 오른쪽으로 잘려요. 옆으로 밀지 않고 세 음료를 볼 수 있어야 해요.';
  case 'narrow':return 'PC에서 카드가 너무 좁아요. 한 줄에 세 장, 카드마다 너비가 150px 이상 필요해요.';
  case 'row':return 'PC에서는 메뉴를 세 열로 유지해 주세요.';
  case 'overlap':return '음료 이름이나 주문 버튼이 서로 겹쳐요. 세 음료를 따로 주문할 수 있게 배치해 보세요.';
  case 'target':return '세 주문 버튼을 모두 누를 수 있게 해 주세요. 각 버튼의 너비와 높이는 44px 이상이어야 해요.';
  case 'hidden':return '메뉴 3개의 이름과 주문 버튼을 모두 보이게 해 주세요. 주문 버튼 높이는 44px 이상이어야 해요.';
  default:return desktop?'PC에서 세 메뉴가 같은 줄에 있습니다.':`화면 360px / 콘텐츠 ${screen.scrollWidth}px · 메뉴 ${screen.cards}개`;
 }
}

export async function checkLayout(files:Files,targetColor?:string,language:Language='ko'):Promise<Check[]>{
 try{const [mobile,desktop]=await Promise.all([measure(files,360,language),measure(files,1024,language)]);return [
  {name:MISSIONS[0].checkNames[0],passed:mobile.title&&desktop.title,detail:mobile.title&&desktop.title?'HTML의 큰 제목에 카페 이름이 표시돼요.':'손님 휴대폰에 부탁받은 가게 이름이 보이지 않아요. 화면의 간판을 확인해 보세요.'},
  {name:MISSIONS[0].checkNames[1],passed:!mobile.issue,detail:layoutDetail(mobile,false)},
  {name:MISSIONS[0].checkNames[2],passed:!desktop.issue,detail:layoutDetail(desktop,true)},
 ...(targetColor?[{name:'선택한 버튼 색상',passed:mobile.colors.length===3&&desktop.colors.length===3&&[...mobile.colors,...desktop.colors].every(c=>c===targetColor),detail:'모든 주문 버튼의 실제 배경색을 확인합니다.'}]:[]),
 ];}catch(e){return [...MISSIONS[0].checkNames,...(targetColor?['선택한 버튼 색상']:[])].map(name=>({name,passed:false,detail:(e as Error).message}));}
}
