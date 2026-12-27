import {careerHash} from './career.ts';
import {CAREER_JOBS} from './career-content.ts';
import {evaluateCareer} from './career-evaluation.ts';
import {CAREER_CODE_FILE,CAREER_CODE_MODE_FILE} from './career-code.ts';

/** Frozen 0.11 attribute behavior; only used to retain already delivered saves. */
function legacyAttributes(tag:string,rejectDuplicates=false):Record<string,string> {
 const attrs:Record<string,string>={},body=tag.replace(/^<\w+\s*|\/?\s*>$/g,'');
 const re=/([\w-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;let match:RegExpExecArray|null;
 while((match=re.exec(body))){
  const key=match[1].toLowerCase();
  if(rejectDuplicates&&Object.hasOwn(attrs,key))throw new Error('duplicate HTML attribute');
  attrs[key]=match[2]??match[3]??match[4]??'';
 }
 return attrs;
}
function legacyBakery(files:Record<string,string>):boolean {
 const c=JSON.parse(files['pricing.json']);if(!c||Array.isArray(c)||typeof c!=='object')return false;
 const {unitPrice:unit,packSize:size,packPrice:pack}=c;
 if([unit,size,pack].some(n=>typeof n!=='number'||!Number.isFinite(n)||n<0||n>10000000)||!Number.isInteger(size)||size<1||size>100)return false;
 const total=(n:number)=>Math.floor(n/size)*pack+(n%size)*unit;
 return [0,6,8,1,3].every((n,i)=>total(n)===[0,10000,13600,1800,5400][i]);
}
function legacyClinic(files:Record<string,string>):boolean {
 const html=files['booking.html'];
 if(/<\s*(script|iframe|object|embed|style)\b|\bon\w+\s*=|javascript\s*:|<\s*link\b/i.test(html))return false;
 const inputTag=html.match(/<input\b[^>]*>/i)?.[0],label=html.match(/<label\b([^>]*)>([^<]+)<\/label\s*>/i),button=html.match(/<button\b([^>]*)>([^<]+)<\/button\s*>/i);
 if(!inputTag||!label||!button||!/<form\b/i.test(html)||!/<\/form\s*>/i.test(html))return false;
 const input=legacyAttributes(inputTag),labelAttrs=legacyAttributes(`<label ${label[1]}>`),buttonAttrs=legacyAttributes(`<button ${button[1]}>`),formAttrs=legacyAttributes(html.match(/<form\b[^>]*>/i)![0]);
 const visibleForm=!Object.hasOwn(formAttrs,'hidden'),usableInput=visibleForm&&!Object.hasOwn(input,'disabled')&&!Object.hasOwn(input,'hidden');
 const validation=!Object.hasOwn(formAttrs,'novalidate')&&!Object.hasOwn(buttonAttrs,'formnovalidate');
 return usableInput&&!!input.id&&labelAttrs.for===input.id&&input.name==='name'&&!!label[2].trim()
  &&validation&&!Object.hasOwn(input,'readonly')&&Object.hasOwn(input,'required')&&(input.type??'text')==='text'
  &&visibleForm&&!Object.hasOwn(buttonAttrs,'disabled')&&!Object.hasOwn(buttonAttrs,'hidden')&&buttonAttrs.type==='submit'&&!!button[2].trim();
}
/** Version 2 also rejected duplicate attributes, detached controls and extra forms. */
function priorClinic(html:string):boolean {
 if(/<\s*(script|iframe|object|embed|style)\b|\bon\w+\s*=|javascript\s*:|<\s*link\b/i.test(html))return false;
 const source=html.replace(/<!--[\s\S]*?-->/g,'');
 const parts=source.match(/^\s*(<form\b[^>]*>)\s*(<label\b[^>]*>)([^<]+)<\/label\s*>\s*(<input\b[^>]*>)\s*(<button\b[^>]*>)([^<]+)<\/button\s*>\s*<\/form\s*>\s*$/i);
 if(!parts||!parts[3].trim()||!parts[6].trim())return false;
 const [form,label,input,button]=[1,2,4,5].map(i=>legacyAttributes(parts[i],true));
 if([form,label,input,button].some(el=>Object.hasOwn(el,'style')))return false;
 const usable=(el:Record<string,string>)=>!Object.hasOwn(el,'hidden')&&!Object.hasOwn(el,'disabled')
   && (!Object.hasOwn(el,'form')||!!form.id&&el.form===form.id);
 return !Object.hasOwn(form,'hidden')&&!Object.hasOwn(form,'novalidate')&&usable(input)&&usable(button)
  &&!!input.id&&label.for===input.id&&input.name==='name'&&(input.type??'text')==='text'
  &&Object.hasOwn(input,'required')&&!Object.hasOwn(input,'readonly')
  &&button.type==='submit'&&!Object.hasOwn(button,'formnovalidate');
}

/** Earlier releases allowed a space before the unit. Recheck the whole former rule. */
function priorGallery(css:string):boolean {
 const source=css.replace(/\/\*[\s\S]*?\*\//g,'');
 const body=source.match(/^\s*\.gallery\s*\{([^{}]*)\}\s*$/)?.[1];
 if(!body)return false;
 const values=new Map<string,string>();
 for(const part of body.split(';')){
  if(!part.trim())continue;
  const kv=part.match(/^\s*(width|max-width|padding|box-sizing)\s*:\s*([^:;]+)$/);
  if(!kv)return false;
  values.set(kv[1],kv[2].trim());
 }
 const width=values.get('width')?.match(/^(\d+(?:\.\d+)?)\s*%$/);
 const cap=values.get('max-width')?.match(/^(\d+(?:\.\d+)?)\s*px$/);
 const pad=values.get('padding')?.match(/^(\d+(?:\.\d+)?)\s*px$/);
 return !!width&&!!cap&&!!pad&&Number(width[1])===100&&Number(cap[1])===900&&Number(pad[1])===16
   &&values.get('box-sizing')==='border-box';
}

/** Only read/write calls for completed jobs reach the historical readers.
 * No live trial, check, delivery or reward can use them. Preserve the submitted bytes. */
export function deliveredCareerValid(id:string,files:Record<string,string>,rulesRevision:1|2,
 proof?:{hash:string;passed:boolean}):boolean {
 if(evaluateCareer(id,files).passed)return true;
 const job=CAREER_JOBS.find(j=>j.id===id);
 if(!job||!files||typeof files!=='object'||Array.isArray(files))return false;
 if(Object.hasOwn(files,CAREER_CODE_FILE)||Object.hasOwn(files,CAREER_CODE_MODE_FILE))return false;
 if(Object.keys(job.files).some(path=>typeof files[path]!=='string'||files[path].length>20000))return false;
 try {
  if(rulesRevision===1&&id==='bakery-price')return legacyBakery(files);
  if(rulesRevision===1&&id==='clinic-form'&&legacyClinic(files))return true;
  if(!proof?.passed||proof.hash!==careerHash(files))return false;
  if(id==='museum-layout')return priorGallery(files['gallery.css']);
  if(id==='clinic-form')return priorClinic(files['booking.html']);
  return false;
 }catch{return false;}
}
