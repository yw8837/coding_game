'use client';
import {TextContextMenu} from './TextContextMenu';
import {localizeUI,useLanguage} from '@/lib/game/i18n';
import {localizedCopy} from '@/lib/game/zh';
import {useImperativeHandle,useLayoutEffect,useRef,useState,type ChangeEvent,type UIEvent} from 'react';
import {codeCompletions,indentSelection,type Completion} from '@/lib/game/input-tools';
import {EditorHistory,previousSelection,type Edit,type EditStatus} from '@/lib/game/editor-history';
import {isKeystrokeKey} from '@/lib/game/audio-feedback';
import {playGameFeedback} from './useGameFeedback';

type SmartCodeHandle={complete:()=>void;select:(start:number,end:number,options?:{preventScroll?:boolean;linesAbove?:number})=>void;replace:(text:string)=>void;undo:()=>void;redo:()=>void};

// In a soft-wrapped editor a long paragraph can span many visible rows.
// Measure only on explicit jumps, using the same typeface, padding and text width.
function selectionRow(field:HTMLTextAreaElement,offset:number,style:CSSStyleDeclaration,height:number){
 const prefix=field.value.slice(0,offset);
 if(style.whiteSpace!=='pre-wrap'||!field.parentElement||!field.clientWidth)return prefix.split('\n').length-1;
 const measure=field.cloneNode(false) as HTMLTextAreaElement;
 measure.inert=true;
 measure.removeAttribute('id');
 measure.value=prefix;
 Object.assign(measure.style,{
  position:'absolute',top:'0',left:'0',visibility:'hidden',overflow:'hidden',
  boxSizing:'border-box',width:field.clientWidth+'px',border:'0',minHeight:'0',height:'1px',
 });
 field.parentElement.appendChild(measure);
 try{
  const padding=(parseFloat(style.paddingTop)||0)+(parseFloat(style.paddingBottom)||0);
  return Math.max(0,Math.round((measure.scrollHeight-padding)/height)-1);
 }finally{
  measure.remove();
 }
}

export function useCodeControls(){
 const ref=useRef<SmartCodeHandle>(null);
 const [status,update]=useState<EditStatus>({canUndo:false,canRedo:false});
 return {ref,update,...status};
}
type Controls=ReturnType<typeof useCodeControls>;

export function HistoryButtons({controls,className,disabled=false}:{controls:Controls;className?:string;disabled?:boolean}){
 const lang=useLanguage();
 return <>
  <button type="button" className={className} data-testid="editor-undo" disabled={disabled||!controls.canUndo}
   title="Ctrl / ⌘ + Z" aria-keyshortcuts="Control+z Meta+z" onClick={()=>controls.ref.current?.undo()}>
   {localizedCopy('실행 취소','Undo','元に戻す','撤销')[lang]}
  </button>
  <button type="button" className={className} data-testid="editor-redo" disabled={disabled||!controls.canRedo}
   title="Ctrl / ⌘ + Shift + Z" aria-keyshortcuts="Control+Shift+z Meta+Shift+z Control+y" onClick={()=>controls.ref.current?.redo()}>
   {localizedCopy('다시 실행','Redo','やり直す','重做')[lang]}
  </button>
 </>;
}

type Props={
 controls:Controls;file:string;value:string;onChange:(value:string)=>void;
 keepLineOnResize?:boolean;
 onSave?:()=>void;onTest:()=>void;onScroll:(event:UIEvent<HTMLTextAreaElement>)=>void;
};
function selectionOf(el:HTMLTextAreaElement):Edit{
 return {text:el.value,start:el.selectionStart,end:el.selectionEnd};
}

export function SmartCodeInput({controls,file,value,onChange,onSave,onTest,onScroll,keepLineOnResize}:Props){
 const field=useRef<HTMLTextAreaElement>(null),history=useRef(new EditorHistory());
 const composing=useRef(false),compositionId=useRef(0);
 const before=useRef<Edit|null>(null),caret=useRef<Edit|null>(null);
 const [popup,setPopup]=useState<{file:string;source:string;items:Completion[]}|null>(null);
 const [active,setActive]=useState(0);
 const options=popup?.file===file&&popup.source===value?popup.items:[];
 const setOptions=(items:Completion[],source=value)=>setPopup(items.length?{file,source,items}:null);
 const selection=()=>field.current?selectionOf(field.current):{text:value,start:0,end:0};

 useLayoutEffect(()=>{
  const el=field.current;
  if(!el)return;
  const capture=()=>{before.current=selectionOf(el);};
  el.addEventListener('beforeinput',capture);
  return ()=>{el.removeEventListener('beforeinput',capture);before.current=null;composing.current=false;};
 },[file]);

 // The desktop editor shows one file line per row. When the window shrinks,
 // keep a visible caret in view without undoing a player's manual scroll.
 useLayoutEffect(()=>{
  const el=field.current;
  if(!el||!keepLineOnResize)return;
  let previous=el.clientHeight;
  const observer=new ResizeObserver(()=>{
   const height=el.clientHeight,was=previous;
   previous=height;
   if(!height||height>=was)return;
   const style=getComputedStyle(el);
   if(style.whiteSpace!=='pre')return;
   const rowHeight=parseFloat(style.lineHeight);
   const offset=el.selectionDirection==='backward'?el.selectionStart:el.selectionEnd;
   const row=selectionRow(el,offset,style,rowHeight);
   const top=parseFloat(style.paddingTop)+row*rowHeight-el.scrollTop;
   const bottom=top+rowHeight;
   if(top>=-1&&bottom<=was+1&&bottom>height){
    el.scrollTop+=bottom-height+Math.min(8,Math.max(0,height-rowHeight));
   }
  });
  observer.observe(el);
  return ()=>observer.disconnect();
 },[file,keepLineOnResize]);

 // Commit after the controlled textarea reflects the accepted file. A rejected
 // paste or a tab change must never move the caret into a different draft.
 useLayoutEffect(()=>{
  const status=history.current.sync(file,value);
  if(status.canUndo!==controls.canUndo||status.canRedo!==controls.canRedo)controls.update(status);
  const pos=caret.current,el=field.current;
  caret.current=null;
  if(pos?.text===value&&el){
   el.focus();
   el.setSelectionRange(pos.start,pos.end);
  }
 });

 const restore=(to:Edit)=>{
  caret.current=to;
  setOptions([]);
  onChange(to.text);
 };
 const edit=(to:Edit)=>{
  if(to.text.length>60000||to.text===value)return;
  history.current.change(file,selection(),to);
  restore(to);
 };
 const move=(direction:'undo'|'redo')=>{
  const target=history.current.move(file,selection(),direction);
  if(target)restore(target);
 };
 const undo=()=>move('undo'),redo=()=>move('redo');

 const change=(event:ChangeEvent<HTMLTextAreaElement>)=>{
  const to=selectionOf(event.currentTarget),captured=before.current;
  before.current=null;
  if(to.text.length>60000||to.text===value)return;
  const from=captured?.text===value?captured:previousSelection(value,to.text);
  const input=event.nativeEvent as InputEvent;
  const group=composing.current||input.isComposing?'ime-'+compositionId.current:
   input.inputType==='insertText'&&input.data?.length===1?'insertText':
   ['deleteContentBackward','deleteContentForward'].includes(input.inputType)?input.inputType:null;
  history.current.change(file,from,to,group?{group,at:event.timeStamp}:undefined);
  onChange(to.text);
  setActive(0);
  const word=to.text.slice(0,to.start).match(/[\w.-]+$/)?.[0];
  setOptions(!composing.current&&word&&word.length>=2?codeCompletions(file,to.text,to.start):[],to.text);
 };
 const complete=()=>{setOptions(codeCompletions(file,value,field.current?.selectionStart??0));setActive(0);field.current?.focus();};
 const accept=(c:Completion)=>edit({text:value.slice(0,c.start)+c.text+value.slice(c.end),start:c.start+c.text.length,end:c.start+c.text.length});
 useImperativeHandle(controls.ref,()=>({
  undo,redo,complete,replace:text=>edit({text,start:0,end:0}),
  select:(start,end,{preventScroll=false,linesAbove=4}={})=>{
   setOptions([]);
   const el=field.current;
   if(!el)return;
   el.focus({preventScroll});
   el.setSelectionRange(start,end);
   // Browser zoom and the desktop theme both change the line height.
   const style=getComputedStyle(el);
   const height=parseFloat(style.lineHeight)||24;
   const padding=parseFloat(style.paddingTop)||0;
   const line=selectionRow(el,start,style,height);
   const above=Math.max(0,Math.min(linesAbove,Math.floor((el.clientHeight-height)*0.63/height)));
   el.scrollTop=Math.max(0,padding+(line-above)*height-2);
   el.dispatchEvent(new Event("scroll",{bubbles:true}));
  },
 }));
 return localizeUI(<><TextContextMenu key={file} field={field} undo={undo} redo={redo} canUndo={controls.canUndo} canRedo={controls.canRedo} replace={(text,start,end)=>edit({text,start,end})}><textarea ref={field} value={value} aria-label={`${file} 코드 편집`} spellCheck={false} autoCapitalize="off" autoComplete="off" onCompositionStart={()=>{composing.current=true;compositionId.current++;setOptions([]);}} onCompositionEnd={()=>{composing.current=false;}} onClick={()=>setOptions([])} onBlur={()=>setOptions([])} onScroll={onScroll} onChange={change} onKeyDown={e=>{
  if(isKeystrokeKey(e))playGameFeedback('keystroke');
  if(composing.current||e.nativeEvent.isComposing||e.keyCode===229)return;
  const el=e.currentTarget,start=el.selectionStart,end=el.selectionEnd,mod=e.ctrlKey||e.metaKey;
  if(mod&&e.key.toLowerCase()==='z'){e.preventDefault();if(e.shiftKey)redo();else undo();return;}
  if(mod&&e.key.toLowerCase()==='y'){e.preventDefault();redo();return;}
  if(mod&&e.key.toLowerCase()==='s'){e.preventDefault();setOptions([]);onSave?.();return;}
  if(mod&&e.key==='Enter'){e.preventDefault();setOptions([]);onTest();return;}
  if(e.ctrlKey&&e.code==='Space'){e.preventDefault();complete();return;}
  if(options.length){
   if(e.key==='Escape'){e.preventDefault();e.stopPropagation();setOptions([]);return;}
   if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();setActive(n=>(n+(e.key==='ArrowDown'?1:options.length-1))%options.length);return;}
   if((e.key==='Tab'&&!e.shiftKey)||e.key==='Enter'){e.preventDefault();accept(options[active]);return;}
  }
  if(e.key==='Tab'){
   if(e.shiftKey&&start===end)return;
   e.preventDefault();edit(indentSelection(value,start,end,e.shiftKey));return;
  }
  if(e.key==='Enter'){
   e.preventDefault();const line=value.slice(0,start).split('\n').at(-1)??'',indent=line.match(/^\s*/)?.[0]??'',extra=/[{[:]\s*$/.test(line)?'  ':'';
   const paired=extra&&value[end]==='}',insert='\n'+indent+extra+(paired?'\n'+indent:'');
   edit({text:value.slice(0,start)+insert+value.slice(end),start:start+1+indent.length+extra.length,end:start+1+indent.length+extra.length});return;
  }
  const pairs:Record<string,string>={'(' : ')','[':']','{':'}','"':'"',"'":"'"};
  if(!mod&&!e.altKey&&pairs[e.key]){
   if(start===end&&value[start]===e.key&&['"',"'"].includes(e.key)){e.preventDefault();el.setSelectionRange(start+1,start+1);return;}
   e.preventDefault();const chosen=value.slice(start,end);edit({text:value.slice(0,start)+e.key+chosen+pairs[e.key]+value.slice(end),start:start+1,end:end+1});return;
  }
  if(!mod&&start===end&&[')',']','}'].includes(e.key)&&value[start]===e.key){e.preventDefault();el.setSelectionRange(start+1,start+1);return;}
  if(e.key==='Backspace'&&!mod&&!e.altKey&&start>0&&start===end&&start<value.length&&pairs[value[start-1]]===value[start]){e.preventDefault();edit({text:value.slice(0,start-1)+value.slice(start+1),start:start-1,end:start-1});}
 }}/></TextContextMenu>{!!options.length&&<div className="editor-completions" aria-label="코드 자동완성 후보">{options.map((c,i)=><button key={c.label} className={active===i?'selected':''} onMouseDown={e=>e.preventDefault()} onClick={()=>accept(c)}>{c.label}</button>)}</div>}</>);
}
