import {MAX_SAVE_CHARS,WORKSPACE_SAVE_BUDGET_CHARS} from './save-limits.ts';
import {CAFE_CALCULATION_CASES,checkoutDetail} from './cafe-calculation.ts';
import {apiEndpoint} from './api-address.ts';
import {PRACTICE_CUSTOMERS} from './customers.ts';
import {HOME, PROJECT, REPO_URL, INITIAL_FILES, MISSIONS} from './content.ts';
import {createGameplay,COSMETICS,DESIGN_CHOICES,gameMessages,canClaimColor,type Gameplay,type DesignId} from './gameplay.ts';
import {createPractice,evaluatePractice,practiceJob} from './practice.ts';
import {applyCareer,type CareerAction} from './career.ts';
import {applyLab,type LabAction} from './code-lab-state.ts';
import {RELEASE_ROOT,invalidateRelease} from './release.ts';
import {STUDIO_ROOT,checkStudioFileWrite,invalidateStudio} from './studio.ts';
import {parseTerminalInput,terminalArgumentError} from './terminal-shell.ts';
import {TERMINAL_FULL,TERMINAL_TRUNCATED,type TerminalNotice} from './terminal-notices.ts';
import {removeVirtualEntries} from './terminal-remove.ts';
import {cloneDestinationTaken,createFolders,putProjectFiles,touchFile,transferFile} from './terminal-files.ts';
import {checkLabFileWrite,syncLabWorkspace,dispatchLabNode} from './code-lab-terminal.ts';
import {dispatchCareerNode} from './career-code-terminal.ts';
import {editionAllowsAction,editionAllowsCommand,editionAllowsPath,DEMO_LOCKED_MESSAGE,type GameEdition} from './edition.ts';
import {applyOps,dispatchPython,dispatchSqlite,opsPathReadOnly,type OpsAction} from './ops.ts';
import {applyFinale,type FinaleAction} from './finale.ts';
import {LOADOUT_SLOTS,loadoutItem,itemUnlocked,type LoadoutSlot} from './progression.ts';
import {suggestionLine} from './terminal-suggest.ts';

export type Files = Record<string,string>;
export type MachineId = 'local'|'server';
export type Check = {name:string;passed:boolean;detail?:string};
export type Snapshot = {id:string;message:string;files:Files;mission:number;hash:string};
export type Machine = {cwd:string;tools:string[];updated:boolean;files:Files;dirs:string[];dependencies:string[];pythonDeps:string[];processes:{frontend:boolean;backend:boolean};frontendRoot:string|null;backendRoot:string|null;backendSource:string|null;cloned:boolean};
export type GameState = {
 gameplay:Gameplay;
 version:1;mission:number;accepted:boolean;credits:number;xp:number;completed:number[];badges:string[];
 machine:MachineId;machines:Record<MachineId,Machine>;serverReady:boolean;
 discovered:{search:boolean;repo:boolean;preview:boolean};
 repo:null|{root:string;staged:Record<string,string|null>;commits:Snapshot[];remote:Snapshot;merged:Snapshot;deployed:Snapshot;pr:null|{commit:Snapshot;status:'changes-requested'|'approved'|'merged';feedback:string}};
 tests:null|{hash:string;mission:number;checks:Check[]};testRequest:number;
 orders:{id:number;item:string;quantity:number}[];localOrders:{id:number;item:string;quantity:number}[];apiEvidence:{menu:boolean;order:boolean};
 notice:string;logs:string[];history:{command:string;output:string;error:boolean;machine:MachineId;cwd:string;notice?:TerminalNotice}[];
};
export type Action = LabAction|CareerAction|OpsAction|FinaleAction|{type:'equip-loadout';slot:LoadoutSlot;id:string}|{type:'file-hint-seen'}|{type:'genericfile-edit';path:string;content:string}|{type:'practice-submit'|'practice-draft';id:string;answer:string}|{type:'inspect-preview';mobile:boolean;quantity:number}|{type:'serve-customer';customer:number;quantity:number}|{type:'celebrate-opening'}|{type:'accept'}|{type:'discover';what:'search'|'repo'|'preview'}|{type:'edit';path:string;content:string}|{type:'test-result';hash:string;checks:Check[];designChoice?:DesignId|null;designPassed?:boolean}|{type:'open-pr'}|{type:'merge-pr'}|{type:'deploy'}|{type:'next-mission'}|{type:'install-server'}|{type:'request-tests'}|{type:'clear-notice'}|{type:'read-message';id:string}|{type:'claim-bonus';id:string}|{type:'buy-cosmetic';id:string}|{type:'equip-cosmetic';id:string}|{type:'choose-design';id:string};
export type CommandResult={state:GameState;output:string;error:boolean;openFile?:string;checkedOpsJob?:string};

function machine(language:Language,server=false):Machine{return {cwd:HOME,tools:server?[]:['git'],updated:false,files:{[HOME+'/welcome.txt']:welcomeNote(language,server)},dirs:['/','/home',HOME],dependencies:[],pythonDeps:[],processes:{frontend:false,backend:false},frontendRoot:null,backendRoot:null,backendSource:null,cloned:false};}
export function createGame(language:Language='ko'):GameState{return {gameplay:createGameplay(),version:1,mission:0,accepted:false,credits:120,xp:0,completed:[],badges:[],machine:'local',machines:{local:machine(language),server:machine(language,true)},serverReady:false,discovered:{search:false,repo:false,preview:false},repo:null,tests:null,testRequest:0,orders:[],localOrders:[],apiEvidence:{menu:false,order:false},notice:'',logs:['[system] 워크스테이션이 시작되었습니다.'],history:[]};}
import {starterFiles,welcomeNote} from './starter-files.ts';
import {cafeService,kitchenPreview,parseBackend} from './cafe-backend.ts';
import type {Language} from './translations.ts';

export function clone<T>(data:T):T{return JSON.parse(JSON.stringify(data));}
export function sourceHash(files:Files):string {const str=Object.keys(files).sort().map(k=>k+'\0'+files[k]).join('\0');let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}return (h>>>0).toString(16);}
export function resolvePath(cwd:string,path:string):string {let p=path||HOME;if(p==='~'||p.startsWith('~/'))p=HOME+p.slice(1);if(!p.startsWith('/'))p=cwd+'/'+p;const out:string[]=[];for(const part of p.split('/')){if(!part||part==='.')continue;if(part==='..')out.pop();else out.push(part);}return '/'+out.join('/');}
const MAX_STORED_PATH=300,MAX_STORED_FILE=60000;
function storedPath(path:string):string{if(path.length>MAX_STORED_PATH)throw new Error('ENAMETOOLONG: Path exceeds 300 characters.');return path;}
function storedFile(path:string,content:string):void{storedPath(path);const limit=['/home/dev/studio/launch/assets.json','/home/dev/studio/workbench/assets.json'].includes(path)?500000:MAX_STORED_FILE;if(content.length>limit)throw new Error('EFBIG: File exceeds '+limit.toLocaleString('en-US')+' characters.');checkLabFileWrite(path,content);checkStudioFileWrite(path,content);}
function commandPath(cwd:string,path:string):string{return storedPath(resolvePath(cwd,path));}
function validateFiles(root:string,files:Files):void{storedPath(root);for(const [p,c] of Object.entries(files))storedFile(root+'/'+p,c);}
export function filesAt(m:Machine,root:string):Files{const r:Files={};for(const [p,c] of Object.entries(m.files))if(p.startsWith(root+'/'))r[p.slice(root.length+1)]=c;return r;}
export function projectFiles(state:GameState):Files{return state.repo?filesAt(state.machines.local,state.repo.root):{};}
function localPathReadOnly(s:GameState,path:string):boolean{return opsPathReadOnly(path)||!s.gameplay.career.studio&&(path===STUDIO_ROOT||path.startsWith(STUDIO_ROOT+'/'))||s.gameplay.career.completed.some(id=>path==='/home/dev/jobs/'+id||path.startsWith('/home/dev/jobs/'+id+'/'))||!!s.gameplay.career.release.published&&(path===RELEASE_ROOT||path.startsWith(RELEASE_ROOT+'/'));}
export function isProjectServerRunning(state:GameState):boolean{return !!state.repo&&state.machines.local.processes.frontend&&state.machines.local.frontendRoot===state.repo.root;}
export function changedFiles(current:Files,base:Files):string[]{
 const names=new Set([...Object.keys(current),...Object.keys(base)]);
 return [...names].filter(k=>current[k]!==base[k]);
}
export function dirtyFiles(s:GameState):string[]{
 return s.repo?changedFiles(projectFiles(s),s.repo.commits.at(-1)!.files):[];
}
function putFiles(m:Machine,root:string,files:Files){validateFiles(root,files);putProjectFiles(m,root,files);}
function log(s:GameState,line:string){s.logs.push(line);s.logs=s.logs.slice(-60);}
function snapshot(files:Files,message:string,id:string,mission:number):Snapshot{return {id,message,files:clone(files),mission,hash:sourceHash(files)};}
export function tokenize(input:string):string[]{const parts:string[]=[];let part='',quote='',active=false,escape=false;for(const c of input.trim()){if(escape){part+=c;escape=false;active=true;continue;}if(c==='\\'&&quote!=="'"){escape=true;continue;}if(quote){if(c===quote)quote='';else part+=c;active=true;continue;}if(c==='"'||c==="'"){quote=c;active=true;continue;}if(/\s/.test(c)){if(active){parts.push(part);part='';active=false;}}else{part+=c;active=true;}}if(quote||escape)throw new Error('따옴표 또는 역슬래시가 닫히지 않았어요.');if(active)parts.push(part);return parts;}

/** The first report previews the same regression that starts chapter two. */
export function checkoutStartSource(repo:NonNullable<GameState['repo']>){
 return (repo.commits[0]?.files['app.js']??INITIAL_FILES['app.js']).replace('price * quantity','price + quantity');
}

function nextCommitId(repo:NonNullable<GameState['repo']>){
 return 'c'+String(repo.commits.length).padStart(4,'0');
}

/** Keep the deployed site intact. If a player has an unpublished branch,
 * apply the client's checkout change locally on top of unrelated commits.
 * Never publish their files or overwrite a competing checkout edit. */
function receiveCheckout(state:GameState){
 const repo=state.repo;
 if(!repo)return;
 const head=repo.commits.at(-1)!;
 const synchronized=head.id===repo.remote.id&&head.id===repo.deployed.id;
 const path=repo.root+'/app.js',working=state.machines.local.files;
 const original=repo.deployed.files['app.js'];
 const untouched=working[path]===original&&!Object.hasOwn(repo.staged,'app.js');
 if(!synchronized&&(!untouched||head.files['app.js']!==original||repo.remote.files['app.js']!==original))return;
 const source=checkoutStartSource(repo);
 const incoming=snapshot({...head.files,'app.js':source},'Mono Cafe: update checkout for the first orders',nextCommitId(repo),1);
 repo.commits.push(incoming);
 if(synchronized)repo.remote=clone(incoming);
 if(untouched)working[path]=source;
}

/** Check the requested snapshot only. A local pass is not a review of a different commit. */
export function cafeChecksPassed(s:GameState,hash=sourceHash(projectFiles(s))):boolean{
 const tests=s.tests;
 return !!tests&&tests.mission===s.mission&&tests.hash===hash
  &&tests.checks.length===MISSIONS[s.mission].checkNames.length&&tests.checks.every(c=>c.passed);
}

export function remoteChecksPassed(s:GameState):boolean{
 const remote=s.repo?.remote;
 if(!remote||remote.id==='c0000'||!cafeChecksPassed(s,remote.hash))return false;
 if(s.mission!==1)return true;
 // A corrected formula can match the old menu commit byte for byte. Where
 // a new checkout exists, wait for its push. Older saves can lack that commit.
 if(remote.mission!==1&&s.repo?.commits.at(-1)?.mission===1)return false;
 return checkoutWorks(remote.files['app.js']??'');
}

/** Reset goes back to the file the client sent for this chapter, in its original
 * language. The first clone predates the checkout regression. */
export function missionStarter(state:Pick<GameState,'mission'|'repo'>,file:string):string|undefined{
 const {mission,repo}=state;
 if(!repo)return;
 if(file==='app.js'&&mission===1)return checkoutStartSource(repo);
 const initial=repo.commits[0]?.files;
 if(initial&&Object.hasOwn(initial,file))return initial[file];
 return Object.hasOwn(INITIAL_FILES,file)?INITIAL_FILES[file]:undefined;
}

export function calculateTotal(code:string,price:number,quantity:number):number{
 const clean=code.replace(/\/\*[\s\S]*?\*\//g,comment=>' '+comment.replace(/[^\r\n]/g,'')).replace(/\/\/[^\n]*/g,'').trim();
 const match=clean.match(/^function\s+calculateTotal\s*\(\s*price\s*,\s*quantity\s*\)\s*\{([\s\S]*)\}\s*;?$/);
 if(!match)throw new Error('지원 범위: calculateTotal(price, quantity) 함수, 숫자·사칙연산·변수·return.');
 const vars:Record<string,number>={price,quantity};let returned=false,result=0;
 const expr=(src:string):number=>{const tokens=src.match(/(?:\d+(?:\.\d*)?|\.\d+)|[A-Za-z_$][\w$]*|[()+\-*/%]/g)||[];if(tokens.join('')!==src.replace(/\s/g,''))throw new Error('지원하지 않는 연산 또는 문법입니다.');let i=0;
  const atom=():number=>{const t=tokens[i++];if(t==='('){const n=sum();if(tokens[i++]!==')')throw new Error('닫는 괄호가 필요합니다.');return n;}if(t==='-')return -atom();if(t==='+')return atom();if(t&&/^\d|^\./.test(t))return Number(t);if(t&&Object.hasOwn(vars,t))return vars[t];throw new Error(`정의되지 않은 값: ${t??'빈 표현식'}`);};
  const product=():number=>{let n=atom();while(['*','/','%'].includes(tokens[i])){const op=tokens[i++],b=atom();n=op==='*'?n*b:op==='/'?n/b:n%b;}return n;};
  const sum=():number=>{let n=product();while(['+','-'].includes(tokens[i])){const op=tokens[i++],b=product();n=op==='+'?n+b:n-b;}return n;};
  const n=sum();if(i!==tokens.length||!Number.isFinite(n))throw new Error('유효한 숫자 결과가 필요합니다.');return n;};
 // Support ASI only at a new declaration or return; arithmetic continues across other lines.
 const statements=match[1].trim().split(/;|\r?\n(?=\s*(?:const\b|let\b|return\b))/).map(x=>x.trim()).filter(Boolean);
 if(statements.length>20)throw new Error('이 실습에서는 20개 이하의 문장을 지원합니다.');
 for(const st of statements){if(returned)throw new Error('return 다음 문장은 이 실습에서 지원하지 않습니다.');const decl=st.match(/^(?:const|let)\s+([A-Za-z_$][\w$]*)\s*=\s*([\s\S]+)$/);if(decl){if(Object.hasOwn(vars,decl[1]))throw new Error('이미 선언한 변수입니다.');vars[decl[1]]=expr(decl[2]);continue;}const ret=st.match(/^return\b[ \t]*(\S[\s\S]*)$/);if(ret){result=expr(ret[1]);returned=true;continue;}throw new Error('지원 범위: const/let 변수 선언과 return 산술식.');}
 if(!returned)throw new Error('return으로 합계를 돌려주세요.');return result;
}

/** Match the same changing orders in the editor, client guide and progress inspector. */
export function checkoutWorks(source:string):boolean{
 try{
  return CAFE_CALCULATION_CASES.every(group=>group.every(([price,quantity])=>
   calculateTotal(source,price,quantity)===price*quantity));
 }catch{return false;}
}

export {parseBackend};

// Commit file placement and progress together. When the save is almost full,
// allow a player to shrink an existing workspace without losing earlier files.
function finishWorkspace(before:GameState,next:GameState):GameState{
 const size=JSON.stringify(next).length;
 if(size<=WORKSPACE_SAVE_BUDGET_CHARS)return next;
 if(size<=MAX_SAVE_CHARS){
  // Keep the reserved space available for the delivery, test and ending
  // records. Inspect the files only when a save is actually near its limit.
  const prev=before.machines.local.files,files=next.machines.local.files;
  const keys=Object.keys(files);
  if(keys.length===Object.keys(prev).length&&keys.every(path=>files[path]===prev[path]))return next;
  if(size<=JSON.stringify(before).length)return next;
 }
 const previous=clone(before);
 previous.notice='저장 공간이 부족해 작업을 적용하지 않았어요. 필요 없는 파일을 정리한 뒤 다시 시도하세요.';
 return JSON.stringify(previous).length<=MAX_SAVE_CHARS?previous:clone(before);
}

export function act(state:GameState,action:Action,edition:GameEdition='full'):GameState{
 if(!editionAllowsAction(state,action,edition))return {...clone(state),notice:DEMO_LOCKED_MESSAGE};
 const s=clone(state);s.notice='';
 if(action.type.startsWith('career-')){
  applyCareer(s,action as CareerAction);
  invalidateStudio(s);
  return finishWorkspace(state,s);
 }
 if(action.type.startsWith('lab-'))return finishWorkspace(state,applyLab(s,action as LabAction));
 if(action.type.startsWith('ops-'))return finishWorkspace(state,applyOps(s,action as OpsAction));
 if(action.type.startsWith('finale-'))return applyFinale(s,action as FinaleAction);
 if(action.type==='equip-loadout'){const item=LOADOUT_SLOTS.includes(action.slot)?loadoutItem(action.slot,action.id):undefined;if(item&&itemUnlocked(s.xp,item,edition==='full'?s.gameplay.career.rush:undefined))s.gameplay.loadout={...s.gameplay.loadout,[item.slot]:item.id};return s;}
 if(action.type==='file-hint-seen'){s.gameplay.fileHintSeen=true;return s;}
 if(action.type==='practice-submit'||action.type==='practice-draft'){
  const job=practiceJob(action.id);
  if(!job||typeof action.answer!=='string'||action.answer.length>80)return s;
  const practice=s.gameplay.practice??(s.gameplay.practice=createPractice());
  practice.drafts[job.id]=action.answer;
  if(action.type==='practice-draft'){delete practice.results[job.id];return s;}
  const proof=evaluatePractice(job.id,action.answer);practice.results[job.id]=proof;
  if(proof.passed&&!practice.completed.includes(job.id)){
   practice.completed.push(job.id);s.credits+=job.credits;s.xp+=job.xp;
  }
  return s;
 }
 if(action.type==='celebrate-opening'){if(MISSIONS.every((_,i)=>s.completed.includes(i))&&!s.gameplay.openingCelebrated){s.gameplay.openingCelebrated=true;if(!s.badges.includes('동네 해결사'))s.badges.push('동네 해결사');s.notice='모노 카페, 정식 오픈! 동네 해결사 배지를 받았어요.';}return s;}
 if(action.type==='serve-customer'){
  const order=PRACTICE_CUSTOMERS[s.gameplay.servedCustomers];
  if(s.mission!==1||!s.repo||!order||action.customer!==s.gameplay.servedCustomers)return s;
  if(action.quantity!==order.quantity){s.notice='주문서의 잔 수를 다시 봐 주세요. 다시 건네도 괜찮아요.';return s;}
  try{if(calculateTotal(projectFiles(s)['app.js'],order.price,order.quantity)!==order.price*order.quantity){s.notice='계산 규칙을 먼저 고쳐 주세요.';return s;}}catch{s.notice='계산 규칙을 먼저 고쳐 주세요.';return s;}
  s.gameplay.servedCustomers++;s.notice=s.gameplay.servedCustomers===3?'세 손님 모두 받았어요!':'고마워요! 다음 손님이 왔어요.';return s;
 }
 if(action.type==='inspect-preview'){if(isProjectServerRunning(s)&&((s.mission===0&&action.mobile)||(s.mission===1&&action.quantity===3))&&!s.gameplay.inspected.includes(s.mission))s.gameplay.inspected.push(s.mission);return s;}
 if(action.type==='accept'){s.accepted=true;return s;}
 if(action.type==='clear-notice')return s;
 if(action.type==='read-message'){if(gameMessages(s).some(m=>m.id===action.id)&&!s.gameplay.readMessages.includes(action.id))s.gameplay.readMessages.push(action.id);return s;}
 if(action.type==='choose-design'){const choice=DESIGN_CHOICES.find(c=>c.id===action.id);if(choice&&s.gameplay.designChoice!==choice.id){s.gameplay.designChoice=choice.id;s.gameplay.designEvidence=null;}return s;}
 if(action.type==='buy-cosmetic'||action.type==='equip-cosmetic'){
  const item=COSMETICS.find(c=>c.id===action.id);if(!item)return s;
  const owned=s.gameplay.ownedCosmetics.includes(item.id);
  if(action.type==='equip-cosmetic'){if(owned){s.gameplay.equippedCosmetic=item.id;s.notice=item.name+' 배경을 적용했어요.';}return s;}
  if(owned)return s;
  if(s.credits<item.price){s.notice='크레딧이 부족해요. 의뢰나 보너스 과제를 완성해 보세요.';return s;}
  s.credits-=item.price;s.gameplay.ownedCosmetics.push(item.id);s.gameplay.equippedCosmetic=item.id;s.notice=item.name+' 배경을 구입하고 적용했어요.';return s;
 }
 if(action.type==='claim-bonus'){
  if(s.gameplay.claimedBonuses.includes(action.id))return s;
  const explorer=action.id==='explorer'&&Object.values(s.gameplay.exploration).every(Boolean);
  const color=action.id==='color'&&canClaimColor(s,sourceHash(projectFiles(s)));
  if(!explorer&&!color){s.notice='과제 조건을 먼저 완료해 주세요.';return s;}
  const reward=explorer?40:60,xp=explorer?20:30,badge=explorer?'터미널 탐험가':'컬러 실험가';
  s.gameplay.claimedBonuses.push(action.id);s.credits+=reward;s.xp+=xp;if(!s.badges.includes(badge))s.badges.push(badge);
  s.notice=badge+' 달성! '+reward+' cr와 '+xp+' XP를 받았어요.';return s;
 }
 if(action.type==='discover'){s.discovered[action.what]=true;return s;}
 if(action.type==='genericfile-edit'){
  if(s.machine!=='local'){s.notice='File editing is available on workstation only. exit to return to local files.';return s;}
  try{const path=commandPath(s.machines.local.cwd,action.path);if(!Object.hasOwn(s.machines.local.files,path)){s.notice='File not found. Open an existing local file.';return s;}if(opsPathReadOnly(path)){s.notice='의뢰 원본 데이터는 읽기 전용이에요. cp로 복사해서 실험해 보세요.';return s;}if(localPathReadOnly(s,path)){s.notice='전달한 파일은 읽기 전용이에요. 다른 폴더로 복사해 실험해 보세요.';return s;}if(typeof action.content!=='string')return s;storedFile(path,action.content);if(path.startsWith('/home/dev/jobs/')&&action.content.length>20000)throw Error('Job files can contain up to 20,000 characters.');s.machines.local.files[path]=action.content;if(edition==='full'){syncLabWorkspace(s);invalidateRelease(s);invalidateStudio(s);}}catch(e){s.notice=(e as Error).message;}return finishWorkspace(state,s);
 }
 if(action.type==='edit'){if(!s.repo)return s;if(action.content.length>(['/home/dev/studio/launch/assets.json','/home/dev/studio/workbench/assets.json'].includes(s.repo.root+'/'+action.path)?500000:60000)){s.notice='파일은 '+(['/home/dev/studio/launch/assets.json','/home/dev/studio/workbench/assets.json'].includes(s.repo.root+'/'+action.path)?'500,000':'60,000')+'자까지 편집할 수 있어요.';return s;}if(!Object.hasOwn(projectFiles(s),action.path))return s;const path=s.repo.root+'/'+action.path;if(localPathReadOnly(s,path)){s.notice='전달한 파일은 읽기 전용이에요. 다른 폴더로 복사해 실험해 보세요.';return s;}try{storedFile(path,action.content);}catch(e){s.notice=(e as Error).message;return s;}s.machines.local.files[path]=action.content;if(edition==='full'){syncLabWorkspace(s);invalidateRelease(s);invalidateStudio(s);}return finishWorkspace(state,s);}
 if(action.type==='request-tests'){s.testRequest++;return s;}
 if(action.type==='test-result'){if(action.hash!==sourceHash(projectFiles(s)))return s;s.tests={hash:action.hash,mission:s.mission,checks:action.checks};if(action.designChoice&&action.designChoice===s.gameplay.designChoice)s.gameplay.designEvidence={hash:action.hash,choice:action.designChoice,passed:action.designPassed===true};s.notice=action.checks.every(c=>c.passed)?(action.designChoice===s.gameplay.designChoice&&action.designChoice?(action.designPassed?'화면과 색상 모두 통과! 보너스 창에서 보상을 받아 보세요.':'의뢰 검사는 통과했어요. 선택한 버튼 색은 아직 달라요.'):'손님 확인을 마쳤어요. 지우에게 알려 주세요.'):'아직 해결할 항목이 있어요. 검사 결과를 확인해 보세요.';return s;}
 if(action.type==='install-server'){if(s.mission<2){s.notice='세 번째 의뢰에서 서버가 지급됩니다.';return s;}s.serverReady=true;log(s,'[mono-server] Ubuntu 24.04 설치 완료 · 가상 서버');return s;}
 if(action.type==='next-mission'){
  if(!s.completed.includes(s.mission)||s.mission>=MISSIONS.length-1)return s;
  s.mission++;
  s.accepted=true;
  s.tests=null;
  s.apiEvidence={menu:false,order:false};
  if(s.repo)s.repo.pr=null;
  if(s.mission===1){
   receiveCheckout(s);
   if(JSON.stringify(s).length>WORKSPACE_SAVE_BUDGET_CHARS){
    const previous=clone(state);
    previous.notice='다음 의뢰를 저장할 공간이 부족해요. 작업실 파일을 정리한 뒤 다시 시도하세요.';
    return JSON.stringify(previous).length<=MAX_SAVE_CHARS?previous:clone(state);
   }
  }
  return s;
 }
 const r=s.repo;if(!r)return s;
 if(action.type==='open-pr'){
  if(r.remote.id==='c0000'){s.notice='새 커밋을 먼저 CatHub에 push해 주세요.';return s;}
  const evidence=remoteChecksPassed(s);
  r.pr={commit:clone(r.remote),status:evidence?'approved':'changes-requested',feedback:evidence?'민서: 요청한 조건을 모두 확인했어요. 이 커밋은 병합할 수 있습니다.':'민서: 이 원격 커밋에 대한 통과 기록이 없어요. 최신 파일로 검사를 통과하고, 그 파일을 커밋·push한 뒤 다시 검토해 주세요.'};return s;
 }
 if(action.type==='merge-pr'){if(r.pr?.status!=='approved'){s.notice='먼저 최신 변경의 PR 검토를 통과하세요.';return s;}if(r.pr.commit.id!==r.remote.id){s.notice='PR 뒤에 새 push가 있어요. 다시 검토해 주세요.';return s;}r.merged=clone(r.pr.commit);r.pr.status='merged';return s;}
 if(action.type==='deploy'){
  if(s.completed.includes(s.mission)){s.notice='이미 완료한 의뢰예요. 보너스 과제도 도전해 보세요.';return s;}
  if(r.pr&&r.remote.id!==r.pr.commit.id){s.notice='PR 뒤에 새 push가 있어요. 다시 검토해 주세요.';return s;}
  if(r.pr?.status!=='merged'||r.merged.id!==r.pr.commit.id){s.notice='검토를 통과한 PR을 먼저 병합해 주세요.';return s;}
  if(s.mission===2){const m=s.machines.server;if(!m.processes.backend||m.backendSource!==r.merged.files['server.py']||!s.apiEvidence.menu||!s.apiEvidence.order){s.notice='검토한 버전의 서버를 실행하고 API의 메뉴 조회·주문 요청을 확인하세요.';return s;}}
  r.deployed=clone(r.merged);s.completed.push(s.mission);s.credits+=MISSIONS[s.mission].reward;s.xp+=MISSIONS[s.mission].xp;s.badges.push(MISSIONS[s.mission].badge);s.notice='의뢰 완료! 보상과 배지가 지급되었습니다.';log(s,`[release] v1.${s.mission}.0 · ${r.deployed.id} 배포 완료`);return s;
 }
 return s;
}

export const MAX_TERMINAL_OUTPUT_CHARS=12000;
export const MAX_TERMINAL_OUTPUT_BYTES=24000;
export const MAX_TERMINAL_HISTORY_JSON_CHARS=128000;
/** Bound presentation only. Redirects have already consumed the original complete output. */
function terminalOutput(output:string):string{
 const encoder=new TextEncoder();if(output.length<=MAX_TERMINAL_OUTPUT_CHARS&&encoder.encode(output).byteLength<=MAX_TERMINAL_OUTPUT_BYTES)return output;
 let low=0,high=Math.min(output.length,MAX_TERMINAL_OUTPUT_CHARS-TERMINAL_TRUNCATED.length);
 while(low<high){const middle=Math.ceil((low+high)/2);if(encoder.encode(output.slice(0,middle)+TERMINAL_TRUNCATED).byteLength<=MAX_TERMINAL_OUTPUT_BYTES)low=middle;else high=middle-1;}
 let prefix=output.slice(0,low);if(/[\uD800-\uDBFF]$/.test(prefix))prefix=prefix.slice(0,-1);return prefix+TERMINAL_TRUNCATED;
}
function recordTerminal(s:GameState,input:string,output:string,error:boolean,machine:MachineId,cwd:string,notice?:TerminalNotice):void{
 if(input.trim())s.history.push({command:input,output,error,machine,cwd,...(notice?{notice}:{})});
 s.history=s.history.slice(-100);
 const withoutHistory=JSON.stringify({...s,history:[]}).length-2;
 const budget=Math.max(2,Math.min(MAX_TERMINAL_HISTORY_JSON_CHARS,WORKSPACE_SAVE_BUDGET_CHARS-withoutHistory));
 while(s.history.length&&JSON.stringify(s.history).length>budget)s.history.shift();
}

export function runCommand(state:GameState,input:string,edition:GameEdition='full',language:Language='ko'):CommandResult{
 let s=clone(state);s.notice='';const origin=s.machine,cwd=s.machines[origin].cwd;let error=false;let output='';let openFile:string|undefined,checkedOpsJob:string|undefined;
 const fail=(text:string)=>{error=true;output=text;};
 let args:string[],redirect:ReturnType<typeof parseTerminalInput>['redirect']=null,stdin:string|null=null;try{const parsed=parseTerminalInput(input,tokenize);args=tokenize(parsed.command);redirect=parsed.redirect;stdin=parsed.stdin;}catch(e){args=[];const message=(e as Error).message;fail(message.startsWith('shell:')?message:'shell: '+message);}
 if(!editionAllowsCommand(state,args,redirect,edition,stdin)){
  const output=DEMO_LOCKED_MESSAGE;s.notice=output;
  recordTerminal(s,input,output,true,origin,cwd);
  return {state:s,output,error:true};
 }
 const m=s.machines[s.machine];const [cmd,...a]=args;const root=s.machine==='local'?(s.repo?.root??PROJECT):PROJECT;
 const protectDelivered=(path:string)=>{if(s.machine==='local'&&opsPathReadOnly(path))throw Error('Read-only: this is the job’s source data. Copy it with cp to experiment.');if(s.machine==='local'&&!s.gameplay.career.studio&&(path===STUDIO_ROOT||path.startsWith(STUDIO_ROOT+'/')))throw Error('Studio workspace is reserved. Publish your first app and create an editable draft in My app studio.');if(s.machine==='local'&&localPathReadOnly(s,path))throw Error('Read-only: this project has already been delivered. Copy it to a different folder to experiment.');};
 const inProject=()=>m.cwd===root||m.cwd.startsWith(root+'/');
 const has=(t:string)=>m.tools.includes(t);
 const requireTool=(t:string)=>{if(!has(t)){fail(`${cmd}: command not found\n도구가 이 컴퓨터에 설치되어 있지 않습니다.`);return false;}return true;};
 const manifest=()=>{const raw=m.files[m.cwd+'/package.json'];if(!raw){fail(`npm ERR! code ENOENT\nnpm ERR! Could not read package.json: ${m.cwd}/package.json`);return null;}try{return JSON.parse(raw);}catch{fail('npm ERR! code EJSONPARSE\npackage.json must be valid JSON.');return null;}};
 try{
 const argumentError=cmd?terminalArgumentError(cmd,a):null;
 if(argumentError)fail(argumentError);
 else if(!cmd){}else if(cmd==='clear')output='';
 else if(cmd==='help'||cmd==='man')output='FILES  pwd · ls [-alh1] [path] · cd [path|-] · cat <file...> · grep [-n] [-i] <text> <file> · mkdir [-p] <directory...> · cp · mv · rm [-rRf] <path...> · rmdir <empty-directory...> · touch\nWRITE  echo [-n] <text> · echo/cat > file · echo/cat >> file\nTOOLS  sudo apt update · sudo apt install nodejs npm git python3 python3-pip\nNODE   node --version · npm --version · npm install · npm run dev · npm test · npm run build\nLAB    cd /home/dev/code-lab · code receipt.js · node run.cjs receipt.js receipt.input.json · node --test receipt.test.cjs\nPYTHON python3 <file.py> · python3 -c "print(1 + 1)" · sudo apt install python3\nSQL    sqlite3 <db> "SELECT * FROM menu;" · sqlite3 <db> < query.sql · sqlite3 <db> .tables · sudo apt install sqlite3\nGIT    git clone <URL> · status · diff · add <file|.> · commit -m "message" · push · pull · log\nSERVER ssh dev@mono-server · exit · pip install -r requirements.txt · python3 server.py\nCHECK  curl <URL> · ps · pkill node · pkill python3\nKEYS   ↑↓ history · Tab completion · Ctrl+L / clear · Ctrl+C cancel input\nSHELL  Quotes and escaped characters supported. Run commands separately; no pipes or command substitution.';
 else if(cmd==='pwd')output=m.cwd;
 else if(cmd==='whoami')output='dev';
 else if(cmd==='uname')output='Linux '+(s.machine==='local'?'shift-workstation':'mono-server')+' 6.8.0 x86_64 (simulated)';
 else if(cmd==='echo')output=(a[0]==='-n'?a.slice(1):a).join(' ');
 else if(cmd==='ls'){
  const end=a.indexOf('--'),flags=a.slice(0,end<0?a.length:end).filter(x=>x.startsWith('-')).join(''),operand=end>=0?a[end+1]:a.find(x=>!x.startsWith('-')),path=resolvePath(m.cwd,operand||'.');
  const show=(name:string,full:string)=>{const directory=m.dirs.includes(full),bytes=directory?0:new TextEncoder().encode(m.files[full]??'').length,size=flags.includes('h')&&bytes>=1024?(bytes/1024).toFixed(1)+'K':String(bytes),readonly=s.machine==='local'&&localPathReadOnly(s,full),mode=directory?(readonly?'dr-xr-xr-x':'drwxr-xr-x'):(readonly?'-r--r--r--':'-rw-r--r--');return flags.includes('l')?`${mode} 1 dev dev ${size.padStart(6)} - ${name}`:name+(directory?'/':'');};
  if(!m.dirs.includes(path)){if(m.files[path]!==undefined)output=show(path.split('/').at(-1)!,path);else fail(`ls: cannot access '${path}': No such file or directory`);}
  else{const prefix=path==='/'?'/':path+'/',names=[...new Set([...m.dirs,...Object.keys(m.files)].filter(p=>p.startsWith(prefix)&&p!==path&&editionAllowsPath(edition,p,'/home/dev',s)).map(p=>p.slice(prefix.length).split('/')[0]))].filter(name=>flags.includes('a')||!name.startsWith('.')).sort();const entries=names.map(name=>show(name,prefix+name));if(flags.includes('a'))entries.unshift(show('.',path),show('..',resolvePath(path,'..')));output=entries.join(flags.includes('l')||flags.includes('1')?'\n':'  ');}
 }
 else if(cmd==='cd'){
  const previous=a[0]==='-'?s.history.findLast(h=>!h.error&&h.machine===s.machine&&h.cwd!==m.cwd&&/^cd(?:\s|$)/.test(h.command.trim()))?.cwd:undefined;
  if(a[0]==='-'&&!previous)fail('bash: cd: OLDPWD not set');else{const path=resolvePath(m.cwd,previous??a[0]??'~');if(!m.dirs.includes(path))fail(`bash: cd: ${a[0]}: ${Object.hasOwn(m.files,path)?'Not a directory':'No such file or directory'}`);else{m.cwd=path;if(a[0]==='-')output=path;}}
 }
 else if(cmd==='cat'){const separator=a.indexOf('--'),paths=separator<0?a:[...a.slice(0,separator),...a.slice(separator+1)];if(!paths.length)fail('cat: usage: cat <file...>');else{const contents:string[]=[];for(const name of paths){const path=resolvePath(m.cwd,name),content=m.files[path];if(content===undefined){fail(`cat: ${name}: ${m.dirs.includes(path)?'Is a directory':'No such file or directory'}`);break;}contents.push(content);}if(!error)output=contents.join('');}}
 else if(cmd==='grep'){const flags=a.filter(x=>/^-[inv]+$/.test(x)).join(''),[pattern,...names]=a.filter(x=>!/^-[inv]+$/.test(x));if(!pattern||!names.length)fail('grep: usage: grep [-n] [-i] [-v] <text> <file...>');else{const fold=(text:string)=>flags.includes('i')?text.toLowerCase():text,needle=fold(pattern),lines:string[]=[];for(const name of names){const path=resolvePath(m.cwd,name),content=m.files[path];if(content===undefined){fail(`grep: ${name}: ${m.dirs.includes(path)?'Is a directory':'No such file or directory'}`);break;}content.split('\n').forEach((line,i)=>{if(fold(line).includes(needle)!==flags.includes('v'))lines.push((names.length>1?name+':':'')+(flags.includes('n')?(i+1)+':':'')+line);});}if(!error)output=lines.length?lines.join('\n'):`(no lines match "${pattern}")`;}}
 else if(cmd==='mkdir')createFolders(m,a,name=>commandPath(m.cwd,name),protectDelivered);
 else if(cmd==='touch')touchFile(m,a[0],name=>commandPath(m.cwd,name),protectDelivered,storedFile);
 else if(cmd==='rm'||cmd==='rmdir'){
  const workspaceRoots=[HOME,...(s.repo?[s.machine==='local'?s.repo.root:PROJECT]:[]),
   ...s.gameplay.career.accepted.map(id=>'/home/dev/jobs/'+id),'/home/dev/jobs','/home/dev/code-lab',
   '/home/dev/automation','/home/dev/database',STUDIO_ROOT,RELEASE_ROOT];
  const keptFile=removeVirtualEntries(m,cmd,a,name=>commandPath(m.cwd,name),p=>{
   protectDelivered(p);if(!editionAllowsPath(edition,p,m.cwd,s))throw Error(DEMO_LOCKED_MESSAGE);
  },workspaceRoots);
  if(keptFile)output='폴더를 지우고 이름이 같은 기존 파일은 남겨 두었어요.';
 }
 else if(cmd==='cp'||cmd==='mv')transferFile(m,cmd,a,name=>commandPath(m.cwd,name),protectDelivered,(path,content)=>{
  if(s.machine==='local'&&path.startsWith('/home/dev/jobs/')&&content.length>20000)throw Error('Job files can contain up to 20,000 characters.');
  storedFile(path,content);
 });
 else if(cmd==='sudo'||cmd==='apt'){
  const apt=cmd==='sudo'?a[0]==='apt':true;const sub=cmd==='sudo'?a[1]:a[0],names=cmd==='sudo'?a.slice(2):a.slice(1);
  if(!apt)fail('이 실습의 sudo는 apt 명령을 지원합니다.');
  else if(sub==='update'){m.updated=true;output='Hit:1 http://archive.ubuntu.game noble InRelease\nReading package lists... Done\n패키지 목록을 갱신했습니다. [게임 내 시뮬레이션]';}
  else if(sub==='install'){if(!m.updated)fail('E: Package lists are empty. Run sudo apt update first.');else{const packages=names.filter(x=>!x.startsWith('-'));const supported=['nodejs','npm','git','python3','python3-pip','sqlite3'];if(!packages.length)fail('E: 패키지 이름을 입력하세요.');else if(packages.some(x=>!supported.includes(x)))fail('E: 이 실습에서는 nodejs, npm, git, python3, python3-pip, sqlite3을 지원합니다.');else{const installed=[...packages];if(packages.includes('npm'))installed.push('nodejs');for(const t of installed)if(!m.tools.includes(t))m.tools.push(t);output=packages.map(t=>`Setting up ${t} ... done`).join('\n')+'\n가상 컴퓨터의 설치 상태가 갱신되었습니다.';}}}
  else if(sub==='list')output=m.tools.map(x=>x+' [installed]').join('\n');else fail('지원 명령: sudo apt update / install / list');
 }
 else if(cmd==='code'){if(s.machine!=='local')fail('code: local workstation files only. exit to return to your local files.');else if(!a[0])fail('Usage: code <existing-file>');else{const path=commandPath(m.cwd,a[0]);if(!Object.hasOwn(m.files,path))fail(`code: file not found: ${a[0]}`);else{openFile=path;output=`Opening ${path}`;}}}
 else if(cmd==='node'){if(requireTool('nodejs')){if(a[0]==='--version'||a[0]==='-v')output='v20.11.0 [simulated]';else{const result=dispatchCareerNode(s,a,resolvePath)??dispatchLabNode(s,a,resolvePath);output=result.output;error=result.error;}}}
 else if(cmd==='npm'){
  if(requireTool('npm')){if(a[0]==='--version'||a[0]==='-v')output='10.2.4 [simulated]';else{const pkg=manifest();if(pkg){
   if(a[0]==='install'||a[0]==='i'){if(a.length>1)fail('이 실습은 package.json의 의존성을 설치하는 npm install을 지원합니다.');else if(!pkg.devDependencies?.vite)fail('npm ERR! 이 프로젝트는 devDependencies.vite가 필요합니다.');else{if(!m.dependencies.includes(m.cwd))m.dependencies.push(m.cwd);output='added 11 packages, and audited 12 packages\nfound 0 vulnerabilities\n[게임] 이 프로젝트의 의존성이 준비됐습니다.';}}
   else {const script=a[0]==='test'?'test':a[0]==='run'?a[1]:null;if(!script){const hint=suggestionLine(input);fail((hint?hint+'\n':'')+'지원 명령: npm install / run dev / test / run build');}else if(!pkg.scripts?.[script])fail(`npm ERR! Missing script: "${script}"`);else if(!m.dependencies.includes(m.cwd))fail('sh: 1: vite: not found\n프로젝트에서 npm install을 먼저 실행하세요.');else if(script==='dev'){if(pkg.scripts.dev!=='vite')fail('이 실습에서는 dev 스크립트의 vite 실행을 지원합니다.');else if(m.processes.frontend)fail('Error: listen EADDRINUSE: port 5173 is already in use');else{m.processes.frontend=true;m.frontendRoot=m.cwd;output='VITE v5.0.0  ready in 128 ms\n\n  Local: http://localhost:5173/\n\n[게임] 서버는 백그라운드에서 실행됩니다. pkill node로 종료.';log(s,'[local:5173] Vite 개발 서버 시작');}}
   else if(script==='test'){s.testRequest++;output='CODE:SHIFT CHECK\n현재 저장한 파일을 검사합니다. 결과는 이 터미널 아래에 표시됩니다.';}
   else if(script==='build'){output='vite building for production...\n✓ 4 modules transformed.\ndist/index.html       1.64 kB\n✓ built in 184 ms [simulated]';}
   else fail('이 실습에서 지원하지 않는 npm 스크립트입니다.');}
  }}}
 }
 else if(cmd==='git'){
  if(requireTool('git')){if(a[0]==='--version')output='git version 2.43.0 [simulated]';else if(a[0]==='clone'){
   const url=a[1]?.replace(/\/$/,'');if(url!==REPO_URL&&url!==REPO_URL.replace(/\.git$/,''))fail(`fatal: repository '${a[1]??''}' not found\nCatHub 저장소의 복제 주소를 확인하세요.`);
   else{const path=commandPath(m.cwd,a[2]||'menu-site');protectDelivered(path);if(path===HOME||cloneDestinationTaken(m,path))fail(`fatal: destination path '${path}' already exists and is not an empty directory.`);else if(s.machine==='server'&&path!==PROJECT)fail('이 서버 실습은 ~/menu-site 경로를 사용합니다. cd ~ 후 복제해 주세요.');else if(s.machine==='local'&&s.repo)fail('작업 저장소가 이미 있습니다. 기존 프로젝트를 사용하세요.');else{const fs=s.repo?.remote.files??starterFiles(language);putFiles(m,path,fs);m.cloned=true;if(s.machine==='local'){const first=snapshot(fs,'Initial cafe menu','c0000',0);s.repo={root:path,staged:{},commits:[first],remote:clone(first),merged:clone(first),deployed:clone(first),pr:null};}
    // Show where the copy went. The shell stays in the original working
    // directory until the player chooses a path (including quoted names).
    output=`Cloning into '${a[2]||'menu-site'}'...\nReceiving objects: 100% (8/8), done.`;
   }}
  }else if(!inProject()||!m.cloned)fail('fatal: not a git repository (or any of the parent directories): .git');
  else if(s.machine==='server'){if(a[0]==='pull'){if(s.repo){validateFiles(PROJECT,s.repo.remote.files);for(const p of Object.keys(m.files))if(p.startsWith(PROJECT+'/'))delete m.files[p];putFiles(m,PROJECT,s.repo.remote.files);output=`Updating to ${s.repo.remote.id}\nFast-forward\n실행 중인 Python 프로세스는 재시작해야 수정본을 읽습니다.`;}}else if(a[0]==='status')output='On branch main\n서버 사본은 git pull로 갱신합니다.';else fail('서버 사본에서는 git pull / status를 지원합니다. 수정·커밋은 내 PC에서 진행하세요.');}
  else if(s.repo){const r=s.repo,working=projectFiles(s),head=r.commits.at(-1)!;
   if(a[0]==='status'){const staged=Object.keys(r.staged),dirty=dirtyFiles(s);output='On branch main\n'+(staged.length?'Changes to be committed:\n'+staged.map(k=>'  modified: '+k).join('\n')+'\n':'')+(dirty.filter(k=>working[k]!==r.staged[k]).length?'Changes not staged for commit:\n'+dirty.filter(k=>working[k]!==r.staged[k]).map(k=>'  modified: '+k).join('\n'):'')+(!dirty.length&&!staged.length?'nothing to commit, working tree clean':'');if(head.id!==r.remote.id)output+='\nYour branch is ahead of origin/main.';}
   else if(a[0]==='add'){if(!a[1])fail('Nothing specified, nothing added.');else{const paths=a.slice(1);const scope=m.cwd===r.root?'':m.cwd.slice(r.root.length+1)+'/';const selected=paths.includes('.')?[...new Set([...Object.keys(working),...Object.keys(head.files),...Object.keys(r.staged)])].filter(k=>k.startsWith(scope)):paths.map(p=>resolvePath(m.cwd,p).slice(r.root.length+1));if(selected.some(p=>working[p]===undefined&&head.files[p]===undefined&&!Object.hasOwn(r.staged,p)))fail('fatal: pathspec did not match any existing file');else{selected.forEach(k=>{if(working[k]!==head.files[k])r.staged[k]=working[k]??null;else delete r.staged[k];});output=`${Object.keys(r.staged).length} file(s) staged.`;}}}
   else if(a[0]==='commit'){const i=a.indexOf('-m');if(i<0||!a[i+1])fail('사용법: git commit -m "변경 설명"');else if(!Object.keys(r.staged).length)fail('no changes added to commit (use "git add")');else{const fs={...head.files};for(const [key,value] of Object.entries(r.staged)){if(value===null)delete fs[key];else fs[key]=value;}const commit=snapshot(fs,a[i+1],nextCommitId(r),s.mission);r.commits.push(commit);r.staged={};output=`[main ${commit.id}] ${commit.message}\n변경이 로컬 기록에 저장되었습니다. CatHub에는 push 후 반영됩니다.`;}}
   else if(a[0]==='push'){if(a[1]&&a[1]!=='origin')fail(`fatal: '${a[1]}' does not appear to be a git repository`);else if(a[2]&&a[2]!=='main')fail(`error: src refspec ${a[2]} does not match any`);else if(head.id===r.remote.id)output='Everything up-to-date';else{r.remote=clone(head);if(r.pr?.status==='approved')r.pr.status='changes-requested';output=`To ${REPO_URL}\n  ${head.id} main -> main\nCatHub의 원격 저장소가 갱신되었습니다.`;}}
   else if(a[0]==='pull')output='Already up to date.';
   else if(a[0]==='log')output=[...r.commits].reverse().map(c=>`commit ${c.id}\n    ${c.message}`).join('\n\n');
   else if(a[0]==='diff'){const names=dirtyFiles(s);output=names.length?names.map(k=>`diff --git a/${k} b/${k}\n--- committed\n${head.files[k]??''}\n+++ working\n${working[k]??''}`).join('\n'):'(변경 없음)';}
   else {const hint=suggestionLine(input);fail((hint?`git: '${a[0]??''}' is not a git command.\n${hint}\n`:'')+'지원 명령: git clone / status / diff / add / commit -m / push / pull / log');}
  }}
 }
 else if(cmd==='ssh'){if(!s.serverReady)fail('ssh: connect to host mono-server port 22: Connection refused\n서버 앱에서 Ubuntu를 먼저 준비하세요.');else if(a[0]!=='dev@mono-server')fail('ssh: Could not resolve hostname. 지원 주소: dev@mono-server');else{s.machine='server';output='Welcome to Ubuntu 24.04 LTS [simulated]\nConnected to mono-server. exit로 내 PC에 돌아갑니다.';}}
 else if(cmd==='exit'){if(s.machine==='server'){s.machine='local';output='Connection to mono-server closed.';}else output='작업실을 종료하려면 창을 닫으세요. 진행 상황은 자동 저장됩니다.';}
 else if(cmd==='pip'||cmd==='pip3'){if(requireTool('python3-pip')){if(a.join(' ')!=='install -r requirements.txt')fail('지원 명령: pip install -r requirements.txt');else if(!m.files[m.cwd+'/requirements.txt'])fail("ERROR: Could not open requirements file: No such file or directory");else{if(!m.pythonDeps.includes(m.cwd))m.pythonDeps.push(m.cwd);output='Successfully installed flask-3.0.0 [simulated]';}}}
 else if(cmd==='python3'){if(requireTool('python3')){if(a[0]==='--version')output='Python 3.12.0 [simulated]';else if(a[0]!=='server.py'){const result=dispatchPython(s,a,resolvePath,path=>editionAllowsPath(edition,path,'/home/dev',s));output=result.output;error=result.error;checkedOpsJob=result.checkedOpsJob;}else if(!m.files[m.cwd+'/server.py'])fail("python3: can't open file 'server.py': [Errno 2] No such file or directory");else if(!m.pythonDeps.includes(m.cwd))fail("ModuleNotFoundError: No module named 'flask'");else if(m.processes.backend)fail('Address already in use\nPort 8000 is in use. pkill python3로 종료하세요.');else{try{parseBackend(m.files[m.cwd+'/server.py']);m.processes.backend=true;m.backendRoot=m.cwd;m.backendSource=m.files[m.cwd+'/server.py'];if(s.machine==='server'){s.orders=[];s.apiEvidence={menu:false,order:false};}else s.localOrders=[];output=` * Running on http://${s.machine==='server'?'mono-server':'localhost'}:8000\n[게임] 백그라운드 실행. pkill python3로 종료.`;log(s,`[${s.machine}:8000] Python API 시작`);}catch(e){fail((e as Error).message);}}}}
 else if(cmd==='sqlite3'){if(requireTool('sqlite3')){const result=dispatchSqlite(s,a,stdin,resolvePath);output=result.output;error=result.error;checkedOpsJob=result.checkedOpsJob;}}
 else if(cmd==='ps')output=['PID  COMMAND',...(m.processes.frontend?['1042 node vite --port 5173']:[]),...(m.processes.backend?['2081 python3 server.py']:[])].join('\n');
 else if(cmd==='pkill'){if(a[0]==='node'){m.processes.frontend=false;output='node process stopped. Port 5173 released.';}else if(a[0]==='python3'){m.processes.backend=false;m.backendSource=null;if(s.machine==='server'){s.orders=[];s.apiEvidence={menu:false,order:false};}else s.localOrders=[];output='python3 process stopped. Port 8000 released.';}else fail('지원 명령: pkill node / pkill python3');}
 else if(cmd==='curl'){const url=a.find(x=>x.startsWith('http'));if(!url)fail('사용법: curl http://mono-server:8000/api/menu');else{const result=apiRequest(s,'GET',url,'');s=result.state;output=`HTTP ${result.status||'CONNECTION ERROR'}\n`+JSON.stringify(result.data,null,2);error=result.status===0||result.status>=400;}}
 else if(cmd==='/pwd')fail('/pwd: command not found\npwd를 뜻했나요? /는 절대경로를 시작합니다.');
 else {const hint=suggestionLine(input);fail(`${cmd}: command not found\n`+(hint??'help로 지원 명령과 사용법을 확인하세요.'));}
 if(redirect&&!error){
  const target=commandPath(m.cwd,redirect.target),parent=target.slice(0,target.lastIndexOf('/'))||'/';protectDelivered(target);
  if(m.dirs.includes(target))throw Error(`shell: ${redirect.target}: Is a directory`);
  if(!m.dirs.includes(parent))throw Error(`shell: ${redirect.target}: No such file or directory`);
  const text=(redirect.append?(m.files[target]??''):'')+output+(cmd==='echo'&&a[0]!=='-n'?'\n':'');storedFile(target,text);
  if(s.machine==='local'&&target.startsWith('/home/dev/jobs/')&&text.length>20000)throw Error('Job files can contain up to 20,000 characters.');
  m.files[target]=text;output='';
 }
 if(edition==='full')syncLabWorkspace(s);
 }catch(e){s=clone(state);s.notice='';openFile=undefined;checkedOpsJob=undefined;fail((e as Error).message);}
 if(edition==='demo'&&(cmd==='help'||cmd==='man'))output=output.split('\n').filter(line=>!line.startsWith('LAB ')&&!line.startsWith('SQL ')).join('\n');
 if(!error&&origin==='local'&&s.repo){
  if(cmd==='pwd'&&cwd===s.repo.root)s.gameplay.exploration.pwd=true;
  if(cmd==='ls'&&resolvePath(cwd,a.find(x=>!x.startsWith('-'))||'.')===s.repo.root)s.gameplay.exploration.ls=true;
  if(cmd==='cat'&&a[0]&&resolvePath(cwd,a[0])===s.repo.root+'/README.md')s.gameplay.exploration.readme=true;
 }
 if(edition==='full'){invalidateRelease(s);invalidateStudio(s);}
 let notice:TerminalNotice|undefined;
 if(JSON.stringify({...s,history:[]}).length>WORKSPACE_SAVE_BUDGET_CHARS){
  s=clone(state);s.notice='';openFile=undefined;checkedOpsJob=undefined;
  fail(TERMINAL_FULL);
  notice='full';
 }
 const displayed=terminalOutput(output);
 if(displayed!==output)notice='truncated';
 recordTerminal(s,input,displayed,error,origin,cwd,notice);
 return {state:s,output:displayed,error,...(openFile?{openFile}:{}),...(checkedOpsJob?{checkedOpsJob}:{})};
}

export function apiRequest(state:GameState,method:string,address:string,body:string):{state:GameState;status:number;data:unknown}{
 const s=clone(state);
 s.notice='';
 const endpoint=apiEndpoint(address);
 if('error' in endpoint)return {state:s,status:0,data:endpoint};
 const {machine:id,path}=endpoint;
 const m=s.machines[id];
 if(!m.processes.backend||!m.backendSource)return {state:s,status:0,data:{error:'ERR_CONNECTION_REFUSED'}};

 // Validate the whole candidate, including the order and the log, before handing
 // out a receipt. A rejected write cannot become proof for the customer's job.
 function reply(status:number,data:unknown){
  log(s,`[${id}:8000] ${method} ${path} ${status}`);
  if(JSON.stringify(s).length>WORKSPACE_SAVE_BUDGET_CHARS){
   return {state,status:507,data:{error:'INSUFFICIENT_STORAGE'}};
  }
  return {state:s,status,data};
 }
 let config;
 try{config=cafeService(m.backendSource);}
 catch{return reply(500,{error:'INVALID_BACKEND_SOURCE'});}
 if(method==='GET'&&path===config.route){
  if(id==='server'&&path==='/api/menu')s.apiEvidence.menu=true;
  return reply(200,[{id:1,name:config.drink,price:4500}]);
 }
 if(method==='POST'&&path==='/api/orders'){
  let order;
  try{order=JSON.parse(body);}
  catch{return reply(400,{error:'INVALID_JSON'});}
  if(!order||typeof order.item!=='string'||!order.item.trim()){
   return reply(422,{error:'INVALID_ITEM',field:'item'});
  }
  if(!Number.isInteger(order.quantity)||order.quantity<1||order.quantity>99){
   return reply(422,{error:'INVALID_QUANTITY',field:'quantity'});
  }
  const store=id==='server'?s.orders:s.localOrders;
  const record={id:store.length+1,item:order.item,quantity:order.quantity};
  if(config.save){
   store.push(record);
   if(id==='server')s.apiEvidence.order=true;
  }
  return reply(201,{...record,stored:config.save});
 }
 if(path===config.route||path==='/api/orders')return reply(405,{error:'Method Not Allowed'});
 return reply(404,{error:'Not Found',path});
}

export function missionSteps(s:GameState):{label:string;done:boolean;app:string;hint:string}[]{
 const r=s.repo,files=projectFiles(s);const tested=cafeChecksPassed(s,sourceHash(files));
 if(s.mission===0)return [
  {label:'의뢰 수락',done:s.accepted,app:'missions',hint:'지우의 의뢰를 읽고 수락해 주세요.'},
  {label:'COOCLE에서 저장소 찾기',done:s.discovered.repo,app:'browser',hint:'Ghrom에서 mono cafe를 검색하고 CatHub 저장소를 열어 보세요.'},
  {label:'저장소를 내 PC로 복제',done:!!r,app:'terminal',hint:'CatHub의 복제 주소를 git clone 뒤에 입력하세요. 복제 후 cd menu-site로 이동해요.'},
  {label:'Node.js · npm 준비',done:s.machines.local.tools.includes('npm'),app:'terminal',hint:'npm을 찾지 못한다면 sudo apt update 후 sudo apt install nodejs npm을 실행하세요.'},
  {label:'의존성 설치 · 사이트 실행',done:!!r&&s.machines.local.dependencies.includes(r.root)&&isProjectServerRunning(s),app:'terminal',hint:'프로젝트 폴더에서 npm install, npm run dev를 순서대로 실행해 보세요.'},
  {label:'HTML · CSS 두 곳 수정 · 검사',done:tested,app:'editor',hint:'index.html의 제목을 확인하고, style.css에서 메뉴가 휴대폰과 PC 양쪽에 맞게 배치되는지 검사하세요.'},
  {label:'커밋 · CatHub로 push',done:!!r&&r.remote.hash===sourceHash(files)&&r.remote.id!=='c0000',app:'terminal',hint:'git add . → git commit -m "Fix mobile menu" → git push. 세 단계는 서로 다른 상태를 저장해요.'},
  {label:'PR 검토 · 병합 · 배포',done:s.completed.includes(0),app:'browser',hint:'CatHub의 Pull requests에서 PR 검토를 요청하고, 통과하면 병합 후 배포하세요.'},
 ];
 // The clone may use any language. Chapter two deliberately restores a bug,
 // so a correct fix can be byte-for-byte equal to the very first commit.
 const kitchen=s.mission===2?kitchenPreview(files['server.py']??''):null;
 const fixed=s.mission===1?checkoutWorks(files['app.js']??''):kitchen?.kind==='ready'&&kitchen.get===200&&kitchen.stored;
 const pushed=fixed&&r?.remote.files['server.py']===files['server.py'];
 const server=s.machines.server;
 const online=pushed&&s.serverReady&&server.processes.backend&&server.backendSource===files['server.py'];
 return [
  {label:s.mission===1?'합계 함수 수정':'Python API 설정 수정',done:fixed,app:'editor',hint:s.mission===1?'price와 quantity를 더하면 4,503이 돼요. 여러 잔의 가격을 구하는 연산은 무엇일까요?':'server.py에서 MENU_PATH와 SAVE_ORDERS를 읽어 보세요. 문서에 두 설정의 역할이 나와 있어요.'},
  ...(s.mission===2?[
   {label:'변경을 원격 저장소로 push',done:pushed,app:'terminal',hint:'서버는 CatHub의 원격 파일을 가져와요. 먼저 내 PC에서 변경을 커밋하고 push하세요.'},
   {label:'Ubuntu 서버 준비 · API 실행',done:online,app:'server',hint:'서버 앱에서 Ubuntu를 준비한 다음, COOCLE 서버 문서의 설치·실행 순서를 따라가 보세요.'},
   {label:'API 조회 · 주문 전송',done:online&&s.apiEvidence.menu&&s.apiEvidence.order&&s.orders.length>0,app:'api',hint:'GET /api/menu와 POST /api/orders를 보내 보세요. JSON의 quantity는 숫자여야 합니다.'},
  ]:[]),
  {label:'요구사항 검사 통과',done:tested&&fixed&&(s.mission!==2||online&&s.apiEvidence.menu&&s.apiEvidence.order&&s.orders.length>0),app:'editor',hint:'저장한 최신 파일로 검사를 실행하세요. 실패 항목의 실제 결과를 읽어 보세요.'},
  {label:'커밋 · push · PR 검토',done:!!r&&r.pr?.status==='merged'&&r.pr.commit.hash===sourceHash(files),app:'browser',hint:'최신 통과 버전을 add, commit, push한 다음 CatHub에서 검토를 요청하고 병합하세요.'},
  {label:'서비스 배포',done:s.completed.includes(s.mission),app:'browser',hint:'CatHub의 검토한 커밋을 배포하면 의뢰 보상을 받을 수 있어요.'},
 ];
}

export function runCodeChecks(s:GameState):Check[]{const fs=projectFiles(s);if(s.mission===1){return CAFE_CALCULATION_CASES.map((cases,i)=>{try{const results=cases.map(([price,quantity])=>({price,quantity,value:calculateTotal(fs['app.js']??'',price,quantity)}));const failed=results.find(row=>row.value!==row.price*row.quantity),row=failed??results[0];return {name:MISSIONS[1].checkNames[i],passed:!failed,detail:checkoutDetail(row.price,row.quantity,row.value)};}catch(e){return {name:MISSIONS[1].checkNames[i],passed:false,detail:(e as Error).message};}});}if(s.mission===2){const m=s.machines.server;let config;try{config=parseBackend(fs['server.py']??'');}catch{}const current=!!m.processes.backend&&m.backendSource===fs['server.py'];return [{name:MISSIONS[2].checkNames[0],passed:current&&config?.route==='/api/menu'&&s.apiEvidence.menu,detail:current?'API 클라이언트에서 GET 요청을 확인합니다.':'최신 server.py로 서버를 실행해 주세요.'},{name:MISSIONS[2].checkNames[1],passed:current&&s.apiEvidence.order,detail:'API 클라이언트에서 올바른 주문을 보내 주세요.'},{name:MISSIONS[2].checkNames[2],passed:current&&!!config?.save&&s.orders.length>0,detail:`현재 보관된 주문: ${s.orders.length}건`}];}return [];}
