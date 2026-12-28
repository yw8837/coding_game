'use client';
import {authoredDiagnostic} from '@/lib/game/authored-diagnostic';
import {authoredRepairTarget} from '@/lib/game/release-guidance';
import {localizedCopy} from '@/lib/game/zh';
import {useLayoutEffect,useMemo,useRef,useState} from 'react';
import {ProjectViewport,type PreviewWidth} from './ProjectViewport';
import {useLanguage} from '@/lib/game/i18n';
import {desktopBridge} from '@/lib/game/platform';
import {evaluateRelease,releaseFiles,releaseFresh,releaseBuildFresh,releaseHash,releaseUnlocked,RELEASE_ROOT} from '@/lib/game/release';
import {authoredProjectFormat,buildAuthoredHtml,type AuthoredFormat} from '@/lib/game/release-authored';
import {studioFiles,studioFresh,studioHasUnsnapshottedChanges,canWriteStudio,canSnapshotStudio,sourceEditFitsSave} from '@/lib/game/studio';
import {buildStudioExport} from '@/lib/game/studio-export';
import {HistoryButtons,SmartCodeInput,useCodeControls} from './SmartCodeInput';
import {ProjectImageLibrary} from './ProjectImageLibrary';
import {CampaignGoal} from './CampaignGoal';
import {ProjectStarter} from './ProjectStarter';
import {defaultPortfolioJobs,deliveredWork} from '@/lib/game/neighborhood-followthrough';
import {ProjectListTools} from './ProjectListTools';
import {studioRequests,type StudioRequest} from '@/lib/game/studio-requests';
import {StudioRequests,StudioStamp} from './StudioRequests';
import type {GameProps} from './types';
import './authored-project.css';

type Props={props:GameProps;mode:'release'|'studio';onBack:()=>void;onLetter?:()=>void;onStudio?:()=>void};
const escapeAttribute=(value:string)=>value.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');

export function AuthoredProject({props,mode,onBack,onLetter,onStudio}:Props){
 const {state,onAction}=props,lang=useLanguage(),tr=(ko:string,en:string,ja:string,zh?:string)=>localizedCopy(ko,en,ja,zh)[lang];
 const studio=mode==='studio',release=state.gameplay.career.release,work=state.gameplay.career.studio;
 const files=useMemo(()=>studio&&work?studioFiles(state):releaseFiles(state),[studio,work,state]);
 const hash=useMemo(()=>releaseHash(files),[files]);
 const format=(studio?work?.authoredFormat:undefined)??release.authoredFormat??authoredProjectFormat(files);
 const evaluation=useMemo(()=>evaluateRelease(files,true,format??undefined),[files,format]);
 const started=studio?!!work:release.started,published=!studio&&!!release.published;
 const checked=(studio?work?.proof:release.proof)?.hash===hash;
 const fresh=useMemo(()=>studio?studioFresh(state):releaseFresh(state),[studio,state]),built=useMemo(()=>releaseBuildFresh(state),[state]);
 const [starter,setStarter]=useState<'custom'|'delivered'>('custom');
 const [curated,setCurated]=useState<string[]|null>(null);
 const works=useMemo(()=>studio||started?[]:deliveredWork(state),[studio,started,state]);
 const selectedJobs=curated?.filter(id=>works.some(({job})=>job.id===id))??defaultPortfolioJobs(works);
 const [comparing,setComparing]=useState(false);
 const original=useMemo(()=>studio&&work?releaseFiles(state):null,[studio,work,state]);
 const snapshotId=work?.snapshots.findLast(version=>version.hash===hash)?.id;
 const requests=useMemo(()=>original?studioRequests(
  evaluateRelease(original,release.formatRevision===2,release.authoredFormat),evaluation,fresh,snapshotId
 ):[],[original,release.formatRevision,release.authoredFormat,evaluation,fresh,snapshotId]);
 const compare=!!(comparing&&original&&release.authoredFormat);
 const checkPanel=useRef<HTMLDivElement>(null);
 const checkButton=useRef<HTMLButtonElement>(null);
 const snapshotButton=useRef<HTMLButtonElement>(null);
 const [choice,setChoice]=useState<AuthoredFormat>('website'),[file,setFile]=useState('index.html'),[hint,setHint]=useState(false),[images,setImages]=useState(false);
 const [width,setWidth]=useState<PreviewWidth>(360),[expanded,setExpanded]=useState(false);
 const editorPane=useRef<HTMLElement>(null);
 const previewToggle=useRef<HTMLButtonElement>(null);
 // Chromium can scroll both the textarea and the whole job window when
 // replacing a long selection. Keep an already visible editor in place.
 // The textarea still follows the caret. A player scrolling between edits wins.
 useLayoutEffect(()=>{
  const input=editorPane.current?.querySelector<HTMLTextAreaElement>('.career-code-input textarea');
  const jobs=input?.closest<HTMLElement>('.career-main');
  if(!input||!jobs)return;
  let top:number|undefined;
  const remember=()=>{
   const pane=jobs.getBoundingClientRect(),field=input.getBoundingClientRect();
   top=field.height>0&&field.top>=pane.top-1&&field.bottom<=pane.bottom+1?jobs.scrollTop:undefined;
  };
  const preserve=()=>{
   if(top!==undefined&&jobs.scrollTop!==top)jobs.scrollTop=top;
   top=undefined;
  };
  input.addEventListener('beforeinput',remember);
  input.addEventListener('input',preserve);
  return ()=>{
   input.removeEventListener('beforeinput',remember);
   input.removeEventListener('input',preserve);
  };
 },[file,started,published]);
 // The code and preview stack in a small job window. Keep the editor mounted
 // so switching views preserves both its selection and its undo history.
 const focusPreview=(show:boolean)=>{
  setExpanded(show);
  requestAnimationFrame(()=>{
   const target=show?previewToggle.current:editorPane.current?.querySelector<HTMLElement>('textarea, .authored-readonly');
   if(!target)return;
   target.focus({preventScroll:true});
   const anchor=show?target.closest('header')??target:target;
   anchor.scrollIntoView({block:show?'start':'center',inline:'nearest'});
  });
 };
 const [notice,setNotice]=useState(''),[exporting,setExporting]=useState(false),[restore,setRestore]=useState<number|null>(null);
 const smart=useCodeControls(),busy=useRef(false);
 const preview=useMemo(()=>{
  if(!format)return '';
  try{
   if(compare&&original)return buildAuthoredHtml(original,lang,work?.appId,undefined,{srcDoc:true});
   return buildAuthoredHtml(files,lang,studio?work?.appId:hash,undefined,{draft:true,format,srcDoc:true});
  }
  catch{return '<!doctype html><meta charset="utf-8"><p>'+tr('미리보기를 표시할 수 없어요. 현재 파일 검사에서 원인을 확인하세요.','The preview is unavailable. Check current files for details.','プレビューを表示できません。ファイルを検査して原因を確認してください。')+'</p>';}
  // The localized fallback only depends on lang; tr is a render-local lookup.
  // eslint-disable-next-line react-hooks/exhaustive-deps
 },[files,format,lang,studio,work?.appId,hash,compare,original]);
 const edit=(name:string,content:string):boolean=>{
  if(published||!started)return false;
  if((name!=='assets.json'&&content.length>20000)||content.includes('\0')){setNotice(tr('파일은 20,000자까지 작성할 수 있어요. 이전 내용은 유지됩니다.','A source file can contain up to 20,000 characters. Your previous content is kept.','ソースは20,000文字までです。前の内容は残ります。'));return false;}
  if(!(studio?canWriteStudio(state,name,content):sourceEditFitsSave(state,RELEASE_ROOT,name,content))){setNotice(tr('게임 저장 공간이 부족해 이 변경을 저장하지 못했어요. 사용하지 않는 사진을 지우거나 더 작은 사진을 가져오세요. 이전 내용은 유지됩니다.','The game save has no room for this change. Remove unused photos or import smaller ones. Your previous content is kept.','ゲーム保存の容量が足りません。不要な画像を削除するか、小さな画像を取り込んでください。前の内容は残ります。'));return false;}
  setComparing(false);setNotice('');onAction({type:studio?'career-studio-edit':'career-release-edit',file:name,content});
  return true;
 };
 const test=()=>{
  setComparing(false);
  setNotice('');
  onAction({type:studio?'career-studio-test':'career-release-test'});
  // Expanding the checklist must leave the next action and verdict in view.
  requestAnimationFrame(()=>checkPanel.current?.scrollIntoView({block:'start',inline:'nearest'}));
 };
 const focusRequest=(request:StudioRequest)=>{
  setExpanded(false);
  setComparing(false);
  setHint(false);
  setImages(false);
  setFile(request.file);
  const source=files[request.file]??'';
  const pattern=request.file==='project.json'?(request.id==='filters'?/"category"/:/"items"/)
   :request.id==='shortcut'?/<h[1-6]\b/i:/<\/main\s*>|<\/body\s*>/i;
  const position=source.search(pattern);
  const start=position<0?source.length:position;
  requestAnimationFrame(()=>{
   smart.ref.current?.select(start,start);
   editorPane.current?.querySelector('textarea')?.scrollIntoView({block:'center'});
  });
 };
 const focusNext=(passed:boolean)=>{
  const button=passed?snapshotButton.current:checkButton.current;
  button?.scrollIntoView({block:'center'});
  button?.focus({preventScroll:true});
 };
 async function exportHtml(){
  if(!fresh||busy.current)return;busy.current=true;setExporting(true);setNotice('');
  try{
   const html=buildStudioExport(files,lang,work?.appId??hash),bridge=desktopBridge();
   if(bridge){const result=await bridge.exportApp(html);setNotice(result.ok?tr('HTML을 저장했어요. 브라우저에서 열어 확인하세요.','HTML saved. Open it in your browser.','HTMLを保存しました。ブラウザで開いて確認してください。'):result.canceled?tr('저장을 취소했어요. 작품은 그대로예요.','Save canceled. Your project is unchanged.','保存を取り消しました。作品はそのままです。'):tr('저장하지 못했어요. 다시 시도해 주세요.','The file could not be saved. Please try again.','保存できませんでした。もう一度試してください。'));}
   else{const url=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'})),link=document.createElement('a');link.href=url;link.download=format==='website'?'my-website.html':'my-web-app.html';document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);setNotice(tr('다운로드를 시작했어요. 브라우저 다운로드 목록에서 확인하세요.','Download started. Check your browser downloads.','ダウンロードを開始しました。ブラウザの一覧で確認してください。'));}
  }catch{setNotice(tr('내보내지 못했어요. 현재 파일을 다시 검사해 주세요.','Export failed. Check the current files again.','書き出せませんでした。現在のファイルを再検査してください。'));}
  finally{busy.current=false;setExporting(false);}
 }
 const purpose=tr('무엇을 만들고, 누구에게 필요한가요?','What are you making, and who is it for?','何を作り、誰に使ってほしいですか？');
 const help:Record<string,{text:string;example:string}>={
  'index.html':{text:tr('h1 안에 작품 이름, p 안에 소개를 적으세요. section·목록·이미지를 더하고 순서도 바꿀 수 있어요. 태그를 닫아 주세요.','Put your project name in h1 and an introduction in p. Add sections, lists and images in your own order. Close each tag.','h1に作品名、pに紹介を書きます。section・一覧・画像を好きな順序で追加できます。タグを閉じてください。'),example:'<main class="portal">\n  <h1>'+tr('나의 여행 기록','My travel journal','私の旅日記')+'</h1>\n  <p>'+tr('다시 가고 싶은 곳과 그곳에서 남긴 사진.','Places I want to visit again, and photos from each trip.','また訪れたい場所と、そこで撮った写真。')+'</p>\n</main>'},
  'style.css':{text:tr('색상·글자·간격·둥근 모서리·flex/grid 배치를 직접 바꿔 보세요. max-width와 % 너비로 작은 화면도 확인하세요. CSS는 이 파일에 씁니다.','Change colors, type, spacing, rounded corners and flex/grid layouts. Use max-width and percentage widths, and check small screens. Write CSS in this file.','色・文字・間隔・角丸・flex/gridの配置を変えましょう。max-widthと%の幅で小さい画面も確認します。CSSはこのファイルに書きます。'),example:'.portal { width: 100%; max-width: 960px; padding: 24px; margin: 0 auto; }\nh1 { color: #356553; }\nimg { border-radius: 16px; }'},
  'project.json':{text:tr('description에 작품의 목적을 적으세요. 웹앱의 items에는 내 목록을 적습니다. name은 이름, detail은 설명, category는 분류예요. format과 version은 유지하세요.','Describe your project in description. For a web app, write your own items: name, detail and category. Keep format and version unchanged.','descriptionに作品の目的を書きます。ウェブアプリのitemsには自分の一覧を書きます。nameは名前、detailは説明、categoryは分類です。formatとversionはそのままにします。'),example:'"description": "'+tr('친구들과 나누는 여행 정보','Travel ideas to share with friends','友人と共有する旅の情報')+'",\n"items": [{"name": "'+tr('숲길','Forest walk','森の散歩道')+'", "detail": "'+tr('천천히 걷기 좋은 길','A quiet path for a slow walk','ゆっくり歩ける静かな道')+'", "category": "'+tr('산책','Walks','散歩')+'"}]'},
  'server.json':{text:tr('웹앱 목록의 가상 주소는 /api/places입니다. saveRequests는 문의 보관 여부예요. 웹사이트는 이 연결이 필요하지 않습니다.','The web app uses /api/places for its simulated list. saveRequests controls inquiry storage. A website does not need this connection.','ウェブアプリの一覧の仮想アドレスは/api/placesです。saveRequestsは問い合わせ保存の設定です。ウェブサイトには不要です。'),example:'{ "route": "/api/places", "saveRequests": true }'},
 };
 const currentHelp=help[file]??help['index.html'];
 const tabs=format==='website'?['index.html','style.css','project.json']:['index.html','style.css','project.json','server.json'];
 const [showSlot,setShowSlot]=useState(false);
 const findCatalogSpot=()=>{
  const html=files['index.html']??'';
  const close=html.search(/<\/main\s*>|<\/body\s*>/i);
  const position=close<0?html.length:close;
  setExpanded(false);setComparing(false);setFile('index.html');setHint(false);setShowSlot(true);
  requestAnimationFrame(()=>{
   smart.ref.current?.select(position,position);
   editorPane.current?.querySelector('textarea')?.scrollIntoView({block:'nearest'});
  });
 };
 const showRepair=(id:string,target:ReturnType<typeof authoredRepairTarget>)=>{
  const name=target.file;
  const issue=id==='title'?evaluation.preview.authored?.listIssue:undefined;
  if(issue==='missingSlot'){findCatalogSpot();return;}
  setExpanded(false);
  setHint(false);
  setComparing(false);
  setFile(name==='assets.json'?'index.html':name);
  setImages(name==='assets.json');
  requestAnimationFrame(()=>{
   const pane=editorPane.current;
   if(!pane)return;
   if(name==='assets.json'){
    pane.querySelector<HTMLButtonElement>('[data-testid="project-images-toggle"]')?.focus({preventScroll:true});
    pane.querySelector('.project-images')?.scrollIntoView({block:'nearest'});
    return;
   }
   smart.ref.current?.select(target.start,target.end,{preventScroll:true});
   // Include the file tabs and tools when they fit. In a short window the
   // selected code takes priority over the top of the panel.
   pane.scrollIntoView({block:'start',inline:'nearest',behavior:'instant'});
   pane.querySelector('textarea')?.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
  });
 };
 const repairLabel=({file,line}:ReturnType<typeof authoredRepairTarget>)=>{
  if(file==='assets.json')return tr('이미지 확인','Review images','画像を確認','检查图片');
  return file+' · '+(line
   ?tr(line+'행 수정','Edit line '+line,line+'行目を修正','修改第 '+line+' 行')
   :tr('수정하러 가기','Open to edit','修正に移る','前往修改'));
 };
 const checkFeedback=(id:string,passed:boolean,actual:string)=>{
  if(passed)return ['title','route'].includes(id)?actual:tr('확인됨','Verified','確認済み');
  const listIssue=evaluation.preview.authored?.listIssue;
  const page=evaluation.preview.authored;
  if(id==='title'&&page?.projectValid){
   if(!page.htmlValid)return tr('먼저 HTML 구조를 고치면 제목과 본문을 확인할 수 있어요.','Fix the HTML first so the title and story can be checked.','先に HTML の構造を直すと、タイトルと本文を確認できます。','先修复 HTML 结构，再检查标题和正文。');
   if(page.storyIssue==='description')return tr(
    '제목을 정했어요. project.json의 description에 이 목록이 누구에게 어떤 도움이 되는지 적어 보세요.',
    'Your title is set. In project.json, use description to tell visitors how this list helps them.',
    'タイトルが決まりました。project.json の description に、この一覧が誰の役に立つのか書いてみましょう。',
    '标题已定。在 project.json 的 description 中写一句话，告诉访客这份清单能帮他们做什么。');
   if(page.storyIssue==='body'&&page.hasCatalog)return tr(
    '목록 위에 내 이야기를 더해 보세요. 제목이나 메뉴 밖의 <p>에 한 줄을 쓰거나 사진을 넣으면 돼요.',
    'Tell visitors about this collection. Write a line in a <p> outside the headings and navigation, or add a photo.',
    'どんな作品集ですか？ 見出しやメニューの外にある <p> に一言書くか、写真を入れましょう。',
    '向访客介绍一下你的作品集吧。在标题和导航之外的 <p> 里写一句话，或者放一张照片。');
   if(page.storyIssue==='body')return tr('제목이 바뀌었어요. 이제 소개를 쓰거나 직접 고른 사진을 넣어 보세요.','Your title is in place. Add your own introduction or a photo.','タイトルが変わりました。次は紹介文を書くか、自分で選んだ写真を入れましょう。','标题已修改。接下来写一段介绍，或添加自己选的照片。');
   return tr('h1 안에 내 작품의 이름을 적어 보세요.','Give your project a name inside h1.','h1 の中にあなたの作品名を書いてください。','把自己的作品名称写在 h1 里。');
  }
  if(id==='title'&&listIssue){
   if(listIssue==='empty')return tr('목록이 비었어요. project.json에서 분류를 확인하거나 listRules를 지워 보세요.','The list is empty. Check the category in project.json or remove listRules.','一覧が空です。project.json の分類を確認するか、listRules を外してください。','列表为空。请检查 project.json 中的分类或删除 listRules。');
   return format==='website'
    ?tr('index.html에 <section data-app="catalog"></section>을 넣거나 목록 규칙을 해제하세요.','Put <section data-app="catalog"></section> in index.html or clear your list rules.','index.html に <section data-app="catalog"></section> を置くか、一覧のルールを解除してください。','请在 index.html 添加 <section data-app="catalog"></section> 或清除列表规则。')
    :tr('웹앱의 index.html에서는 catalog 대신 items로 목록을 표시하세요.','Use items for the list in your web app’s index.html. Remove catalog.','ウェブアプリの index.html の一覧には catalog ではなく items を使います。','请删除 catalog，用 items 在网页应用的 index.html 中展示列表。');
  }
  if(id==='title')return tr('project.json 형식을 확인하세요. format·version·language는 유지하고 description에 목적을 적습니다.','Check project.json. Keep format, version and language; describe the purpose in description.','project.jsonの形式を確認してください。format・version・languageを維持し、descriptionに目的を書きます。','检查 project.json 的格式。保留 format、version 和 language，并在 description 中说明用途。');
  if(id==='html')return tr('index.html에서 가장 안쪽 태그부터 닫고, 사진은 불러온 이미지 ID로 연결하세요.','Close the innermost tag first. For photos, use the ID of an imported image in index.html.','index.html では内側のタグから順に閉じ、写真には読み込んだ画像の ID を使いましょう。','请在 index.html 中先闭合最内层的标签，图片要使用已导入的资源 ID。');
  if(id==='width')return tr('style.css의 문법과 너비를 확인하세요. 작은 화면에도 맞는 %·max-width·flex/grid 배치를 써 보세요.','Check CSS syntax and widths. Try percentage widths, max-width and flex/grid layouts that fit small screens.','CSSの文法と幅を確認してください。%・max-width・flex/gridで小さい画面にも合わせましょう。');
  if(id==='assets')return tr('이미지 파일이나 용량을 확인하세요. 같은 큰 사진을 반복 배치하면 내보내기 용량을 넘을 수 있어요.','Check image files and size. Repeating large photos can exceed the export limit.','画像のファイルと容量を確認してください。大きな写真を繰り返すと書き出し容量を超えることがあります。');
  if(id==='items')return tr('project.json에 소개와 목록을 적고 HTML에 data-app="items"와 data-app="inquiry" section을 두세요.','Write your description and items in project.json, and add sections with data-app="items" and data-app="inquiry" to HTML.','project.jsonに紹介と一覧を書き、HTMLにdata-app="items"とdata-app="inquiry"のsectionを置いてください。');
  if(id==='route')return actual;
  return tr('server.json에서 문의 보관 설정을 확인하세요.','Check the inquiry storage setting in server.json.','server.jsonの問い合わせ保存設定を確認してください。');
 };
 return <section className="authored-project" data-testid={studio?'authored-studio':'authored-release'} data-no-translate>
  <header className="authored-heading"><button className="outline-button" onClick={onBack}>{studio?tr('첫 배포로 돌아가기','Back to first release','最初の公開に戻る'):tr('의뢰 지도로','Back to jobs','依頼マップへ')}</button><span>{studio?tr('출시 이후 · 내 작업실','AFTER RELEASE · MY STUDIO','公開のあと · 自分の工房'):tr('최종 프로젝트 · 내 첫 배포','FINAL PROJECT · MY FIRST RELEASE','最後の作品 · 初めての公開')}</span><h2>{started?(evaluation.preview.title||tr('내 작품 만들기','Build my project','自分の作品を作る')):tr('이번에는 내가 만들고 싶은 것.','This time, make something of your own.','今度は、自分が作りたいものを。')}</h2><p>{studio?tr('첫 배포본은 보관됩니다. 내용을 계속 바꾸고 HTML로 가져가세요.','Your first release is preserved. Keep creating and take your work with you as HTML.','最初の公開版は保存されます。作り続けてHTMLで持ち帰りましょう。'):purpose}</p></header>
  {!studio&&!releaseUnlocked(state)?<div className="authored-intro"><CampaignGoal state={state}/><p>{tr('각 구역의 의뢰 4개씩을 마치면 시작할 수 있어요.','Complete four jobs in each district to start.','各エリアの依頼を4件ずつ終えると始められます。')}</p></div>:!started?<div className="authored-intro">
   {studio?<><p>{tr('배포한 파일과 이미지를 편집 가능한 별도 초안으로 복사합니다.','Copy your released files and images into a separate editable draft.','公開したファイルと画像から、別の編集用下書きを作ります。')}</p><button className="primary-button" data-testid="studio-start" onClick={()=>onAction({type:'career-studio-start'})}>{tr('편집 초안 만들기','Create editable draft','編集用の下書きを作る')}</button></>:<>
    <div className="authored-choices" role="group" aria-label={tr('만들 작품의 종류','Project type','作品の種類')}>{(['website','webapp'] as const).map(value=><button key={value} className="authored-choice" data-testid={'project-choice-'+value} aria-pressed={choice===value} onClick={()=>setChoice(value)}><strong>{value==='website'?tr('웹사이트 (추천)','Website (Recommended)','ウェブサイト（おすすめ）'):tr('웹앱','Web app','ウェブアプリ')}</strong><span>{value==='website'?tr('소개·포트폴리오·여행 기록처럼 보고 읽는 페이지. HTML·CSS와 내 사진으로 자유롭게 꾸며요.','A page to read and explore: a portfolio, journal or guide. Design it with HTML, CSS and your own photos.','紹介・作品集・旅日記のように見て読むページ。HTML・CSSと自分の写真で自由に飾れます。'):tr('검색·분류·문의 보관이 있는 페이지. 내 콘텐츠와 디자인에 동작하는 도구를 붙여요.','A page with search, categories and saved inquiries. Add working tools to your own content and design.','検索・分類・問い合わせ保存のあるページ。自分の内容とデザインに動く道具を組み込みます。')}</span></button>)}</div>
    <p>{tr('웹사이트는 화면 제작에 집중하기 좋고, 웹앱은 데이터와 기능 연결을 더 다룹니다.','A website lets you focus on page design; a web app adds data and working features.','ウェブサイトは画面作りに集中でき、ウェブアプリはデータと機能の接続も扱います。')}</p>
    <ProjectStarter format={choice} works={works} value={starter} onChange={setStarter} selected={selectedJobs} onSelect={setCurated}/>
    <p>{tr('목록이 필요하면 project.json에서 의뢰를 통해 배운 기능을 두 가지까지 조합하세요.',
     'Want a list? In project.json, combine up to two skills from your completed jobs.',
     '一覧を作るなら、project.json で依頼で覚えた技を2つまで組み合わせよう。',
     '想做列表？在 project.json 中最多可组合两种从委托学到的技巧。')}</p>
    <button className="primary-button" data-testid="release-start" disabled={starter==='delivered'&&!selectedJobs.length} onClick={()=>onAction({type:'career-release-start',format:choice,language:lang,...(starter==='delivered'?{starter:'delivered' as const,selectedJobs}:{})})}>{tr('내 프로젝트 시작','Start my project','自分の作品を始める')}</button>
   </>}
  </div>:<>
   <div className="authored-flow" role="status">{studio?
    tr('원하는 요청을 골라 수정 → 검사 → 초안 기록. 요청과 상관없이 검사만 통과하면 HTML로 가져갈 수 있어요.',
     'Pick any request, edit, check and take a snapshot. You can export any passing draft, even without a request.',
     '好きなお願いを選んで編集、検査、下書きを記録。お願いに関係なく、合格した作品は HTML で持ち帰れます。',
     '任选一封来信，修改、检查并保存版本。即使不接请求，检查通过的草稿也能导出 HTML。'):published?tr('1.0.0 배포 완료 · 내 작품이 동네에 도착했어요.','Version 1.0.0 released · your project has reached the neighborhood.','1.0.0公開完了 · 作品がまちに届きました。'):tr('내용 작성 → 작은 화면에서도 확인 → 검사 → 버전 기록 → 배포','Write → preview on a small screen → check → build → release','内容を書く → 小さい画面でも確認 → 検査 → 版の記録 → 公開')}</div>
   {published&&<div className="project-actions"><button className="primary-button" data-testid="release-letter" onClick={onLetter}>{tr('동네의 반응 보기','See the neighborhood’s response','まちの反応を見る')}</button><button className="outline-button" data-testid="release-open-studio" onClick={onStudio}>{tr('계속 만들기','Keep building','作り続ける')}</button></div>}
   {studio&&work&&<StudioRequests entries={requests} onEdit={focusRequest} onNext={focusNext}/>}
   <div className="authored-grid" data-preview-expanded={expanded}><section className="authored-editor" ref={editorPane}>
    <nav className="career-file-tabs" aria-label={tr('작품 파일','Project files','作品のファイル')}>{tabs.map(name=><button key={name} aria-pressed={file===name} data-testid={'project-file-'+name} onClick={()=>{setFile(name);setHint(false);}}>{name}</button>)}</nav>
    <p className="authored-file-purpose">{file==='index.html'?tr('제목, 글과 이미지 배치를 직접 작성하세요.','Write your heading, text and image layout.','見出し、文章、画像の配置を書きます。'):file==='style.css'?tr('내 취향대로 색·글자·간격·배치를 바꾸세요.','Make the colors, type, spacing and layout your own.','色・文字・間隔・配置を自分好みに。'):file==='project.json'?purpose:tr('목록과 문의 보관을 연결하는 설정입니다.','Settings for the list and saved inquiries.','一覧と問い合わせ保存をつなぐ設定です。')}</p>
    {!published&&file==='index.html'&&showSlot&&format==='website'&&!evaluation.preview.authored?.hasCatalog&&
     <div className="authored-help" data-testid="project-slot-hint">
      <p>{tr('목록을 넣을 곳에 이 태그를 쓰세요. 내용은 project.json의 items에서 가져옵니다.','Type this tag where the list should appear. It uses items from project.json.','一覧を表示したい位置にこのタグを入力。内容は project.json の items から読み込みます。','在希望显示列表的位置输入这个标签。列表来自 project.json 的 items。')}</p>
      <pre>{'<section data-app="catalog"></section>'}</pre>
     </div>}
    {!published&&format&&file==='project.json'&&<ProjectListTools
     source={files['project.json']??''} completed={state.gameplay.career.completed} format={format}
     catalog={!!evaluation.preview.authored?.hasCatalog} onPlace={findCatalogSpot}
     onApply={changed=>{
      smart.ref.current?.replace(changed);
      const key=changed.indexOf('"listRules"');
      if(key>=0)requestAnimationFrame(()=>smart.ref.current?.select(key,key+11));
     }}
    />}
    {!published&&<div className="career-editor-tools"><HistoryButtons controls={smart}/><button onClick={()=>smart.ref.current?.complete()}>{tr('자동완성','Complete','補完')}</button>
     <button type="button" className="project-open-preview" data-testid="project-open-preview" onClick={()=>focusPreview(true)}>{tr('미리보기','Preview','プレビュー','预览')}</button>
     <span>Tab · Ctrl+Enter</span></div>}
    {published?<pre className="authored-readonly" tabIndex={0}>{files[file]}</pre>:<div className="career-code-input release-code" data-testid="project-editor"><SmartCodeInput controls={smart} file={file} value={files[file]??''} onChange={value=>edit(file,value)} onScroll={()=>{}} onTest={test}/></div>}
    {!published&&<><button className="career-text-button" data-testid="project-hint" aria-expanded={hint} onClick={()=>setHint(!hint)}>{tr('작성 힌트와 예시 보기','View writing hints and an example','書き方のヒントと例を見る')}</button>{hint&&<div className="authored-help" data-testid="project-help"><p>{currentHelp.text}</p><pre>{currentHelp.example}</pre><p>{tr('예시는 참고용입니다. 내용과 디자인은 원하는 대로 작성하세요. 태그·괄호·따옴표의 짝이 맞는지 확인해 보세요.','Use the example as a reference. Choose your own content and design. Check matching tags, brackets and quotes.','例は参考です。内容とデザインは自由に書いてください。タグ・括弧・引用符の対応を確認しましょう。')}</p></div>}</>}
    <button className="outline-button" data-testid="project-images-toggle" aria-expanded={images} onClick={()=>setImages(!images)}>{tr('내 이미지','My images','自分の画像')}</button>
    {images&&<ProjectImageLibrary source={files['assets.json']} disabled={published} onChange={value=>edit('assets.json',value)} onInsert={(id,alt)=>{const tag='\n    <img src="asset:'+id+'" alt="'+escapeAttribute(alt)+'">\n',html=files['index.html']??'';edit('index.html',html.includes('</main>')?html.replace('</main>',tag+'</main>'):html.includes('</body>')?html.replace('</body>',tag+'</body>'):html+tag);setFile('index.html');}}/>}
   </section><section className="authored-preview"><header><h3>{tr('내 코드 실행 화면','My code, on screen','自分のコードの画面')}</h3><div className="project-actions">{([320,360,960] as const).map(value=><button type="button" key={value} className="outline-button" data-testid={value===360?'project-phone':value===960?'project-wide':'project-small'} aria-pressed={width===value} onClick={()=>setWidth(value)}>{value}px</button>)}
    {studio&&original&&release.authoredFormat&&<button type="button" className="outline-button" data-testid="studio-compare" aria-pressed={compare} onClick={()=>setComparing(!compare)}>
     {compare?tr('현재 초안 보기','Show draft','下書きを見る','查看当前草稿'):tr('1.0과 비교','Compare with 1.0','1.0 と比較','与 1.0 对比')}
    </button>}
    <button className="outline-button" type="button" aria-pressed={expanded} ref={previewToggle} data-testid="project-expand" onClick={()=>focusPreview(!expanded)}>{expanded?tr('코드로 돌아가기','Back to code','コードに戻る','返回代码'):tr('크게 보기','Enlarge','拡大表示','放大预览')}</button>
   </div></header><p>{compare?tr('첫 배포본 1.0을 보고 있어요. 코드를 바꾸면 초안으로 돌아와요.','Viewing release 1.0. Editing returns you to the draft.','最初の公開版 1.0 を表示中。編集すると下書きに戻ります。','正在查看首发版本 1.0。修改后会回到草稿。'):tr('이미지와 HTML·CSS는 내보낸 파일에도 그대로 반영됩니다.','Your images, HTML and CSS also appear in the exported file.','画像・HTML・CSSは書き出したファイルにも反映されます。')}</p><ProjectViewport width={width} title={tr('내 작품 미리보기','My project preview','自分の作品のプレビュー')} html={preview}/><small>{format==='webapp'?tr('게임 안의 미리보기 문의는 임시입니다. 내보낸 웹앱은 그 브라우저 안에 보관합니다.','Preview inquiries are temporary. The exported web app stores them in that browser.','ゲーム内プレビューの問い合わせは一時的です。書き出したアプリはそのブラウザに保存します。'):tr('웹사이트 · HTML + CSS','Website · HTML + CSS','ウェブサイト · HTML + CSS')}</small></section></div>
   <section className="authored-checks">
    <div ref={checkPanel} className="project-check-panel" data-checked={checked} data-ready={fresh}>
     <header>
      <h3>{studio?tr('수정한 초안 확인','Check the draft','下書きの確認','检查草稿'):tr('배포 전 확인','Before release','公開前の確認')}</h3>
      <p role="status" data-testid="project-check-status">{checked?(fresh?tr('현재 파일 검사 통과','Current files passed','現在のファイルは合格'):tr('수정할 부분이 있어요','Some parts need work','修正する箇所があります')):tr('내용이나 이미지를 바꾸면 다시 검사하세요.','Check again after changing content or images.','内容や画像を変えたら再検査してください。')}</p>
     </header>
     <div className="project-actions">
      <button ref={checkButton} className={fresh&&!studio?'outline-button':'primary-button'} data-testid="project-test" disabled={published} onClick={test}>{tr('현재 파일 검사','Check current files','現在のファイルを検査','检查当前文件')}</button>
      {!studio&&!published&&<>
       <button className={fresh&&!built?'primary-button':'outline-button'} data-testid="release-build" disabled={!fresh||built} onClick={()=>onAction({type:'career-release-build'})}>
        {built?tr('1.0.0 기록됨','1.0.0 built','1.0.0記録済み','已构建 1.0.0'):tr('1.0.0 버전 기록','Build version 1.0.0','1.0.0を記録','构建 1.0.0')}
       </button>
       <button className={fresh&&built?'primary-button':'outline-button'} data-testid="release-publish" disabled={!fresh||!built} onClick={()=>{onAction({type:'career-release-publish'});onLetter?.();}}>
        {tr('동네에 배포','Release to the neighborhood','まちに公開','发布到街区')}
       </button>
      </>}
     </div>
    </div>
    {checked&&<ul>{evaluation.checks.map(check=>{
     const target=!published&&!check.passed?authoredRepairTarget(evaluation,files,check.id):null;
     const diagnostic=check.id==='title'&&check.actual===evaluation.preview.title?check.actual:authoredDiagnostic(check.actual,lang);
     const feedback=checkFeedback(check.id,check.passed,check.actual);
     const specific=!check.passed&&['html','width','assets'].includes(check.id)&&diagnostic.length<180;
     return <li key={check.id} data-passed={check.passed}>
      <strong>{check.passed?'✓':'!'} {check.title[lang]}</strong>
      <span>{specific?diagnostic:feedback}</span>
      {target&&<button className="outline-button small" type="button" data-testid={'project-repair-'+check.id}
       onClick={()=>showRepair(check.id,target)}>{repairLabel(target)}</button>}
      {!check.passed&&diagnostic!==feedback&&<details>
       <summary>{specific?tr('수정 방법','How to fix it','直し方','修复方法'):tr('기술 진단 보기','View technical diagnostic','技術的な診断を見る','查看技术诊断')}</summary>
       {specific?<span>{feedback}</span>:<code>{diagnostic}</code>}
      </details>}
     </li>;
    })}</ul>}
    <p>{tr('반응형 CSS 규칙을 검사합니다. 글자 잘림과 원하는 배치는 360px·넓은 미리보기에서 직접 확인하세요.','Checks cover responsive CSS rules. Inspect the 360px and wide previews for clipped text and the layout you want.','レスポンシブCSSの規則を検査します。文字の切れや配置は360pxと広いプレビューで確認してください。')}</p>
   </section>
   {studio&&work&&<section className="authored-history"><h3>{tr('내 버전 기록','My snapshots','自分の版の記録')}</h3><StudioStamp entries={requests} id={snapshotId}/>
    <button ref={snapshotButton} className="outline-button" data-testid="studio-snapshot" disabled={!fresh||!studioHasUnsnapshottedChanges(state)} onClick={()=>{if(!canSnapshotStudio(state)){setNotice(tr('이 버전을 추가할 저장 공간이 부족해요. 더 작은 사진으로 바꾸거나 기존 버전을 복원할 수 있어요. 현재 초안은 그대로 저장돼 있습니다.','There is not enough save space for another snapshot. Use smaller photos or restore an existing version. Your current draft is still saved.','新しい版を記録する容量が足りません。小さい画像に変えるか、既存の版を復元できます。今の下書きは保存されています。'));return;}setNotice('');onAction({type:'career-studio-snapshot'});}}>{tr('현재 초안 기록','Snapshot this draft','下書きを記録')}</button><p>{tr('최근 5개 버전을 보관합니다.','Keeps the latest five snapshots.','最新5件の版を残します。')}</p>{work.snapshots.map(version=><div key={version.id} className="project-actions"><span>#{version.id}</span><button className="career-text-button" data-testid={'studio-restore-'+version.id} disabled={hash===version.hash} onClick={()=>setRestore(version.id)}>{tr('복원','Restore','復元')}</button>{restore===version.id&&<span role="group" aria-label={tr('복원 확인','Confirm restore','復元を確認')}><span>{tr('현재 초안을 바꾸시겠어요?','Replace the current draft?','今の下書きを置き換えますか？')}</span><button className="outline-button" onClick={()=>setRestore(null)}>{tr('계속 작성 (추천)','Keep editing (Recommended)','編集を続ける（おすすめ）')}</button><button className="outline-button" onClick={()=>{setComparing(false);onAction({type:'career-studio-restore',id:version.id,confirmLoss:true});setRestore(null);}}>{tr('복원하기','Restore snapshot','版を復元')}</button></span>}</div>)}</section>}
   {(studio||published)&&<footer className="authored-export"><h3>{tr('내 작품 가져가기','Take your project with you','作品を持ち帰る')}</h3><p>{tr('사진을 포함한 HTML 파일로 저장합니다. 웹앱은 검색·분류·브라우저 안의 문의 보관을 포함하며 실제 온라인 서버는 포함하지 않습니다.','Save an HTML file with your photos included. Web apps include search, categories and browser-local inquiries; an online server is not included.','写真を含むHTMLで保存します。ウェブアプリは検索・分類・ブラウザ内の問い合わせ保存を含みます。オンラインサーバーは含みません。')}</p><button className="primary-button" data-testid="project-export" disabled={!fresh||exporting} onClick={()=>void exportHtml()}>{exporting?tr('저장 중…','Saving…','保存中…'):tr('HTML 내보내기','Export HTML','HTMLを書き出す')}</button></footer>}
  </>}
  {notice&&<p className="authored-notice" role="status" data-testid="project-notice">{notice}</p>}
 </section>;
}
