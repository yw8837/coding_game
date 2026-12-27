import {prepareWorkspace} from './virtual-workspace.ts';
import {WORKSPACE_SAVE_BUDGET_CHARS} from './save-limits.ts';
import {authoredProjectFormat,authoredStartFiles,validateAuthoredRelease,MAX_ASSETS_SOURCE,type AuthoredFormat,type AuthoredLanguage,type AuthoredEvaluation} from './release-authored.ts';
import {localizedCopy} from './zh.ts';
import {deliveredStartFiles} from './neighborhood-followthrough.ts';
import {CAREER_JOBS,type CareerJob,type Localized} from './career-content.ts';
import {careerRouteReady} from './career-progress.ts';
import {careerFootprint} from './career-tags.ts';
import {parseReleaseProduct,parseReleaseStyle,RELEASE_PROJECT_SOURCE,type ReleaseProduct,type ReleaseStyle} from './release-product.ts';
import type {ReleaseFootprint} from './release-letter.ts';
export {filterReleaseItems,parseReleaseProduct,parseReleaseStyle} from './release-product.ts';
export type {ReleaseProduct,ReleaseItem,ReleaseStyle} from './release-product.ts';
export {releaseLetter} from './release-letter.ts';
export type {ReleaseEnding,ReleaseFootprint,ReleaseLetter} from './release-letter.ts';

export const RELEASE_ROOT='/home/dev/studio/launch';
export const RELEASE_FILES:Record<string,string>={
 'index.html':'<h1>Untitled</h1>\n',
 'style.css':'.portal { width: 960px; }\n',
 'server.json':'{\n  "route": "/places",\n  "saveRequests": false\n}\n',
};
export const RELEASE_LEGACY_EXAMPLE:Record<string,string>={
 'index.html':'<h1>My neighborhood studio</h1>\n',
 'style.css':'.portal { width: 100%; }\n',
 'server.json':'{\n  "route": "/api/places",\n  "saveRequests": true\n}\n',
};
export const RELEASE_START_FILES:Record<string,string>={...RELEASE_FILES,'project.json':RELEASE_PROJECT_SOURCE};
export const RELEASE_EXAMPLE:Record<string,string>={...RELEASE_LEGACY_EXAMPLE,'project.json':JSON.stringify({kind:'portfolio',description:'Small tools I built for local clients.',items:[{name:'Bakery calculator',detail:'A box price and leftover rolls.',category:'Calculators'},{name:'Library finder',detail:'A searchable shelf of reading ideas.',category:'Directories'}],accent:'ocean',layout:'cards'},null,2)+'\n'};
export const isReleaseFile=(file:string)=>Object.hasOwn(RELEASE_START_FILES,file)||file==='assets.json';
export function releaseSourceMapValid(files:Record<string,string>):boolean{return !!files&&typeof files==='object'&&!Array.isArray(files)&&Object.keys(files).every(isReleaseFile)&&Object.keys(RELEASE_FILES).every(file=>Object.hasOwn(files,file))&&(!Object.hasOwn(files,'assets.json')||!!authoredProjectFormat(files))&&Object.entries(files).every(([file,source])=>typeof source==='string'&&source.length<=(file==='assets.json'?MAX_ASSETS_SOURCE:20000));}
export type ReleaseProgress={formatRevision:1|2;authoredFormat?:AuthoredFormat;started:boolean;proof:{hash:string;passed:boolean}|null;build:{hash:string;version:'1.0.0'}|null;published:{hash:string;version:'1.0.0'}|null};
export const createRelease=():ReleaseProgress=>({formatRevision:2,started:false,proof:null,build:null,published:null});
export type ReleaseAction={type:'career-release-start'|'career-release-test'|'career-release-build'|'career-release-publish';format?:AuthoredFormat;language?:AuthoredLanguage;starter?:'delivered';selectedJobs?:readonly string[]}|{type:'career-release-edit';file:string;content:string};
type Host={notice?:string;completed:number[];gameplay:{openingCelebrated:boolean;career:{completed:string[];release:ReleaseProgress}};machines:{local:{files:Record<string,string>;dirs:string[]}}};
export type ReleaseEvaluation={passed:boolean;checks:{id:string;title:Localized;expected:string;actual:string;passed:boolean}[];preview:{title:string;width:string;style:ReleaseStyle;apiReady:boolean;storageReady:boolean;product:ReleaseProduct;personalized:boolean;productValid:boolean;authored?:AuthoredEvaluation}};
const l=(ko:string,en:string,ja:string,zh?:string):Localized=>localizedCopy(ko,en,ja,zh);
const MAX_SOURCE=20000;
export function releaseFiles(s:Pick<Host,'machines'>):Record<string,string>{const prefix=RELEASE_ROOT+'/';return Object.fromEntries(Object.entries(s.machines.local.files).filter(([path])=>path.startsWith(prefix)).map(([path,value])=>[path.slice(prefix.length),value]));}
/** Framed data and every UTF-16 code unit participate, including emoji surrogates. */
export function releaseHash(files:Record<string,string>):string{const source=JSON.stringify(Object.keys(files).sort().map(path=>[path,files[path]]));let first=2166136261,second=3339675911;for(let i=0;i<source.length;i++){first=Math.imul(first^source.charCodeAt(i),16777619);second=Math.imul(second^source.charCodeAt(i),2246822519);}return (first>>>0).toString(16).padStart(8,'0')+(second>>>0).toString(16).padStart(8,'0');}
export function releaseUnlocked(s:Pick<Host,'completed'|'gameplay'>):boolean{return s.gameplay.openingCelebrated&&[0,1,2].every(id=>s.completed.includes(id))&&careerRouteReady(s.gameplay.career.completed);}

function interpret(files:Record<string,string>,requireProject=false){
 let title='',titleValid=false,apiReady=false,storageReady=false;
 const mapValid=releaseSourceMapValid(files),project=parseReleaseProduct(mapValid?files['project.json']:undefined),css=parseReleaseStyle(mapValid?files['style.css']:'');
 if(mapValid){
  const heading=files['index.html'].match(/^\s*<h1>\s*([^<>]*)\s*<\/h1>\s*$/i);
  if(heading){title=heading[1].trim();titleValid=Array.from(title).length>=1&&Array.from(title).length<=40&&title.toLowerCase()!=='untitled'&&!/[\x00-\x1f\x7f]/.test(title);}
  try{const config=JSON.parse(files['server.json']);if(config&&typeof config==='object'&&!Array.isArray(config)&&Object.keys(config).length===2&&Object.hasOwn(config,'route')&&Object.hasOwn(config,'saveRequests')&&typeof config.route==='string'&&config.route.length<=100&&typeof config.saveRequests==='boolean'){apiReady=config.route==='/api/places';storageReady=apiReady&&config.saveRequests===true;}}catch{/* Invalid source remains a failing check. */}
 }
 return {mapValid,title,titleValid:titleValid&&project.valid&&project.authored&&(!requireProject||project.present),width:css.style.width,widthValid:css.valid&&css.responsive,style:css.style,apiReady,storageReady,project};
}
export function releaseProject(files:Record<string,string>){return parseReleaseProduct(files['project.json']);}
/** Same bounded route/storage interpretation powers checks and the temporary UI demo. */
export function simulateReleaseRequest(files:Record<string,string>,message:string):{status:200|404;stored:boolean}{const parsed=interpret(files);return {status:parsed.apiReady?200:404,stored:parsed.storageReady&&typeof message==='string'&&message.trim().length>0&&message.length<=2000};}
export function evaluateRelease(files:Record<string,string>,requireProject=false,expectedFormat?:AuthoredFormat):ReleaseEvaluation{
 if(expectedFormat||authoredProjectFormat(files))return evaluateAuthoredRelease(files,expectedFormat);
 const parsed=interpret(files,requireProject),request=simulateReleaseRequest(files,'A neighborhood request');
 const checks:ReleaseEvaluation['checks']=[
  {id:'title',title:l('내 프로젝트 제목','My project title','自分のプロジェクト名'),expected:requireProject||parsed.project.present?'Title, description and at least one authored item':'1–40 characters; not Untitled',actual:requireProject&&!parsed.project.present?'Missing project.json':parsed.project.present&&!parsed.project.authored?parsed.title+' · Add your description and items':parsed.title||'Missing or unsupported heading',passed:parsed.mapValid&&parsed.titleValid},
  {id:'width',title:l('화면에 맞는 너비','Width fits the screen','画面に合う幅'),expected:'No overflow at 320/360/960px; width at least min(screen × 80%, 640px)',actual:parsed.width?(parsed.width+(parsed.style.maxWidth?' · max '+parsed.style.maxWidth:'')):'Missing or unsupported width',passed:parsed.mapValid&&parsed.widthValid},
  {id:'route',title:l('동네 장소 요청','Neighborhood places request','まちの場所リクエスト'),expected:'GET /api/places → 200',actual:'GET /api/places → '+request.status,passed:request.status===200},
  {id:'storage',title:l('문의 보관','Keep client requests','問い合わせの保存'),expected:'saveRequests: true',actual:request.stored?'saveRequests: true':'Request not stored',passed:request.stored},
 ];
 return {passed:checks.every(check=>check.passed),checks,preview:{title:parsed.title,width:parsed.width,style:parsed.style,apiReady:parsed.apiReady,storageReady:parsed.storageReady,product:parsed.project.product,personalized:parsed.project.present,productValid:parsed.project.valid}};
}
function evaluateAuthoredRelease(files:Record<string,string>,expectedFormat?:AuthoredFormat):ReleaseEvaluation{
 const parsed=validateAuthoredRelease(files,expectedFormat),mapValid=releaseSourceMapValid(files),request=simulateReleaseRequest(files,'An inquiry');
 const check=(id:string,title:Localized,expected:string,passed:boolean,actual:string):ReleaseEvaluation['checks'][number]=>({id,title,expected,passed:mapValid&&passed,actual});
 const checks:ReleaseEvaluation['checks']=[
  check('title',parsed.listIssue?localizedCopy('공개 목록','Published list','公開する一覧','展示列表'):l('내 제목과 이야기','My title and story','自分のタイトルと内容'),'Your own title and body content or personal photo',parsed.htmlValid&&parsed.authored&&parsed.projectValid,parsed.diagnosticByCheck.title||parsed.title||'Missing heading'),
  check('html',l('HTML 구조','HTML structure','HTML構造'),'Passive semantic HTML; local image references',parsed.htmlValid,parsed.htmlValid?'HTML accepted':parsed.diagnosticByCheck.html||'Check HTML'),
  check('width',l('반응형 CSS','Responsive CSS','レスポンシブCSS'),'Fluid widths; check the preview at 320/360/960px',parsed.cssValid&&parsed.responsive,parsed.cssValid&&parsed.responsive?'Responsive declarations accepted':parsed.diagnosticByCheck.width||'Check CSS rules.'),
  check('assets',l('내 사진','My images','自分の画像'),'Optional PNG/JPEG/WebP images, bounded embedded data',parsed.assetsValid,parsed.assetsValid?'Images accepted':parsed.diagnosticByCheck.assets||'Check image data.'),
 ];
 if(parsed.format==='webapp'){
  checks.push(check('items',l('내 검색 목록','My searchable list','自分の検索一覧'),'Authored items and items/inquiry sections',parsed.widgetsReady,parsed.widgetsReady?'App sections ready':parsed.diagnosticByCheck.items||'Add your items and data-app sections'));
  checks.push(check('route',l('목록 요청','List request','一覧リクエスト'),'GET /api/places → 200',request.status===200,'GET /api/places → '+request.status));
  checks.push(check('storage',l('문의 보관','Keep inquiries','問い合わせ保存'),'saveRequests: true',request.stored,request.stored?'Inquiry configured':'Enable inquiry storage'));
 }
 return {passed:checks.every(c=>c.passed)&&parsed.valid,checks,preview:{title:parsed.title,width:'100%',style:{width:'100%',boxSizing:'border-box',padding:0},apiReady:request.status===200,storageReady:request.stored,product:parsed.product,personalized:true,productValid:parsed.projectValid,authored:parsed}};
}

/** Read one revision for the task, check counter and all three release gates.
 * Editing invalidates proof. A current failed check is distinct from a stale one. */
export function releaseReadiness(s:Host){
 const progress=s.gameplay.career.release,files=releaseFiles(s);
 const hash=releaseHash(files),format=progress.authoredFormat??authoredProjectFormat(files);
 const current=releaseUnlocked(s)&&progress.started&&progress.proof?.hash===hash;
 const evaluation=current?evaluateRelease(files,progress.formatRevision===2,progress.authoredFormat):null;
 const fresh=!!progress.proof?.passed&&!!evaluation?.passed;
 const built=fresh&&progress.build?.version==='1.0.0'&&progress.build.hash===hash;
 const published=built&&progress.published?.version==='1.0.0'&&progress.published.hash===hash;
 const checks=evaluation?{passed:evaluation.checks.filter(row=>row.passed).length,total:evaluation.checks.length}:null;
 return {format,hash,evaluation,fresh,built,published,checks};
}
export function releaseFresh(s:Host):boolean{return releaseReadiness(s).fresh;}
export function releaseBuildFresh(s:Host):boolean{return releaseReadiness(s).built;}
export function releasePublishedFresh(s:Host):boolean{return releaseReadiness(s).published;}
export function invalidateRelease(s:Host):void{const progress=s.gameplay.career.release;if(!progress.started||progress.published)return;const hash=releaseHash(releaseFiles(s));if(progress.proof&&progress.proof.hash!==hash)progress.proof=null;if(progress.build&&progress.build.hash!==hash)progress.build=null;}
/** Mutates only the engine's cloned state. No capstone credit or XP reward. */
export function applyRelease(s:Host,action:ReleaseAction):void{
 if(!releaseUnlocked(s))return;const progress=s.gameplay.career.release;if(progress.published)return;
 if(action.type==='career-release-start'){
  if(progress.started)return;
  const format=action.format==='website'||action.format==='webapp'?action.format:undefined;
  const language=action.language&&['ko','en','ja','zh'].includes(action.language)?action.language:'ko';
  if(action.selectedJobs!==undefined&&(!format||action.starter!=='delivered'))return;
  const startFiles=!format?RELEASE_START_FILES:action.starter==='delivered'
   ?deliveredStartFiles(s,format,language,action.selectedJobs)
   :authoredStartFiles(format,language);
  if(!startFiles)return;
  progress.started=true;
  progress.formatRevision=2;
  if(format)progress.authoredFormat=format;
  prepareWorkspace(s,RELEASE_ROOT,Object.keys(startFiles),true);
  for(const [file,content] of Object.entries(startFiles))s.machines.local.files[RELEASE_ROOT+'/'+file]=content;return;
 }
 if(!progress.started)return;
 if(action.type==='career-release-edit'){
  if(!isReleaseFile(action.file)||typeof action.content!=='string'||action.content.length>(action.file==='assets.json'?MAX_ASSETS_SOURCE:MAX_SOURCE)||action.file==='assets.json'&&!progress.authoredFormat&&!authoredProjectFormat(releaseFiles(s)))return;
  const projected={...s,machines:{...s.machines,local:{...s.machines.local,files:{...s.machines.local.files,[RELEASE_ROOT+'/'+action.file]:action.content}}}};
  if(JSON.stringify(projected).length>WORKSPACE_SAVE_BUDGET_CHARS){s.notice='사진과 파일이 저장 용량에 가까워요. 사진 크기를 줄여 주세요. / Photos and files are close to the save limit. Import smaller images. / 写真とファイルが保存容量に近づいています。小さい画像を読み込んでください。';return;}
  prepareWorkspace(s,RELEASE_ROOT,[action.file]);
  s.machines.local.files[RELEASE_ROOT+'/'+action.file]=action.content;progress.proof=null;progress.build=null;return;
 }
 const files=releaseFiles(s);invalidateRelease(s);
 if(action.type==='career-release-test'){progress.proof={hash:releaseHash(files),passed:evaluateRelease(files,progress.formatRevision===2,progress.authoredFormat).passed};return;}
 if(action.type==='career-release-build'){if(releaseFresh(s))progress.build={hash:releaseHash(files),version:'1.0.0'};return;}
 if(action.type==='career-release-publish'&&releaseBuildFresh(s))progress.published={hash:releaseHash(files),version:'1.0.0'};
}
/** Mirrors careerRoot in career.ts, which imports this module. */
const JOB_ROOT='/home/dev/jobs/';
/** The mentor narrates the letter and the festival includes Jiwoo, so neither is quoted back as a client. */
const NARRATOR_JOBS=['school-sort','festival-report'];
type FootprintHost=Pick<Host,'machines'>&{gameplay:{career:{completed:string[];endingJobs:string[]}}};
/** The ending's job snapshot (or the live list before it exists), its delivered files, and the released product. */
export function releaseFootprint(s:FootprintHost):ReleaseFootprint{
 const career=s.gameplay.career,ids=career.endingJobs.length?career.endingJobs:career.completed,files=s.machines.local.files;
 const footprint=careerFootprint(ids,id=>{const root=JOB_ROOT+id+'/';return Object.fromEntries(Object.entries(files).filter(([path])=>path.startsWith(root)).map(([path,value])=>[path.slice(root.length),value]));});
 const delivered=[...new Set(ids)].map(id=>CAREER_JOBS.find(job=>job.id===id)).filter((job):job is CareerJob=>!!job&&!NARRATOR_JOBS.includes(job.id));
 const clients=(delivered.length>1?[delivered[0],delivered[delivered.length-1]]:[]).map(job=>job.client);
 const preview=evaluateRelease(releaseFiles(s)).preview;
 return {...footprint,clients,title:preview.title,...(preview.authored?{authored:{format:preview.authored.format,description:preview.product.description}}:{}),product:preview.personalized&&preview.productValid&&preview.product.items.length?preview.product:null};
}
