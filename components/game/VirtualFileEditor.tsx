'use client';
import {localizedCopy} from '@/lib/game/zh';
import {FileContextMenu} from './FileContextMenu';

import {useEffect,useRef,useState} from 'react';
import {FileCode2,Terminal,Play} from 'lucide-react';
import {useLanguage} from '@/lib/game/i18n';
import {opsPathReadOnly} from '@/lib/game/ops';
import {opsEditorPlan} from '@/lib/game/work-context';
import {LAB_JOBS} from '@/lib/game/code-lab';
import {labInputPath,labSourcePath,labTestPath} from '@/lib/game/code-lab-terminal';
import {RELEASE_ROOT} from '@/lib/game/release';
import {HistoryButtons,SmartCodeInput,useCodeControls} from './SmartCodeInput';
import type {GameProps} from './types';

/** Absolute editor targets use the canonical local virtual filesystem, including deletions. */
export function VirtualFileEditor(props:GameProps){
 const {state,onAction,onCommand,onOpen,editorTarget}=props;
 const language=useLanguage(),tr=(ko:string,en:string,ja:string,zh?:string)=>localizedCopy(ko,en,ja,zh)[language];
 const [path,setPath]=useState(editorTarget?.file??''),[notice,setNotice]=useState<string|null>(null);
 const smart=useCodeControls(),numbers=useRef<HTMLDivElement>(null);
 // eslint-disable-next-line react-hooks/set-state-in-effect -- An external absolute file-open path/token selects its virtual file and clears the old notice; sibling selection stays local.
 useEffect(()=>{if(editorTarget?.file.startsWith('/')){setPath(editorTarget.file);setNotice(null);}},[editorTarget?.file,editorTarget?.token]);
 const files=state.machines.local.files,exists=Object.hasOwn(files,path),content=exists?files[path]:'',folder=path.slice(0,path.lastIndexOf('/'))||'/',prefix=folder==='/'?'/':folder+'/',name=path.slice(path.lastIndexOf('/')+1);
 const siblings=Object.keys(files).filter(file=>file.startsWith(prefix)&&!file.slice(prefix.length).includes('/')).sort();
 const sourceData=opsPathReadOnly(path);
 const readOnly=sourceData||state.gameplay.career.completed.some(id=>path.startsWith('/home/dev/jobs/'+id+'/'))||!!state.gameplay.career.release.published&&path.startsWith(RELEASE_ROOT+'/');
 const ops=readOnly?null:opsEditorPlan(state,path);
 const note=editorTarget?.file===path?editorTarget.check:undefined;
 const last=note&&state.gameplay.ops?.runs[note.jobId];
 const pinned=ops&&note&&last&&!last.passed&&last.hash===note.hash?note:null;
 const noOutput=tr('출력 없음','No output','出力なし','无输出');
 const step=ops&&(!ops.local?tr('내 PC로 돌아가기','Return to your PC','自分のPCに戻る','回到本机')
  :!ops.hasTool?tr('도구 준비','Set up the tool','ツールの準備','准备工具')
  :!ops.here?tr('작업 폴더로 이동','Enter the job folder','作業フォルダーへ移動','进入工作目录')
  :tr('결과 확인 · 통과하면 전달','Check the result · deliver on success','結果を確認 · 合格で納品','检查结果，通过后交付'));
 const labJob=LAB_JOBS.find(job=>path===labSourcePath(job.id));
 const suite=labJob?labTestPath(labJob.id):null;
 const canTest=exists&&!readOnly&&!!suite&&Object.hasOwn(files,suite),limit=LAB_JOBS.some(job=>path===labInputPath(job.id))?4000:name.endsWith('.js')?12000:60000;
 const edit=(value:string)=>{if(!exists||readOnly)return;if(value.length>limit){setNotice(tr(`이 파일은 ${limit.toLocaleString()}자까지 저장할 수 있습니다.`,`This file can contain at most ${limit.toLocaleString()} characters.`,`このファイルは${limit.toLocaleString()}文字まで保存できます。`,`此文件最多可保存${limit.toLocaleString()}个字符。`));return;}onAction({type:'genericfile-edit',path,content:value});setNotice(null);};
 const test=()=>{if(ops){props.queueCommand(ops.nextCommand);return;}if(canTest&&suite){onCommand('node --test '+suite);onOpen('terminal');}else setNotice(tr('이 파일의 검사는 터미널에서 해당 명령을 직접 입력해 주세요.','Type the appropriate test command in the terminal for this file.','このファイルの検査コマンドはターミナルに直接入力してください。'));};
 return <div className={ops?"virtual-file-editor is-ops-editor":"virtual-file-editor"} data-testid="virtual-file-editor" data-no-translate>
  <header className="virtual-editor-header"><div><FileCode2 size={19}/><strong>{name||tr('파일','File','ファイル')}</strong><span>{exists?(readOnly?tr('읽기 전용','Read only','読み取り専用'):tr('자동 저장','Autosaved','自動保存')):tr('파일 없음','File missing','ファイルなし')}</span></div><button type="button" data-testid="virtual-file-terminal" onClick={()=>onOpen('terminal')}><Terminal size={15}/>{tr('터미널로 돌아가기','Back to terminal','ターミナルへ戻る')}</button></header>
  <FileContextMenu props={props} path={folder} folder><p className="virtual-editor-path" data-testid="virtual-file-path" tabIndex={0}>{path}</p></FileContextMenu>
  <nav className="virtual-editor-files" aria-label={tr('같은 폴더의 파일','Files in this folder','同じフォルダーのファイル')}>{siblings.map(file=><FileContextMenu key={file} props={props} path={file} open={()=>{setPath(file);setNotice(null);}}><button type="button" key={file} data-testid={'virtual-file-'+file.slice(prefix.length)} aria-pressed={path===file} onClick={()=>{setPath(file);setNotice(null);}}>{file.slice(prefix.length)}</button></FileContextMenu>)}</nav>
  {notice&&<p className="virtual-editor-notice" role="status">{notice}</p>}
  {!exists?<section className="virtual-editor-missing" role="status"><h2>{tr('이 파일이 없거나 이동됐습니다.','This file is missing or was moved.','このファイルは存在しないか移動されました。')}</h2><p>{tr('열린 화면에 옛 내용을 남기지 않습니다. 위 목록에서 다른 파일을 고르거나 터미널에서 ls로 확인하세요.','The editor does not retain old contents. Choose another file above or inspect the folder with ls in the terminal.','古い内容は表示しません。上の一覧で別のファイルを選ぶか、ターミナルのlsで確認してください。')}</p><button type="button" onClick={()=>onOpen('terminal')}>{tr('터미널 열기','Open terminal','ターミナルを開く')}</button></section>:<>
   {readOnly?<p className="virtual-editor-notice">{sourceData?tr('의뢰 원본 데이터는 읽기 전용이에요. 수정할 코드 파일을 위 목록에서 고르세요.','Job source data is read only. Choose the code file to edit from the list above.','依頼の元データは読み取り専用です。上の一覧で修正するコードを選びましょう。'):tr('전달·배포한 파일은 읽기 전용입니다. 실험하려면 터미널에서 다른 폴더로 복사해 주세요.','Delivered or released files are read only. Copy them to another folder in the terminal to experiment.','提出・公開済みファイルは読み取り専用です。試すにはターミナルで別フォルダーへコピーしてください。')}</p>:<div className="virtual-editor-tools"><HistoryButtons controls={smart}/><button type="button" data-testid="virtual-editor-complete" onClick={()=>smart.ref.current?.complete()}>{tr('자동완성','Complete','補完')}</button><span>Ctrl + Space · Tab{(canTest||ops)&&" · Ctrl / ⌘ + Enter"}</span></div>}
   {pinned&&<aside className="virtual-editor-check" data-testid="virtual-editor-last-check">
    <strong>{tr('직전 검사','Last check','前回の検査','上次检查')}</strong>
    <div><span>{tr('내 결과','My result','自分の結果','我的结果')}</span><code>{pinned.received??noOutput}</code></div>
    <div><span>{tr('기대값','Expected','期待値','期望值')}</span><code>{pinned.expected??noOutput}</code></div>
   </aside>}
   {ops&&<div className="virtual-editor-command" data-testid="virtual-editor-command">
    <div><strong>{step}</strong><span>{tr('명령을 넣고 터미널에서 Enter','Insert, then press Enter in the terminal','入力後、ターミナルでEnter','填入命令后在终端按 Enter')}</span></div>
    <button type="button" data-testid="virtual-queue-command" onClick={test}><Terminal size={15} aria-hidden="true"/><span>{tr('넣기','Insert','入力','填入')}</span><code>{ops.nextCommand}</code></button>
   </div>}
   <div className="virtual-code-surface"><div className="virtual-line-numbers" ref={numbers} aria-hidden="true">{content.split('\n').map((_,i)=><div key={i}>{i+1}</div>)}</div><div className="virtual-code-input" data-testid="virtual-file-source">{readOnly?<pre>{content}</pre>:<SmartCodeInput controls={smart} file={path} value={content} onChange={edit} onTest={test} onScroll={event=>{if(numbers.current)numbers.current.scrollTop=event.currentTarget.scrollTop;}}/>}</div></div>
   <footer className="virtual-editor-footer"><span>{content.length.toLocaleString()} / {limit.toLocaleString()} · {tr('가상 로컬 파일','Virtual local file','仮想ローカルファイル')}</span>{canTest&&<button type="button" data-testid="virtual-editor-test" onClick={test}><Play size={14}/>{tr('터미널에서 검사 실행','Run tests in terminal','ターミナルで検査を実行')}</button>}</footer>
   {!readOnly&&!ops&&(canTest||state.machine!=='local')&&<section className="virtual-editor-test-note">{canTest&&<p>{tr('Ctrl+Enter는 실제 node --test 명령을 터미널에 보냅니다. Node가 설치되어 있어야 합니다. 실패한 입력·기대값·실제값은 터미널 출력에서 확인하세요.','Ctrl+Enter sends the actual node --test command to the terminal. Node must be installed. Inspect failed inputs, expected values and actual values in its output.','Ctrl+Enterは実際のnode --testをターミナルに送ります。Nodeのインストールが必要です。失敗した入力・期待値・実際の値はターミナル出力で確認してください。')}</p>}{state.machine!=='local'&&<p>{tr('현재 터미널은 서버에 연결되어 있습니다. 이 편집기는 내 PC 파일을 표시합니다. 로컬에서 검사하려면 터미널에서 exit를 입력하세요.','The terminal is connected to the server; this editor shows your local PC files. Type exit in the terminal to test locally.','現在のターミナルはサーバー接続中。このエディターは自分のPCのファイルです。ローカルで検査するにはexitを入力してください。')}</p>}</section>}
  </>}
 </div>;
}
