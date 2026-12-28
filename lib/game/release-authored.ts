import {authoredDiagnostic} from './authored-diagnostic.ts';
import {authoredWidthFailure,cssSourceSpan,type AuthoredLayoutRule,type SourceSpan} from './authored-css-layout.ts';
import authoredRuntime from '../../desktop/authored-runtime.json' with {type:'json'};
export const AUTHORED_RUNTIME=authoredRuntime.source;
export const AUTHORED_RUNTIME_SHA256=authoredRuntime.sha256;
import {parseReleaseProduct,RELEASE_PROJECT_START,type ReleaseProduct} from './release-product.ts';
import {applyListRules} from './project-list.ts';

export type AuthoredFormat='website'|'webapp';
export type AuthoredLanguage='ko'|'en'|'ja'|'zh';
export type AuthoredAsset={name?:string;dataUrl:string;alt?:string};
export const MAX_IMAGE_DATA_TOTAL=480000;
export const MAX_ASSETS_SOURCE=500000;
export const MAX_ASSETS=3;
export const MAX_AUTHORED_HTML_BYTES=512*1024;
const EXPORT_LIMIT_DIAGNOSTIC='The HTML, CSS and photos exceed the portable export limit. Import smaller images or use fewer repeated photos.';
export const AUTHORED_NONCE='codeshift-authored-v1';
export const AUTHORED_CSP=`default-src 'none'; script-src 'nonce-${AUTHORED_NONCE}'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'`;
const escape=(value:string)=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const safeText=(value:unknown,max:number):value is string=>typeof value==='string'&&value.length<=max&&!/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(value);
const object=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value);

/** Explicit opt-in only. An absent format retains byte-for-byte legacy interpretation. */
export function authoredProjectFormat(files:Record<string,string>):AuthoredFormat|null{
 try{const data=JSON.parse(files['project.json']);return object(data)&&['website','webapp'].includes(String(data.format))?data.format as AuthoredFormat:null;}catch{return null;}
}
const START_WORDS={ko:{title:'내 프로젝트',body:'여기에 나만의 소개를 써 주세요.'},en:{title:'My project',body:'Write your own introduction here.'},ja:{title:'私のプロジェクト',body:'ここに自分の紹介を書いてください。'},zh:{title:'我的项目',body:'在这里写下你自己的介绍。'}};
// Stored as the player's editable style.css at creation, never injected into existing work.
const PORTFOLIO_STYLE=`body {
  margin: 0;
  background: #f5efe1;
  color: #1c3739;
  font-family: system-ui, sans-serif;
  line-height: 1.5;
}
.portal {
  width: 100%;
  max-width: 880px;
  margin: 0 auto;
  padding: 18px;
  border-top: 5px solid #b74c2c;
  overflow-wrap: anywhere;
}
h1 {
  margin: 0;
  padding-bottom: 10px;
  border-bottom: 3px double #1c3739;
  font-family: Georgia, serif;
  font-size: clamp(28px, 6vw, 48px);
  line-height: 1.15;
}
p { margin: 10px 0; }
[data-app="catalog"], ul {
  display: grid;
  gap: 12px;
  margin: 16px 0;
  padding: 0;
  list-style: none;
}
details, ul > li {
  min-width: 0;
  padding: 13px 15px;
  background: #fffdf7;
  border: 1px solid #d5ccbb;
  border-left: 4px solid #b74c2c;
  box-shadow: 0 2px 0 #e1d8c6;
}
summary, strong { font-weight: 750; line-height: 1.35; }
summary { cursor: pointer; }
summary:hover, summary:focus-visible { color: #993b20; text-decoration: underline; }
details p, li p { font-size: 15px; }
small {
  display: block;
  padding-top: 8px;
  border-top: 1px dashed #b7a88c;
  color: #874026;
  font-weight: 650;
}
@media (min-width: 680px) {
  .portal { padding: 32px; }
  [data-app="catalog"], ul { grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: start; }
}
`;

const PORTFOLIO_FORM_STYLE=`
label { display: block; min-width: 0; font-weight: 650; font-size: 14px; }
input, select, textarea {
  width: 100%;
  min-width: 0;
  padding: 7px 9px;
  font-size: 16px;
  font-family: inherit;
  color: #1c3739;
  background: #fffdf7;
  border: 1px solid #697a76;
  border-radius: 4px;
}
[data-app="items"] > label {
  display: grid;
  grid-template-columns: 6.8em minmax(0, 1fr);
  align-items: center;
  margin: 8px 0;
}
[data-app="items"] > p { margin: 8px 0; font-size: 14px; font-weight: 650; }
[data-app="items"] ul { margin-top: 8px; }
[data-app="inquiry"] { margin-top: 26px; border-top: 3px double #1c3739; }
h2 { margin: 14px 0 8px; font-family: Georgia, serif; }
textarea { display: block; margin: 6px 0 10px; min-height: 90px; }
button {
  padding: 10px 18px;
  color: #fffdf7;
  background: #1c4544;
  border: 0;
  border-radius: 4px;
  cursor: pointer;
  font-size: 16px;
}
button:hover { background: #993b20; }
`;

export function authoredStartFiles(format:AuthoredFormat,language:AuthoredLanguage='ko',start:'blank'|'portfolio'='blank'):Record<string,string>{
 const words=START_WORDS[language];
 // The first decision is about what the visitor will see. A website uses a
 // paragraph or a photo. A portfolio app reads the editable JSON description.
 const intro=start==='blank'?'<p>'+words.body+'</p>':format==='website'
  ?'<p></p>\n    <section data-app="catalog"></section>'
  :'<section data-app="intro"></section>';
 return {'index.html':`<!doctype html>\n<html lang="${language}">\n<head>\n  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1">\n  <title>${words.title}</title>\n  <link rel="stylesheet" href="style.css">\n</head>\n<body>\n  <main class="portal">\n    <h1>${words.title}</h1>\n    ${intro}\n${format==='webapp'?'    <section data-app="items"></section>\n    <section data-app="inquiry"></section>\n':''}  </main>\n</body>\n</html>\n`,'style.css':start==='portfolio'?PORTFOLIO_STYLE+(format==='webapp'?PORTFOLIO_FORM_STYLE:''):'body { margin: 0; font-family: system-ui, sans-serif; background: #f5f3ed; color: #24332d; }\n.portal { width: 100%; max-width: 960px; margin: 0 auto; padding: 24px; box-sizing: border-box; }\nh1 { color: #356553; }\np { line-height: 1.7; }\n','server.json':JSON.stringify({route:format==='webapp'?'/api/places':'/places',saveRequests:format==='webapp'},null,2)+'\n','project.json':JSON.stringify({...RELEASE_PROJECT_START,version:1,format,language},null,2)+'\n'};
}

/** Decode bytes without Node APIs so validation is identical in the client and evaluator. */
function dataBytes(base64:string):Uint8Array|null{
 if(!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(base64)||!base64)return null;
 const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/',out:number[]=[];
 for(let i=0;i<base64.length;i+=4){const a=alphabet.indexOf(base64[i]),b=alphabet.indexOf(base64[i+1]),c=alphabet.indexOf(base64[i+2]),d=alphabet.indexOf(base64[i+3]);out.push((a<<2)|(b>>4));if(c>=0)out.push(((b&15)<<4)|(c>>2));if(d>=0)out.push(((c&3)<<6)|d);}
 return new Uint8Array(out);
}
function pngDimensions(bytes:Uint8Array):{width:number;height:number}|null{
 if(bytes.length<45||![137,80,78,71,13,10,26,10].every((n,i)=>bytes[i]===n))return null;
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);let offset=8,width=0,height=0,hasData=false,chunks=0;
 while(offset+12<=bytes.length&&chunks++<1000){
  const size=view.getUint32(offset),name=String.fromCharCode(...bytes.slice(offset+4,offset+8)),end=offset+12+size;if(end>bytes.length||!/^[A-Za-z]{4}$/.test(name))return null;
  if(offset===8){if(name!=='IHDR'||size!==13)return null;width=view.getUint32(offset+8);height=view.getUint32(offset+12);if(!width||!height||width>4096||height>4096)return null;}
  else if(name==='IHDR')return null;
  if(name==='IDAT'&&size>0)hasData=true;
  if(name==='IEND')return size===0&&hasData?{width,height}:null;
  offset=end;
 }
 return null;
}
function jpegDimensions(bytes:Uint8Array):{width:number;height:number}|null{
 if(bytes.length<20||bytes[0]!==255||bytes[1]!==216||bytes.at(-2)!==255||bytes.at(-1)!==217)return null;
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);let position=2,width=0,height=0;
 const frames=new Set([192,193,194,195,197,198,199,201,202,203,205,206,207]);
 while(position+4<bytes.length){
  if(bytes[position++]!==255)return null;while(bytes[position]===255)position++;const marker=bytes[position++];
  if(marker===217)return null;if(marker===1||marker>=208&&marker<=215)continue;
  if(position+2>bytes.length)return null;const length=view.getUint16(position);if(length<2||position+length>bytes.length)return null;
  if(frames.has(marker)){if(length<8)return null;height=view.getUint16(position+3);width=view.getUint16(position+5);if(!width||!height||width>4096||height>4096)return null;}
  if(marker===218)return width&&height&&position+length<bytes.length-2?{width,height}:null;
  position+=length;
 }
 return null;
}

function webpDimensions(bytes:Uint8Array):{width:number;height:number}|null{
 if(bytes.length<30||![82,73,70,70].every((n,i)=>bytes[i]===n)||![87,69,66,80].every((n,i)=>bytes[8+i]===n))return null;
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);if(view.getUint32(4,true)+8!==bytes.length)return null;
 let width=0,height=0,hasFrame=false;
 for(let offset=12;offset+8<=bytes.length;){
  const name=String.fromCharCode(...bytes.slice(offset,offset+4)),size=view.getUint32(offset+4,true),payload=offset+8;
  if(size<1||payload+size>bytes.length)return null;
  if(name==='VP8 '){if(size<10||(bytes[payload]&1)!==0||bytes[payload+3]!==157||bytes[payload+4]!==1||bytes[payload+5]!==42)return null;width=view.getUint16(payload+6,true)&16383;height=view.getUint16(payload+8,true)&16383;hasFrame=true;}
  if(name==='VP8L'){if(size<5||bytes[payload]!==47)return null;const bits=view.getUint32(payload+1,true);width=(bits&16383)+1;height=((bits>>>14)&16383)+1;hasFrame=true;}
  if(name==='VP8X'){if(size!==10)return null;const w=bytes[payload+4]|bytes[payload+5]<<8|bytes[payload+6]<<16,h=bytes[payload+7]|bytes[payload+8]<<8|bytes[payload+9]<<16;if(w+1>4096||h+1>4096)return null;}
  offset=payload+size+(size%2);if(offset>bytes.length)return null;
 }
 return hasFrame&&width>=1&&height>=1&&width<=4096&&height<=4096?{width,height}:null;
}

export function validateAuthoredAssets(source:string|undefined):{valid:boolean;assets:Record<string,AuthoredAsset>;diagnostics:string[]}{
 const assets:Record<string,AuthoredAsset>={},bad=(message:string)=>({valid:false,assets:{},diagnostics:[message]});
 if(source===undefined)return {valid:true,assets,diagnostics:[]};
 if(!safeText(source,MAX_ASSETS_SOURCE))return bad('assets.json must fit within 500,000 characters.');
 let data:unknown;try{data=JSON.parse(source);}catch{return bad('assets.json must contain an image map.');}
 if(!object(data)||Object.keys(data).length>MAX_ASSETS)return bad('Import at most three images.');
 let total=0;
 for(const [id,asset] of Object.entries(data)){
  if(!/^[a-z][a-z0-9_-]{0,39}$/.test(id)||!object(asset)||!Object.keys(asset).every(key=>['name','dataUrl','alt'].includes(key))||!safeText(asset.dataUrl,MAX_IMAGE_DATA_TOTAL)||asset.name!==undefined&&!safeText(asset.name,160)||asset.alt!==undefined&&!safeText(asset.alt,240))return bad('Each image needs a short asset id and bounded name/alt text.');
  const match=/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(asset.dataUrl);if(!match)return bad('Images must be embedded PNG, JPEG or WebP data.');
  const bytes=dataBytes(match[2]);if(!bytes||bytes.length<12)return bad('The image data is incomplete.');
  const png=pngDimensions(bytes)!==null;
  const jpeg=jpegDimensions(bytes)!==null;
  const webp=webpDimensions(bytes)!==null;
  if(!(match[1]==='png'&&png||match[1]==='jpeg'&&jpeg||match[1]==='webp'&&webp))return bad('Image bytes do not match the declared image type.');
  if(png){const view=new DataView(bytes.buffer),width=view.getUint32(16),height=view.getUint32(20);if(!width||!height||width>4096||height>4096)return bad('Image dimensions must be between 1 and 4096 pixels.');}
  total+=asset.dataUrl.length;if(total>MAX_IMAGE_DATA_TOTAL)return bad('The combined image data is too large.');
  Object.defineProperty(assets,id,{value:asset as AuthoredAsset,enumerable:true});
 }
 return {valid:true,assets,diagnostics:[]};
}

const TAGS=new Set('html head body title meta link main header footer nav section article aside div span h1 h2 h3 h4 h5 h6 p strong em b i small blockquote pre code ul ol li dl dt dd figure figcaption img a br hr time address details summary'.split(' '));
const VOID=new Set(['meta','link','img','br','hr']);
const ATTRIBUTES=new Set(['id','class','title','lang','dir','role','aria-label','aria-labelledby','aria-describedby','aria-hidden','data-app','alt','src','width','height','loading','href','rel','charset','name','content','datetime','open']);
const textEntities=(value:string)=>value.replace(/&(#x[0-9a-f]+|#[0-9]+|amp|lt|gt|quot|apos|nbsp);/gi,(_,entity:string)=>{if(entity[0]==='#'){const n=entity[1].toLowerCase()==='x'?parseInt(entity.slice(2),16):parseInt(entity.slice(1),10);return n>0&&n<=0x10ffff?String.fromCodePoint(n):'';}return ({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '} as Record<string,string>)[entity.toLowerCase()];});
// Only player-written copy outside headings and navigation can introduce a catalog.
const STRUCTURAL_TEXT=new Set(['h1','h2','h3','h4','h5','h6','nav','a']);
type HtmlResult={valid:boolean;bodyHtml:string;title:string;text:string;introduction:string;widgets:Set<string>;diagnostics:string[];issueSpan?:SourceSpan};
/** Strict tokenization plus canonical serialization. No original markup reaches the browser. */
function passiveHtml(source:string,assets:Record<string,AuthoredAsset>):HtmlResult{
 let token:SourceSpan|undefined;
 const bad=(message:string):HtmlResult=>({valid:false,bodyHtml:'',title:'',text:'',introduction:'',widgets:new Set(),diagnostics:[message],issueSpan:token});
 if(!safeText(source,20000))return bad('index.html must fit within 20,000 characters.');
 let position=0,html='',title='',text='',introduction='',inHead=false,inTitle=false,bodySeen=false,bodyClosed=false;const stack:string[]=[],widgets=new Set<string>();
 while(position<source.length){
  if(source[position]!=='<'){
   const next=source.indexOf('<',position),end=next<0?source.length:next;
   const value=textEntities(source.slice(position,end));
   if(inTitle)title+=value;
   else if(!inHead){
    html+=escape(value);
    text+=value+' ';
    if(!stack.some(tag=>STRUCTURAL_TEXT.has(tag)))introduction+=value;
   }
   position=end;
   continue;
  }
  const marker=/^<\/?[a-z0-9-]+>?|^<!--/i.exec(source.slice(position));
  token={start:position,end:position+(marker?.[0].length??1)};
  if(source.startsWith('<!--',position)){const end=source.indexOf('-->',position+4);if(end<0)return bad('Close the HTML comment with -->.');position=end+3;continue;}
  const doctype=/^<!doctype\s+html\s*>/i.exec(source.slice(position));if(doctype){if(position!==source.search(/\S/))return bad('Place the HTML doctype at the start.');position+=doctype[0].length;continue;}
  const closing=/^<\/([a-z][a-z0-9]*)\s*>/i.exec(source.slice(position));
  if(closing){
   const tag=closing[1].toLowerCase(),open=stack.pop();
   token={start:position,end:position+closing[0].length};
   if(!open)return bad('No opening tag for </'+tag+'>.');
   if(open!==tag)return bad('Found </'+tag+'> while <'+open+'> is still open.');
   if(tag==='head')inHead=false;
   if(tag==='title')inTitle=false;
   if(tag==='body')bodyClosed=true;
   if(!['head','title','body','html'].includes(tag)&&!inHead)html+='</'+tag+'>';
   position+=closing[0].length;
   continue;
  }
  const start=/^<([a-z][a-z0-9]*)/i.exec(source.slice(position));if(!start)return bad('Use ordinary HTML tags; escape a literal < as &lt;.');const tag=start[1].toLowerCase();if(!TAGS.has(tag))return bad('Unsupported passive HTML tag: '+tag+'.');position+=start[0].length;
  const attrs:Record<string,string>={};let finished=false;
  while(position<source.length){const whitespace=/^\s*/.exec(source.slice(position))![0];position+=whitespace.length;const end=/^\/?\>/.exec(source.slice(position));if(end){if(end[0]==='/>'&&!VOID.has(tag))return bad('Use a closing tag for '+tag+'.');position+=end[0].length;finished=true;break;}
   if(!whitespace)return bad('Separate HTML attributes with spaces.');
   const attribute=/^([a-z][a-z0-9-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'`=<>]+)))?/i.exec(source.slice(position));
   if(!attribute)return bad('Use quoted HTML attribute values.');
   const name=attribute[1].toLowerCase(),value=textEntities(attribute[2]??attribute[3]??attribute[4]??'');
   if(!ATTRIBUTES.has(name)||Object.hasOwn(attrs,name)||value.length>240||/[\x00-\x1f\x7f]/.test(value)){
    token={start:position,end:position+name.length};
    return bad('Unsupported or duplicate HTML attribute: '+name+'.');
   }
   attrs[name]=value;position+=attribute[0].length;
  }
  if(!finished)return bad('Close the HTML tag with >.');
  if(attrs.id==='authored-app-data')return bad('The id authored-app-data is reserved for the game-provided app runtime.');
  if(tag==='head'){if(stack.at(-1)!=='html'||bodySeen)return bad('Put head before body.');inHead=true;}
  if(tag==='body'){if(bodySeen||stack.at(-1)!=='html')return bad('Use one body inside html.');bodySeen=true;}
  if(bodyClosed&&tag!=='html')return bad('Put content inside body.');
  if(['title','meta','link'].includes(tag)&&!inHead)return bad('Put title, meta and link inside head.');
  if(inHead&&!['head','title','meta','link'].includes(tag))return bad('Only passive metadata belongs in head.');
  if(tag==='title')inTitle=true;
  if(attrs['data-app']!==undefined){if(!['items','inquiry','catalog','intro'].includes(attrs['data-app'])||tag!=='section'||widgets.has(attrs['data-app']))return bad('Use one section per data-app value (intro, items, inquiry or catalog).');widgets.add(attrs['data-app']);}
  if(attrs.href!==undefined&&!(tag==='a'&&/^#[a-zA-Z][a-zA-Z0-9_-]{0,79}$/.test(attrs.href)||tag==='link'&&attrs.href==='style.css'&&attrs.rel==='stylesheet'))return bad('Links may point to a local section (#id), or the style.css stylesheet.');
  if(tag==='link'&&(attrs.rel!=='stylesheet'||attrs.href!=='style.css'))return bad('Use only <link rel="stylesheet" href="style.css">.');
  if(tag==='meta'&&!((attrs.charset??'').toLowerCase()==='utf-8'&&Object.keys(attrs).length===1||['viewport','description'].includes(attrs.name)&&safeText(attrs.content,240)&&Object.keys(attrs).every(key=>['name','content'].includes(key))))return bad('Only UTF-8, viewport and description metadata are supported.');
  if(attrs.src!==undefined){if(tag!=='img'||!/^asset:[a-z][a-z0-9_-]{0,39}$/.test(attrs.src))return bad('Images use src="asset:image-id" from assets.json.');const id=attrs.src.slice(6);if(!Object.hasOwn(assets,id))return bad('Image asset not found: '+id+'.');attrs.src=assets[id].dataUrl;if(!Object.hasOwn(attrs,'alt'))attrs.alt=assets[id].alt??'';}
  if(tag==='img'&&!attrs.src)return bad('Give the image an asset: source.');
  for(const key of ['width','height'])if(attrs[key]!==undefined&&!/^[1-9][0-9]{0,3}$/.test(attrs[key]))return bad('Image width and height must be positive pixels.');
  if(!VOID.has(tag))stack.push(tag);if(stack.length>32)return bad('HTML nesting is too deep.');
  if(!inHead&&!['html','body'].includes(tag))html+='<'+tag+Object.entries(attrs).map(([name,value])=>' '+name+'="'+escape(value)+'"').join('')+'>';
  if(html.length>MAX_AUTHORED_HTML_BYTES-20000)return bad('The rendered images and HTML are too large. Use each photo once, or import smaller images.');
 }
 if(stack.length){
  token={start:source.length,end:source.length};
  return bad('Close every HTML tag.');
 }
 token=undefined;
 // Body fragments also work, keeping standard HTML visible without mandatory boilerplate.
 const heading=/<h1(?:\s[^>]*)?>([\s\S]*?)<\/h1>/.exec(html);if(!heading)return bad('Add an <h1> with your own project title.');const headingText=textEntities(heading[1].replace(/<[^>]*>/g,'')).trim();
 if(!headingText||headingText.length>120)return bad('Use a project title of 1–120 characters.');
 return {valid:true,bodyHtml:html,title:headingText||title.trim(),text:text.trim(),introduction,widgets,diagnostics:[]};
}

const CSS_PROPERTIES=new Set('color background background-color font-family font-size font-weight font-style line-height letter-spacing text-align text-decoration text-transform white-space overflow-wrap word-break width max-width min-width height min-height max-height margin margin-top margin-right margin-bottom margin-left margin-block margin-inline padding padding-top padding-right padding-bottom padding-left padding-block padding-inline display flex flex-direction flex-wrap flex-grow flex-shrink flex-basis align-items align-content align-self justify-content gap row-gap column-gap grid-template-columns grid-template-rows grid-column grid-row border border-color border-width border-style border-top border-right border-bottom border-left border-radius box-shadow opacity box-sizing overflow overflow-x overflow-y list-style list-style-type object-fit object-position aspect-ratio cursor position top right bottom left inset z-index transform transform-origin vertical-align text-indent border-collapse border-spacing table-layout'.split(' '));
/** CSS is a grammar of selectors, declarations and bounded value tokens; no URL/string escapes. */
export function validateAuthoredCss(source:string):{valid:boolean;responsive:boolean;css:string;diagnostics:string[];issueSpan?:SourceSpan}{
 let token:SourceSpan|undefined;
 const bad=(message:string)=>({valid:false,responsive:false,css:'',diagnostics:[message],issueSpan:token&&cssSourceSpan(source,token)});
 if(!safeText(source,20000))return bad('style.css must fit within 20,000 characters.');
 const raw=source.replace(/\/\*[\s\S]*?\*\//g,'');
 const clean=raw.trim();if(!clean)return bad('Add CSS for your page.');
 let rules=0;
 const layout:AuthoredLayoutRule[]=[];
 function parseRules(input:string,minimumViewport=320,maximumViewport=Infinity,depth=0,offset=raw.length-raw.trimStart().length):string{
  if(depth>3)throw Error('Use at most three nested media queries.');
  let position=0,css='';
  while(position<input.length){
   const next=input.indexOf('{',position);
   const prefix=input.slice(position,next<0?undefined:next);
   token={start:offset+position+prefix.length-prefix.trimStart().length,end:offset+position+prefix.trimEnd().length};
   if(token.end<token.start)token.end=token.start;
   if(next<0)throw Error('Each CSS selector needs { declarations }.');
   const selector=input.slice(position,next).trim();let nesting=1,end=next+1;
   while(end<input.length&&nesting){if(input[end]==='{')nesting++;if(input[end]==='}')nesting--;end++;}
   if(nesting)throw Error('Close each CSS rule with }.');
   const inner=input.slice(next+1,end-1);
   if(selector.startsWith('@media')){
    const media=/^@media\s+\((min|max)-width\s*:\s*([1-9][0-9]{1,3})px\)$/.exec(selector);
    if(!media)throw Error('Media queries support (min-width: Npx) or (max-width: Npx).');
    css+=selector+' {\n'+parseRules(inner,media[1]==='min'?Math.max(minimumViewport,Number(media[2])):minimumViewport,media[1]==='max'?Math.min(maximumViewport,Number(media[2])):maximumViewport,depth+1,offset+next+1)+'}\n';
   }else{
    if(!selector||!/^[:.#a-zA-Z0-9_\s,>+*()\[\]="'-]+$/.test(selector)||selector.length>240)throw Error('Use simple HTML, class or id CSS selectors.');
    const selectorWithoutAttributes=selector.replace(/\[data-app=(?:"(?:intro|items|inquiry|catalog)"|'(?:intro|items|inquiry|catalog)')\]/g,'');
    if(/[\[\]="']/.test(selectorWithoutAttributes))throw Error('Only data-app attribute selectors for intro, items, inquiry or catalog are supported.');
    if(/[{}]/.test(inner))throw Error('Nested CSS belongs inside an @media query.');
    let declarations='';
    const dimensions:AuthoredLayoutRule['declarations']={};
    let cursor=offset+next+1;
    for(const declaration of inner.split(';')){
     const base=cursor;
     cursor+=declaration.length+1;
     if(!declaration.trim())continue;
     const match=/^\s*((?:--)?[a-z][a-z0-9-]*)\s*:\s*(.*?)\s*$/.exec(declaration);
     const start=base+declaration.length-declaration.trimStart().length;
     token={start,end:start+(match?.[1]??declaration.trim()).length};
     if(!match||!CSS_PROPERTIES.has(match[1])&&!/^--[a-z][a-z0-9-]{0,39}$/.test(match[1]))throw Error('Unsupported CSS property: '+(match?.[1]??declaration.trim())+'.');
     const [,key,value]=match;
     const end=base+declaration.trimEnd().length;
     token={start:end-value.length,end};
     if(!value||value.length>240||!/^[-#a-zA-Z0-9\s.,%()+*/"']+$/.test(value))throw Error('Use plain colors, sizes and layout values for '+key+'.');
     // Quoted font names are allowed; all other value tokens use the same closed grammar.
     const withoutStrings=value.replace(/"[^"]*"|'[^']*'/g,'font');
     if(/["']/.test(withoutStrings)||key!=='font-family'&&withoutStrings!==value)throw Error('Quoted strings are only supported in font-family.');
     const functions=[...withoutStrings.matchAll(/([a-zA-Z-]+)\s*\(/g)].map(m=>m[1].toLowerCase());
     if(functions.some(name=>!['rgb','rgba','hsl','hsla','min','max','minmax','clamp','repeat','calc','var','linear-gradient','radial-gradient','translate','translatex','translatey','scale','rotate'].includes(name)))throw Error('Unsupported CSS function in '+key+'.');
     let parentheses=0;
     for(const char of withoutStrings){if(char==='(')parentheses++;if(char===')'&&--parentheses<0)throw Error('Balance CSS parentheses.');}
     if(parentheses!==0)throw Error('Balance CSS parentheses.');
     if(['width','min-width','max-width','white-space'].includes(key))dimensions[key]={value,span:token};
     declarations+=key+': '+value+'; ';
    }
    layout.push({selector,min:minimumViewport,max:maximumViewport,declarations:dimensions});
    css+=selector+' { '+declarations+'}\n';rules++;if(rules>100)throw Error('Use at most 100 CSS rules.');
   }
   position=end;while(position<input.length&&/\s/.test(input[position]))position++;
  }
  return css;
 }
 let css='';try{css=parseRules(clean);}catch(error){return bad(error instanceof Error?error.message:'Check CSS rules.');}
 const failure=authoredWidthFailure(layout);
 return {valid:true,responsive:!failure,css,diagnostics:failure?['Use responsive widths (100%, auto, max-width) so narrow screens can fit the page.']:[],
  ...(failure?{issueSpan:cssSourceSpan(source,failure)}:{})};
}

/** Use only the canonical section from passiveHtml and escaped fields. No script for websites. */
function staticCatalog(html:string,items:ReleaseProduct['items']):string{
 const entries=items.map(row=>'<details><summary>'+escape(row.name)+'</summary><p>'+
  escape(row.detail)+'</p><small>'+escape(row.category)+'</small></details>').join('');
 return html.replace(/<section\b[^>]* data-app="catalog"[^>]*>/,tag=>tag+entries);
}

const listErrors={
 empty:'No items match these list rules.',
 missingSlot:'Add a catalog section or remove listRules.',
 extraSlot:'Use the items section in a web app instead of catalog.'
} as const;
export type AuthoredEvaluation={valid:boolean;authored:boolean;htmlValid:boolean;cssValid:boolean;responsive:boolean;assetsValid:boolean;projectValid:boolean;title:string;bodyHtml:string;hasCatalog:boolean;listIssue?:keyof typeof listErrors;css:string;diagnostics:string[];diagnosticByCheck:Partial<Record<"title"|"html"|"width"|"assets"|"items",string>>;
 sourceIssues:Partial<Record<'html'|'width',SourceSpan>>;
 storyIssue?:'title'|'body'|'description';
 renderedHtml:string;
 format:AuthoredFormat;product:ReleaseProduct;widgetsReady:boolean;previewWidgets:boolean};
export function validateAuthoredRelease(files:Record<string,string>,expectedFormat?:AuthoredFormat):AuthoredEvaluation{
 const format=expectedFormat??authoredProjectFormat(files)??'website',assets=validateAuthoredAssets(files['assets.json']),html=passiveHtml(files['index.html']??'',assets.assets),css=validateAuthoredCss(files['style.css']??'');
 let data:Record<string,unknown>={};try{const value=JSON.parse(files['project.json']);if(object(value))data=value;}catch{/* Report below. */}
 const {format:declaredFormat,version,language}=data;
 const parsed=parseReleaseProduct(files['project.json']);
 const product=parsed.listRules
  ?{...parsed.product,items:applyListRules(parsed.product.items,parsed.listRules,String(language))}
  :parsed.product;
 const catalog=html.widgets.has('catalog');
 const listIssue=parsed.listRules&&product.items.length===0?'empty'
  :format==='website'&&html.valid&&parsed.listRules&&!catalog?'missingSlot'
  :format==='webapp'&&catalog?'extraSlot':undefined;
 const projectValid=declaredFormat===format&&version===1&&parsed.valid&&!listIssue;
 const intro=html.widgets.has('intro');
 const missingDescription=format==='webapp'&&projectValid&&product.items.length>0&&!product.description;
 const starterTitles=[...Object.values(START_WORDS).map(words=>words.title),'Untitled'];
 const starterBodies=Object.values(START_WORDS).map(words=>words.body);
 // Catalogs were added after the original authored format. Preserve the
 // existing pass criteria for published freeform sites and studio snapshots.
 const body=format==='website'&&catalog
  ?html.introduction.replace(/[\p{Cf}\uFE00-\uFE0F]/gu,'')
  :html.text.replace(html.title,'');
 const ownText=starterBodies.reduce((text,placeholder)=>text.replaceAll(placeholder,''),body);
 const titleReady=html.valid&&!starterTitles.some(title=>title.toLowerCase()===html.title.toLowerCase());
 const authored=titleReady&&(ownText.trim().length>0||/<img\s/.test(html.bodyHtml)&&assets.valid||format==='webapp'&&parsed.authored);
 const storyIssue=authored?undefined:!titleReady?'title':missingDescription?'description':'body';
 const sourceIssues={html:html.issueSpan,width:css.issueSpan};
 const hasAppSections=html.widgets.has('items')&&html.widgets.has('inquiry');
 const widgetsReady=format==='website'||hasAppSections&&parsed.authored;
 // Let the player try the selected shops while drafting their introduction.
 // Empty or invalid lists never start the app. Shipping still requires the writing.
 const previewWidgets=format==='webapp'&&hasAppSections&&projectValid&&
  (parsed.authored||intro&&product.kind==='portfolio'&&missingDescription);

 // Only the rendered copy receives generated text. Keep the source untouched
 // for undo, saved builds, and studio tasks that require player-written markup.
 let bodyHtml=html.bodyHtml;
 if(authored){
  // A photo or a working app can be a complete introduction. Do not print
  // the untouched writing prompt with it, or alter any later paragraphs.
  bodyHtml=bodyHtml.replace(/^(\s*<main class="portal">\s*<h1>[^<]*<\/h1>\s*)<p>([^<]*)<\/p>/,
   (line,prefix,body)=>starterBodies.includes(body)?prefix:line);
 }
 if(intro&&projectValid&&product.description){
  bodyHtml=bodyHtml.replace(/<section\b[^>]* data-app="intro"[^>]*>/,tag=>tag+'<p>'+escape(product.description)+'</p>');
 }
 if(format==='website'&&catalog&&projectValid)bodyHtml=staticCatalog(bodyHtml,product.items);
 const exportFits=new TextEncoder().encode(bodyHtml+css.css+JSON.stringify(product)).byteLength<=MAX_AUTHORED_HTML_BYTES-12000;
 const limitError=exportFits?undefined:EXPORT_LIMIT_DIAGNOSTIC;
 const projectError=projectValid?undefined:listIssue?listErrors[listIssue]:'project.json needs version 1, format, language and the supported project fields.';
 const storyError=authored?undefined:'Write your own title and some body content, or add your own photo.';
 const widgetError=widgetsReady?undefined:'Web apps need authored items and sections with data-app="items" and data-app="inquiry".';
 // Keep the combined list for export validation, but send each repair button to its own error.
 const diagnostics=[limitError,...html.diagnostics,...css.diagnostics,...assets.diagnostics,projectError,storyError,widgetError]
  .filter((reason):reason is string=>!!reason);
 const diagnosticByCheck={
  title:projectError??html.diagnostics[0]??limitError??storyError,
  html:html.diagnostics[0]??limitError,
  width:css.diagnostics[0],
  assets:assets.diagnostics[0]??limitError,
  items:widgetError,
 };
 // Studio achievements inspect only the player's own markup, never generated details or paragraphs.
 return {valid:html.valid&&css.valid&&css.responsive&&assets.valid&&projectValid&&authored&&widgetsReady&&exportFits,authored,htmlValid:html.valid&&exportFits,cssValid:css.valid,responsive:css.responsive,assetsValid:assets.valid&&exportFits,projectValid,title:html.title,bodyHtml:html.bodyHtml,renderedHtml:bodyHtml,hasCatalog:catalog,...(listIssue?{listIssue}:{}),css:css.css,diagnostics,diagnosticByCheck,format,product,widgetsReady,previewWidgets,storyIssue,sourceIssues};
}

const APP_WORDS={ko:{search:'목록 검색',category:'분류',all:'모두',empty:'조건에 맞는 항목이 없어요.',inquiry:'문의',save:'문의 보관',saved:'이 브라우저에 보관했습니다.',memory:'브라우저 저장소를 사용할 수 없어 이 미리보기 동안만 보관됩니다.',corrupt:'저장된 문의 형식을 읽을 수 없습니다. 기존 자료를 덮어쓰지 않았습니다.',invalid:'공백이 아닌 1~1,000자의 문의를 써 주세요.',limit:'문의 보관함이 가득 찼습니다 (최대 50개).',message:'문의 내용'},en:{search:'Search items',category:'Category',all:'All',empty:'No items match.',inquiry:'Inquiry',save:'Keep inquiry',saved:'Kept in this browser.',memory:'Browser storage is unavailable. Kept only during this preview.',corrupt:'Stored inquiries could not be read. Existing data was not overwritten.',invalid:'Write a nonblank message of 1–1,000 characters.',limit:'The inquiry box is full (maximum 50).',message:'Your message'},ja:{search:'一覧を検索',category:'分類',all:'すべて',empty:'条件に合う項目がありません。',inquiry:'問い合わせ',save:'問い合わせを保存',saved:'このブラウザに保存しました。',memory:'保存領域を使えないため、このプレビュー中だけ保持します。',corrupt:'保存された問い合わせを読めません。既存のデータは上書きしていません。',invalid:'空白以外の1～1,000文字で書いてください。',limit:'問い合わせが上限に達しました（最大50件）。',message:'問い合わせ内容'},zh:{search:'搜索条目',category:'分类',all:'全部',empty:'没有符合条件的条目。',inquiry:'留言',save:'保存留言',saved:'已保存在此浏览器中。',memory:'浏览器存储不可用，留言仅在本次预览中保留。',corrupt:'无法读取已保存的留言。原有数据已保留。',invalid:'请输入1至1000个字符的非空留言。',limit:'留言箱已满（最多50条）。',message:'留言内容'}};
const scriptJson=(value:unknown)=>JSON.stringify(value).replaceAll('<','\\u003c').replaceAll('>','\\u003e').replaceAll('&','\\u0026').replaceAll('\u2028','\\u2028').replaceAll('\u2029','\\u2029');
// An incomplete tag is common during typing. Keep the explanation legible even
// when the player's stylesheet hides paragraphs or makes them very large.
function draftNotice(language:AuthoredLanguage,reason:string,line?:number):string{
 const heading={
  ko:'미리보기를 잠시 멈췄어요',en:'Preview paused',
  ja:'プレビューを一時停止中',zh:'预览已暂停',
 }[language];
 const location=reason===EXPORT_LIMIT_DIAGNOSTIC?'512 KiB':'index.html'+(line?' · '+
  ({ko:line+'행',en:'Line '+line,ja:line+'行目',zh:'第 '+line+' 行'})[language]:'');
 return `<!doctype html>
<html lang="${language}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${escape(AUTHORED_CSP)}"><title>${heading}</title>
<style>
body{margin:0;padding:1.15em;min-height:100vh;box-sizing:border-box;display:grid;place-items:center;background:#f5f3ed;color:#163736;font:clamp(15px,3.5vw,30px)/1.6 system-ui,sans-serif}
main{max-width:29em;min-width:0;overflow-wrap:anywhere;border-left:.2em solid #af6427;padding-left:1em}
code{color:#87531c;font-weight:600}h1{font-size:1.2em;margin:.4em 0}p{margin:0}
</style></head>
<body><main role="status"><code>${location}</code><h1>${heading}</h1><p>${escape(authoredDiagnostic(reason,language))}</p></main></body></html>\n`;
}
/** One compiler serves iframe previews and exports. Only the game-owned runtime can execute. */
export function buildAuthoredHtml(files:Record<string,string>,language:AuthoredLanguage,appId='0000000000000000',extras?:{csp:string;head:string;tail:string},options?:{draft?:boolean;format?:AuthoredFormat;srcDoc?:boolean}):string{
 const parsed=validateAuthoredRelease(files,options?.format);if(!parsed.valid&&!options?.draft)throw Error(parsed.diagnostics.join('\n'));if(!Object.hasOwn(APP_WORDS,language)||!/^[a-f0-9]{16}$/.test(appId))throw Error('Invalid authored export identity or language');
 if(!parsed.htmlValid){
  const point=parsed.sourceIssues.html;
  const line=point?(files['index.html']??'').slice(0,point.start).split('\n').length:undefined;
  return draftNotice(language,parsed.diagnosticByCheck.html??'Check your HTML.',line);
 }
 // A fragment in srcdoc normally inherits the host game's URL. Keep it inside the preview.
 // Only canonical anchor attributes are adjusted. File exports retain their portable #links.
 const rendered=parsed.renderedHtml;
 const body=options?.srcDoc?rendered.replace(/<a [^>]+>/g,tag=>tag.replace(' href="#',' href="about:srcdoc#')):rendered;
 const data={items:parsed.product.items,words:APP_WORDS[language],key:'codeshift-app-'+appId};
 const csp=extras?.csp?extras.csp.replace(/script-src ([^;]*)/,(_match,policy:string)=>'script-src '+policy.replace("'unsafe-inline'","'nonce-"+AUTHORED_NONCE+"'")):AUTHORED_CSP;
 const tail=extras?.tail?.replaceAll('<script>','<script nonce="'+AUTHORED_NONCE+'">')??'';
 const script=parsed.previewWidgets&&(options?.draft||parsed.widgetsReady)?`<script nonce="${AUTHORED_NONCE}" id="authored-app-data" type="application/json">${scriptJson(data)}</script><script nonce="${AUTHORED_NONCE}">${AUTHORED_RUNTIME}</script>`:'';
 const result=`<!doctype html>\n<html lang="${language}">\n<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="${escape(csp)}"><title>${escape(parsed.title)}</title>${extras?.head??''}<style>* { box-sizing: border-box; } img { max-width: 100%; height: auto; } h1,h2,h3,p,li { overflow-wrap: anywhere; } ${parsed.css}</style></head>\n<body>${body}${script}${tail}</body>\n</html>\n`;
 if(new TextEncoder().encode(result).byteLength>MAX_AUTHORED_HTML_BYTES){
  if(options?.draft)return draftNotice(language,EXPORT_LIMIT_DIAGNOSTIC);
  throw Error('The exported HTML exceeds 512 KiB. Import smaller images or shorten the content.');
 }
 return result;
}
