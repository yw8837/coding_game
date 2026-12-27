'use client';
import {FileContextMenu} from './FileContextMenu';
import {DirectEditGuide} from './DirectEditGuide';
import styles from './Editor.module.css';
import {menuSelection} from '@/lib/game/menu-selection';
import {localizedCopy,localizeUI,useLanguage} from '@/lib/game/i18n';
import {useEffect,useRef,useState} from 'react';
import {Pencil,FolderOpen,FileCode2,FileText,Play,CheckCircle2,AlertCircle,Globe,GitBranch,Loader2,Braces} from 'lucide-react';
import {projectFiles,dirtyFiles,sourceHash,missionStarter} from '@/lib/game/engine';
import {HistoryButtons,SmartCodeInput,useCodeControls} from './SmartCodeInput';
import {displayMissionCheck} from '@/lib/game/check-feedback';
import {currentTask,taskSelection} from '@/lib/game/workflow';
import {editorDestination} from '@/lib/game/quest-guidance';
import {MISSIONS,DEMO_FILE_NAMES} from '@/lib/game/content';
import type {GameProps} from './types';
import {VirtualFileEditor} from './VirtualFileEditor';
import {editionAllowsPath,editionAllowsProject} from '@/lib/game/edition';
import {DemoBoundary} from './DemoBoundary';

function highlighted(line:string){return line.split(/("[^"\n]*"|'[^'\n]*'|\/\/.*|#.*|\b(?:function|return|const|let|from|import|def|if|True|False|class)\b|\b\d+(?:\.\d+)?(?:px|%)?\b)/g).map((part,i)=><span key={i} className={/^(\/\/|#)/.test(part)?'syntax-comment':/^["']/.test(part)?'syntax-string':/^(function|return|const|let|from|import|def|if|True|False|class)$/.test(part)?'syntax-keyword':/^\d/.test(part)?'syntax-number':''}>{part}</span>);}

export function EditorView(props:GameProps){
 if(props.state.repo&&!props.editorTarget?.file.startsWith('/')&&!editionAllowsProject(props.edition,props.state.repo.root))return <DemoBoundary/>;
 if(!editionAllowsPath(props.edition,props.editorTarget?.file??props.state.repo?.root??'/home/dev',props.state.repo?.root??props.state.machines.local.cwd,props.state))return <DemoBoundary/>;
 return props.editorTarget?.file.startsWith('/')?<VirtualFileEditor {...props}/>:<ProjectEditorView {...props}/>;
}

function ProjectEditorView(props:GameProps){
 const lang=useLanguage();
 const {state,onAction,onTest,testing,onNavigate}=props;const task=currentTask(state,props.edition);const [file,setFile]=useState(MISSIONS[state.mission].file);const smart=useCodeControls();const pre=useRef<HTMLPreElement>(null),numbers=useRef<HTMLDivElement>(null);const fs=projectFiles(state);const content=fs[file]??'';const dirty=dirtyFiles(state);const stale=state.tests?.hash!==sourceHash(fs)||state.tests?.mission!==state.mission;
 // eslint-disable-next-line react-hooks/set-state-in-effect -- An external mission transition selects its authored file while keeping manual file selection within that mission.
 useEffect(()=>setFile(MISSIONS[state.mission].file),[state.mission]);
 // eslint-disable-next-line react-hooks/set-state-in-effect -- An external editor-open request selects its requested file; local explorer choices remain independent.
 useEffect(()=>{if(props.editorTarget&&props.editorTarget.focus!=='test')setFile(props.editorTarget.file);},[props.editorTarget]);
 const guide=state.mission===0&&state.accepted&&!state.completed.includes(0)&&(file==='style.css'||file==='index.html');
 const selection=guide?menuSelection(file==='style.css'?'width':'heading',content):task.file===file?taskSelection(task,content):null;
 const locate=()=>{if(selection)smart.ref.current?.select(...selection);else smart.ref.current?.select(0,0);};
 const testButton=useRef<HTMLButtonElement>(null);
 const lastRequest=useRef<GameProps['editorTarget']>(null);
 const request=props.editorTarget;
 const start=selection?.[0],end=selection?.[1];
 useEffect(()=>{
  if(!request?.focus||lastRequest.current===request||!state.repo)return;
  if(request.focus==='test'){
   if(!testButton.current)return;
   testButton.current.focus();
  }else{
   if(file!==request.file||!smart.ref.current)return;
   smart.ref.current.select(start??0,end??0);
  }
  // Recomputing the selection during typing must never grab the caret back.
  lastRequest.current=request;
 },[request,file,state.repo,start,end,smart.ref]);
 const checkPanel=useRef<HTMLDivElement>(null);
 useEffect(()=>{if(checkPanel.current)checkPanel.current.scrollTop=0;},[state.tests]);
 const restoreFile=()=>smart.ref.current?.replace(missionStarter(state,file)??content);
 const hasProject=!!state.repo,selectedFileExists=Object.hasOwn(fs,file),firstFile=Object.keys(fs)[0]??'';
 const hintFile=!state.gameplay.fileHintSeen&&state.mission===0&&state.accepted&&!state.completed.includes(0)&&!dirty.includes('index.html')?'index.html':null;
 // eslint-disable-next-line react-hooks/set-state-in-effect -- An external project-file-list change selects an existing fallback if the displayed file was removed.
 useEffect(()=>{if(hasProject&&!selectedFileExists)setFile(firstFile);},[hasProject,selectedFileExists,firstFile]);
 if(!state.repo)return localizeUI(<div className="empty-view"><FolderOpen size={46}/><h2>아직 열린 프로젝트가 없어요.</h2><p>CatHub에서 저장소를 찾고, 터미널에서 복제해 보세요.<br/>복제한 파일이 이곳에 나타납니다.</p><button className="primary-button" onClick={()=>onNavigate('https://cathub.dev/mono/menu-site')}>CatHub에서 프로젝트 찾기</button></div>);
 const openFile=(name:string)=>{
  if(name===hintFile)onAction({type:'file-hint-seen'});
  setFile(name);
 };
 const count=dirty.length;
 const modified=localizedCopy(`파일 ${count}개 수정`,`${count} modified ${count===1?'file':'files'}`,`変更したファイル ${count} 件`,`已修改 ${count} 个文件`)[lang];
 const lines=content.split('\n');
 // Format with the original case index before moving failed checks to the top.
 const checks=state.tests?.mission===state.mission?state.tests.checks
  .map((check,index)=>({...displayMissionCheck(check,state.mission,index),index}))
  .sort((a,b)=>Number(a.passed)-Number(b.passed)):[];
 const passed=!stale&&checks.length===MISSIONS[state.mission].checkNames.length&&checks.every(c=>c.passed);
 // Match the quest's current destination. Don't expose later discovery tasks
 // or point a player back to a failure after their code has changed.
 const target=props.menuQuest??task;
 const repairFile=!props.guided&&!stale&&checks.some(check=>!check.passed)
  &&editorDestination(target)==='source'?target.file:undefined;
 const repairLabel=localizedCopy('수정할 위치로 이동','Go to the line to edit','修正箇所へ移動','前往需要修改的位置')[lang];
 return localizeUI(<div className="editor-app">
  <aside className={'file-explorer '+styles.explorer}>
   <header>EXPLORER {count>0&&<span className={styles.changes} title={modified} aria-label={modified} data-no-translate>
    <Pencil size={11} aria-hidden="true"/>{count}
   </span>}</header>
   <FileContextMenu props={props} path={state.repo.root} folder>
    <div className="project-folder" tabIndex={0}><FolderOpen size={16}/>menu-site</div>
   </FileContextMenu>
   {Object.keys(fs).filter(name=>state.mission===2||DEMO_FILE_NAMES.includes(name)).map(name=>
    <FileContextMenu key={name} props={props} path={state.repo!.root+'/'+name} open={()=>openFile(name)}>
     <button title={name} className={(file===name?'selected':'')+(name===hintFile?' file-hint-glow':'')} onClick={()=>openFile(name)}>
      {name.endsWith('.md')?<FileText size={15}/>:<FileCode2 size={15}/>}
      <span>{name}</span>{name===hintFile&&<em className="file-hint-badge">여기부터!</em>}{dirty.includes(name)&&<i>M</i>}
     </button>
    </FileContextMenu>)}
   <div className="explorer-bottom"><GitBranch size={14}/>main<span>로컬 파일</span></div>
  </aside>
  <div className={'editor-main '+styles.workspace}>
   <div className={styles.toolbar}>
    <div className="editor-file-tab">
     <span><FileCode2 size={16}/>{file}{dirty.includes(file)&&<i/>}</span>
     <span><CheckCircle2 size={13}/>자동 저장</span>
    </div>
    <div className="editor-utility">
     <HistoryButtons controls={smart}/>
     <button onClick={()=>smart.ref.current?.complete()} title="Ctrl+Space" data-no-translate>{localizedCopy('자동완성','Autocomplete','自動補完','自动补全')[lang]}</button>
     <span>Tab 들여쓰기 · Ctrl+Enter 검사</span>
    </div>
   </div>
   <div className="editor-breadcrumb">menu-site <span>/</span> {file}
    <span className="language-tag">{file.endsWith('.css')?'CSS':file.endsWith('.js')?'JavaScript':file.endsWith('.py')?'Python':file.endsWith('.html')?'HTML':'Text'}</span>
   </div>
   {guide?<DirectEditGuide html={fs['index.html']} css={fs['style.css']} file={file} passed={passed}
    missing={!selection} locate={locate} restore={restoreFile}/>:
    task.file===file&&task.find&&<div className="demo-file-help token-help">
     <button className="primary-button small" onClick={selection?locate:restoreFile}>{selection?'고칠 글자 찾기':'이 파일 처음 상태로'}</button>
     <span>{selection?'선택된 글자만 입력해서 바꿔 보세요. 나머지 코드는 그대로 두세요.':'고칠 줄을 찾지 못했어요. 이 파일을 처음 상태로 되돌려 다시 해볼 수 있어요. 실행 취소로 복원도 가능해요.'}</span>
    </div>}
   <div className="code-surface">
    <div className="line-numbers" ref={numbers} aria-hidden="true">{lines.map((_,i)=><div key={i}>{i+1}</div>)}</div>
    <div className="code-input-wrap">
     <pre ref={pre} aria-hidden="true">{lines.map((l,i)=><span className="code-line" key={i}>{highlighted(l)}{'\n'}</span>)}</pre>
     <SmartCodeInput keepLineOnResize controls={smart} file={file} value={content} onChange={value=>onAction({type:'edit',path:file,content:value})}
      onTest={onTest} onScroll={e=>{
       if(pre.current){pre.current.scrollTop=e.currentTarget.scrollTop;pre.current.scrollLeft=e.currentTarget.scrollLeft;}
       if(numbers.current)numbers.current.scrollTop=e.currentTarget.scrollTop;
      }}/>
    </div>
   </div>
   <div className="editor-actions">
    <span>{lines.length} 줄 <i/> UTF-8 <i/> Shift+Tab 이동</span>
    <button className="outline-button small" onClick={()=>onNavigate('http://localhost:5173')}><Globe size={15}/>Ghrom에서 보기</button>
    <button ref={testButton} className="primary-button small" disabled={testing} onClick={onTest}>
     {testing?<Loader2 className="spin" size={15}/>:<Play size={15}/>}검사 실행
    </button>
   </div>
   <div className="check-panel" ref={checkPanel}>
    <header><Braces size={16}/><b>의뢰 검사</b>
     <span role="status" className={passed?'mint-text':'amber-text'}>
      {checks.length>0&&(stale?'수정됨 · 다시 검사 필요':passed?'모든 항목 통과':'수정할 항목 있음')}
     </span>
     {repairFile&&<button type="button" className={styles.repair} data-testid="editor-locate-failure"
      data-no-translate aria-label={repairFile+' · '+repairLabel} title={repairLabel}
      onClick={props.onFollow}>{repairFile} ↗</button>}
    </header>
    {checks.length?checks.map(c=>
     <div className={'check-result '+(c.passed&&!stale?'passed':'')} key={c.index} data-check-index={c.index}>
      {c.passed&&!stale?<CheckCircle2 size={15}/>:<AlertCircle size={15}/>}
      <div><span>{c.name}</span><small>{stale?'이 결과는 수정 전 기록이에요. 다시 검사해 주세요.':c.detail??(c.passed?'통과':'아직 조건을 만족하지 못했어요.')}</small></div>
     </div>):<p>코드를 수정하고 검사를 실행해 보세요.<br/>현재 의뢰의 실제 결과를 확인합니다.</p>}
   </div>
  </div>
 </div>);
}
