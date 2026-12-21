import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectMenu} from './preview.ts';

test('menu comparison shares in-flight frames, reports measured geometry, and retries failures',async t=>{
 const restored=new Map<string,PropertyDescriptor|undefined>();
 const replace=(name:string,value:unknown)=>{
  restored.set(name,Object.getOwnPropertyDescriptor(globalThis,name));
  Object.defineProperty(globalThis,name,{configurable:true,writable:true,value});
 };
 t.after(()=>{for(const [name,descriptor] of restored){if(descriptor)Object.defineProperty(globalThis,name,descriptor);else Reflect.deleteProperty(globalThis,name);}});
 let removed=0;
 const frames:{style:{cssText:string};srcdoc:string;onload:(()=>void)|null;contentDocument:unknown;contentWindow:unknown;remove:()=>void;setAttribute:()=>void;tabIndex:number}[]=[];
 let phoneContent=768;
 const rect=(left:number,top:number,width:number,height:number)=>({left,top,width,height,right:left+width,bottom:top+height});
 const element=(left:number,top:number,width:number,height:number,name='')=>({
  getBoundingClientRect:()=>rect(left,top,width,height),textContent:name,matches:()=>true,closest:()=>null,
  querySelector:()=>element(left+8,top+8,width-16,24,name),
 });
 replace('DOMParser',class {parseFromString(html:string){return {body:{innerHTML:html},querySelectorAll:()=>[]};}});
 replace('window',{setTimeout:globalThis.setTimeout});
 replace('document',{
  createElement:()=>{
   const frame={style:{cssText:''},srcdoc:'',onload:null as (()=>void)|null,contentDocument:null as unknown,contentWindow:null as unknown,remove:()=>{removed++;},setAttribute:()=>{},tabIndex:0};
   frames.push(frame);
   return frame;
  },
  body:{appendChild:(frame:typeof frames[number])=>{
   const width=Number(/width:(\d+)px/.exec(frame.style.cssText)?.[1]);
   const positions=width===360&&phoneContent===360?[24,24,24]:[24,264,504];
   const tops=width===360&&phoneContent===360?[176,352,528]:[176,176,176];
   const cards=positions.map((left,i)=>element(left,tops[i],224,156,['Coffee','Latte','Tea'][i]));
   const buttons=positions.map((left,i)=>element(left+16,tops[i]+100,192,44));
   frame.contentDocument={
    documentElement:{scrollWidth:width===360?phoneContent:1024},body:{scrollWidth:width===360?phoneContent:768},
    querySelectorAll:(selector:string)=>selector==='.menu-card'?cards:buttons,
    querySelector:()=>element(24,24,250,40,'MONO'),
   };
   frame.contentWindow={getComputedStyle:()=>({display:'block',visibility:'visible',opacity:'1',backgroundColor:'rgb(40, 80, 60)'})};
  }},
 });
 const first=inspectMenu('<h1>fixture one</h1>','fixed width');
 assert.equal(inspectMenu('<h1>fixture one</h1>','fixed width'),first,'phone and comparison share a promise');
 assert.equal(frames.length,2,'exactly one frame per viewport');
 for(const frame of frames)frame.onload?.();
 const broken=await first;
 assert.equal(broken.overflow,408);
 assert.equal(broken.visible,false);
 assert.equal(broken.row,true);
 assert.equal(broken.phone.width,360);
 assert.equal(broken.phone.scrollWidth,768);
 assert.equal(broken.phone.menuTop,176);
 assert.deepEqual(broken.phone.boxes[2],{left:504,top:176,width:224,height:156,name:'Tea'});
 assert.equal(broken.desktop.width,1024);
 assert.equal(removed,2,'completed frames are removed');
 phoneContent=360;
 const fixed=inspectMenu('<h1>fixture one</h1>','responsive width');
 for(const frame of frames.slice(2))frame.onload?.();
 const result=await fixed;
 assert.equal(result.overflow,0);
 assert.equal(result.visible,true);
 assert.equal(result.row,true);
 assert.equal(result.phone.boxes[2].top,528,'wrapped positions come from the measured page');
 const failure=inspectMenu('<h1>fixture two</h1>','retry');
 const rejected=assert.rejects(failure,/미리보기를 읽을 수 없습니다/);
 frames[4].contentDocument=null;
 for(const frame of frames.slice(4))frame.onload?.();
 await rejected;
 const retried=inspectMenu('<h1>fixture two</h1>','retry');
 assert.notEqual(retried,failure,'a failed inspection does not poison the source cache');
 assert.equal(frames.length,8);
 for(const frame of frames.slice(6))frame.onload?.();
 await retried;
 assert.equal(removed,8);
 const inJapanese=inspectMenu('<h1>fixture two</h1>','retry','ja');
 assert.notEqual(inJapanese,retried,'language-specific CSS is measured in the preview locale');
 for(const frame of frames.slice(8)){assert.match(frame.srcdoc,/<html lang="ja">/);frame.onload?.();}
 await inJapanese;
 assert.equal(removed,10);
});
