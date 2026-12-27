'use client';
import {localizedCopy} from '@/lib/game/zh';
import {TextContextMenu} from './TextContextMenu';
import {localizeUI,useLanguage,t} from '@/lib/game/i18n';
import {useCallback,useEffect,useLayoutEffect,useRef,useState} from 'react';
import {ChevronRight,TerminalSquare,CornerDownLeft} from 'lucide-react';
import {terminalCompletionsAtCursor,visibleTerminalHistory,type TerminalCompletion} from '@/lib/game/terminal-input';
import {translateTerminalOutput} from '@/lib/game/terminal-translations';
import {terminalPathTip} from '@/lib/game/terminal-path-tip';
import {suggestCommand} from '@/lib/game/terminal-suggest';
import {isKeystrokeKey} from '@/lib/game/audio-feedback';
import type {GameProps} from './types';
import {playFeedbackMotion,playGameFeedback} from './useGameFeedback';
/** Restart a one-shot CSS animation class; CSS disables the motion under reduced-motion settings. */
function flash(element:Element|undefined,className:string){if(!element)return;element.classList.remove(className);void (element as HTMLElement).offsetWidth;element.classList.add(className);element.addEventListener('animationend',()=>element.classList.remove(className),{once:true});}
import {currentMissionChecks,failedMissionChecks} from '@/lib/game/check-feedback';

export function TerminalView({state,onCommand,openFile,testing,queued,onQueued,compact=false,expected}:GameProps&{queued:string;onQueued:()=>void;compact?:boolean;expected?:string}){
 const language=useLanguage(),tr=(ko:string,en:string,ja:string,zh?:string)=>localizedCopy(ko,en,ja,zh)[language];
 const [input,setInput]=useState(''),[index,setIndex]=useState(-1),[suggestions,setSuggestions]=useState<TerminalCompletion[]>([]),[selected,setSelected]=useState(-1);
 const [offer,setOffer]=useState('');
 const inserted=useRef('');
 const draft=useRef(''),scroll=useRef<HTMLDivElement>(null),field=useRef<HTMLInputElement>(null),m=state.machines[state.machine],visible=visibleTerminalHistory(state.history);
 const completion=useRef<TerminalCompletion|null>(null),pendingCaret=useRef<number|null>(null),submitted=useRef(false),xpAtSubmit=useRef(state.xp),body=useRef<HTMLDivElement>(null);
 // A mistyped command offers one corrected line; Tab or a click fills it in, Enter still runs it.
 const lastEntry=state.history.at(-1),fix=lastEntry?.error&&lastEntry.machine===state.machine?suggestCommand(lastEntry.command):null;
 const close=()=>{setOffer('');setSuggestions([]);setSelected(-1);completion.current=null;};
 const change=useCallback((value:string)=>{setOffer('');inserted.current='';setInput(value);setIndex(-1);draft.current=value;setSuggestions([]);setSelected(-1);completion.current=null;pendingCaret.current=null;},[setOffer,setInput,setIndex,setSuggestions,setSelected]);
 useLayoutEffect(()=>{if(pendingCaret.current!==null){field.current?.setSelectionRange(pendingCaret.current,pendingCaret.current);pendingCaret.current=null;}},[input,suggestions]);
 const latestCommand=state.history.at(-1)?.command;
 const testResults=!testing&&/^npm\s+(?:run\s+)?test\s*$/.test(latestCommand?.trim()??'')?currentMissionChecks(state):null;
 const failedChecks=testResults?failedMissionChecks(state):[];
 // 따라 칠 명령이 있으면 맞게 친 앞부분을 밝히고, 처음 틀린 글자부터 표시한다.
 let matched=0;if(expected)while(matched<input.length&&matched<expected.length&&input[matched]===expected[matched])matched++;
 const typo=!!expected&&input.length>matched,ready=!!expected&&input===expected;
 // Suggested commands must not overwrite a line the player is still composing.
 // An unchanged suggestion, on the other hand, can be replaced by the next one.
 const insertCommand=useCallback((command:string)=>{
  change(command);inserted.current=command;field.current?.focus();
 },[change]);
 useLayoutEffect(()=>{
  if(!queued)return;
  if(!compact&&input&&input!==queued&&input!==inserted.current){
   setOffer(queued);field.current?.focus();
  }else insertCommand(queued);
  onQueued();
 },[queued,compact,input,onQueued,insertCommand]);
 // Minimized windows can report zero height. On a fresh queue event, reveal the
 // latest output after the offer has had a chance to resize the terminal.
 useLayoutEffect(()=>{
  if(scroll.current)scroll.current.scrollTop=scroll.current.scrollHeight;
 },[state.history.length,latestCommand,state.tests,testing,queued,offer]);
 // 여기서 직접 실행한 명령의 결과만 살짝 떠오르게 한다. 오류는 작게 흔들어 눈에 띄게.
 // 성공한 명령은 초록 네온으로 짧게 빛나고, 보상까지 받은 명령은 터미널 전체가 한 번 맥박친다.
 useEffect(()=>{if(!submitted.current)return;submitted.current=false;const entries=scroll.current?.getElementsByClassName('terminal-entry'),entry=entries?.[entries.length-1],failed=!!state.history.at(-1)?.error;playFeedbackMotion(entry,failed?'error':'entry');if(failed)return;flash(entry,'terminal-entry-success');if(state.xp>xpAtSubmit.current)flash(body.current??undefined,'terminal-success-pulse');},[state.history,state.xp]);
 const send=()=>{if(!input.trim())return;submitted.current=true;xpAtSubmit.current=state.xp;onCommand(input);change('');field.current?.focus();};
 const pathTip=terminalPathTip(state,language);
 const applyFix=()=>{if(!fix)return;change(fix);pendingCaret.current=fix.length;field.current?.focus();};
 const applyCompletion=(option:TerminalCompletion)=>{setOffer('');inserted.current='';setInput(option.value);setIndex(-1);draft.current=option.value;completion.current=option;pendingCaret.current=option.caret;};
 const complete=()=>{
  const element=field.current,cursor=element?.selectionStart??input.length;
  if(element&&element.selectionStart!==element.selectionEnd)return false;
  if(fix&&!input&&!expected){applyFix();return true;}
  const cycle=suggestions.length>1&&completion.current?.value===input&&completion.current.caret===cursor&&!expected?.startsWith(input);
  const options=cycle?suggestions:terminalCompletionsAtCursor(state,input,cursor,expected);
  if(!options.length)return false;
  const next=cycle?(selected+1)%options.length:0;
  setSuggestions(options);setSelected(next);applyCompletion(options[next]);return true;
 };
 return localizeUI(<TextContextMenu key={state.machine} field={field} output clear={()=>onCommand('clear')} replace={(text,start,end)=>{change(text);requestAnimationFrame(()=>{field.current?.focus();field.current?.setSelectionRange(start,end);});}}><div ref={body} className={'terminal-body '+(compact?'compact':'')}>
  <div className="terminal-output" ref={scroll} aria-live="polite" aria-label="터미널 출력"><div className="terminal-welcome"><TerminalSquare size={18}/><span>SHIFT SHELL<br/><span data-no-translate>{tr('Linux 개발 터미널','Linux development terminal','Linux開発ターミナル')}</span><br/><span data-no-translate>{tr('help · 명령과 옵션 / Tab · 경로 완성','help · commands and options / Tab · path completion','help · コマンドとオプション / Tab · パス補完')}</span></span></div>{visible.map((h,i)=><div className="terminal-entry" key={i}><div className="terminal-prompt"><span>dev@{h.machine==='local'?'workstation':'mono-server'}</span><span className="path">{h.cwd.replace('/home/dev','~')}</span><span>$</span><strong data-no-translate>{h.command}</strong></div>{h.output&&<pre data-no-translate className={h.error?'terminal-error':''}>{translateTerminalOutput(h.command,h.output,language,h.notice)}</pre>}{h===lastEntry&&pathTip&&<div className="terminal-path-tip" data-testid="terminal-path-tip" data-no-translate>{pathTip}</div>}</div>)}{testResults&&<section className="terminal-check-feedback" data-testid="terminal-check-feedback" role="status" data-no-translate><strong>{failedChecks.length?tr('수정할 항목 있음','Some checks need repair','修正が必要な項目があります','仍有需要修正的项目'):tr('모든 항목 통과','All checks passed','すべての項目に合格','全部检查通过')}</strong>{failedChecks.map(c=><div key={c.index}><b>{t(c.name)}</b>{c.detail&&<p>{t(c.detail)}</p>}<button type="button" onClick={()=>openFile(c.file)} data-testid={'terminal-repair-check-'+c.index}>{c.file} · {tr('고칠 파일 열기','Open file to repair','修正するファイルを開く','打开需要修正的文件')}</button></div>)}</section>}</div>
  {!!suggestions.length&&<div className="terminal-completions" aria-label="명령어 자동완성 후보">{suggestions.map((c,i)=><button type="button" className={i===selected?'selected':''} key={c.value} onClick={()=>{close();applyCompletion(c);field.current?.focus();}}>{c.value}</button>)}</div>}
  {offer&&<div className="terminal-command-offer" data-testid="terminal-command-offer" data-no-translate>
   <span role="status">{tr('쓰던 명령이 있어요','You have an unfinished command','入力中のコマンドがあります','有尚未输入完的命令')}</span>
   <button type="button" data-testid="terminal-replace-command" onClick={()=>insertCommand(offer)}><span>{tr('바꿔 넣기','Replace with','置き換える','替换为')}</span> <code>{offer}</code></button>
   <button type="button" data-testid="terminal-keep-command" onClick={()=>{setOffer('');field.current?.focus();}}>{tr('그대로 두기','Keep mine','入力を残す','保留原文')}</button>
  </div>}
  {fix&&!input&&!expected&&<button type="button" className="terminal-fix" data-testid="terminal-fix" data-no-translate onClick={applyFix}><span>{tr('혹시 이거였나요?','Did you mean','もしかして')}</span><code>{fix}</code><kbd>Tab</kbd></button>}
  {expected&&<div className={'terminal-ghost'+(typo?' has-typo':'')+(ready?' is-ready':'')} data-testid="terminal-ghost" aria-hidden="true" data-no-translate><span className="ghost-done">{expected.slice(0,matched)}</span>{typo&&<span className="ghost-typo">{input.slice(matched)}</span>}<span className="ghost-rest">{typo?'':expected.slice(matched)}</span><small>{ready?'Enter ↵':typo?'Backspace ⌫':'Tab ⇥'}</small></div>}
  <form className="terminal-form" onSubmit={e=>{e.preventDefault();send();}}><label htmlFor={compact?'terminal-dock':'terminal-main'}><span>dev@{state.machine==='local'?'workstation':'mono-server'}</span><b>{m.cwd.replace('/home/dev','~')}</b><ChevronRight size={16}/></label><input id={compact?'terminal-dock':'terminal-main'} ref={field} value={input} onChange={e=>change(e.target.value)} onPointerDown={close} autoComplete="off" autoCapitalize="off" spellCheck={false} placeholder="명령어 입력 · Tab으로 완성" aria-label="가상 터미널 명령어" onKeyDown={e=>{
   if(e.key!=='Enter'&&isKeystrokeKey(e))playGameFeedback('keystroke');
   // Plain Tab belongs to this terminal even when there is no completion.
   // Keep Shift+Tab for focus navigation and leave OS/browser modifier shortcuts alone.
   const completionTab=e.key==='Tab'&&!e.shiftKey&&!e.ctrlKey&&!e.metaKey&&!e.altKey;
   if(completionTab)e.preventDefault();
   if(e.nativeEvent.isComposing||e.keyCode===229)return;
   if(e.key==='Escape'&&(suggestions.length||offer)){e.preventDefault();e.stopPropagation();close();return;}
   if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='l'){e.preventDefault();onCommand('clear');setIndex(-1);draft.current=input;close();return;}
   if(e.ctrlKey&&e.key.toLowerCase()==='c'){
    const element=e.currentTarget,hasSelection=element.selectionStart!==element.selectionEnd||Boolean(window.getSelection()?.toString());
    if(!hasSelection){e.preventDefault();change('');}return;
   }
   if(completionTab){complete();return;}
   if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)||((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='a'))close();
   if(e.key==='ArrowUp'){e.preventDefault();if(index===-1)draft.current=input;const n=Math.min(index+1,state.history.length-1);setIndex(n);setInput(state.history[state.history.length-1-n]?.command??draft.current);close();}
   if(e.key==='ArrowDown'){e.preventDefault();const n=Math.max(-1,index-1);setIndex(n);setInput(n<0?draft.current:state.history[state.history.length-1-n]?.command??'');close();}
  }}/><button type="button" onClick={()=>{complete();field.current?.focus();}} title="자동완성 (Tab)" aria-label="명령어 자동완성">Tab</button><button type="submit" title="명령 실행" aria-label="명령 실행"><CornerDownLeft size={17}/></button></form>
  {!compact&&<div className="terminal-shortcuts">{['help','pwd','ls','git status','ps'].map(c=><button key={c} onClick={()=>{change(c);field.current?.focus();}}>{c}</button>)}<span>↑↓ 기록 · Tab 완성 · Ctrl+L 정리 · Shift+Tab 이동</span></div>}
 </div></TextContextMenu>);
}
