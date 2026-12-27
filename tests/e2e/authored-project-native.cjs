'use strict';
// Native/UI-only authoring after an engine-earned twelve-job route fixture.
// No browser is launched by syntax checking. Execute only after the fresh renderer is ready.
const path=require('node:path'),fs=require('node:fs/promises'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {createHash}=require('node:crypto');
const {previewSha256}=require('../../desktop/authored-runtime.json');
const playwrightPath=process.env.PLAYWRIGHT_PACKAGE||path.join(process.env.USERPROFILE,'.codex/skills/webapp-testing/.venv/Lib/site-packages/playwright/driver/package');
const {_electron,chromium}=require(playwrightPath),{PNG}=require(path.join(playwrightPath,'lib/utilsBundle.js'));
const root=path.resolve(__dirname,'../..'),out=path.resolve(process.env.CODESHIFT_QA_DIR||path.join(root,'output/authored-project-native'));
const requested=process.env.CODESHIFT_QA_LANGUAGES?.split(',')||['en','ko','ja','zh'];
const contract={editor:'project-editor',preview:'project-preview',test:'project-test',phone:'project-phone',export:'project-export'};
const names={ko:'의뢰 센터',en:'Contracts',ja:'依頼センター',zh:'委托中心'};
const restoreName={ko:'복원하기',en:'Restore snapshot',ja:'版を復元',zh:'恢复这个版本'};
const report={seedMethod:'Cafe completion fixture; twelve customer jobs accepted, inspected, edited, tested and delivered through act. Final start, authoring, import, checks, publication and studio work use native UI.',cases:[],errors:[]};
let app,page,browser,current;
const moduleAt=file=>import(pathToFileURL(path.join(root,'lib/game',file)).href);
async function until(read,expected=true,timeout=15000){const deadline=Date.now()+timeout;let value;while(Date.now()<deadline){try{value=await read();if(value===expected)return value;}catch{}await new Promise(resolve=>setTimeout(resolve,60));}assert.equal(value,expected);}
async function state(){return JSON.parse(await fs.readFile(current.save,'utf8'));}
async function launch(record=false){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const options={executablePath:path.join(root,'desktop/node_modules/electron/dist/electron.exe'),args:[path.join(root,'desktop'),'--qa-user-data='+current.profile],env,timeout:30000};
 if(record)options.recordVideo={dir:path.join(current.dir,'video'),size:{width:1280,height:720}};
 app=await _electron.launch(options);page=await app.firstWindow();page.setDefaultTimeout(15000);
 page.on('pageerror',error=>report.errors.push({case:current.id,message:String(error)}));
 page.on('request',request=>{if(request.url().includes('invalid.example'))current.externalProbeRequests++;});
 await page.waitForFunction(()=>{const button=document.querySelector('[data-testid="title-continue"]');return button&&!button.disabled;});
 // Explicit windowed size for preview pixel comparisons and recording.
 await page.evaluate(()=>window.desktopBridge.setFullscreen(false));
 await page.waitForFunction(async()=>!await window.desktopBridge.getFullscreen());
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setContentSize(1280,800));
}
async function close(){
 if(!app)return;
 const video=page.video(),closed=app.waitForEvent('close');
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].close());await closed;app=null;
 if(video)current.video=await video.path();
}
async function fillFile(file,text){await page.getByTestId('project-file-'+file).click();const input=page.getByTestId(contract.editor).locator('textarea');await input.fill(text);return input;}
async function fileText(file){await page.getByTestId('project-file-'+file).click();return page.getByTestId(contract.editor).locator('textarea').inputValue();}
async function frame(){
 // Acknowledgement comes from the opaque document after it has replaced its contents.
 const viewport=page.locator('.authored-preview-viewport[aria-busy="false"]');
 const active=viewport.getByTestId(contract.preview);
 await active.waitFor({state:'visible'});
 assert.equal(await viewport.locator('iframe').count(),1,'edits must reuse one preview surface');
 assert.equal(await active.getAttribute('inert'),null);
 assert.equal(await active.getAttribute('sandbox'),'allow-scripts allow-forms');
 const element=await active.elementHandle();
 try{
  const result=await element.contentFrame();
  assert.ok(result,'the settled preview must still have its document');
  await result.waitForFunction(()=>location.protocol==='about:'&&location.pathname==='srcdoc'&&document.readyState==='complete');
  return result;
 }finally{await element.dispose();}
}
async function snapshot(target){return target.evaluate(()=>{const note=document.querySelector('.authored-note'),patch=document.querySelector('.qa-pixel'),image=document.querySelector('img[alt="QA imported photo"]');return {title:document.querySelector('h1')?.textContent,note:note?.textContent,noteColor:note&&getComputedStyle(note).color,notePadding:note&&getComputedStyle(note).padding,patchColor:patch&&getComputedStyle(patch).backgroundColor,patchWidth:patch&&patch.getBoundingClientRect().width,patchHeight:patch&&patch.getBoundingClientRect().height,images:Array.from(document.querySelectorAll('img')).map(img=>({alt:img.alt,src:img.getAttribute('src'),naturalWidth:img.naturalWidth,naturalHeight:img.naturalHeight})),importLoaded:!!image&&image.complete&&image.naturalWidth>0,noOverflow:document.documentElement.scrollWidth<=innerWidth+1};});}
async function checkInquiry(target,message){
 const section=target.locator('[data-app="inquiry"]');
 const input=section.locator('textarea'),button=section.locator('button'),rows=section.locator('ol li');
 await section.locator('form').waitFor();
 await target.evaluate(async()=>{await document.fonts.ready;});
 assert.equal(await rows.count(),0);
 await input.fill(message);
 // The editor and its preview scroll independently. Finish both scrolls before the
 // one real click, and record which events actually arrived if a runner misses it.
 await button.scrollIntoViewIfNeeded();
 await button.hover();
 assert.equal(await input.inputValue(),message);
 await section.evaluate(node=>{
  for(const name of ['click','submit'])node.addEventListener(name,event=>{
   if(event.isTrusted)node.dataset[name]=String(Number(node.dataset[name]||0)+1);
  },true);
 });
 await button.click();
 try{
  await rows.first().waitFor();
  await checkInquiryRow(rows,message);
  assert.equal(await input.inputValue(),'');
  assert.deepEqual(await section.evaluate(node=>[node.dataset.click,node.dataset.submit]),['1','1']);
 }catch(error){
  current.inquiryFailure=await section.evaluate(node=>({
   clicks:node.dataset.click,submits:node.dataset.submit,active:document.activeElement?.tagName,
   inputLength:node.querySelector('textarea').value.length,
   status:node.querySelector('[role="status"]').innerText,rows:node.querySelectorAll('ol li').length
  })).catch(()=>({detached:true}));
  throw error;
 }
}
async function checkInquiryRow(rows,message){
 assert.equal(await rows.count(),1);
 assert.equal((await rows.innerText()).split(' · ')[0],message);
}
async function nativeAppWidgets(){
 await page.getByTestId(contract.preview).scrollIntoViewIfNeeded();
 const preview=await frame();await preview.locator('[data-app="items"] input').waitFor();assert.equal(await preview.locator('[data-app="items"] li').count(),2);await preview.locator('[data-app="items"] input').fill('bookshop');assert.equal(await preview.locator('[data-app="items"] li').count(),1);assert.match(await preview.locator('[data-app="items"] li').innerText(),/Small bookshop/);await preview.locator('[data-app="items"] input').fill('');await preview.locator('[data-app="items"] select').selectOption('Walks');assert.equal(await preview.locator('[data-app="items"] li').count(),1);assert.match(await preview.locator('[data-app="items"] li').innerText(),/River bench/);await preview.locator('[data-app="items"] select').selectOption('');assert.equal(await preview.locator('[data-app="items"] li').count(),2);
 await checkInquiry(preview,'A temporary inquiry in the native preview');
 assert.match(await preview.locator('[data-app="inquiry"] [role="status"]').innerText(),({en:/preview/,ko:/미리보기/,ja:/プレビュー/,zh:/预览/})[current.language]);
 // Keep the actual document alive to avoid discarding a pending click. The
 // previous form and its temporary state must still be removed on every edit.
 const snapshotBody=target=>target.evaluateHandle(()=>({doc:document,body:document.body,form:document.querySelector('form')}));
 const checkUpdate=async(previous,next,handle)=>{
  assert.ok(previous===next && !previous.isDetached(),'an edit replaced the preview frame');
  const result=await next.evaluate(old=>({
   sameDocument:old.doc===document,
   retired:old.body!==document.body&&!old.body.isConnected&&!old.form.isConnected,
   opaque:window.origin==='null',
   forms:document.querySelectorAll('form').length,
   search:document.querySelectorAll('input[type="search"]').length,
   scriptTypes:Array.from(document.scripts,s=>s.type)
  }),handle);
  await handle.dispose();
  assert.deepEqual(result,{sameDocument:true,retired:true,opaque:true,forms:1,search:1,scriptTypes:['','application/json']});
 };
 const firstBody=await snapshotBody(preview);
 const marker='Rebuild the preview contents.';
 await fillFile('index.html',current.html.replace('</main>','<p>'+marker+'</p></main>'));
 const edited=await frame();
 await edited.getByText(marker,{exact:true}).waitFor();
 await checkUpdate(preview,edited,firstBody);
 const secondBody=await snapshotBody(edited);
 assert.equal(await edited.locator('[data-app="inquiry"] ol li').count(),0);
 await fillFile('index.html',current.html);
 await page.getByTestId(contract.test).click();
 await until(()=>page.getByTestId('release-build').isEnabled());
 const reloaded=await frame();
 await checkUpdate(edited,reloaded,secondBody);
 assert.equal(await reloaded.getByText(marker,{exact:true}).count(),0);
 await reloaded.locator('[data-app="items"] input').waitFor();
 assert.equal(await reloaded.locator('[data-app="items"] li').count(),2);
 assert.equal(await reloaded.locator('[data-app="inquiry"] ol li').count(),0);
 await checkInquiry(reloaded,'One new message after two edits');
 current.nativeAppSearchCategoryAndTemporaryInquiry=true;
 current.stablePreviewAndFreshWidgets=true;
}
async function checkPreviewShell(){
 // Check the bytes Chromium actually received, before exercising the editor.
 // A mismatched inherited policy leaves an otherwise correctly sized blank page.
 const preview=await frame();
 const shell=await preview.evaluate(()=>({
  script:document.head.querySelector('script')?.textContent,
  policy:document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.content,
  opaque:window.origin==='null',
  populated:!!document.body.textContent.trim()
 }));
 const digest=createHash('sha256').update(shell.script,'utf8').digest('base64');
 assert.equal(digest,previewSha256);
 assert.ok(shell.policy.includes("script-src 'sha256-"+digest+"';"));
 assert.ok(shell.opaque&&shell.populated);
 current.previewShellSha256=digest;
}
async function capturePreview(){
 for(const [id,width] of [['project-small',320],['project-wide',960],[contract.phone,360]]){
  await page.getByTestId(id).click();
  await until(async()=>(await frame()).evaluate(()=>innerWidth).then(px=>px===width));
  if(width===960){
   await page.getByTestId('project-expand').click();
   assert.equal(await page.getByTestId(contract.editor).isVisible(),false);
   assert.equal(await (await frame()).evaluate(()=>innerWidth),960);
   await page.getByTestId('project-expand').click();
   assert.ok(await page.getByTestId(contract.editor).isVisible());
  }
 }
 current.viewports=[320,360,960];
 await page.getByTestId(contract.preview).scrollIntoViewIfNeeded();const preview=await frame();
 await preview.waitForFunction(()=>document.readyState==='complete');
 try{await preview.locator('.authored-note').waitFor();}catch(error){
  current.previewFailure=await preview.evaluate(()=>({ready:document.readyState,html:document.documentElement.outerHTML,layout:['html','body','main','.authored-note'].map(selector=>{const node=document.querySelector(selector),style=node&&getComputedStyle(node);return {selector,rect:node?.getBoundingClientRect().toJSON(),display:style?.display,visibility:style?.visibility,contentVisibility:style?.contentVisibility};})}));throw error;
 }
 await preview.waitForFunction(()=>Array.from(document.images).every(image=>image.complete&&image.naturalWidth>0));
 const value=await snapshot(preview);assert.equal(value.importLoaded,true);assert.equal(value.noOverflow,true);assert.equal(value.noteColor,'rgb(24, 58, 73)');assert.equal(value.patchColor,'rgb(170, 85, 51)');
 const png=await preview.locator('.qa-pixel').screenshot({scale:'css'});await fs.writeFile(path.join(current.dir,'preview-color-patch.png'),png);
 current.preview=value;current.previewPixels=png.toString('base64');current.previewWidth=await preview.evaluate(()=>innerWidth);
 await page.getByTestId(contract.preview).screenshot({path:path.join(current.dir,'native-preview.png')});
}
function comparePixels(a,b){
 const one=PNG.sync.read(a),two=PNG.sync.read(b);assert.ok(Math.abs(one.width-two.width)<=1&&Math.abs(one.height-two.height)<=1,'CSS-scale clip bounds may round by at most one pixel; DOM geometry is checked separately within 1/32 CSS pixel.');
 // Fractional Electron clip origins include up to two anti-aliased boundary pixels. Compare the common solid interior without resizing either image.
 const edge=2,width=Math.min(one.width,two.width)-edge*2,height=Math.min(one.height,two.height)-edge*2;assert.ok(width>0&&height>0);let sum=0,different=0;
 for(let y=edge;y<height+edge;y++)for(let x=edge;x<width+edge;x++){const first=(y*one.width+x)*4,second=(y*two.width+x)*4;let delta=0;for(let color=0;color<3;color++){const difference=Math.abs(one.data[first+color]-two.data[second+color]);sum+=difference;delta=Math.max(delta,difference);}if(delta>3)different++;}
 const mean=sum/(width*height*3),ratio=different/(width*height);assert.ok(mean<=1&&ratio<=.01,JSON.stringify({mean,ratio}));return {scope:'Representative solid CSS color patch; full-page pixel parity is not asserted.',nativeCapture:{width:one.width,height:one.height},exportCapture:{width:two.width,height:two.height},captureDimensionTolerance:1,excludedEdgePixels:edge,comparedInterior:{width,height},mean,ratio,resampled:false};
}
async function seed(legacy=false){
 const {act,createGame}=await moduleAt('engine.ts'),{CAREER_JOBS}=await moduleAt('career-content.ts'),{exampleSolution}=await moduleAt('career-evaluation.ts'),{readSave}=await moduleAt('save.ts');
 let value=createGame();value.completed=[0,1,2];value.mission=2;value=act(value,{type:'celebrate-opening'});
 for(const district of [1,2,3])for(const job of CAREER_JOBS.filter(job=>job.act===district).slice(0,4)){
  value=act(value,{type:'career-accept',id:job.id});value=act(value,{type:'career-inspect',id:job.id});
  for(const [file,content] of Object.entries(exampleSolution(job.id)))value=act(value,{type:'career-edit',id:job.id,file,content});
  value=act(value,{type:'career-test',id:job.id});value=act(value,{type:'career-deliver',id:job.id,choice:'care'});
 }
 assert.equal(value.gameplay.career.completed.length,12);assert.equal(value.gameplay.career.release.started,false);assert.equal(value.gameplay.career.release.published,null);
 if(legacy){const {RELEASE_EXAMPLE,releaseFiles}=await moduleAt('release.ts');value=act(value,{type:'career-release-start'});for(const [file,content] of Object.entries(RELEASE_EXAMPLE))value=act(value,{type:'career-release-edit',file,content});for(const type of ['career-release-test','career-release-build','career-release-publish','career-ending'])value=act(value,{type});assert.ok(value.gameplay.career.release.published);assert.equal(value.gameplay.career.release.authoredFormat,undefined);current.legacyPublication=releaseFiles(value);current.legacyPermanent={credits:value.credits,xp:value.xp,ending:value.gameplay.career.ending,endingJobs:value.gameplay.career.endingJobs,completed:value.gameplay.career.completed,published:value.gameplay.career.release.published};}
 readSave(JSON.stringify(value));await fs.mkdir(path.dirname(current.save),{recursive:true});await fs.writeFile(path.join(current.profile,'.codeshift-qa-profile'),'CODE:SHIFT isolated QA profile\n');await fs.writeFile(current.save,JSON.stringify(value));
 current.earned={credits:value.credits,xp:value.xp,completed:value.gameplay.career.completed};
}
async function author(kind,language){
 await page.getByTestId('title-settings').click();await page.getByRole('combobox',{name:'Language'}).selectOption(language);await page.keyboard.press('Escape');await page.getByTestId('title-continue').click();
 await page.locator('.pc-shortcuts').getByRole('button',{name:names[language],exact:true}).click();await page.getByTestId('career-release-button').click();
 await page.getByTestId('project-choice-'+kind).click();await page.getByTestId('release-start').click();assert.equal(await page.getByTestId('project-help').count(),0);
 await checkPreviewShell();
 await page.getByTestId(contract.test).click();
 assert.ok(await page.getByTestId('release-build').isDisabled(),'untouched template cannot ship');
 assert.equal(await page.locator('.authored-checks li').count(),kind==='webapp'?7:4);
 if(kind==='webapp'){
  await page.getByTestId('project-repair-items').click();
  await until(()=>page.getByTestId('project-file-project.json').getAttribute('aria-pressed').then(v=>v==='true'));
  await page.locator('[data-testid="save-status"][data-state="saved"]').waitFor({state:'attached'});
  assert.equal(await page.getByTestId(contract.editor).locator('textarea').inputValue(),(await moduleAt('release.ts')).releaseFiles(await state())['project.json']);
 }
 await page.getByTestId('project-repair-title').click();
 await until(()=>page.getByTestId('project-file-index.html').getAttribute('aria-pressed').then(v=>v==='true'));
 await until(()=>page.getByTestId(contract.editor).locator('textarea').evaluate(el=>document.activeElement===el));
 const starterSelection=await page.getByTestId(contract.editor).locator('textarea').evaluate(el=>({
  selected:el.value.slice(el.selectionStart,el.selectionEnd),before:el.value.slice(0,el.selectionStart)
 }));
 assert.equal(starterSelection.selected,{ko:'내 프로젝트',en:'My project',ja:'私のプロジェクト',zh:'我的项目'}[language]);
 assert.match(starterSelection.before,/<h1>$/);
 current.untouchedBlockedAndFileJump=true;
 current.title={ko:'내 작은 기록과 사진',en:'My small stories and photos',ja:'私の小さな記録と写真',zh:'我的随笔与照片'}[language]+' · '+kind;
 current.note={ko:'내가 작성한 소개입니다. 친구들과 이 화면을 나눕니다.',en:'This is an introduction I wrote. I am sharing this page with friends.',ja:'自分で書いた紹介です。この画面を友人と共有します。',zh:'我想用自己做的网页跟朋友分享旅行见闻。'}[language];
 const html='<!doctype html>\n<html lang="'+language+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+current.title+'</title><link rel="stylesheet" href="style.css"></head><body><main class="portal"><h1>'+current.title+'</h1><p class="authored-note" id="intro">'+current.note+'</p><section class="qa-pixel"></section><a href="#intro">Back to intro</a>'+ (kind==='webapp'?'<section data-app="items"></section><section data-app="inquiry"></section>':'')+'</main></body></html>\n';
 await fillFile('index.html',html);
 await fillFile('style.css','body { margin: 0; font-family: system-ui, sans-serif; background: #f5f3ed; color: #24332d; }\n.portal { width: 960px; max-width: 100%; margin: 0 auto; padding: 20px; box-sizing: border-box; }\nh1 { color: #356553; }\n.authored-note { color: #183a49; line-height: 1.7; padding: 8px; border-left: 3px solid #aa5533; }\n.qa-pixel { width: 64px; height: 24px; background: #aa5533; }\nimg { width: 96px; max-width: 100%; height: auto; border-radius: 8px; }\n');
 const product=JSON.parse(await fileText('project.json'));assert.equal(product.format,kind);product.description=current.note;product.items=[{name:'River bench',detail:'A quiet stop I recommend',category:'Walks'},{name:'Small bookshop',detail:'Books I want to share',category:'Books'}];await fillFile('project.json',JSON.stringify(product,null,2)+'\n');
 await page.getByTestId('project-images-toggle').click();await page.getByTestId('project-image-input').setInputFiles(path.join(out,'fixture-photo.png'));
 await page.getByTestId('project-image-alt-photo1').waitFor();await page.getByTestId('project-image-alt-photo1').fill('QA imported photo');await page.getByTestId('project-image-insert-photo1').click();
 current.html=await fileText('index.html');assert.match(current.html,/asset:photo1/);assert.match(current.html,/QA imported photo/);
 const sandbox=await page.getByTestId(contract.preview).getAttribute('sandbox');assert.ok(sandbox.split(/\s+/).includes('allow-scripts'));assert.ok(!sandbox.includes('allow-same-origin'));current.sandbox=sandbox;
 await page.getByTestId(contract.test).click();await until(()=>page.getByTestId('release-build').isEnabled());
 // Changed content invalidates the proof; neither build nor publish may reuse it.
 await fillFile('index.html',current.html.replace('</main>','<p>One more line I wrote.</p></main>'));assert.equal(await page.getByTestId('release-build').isDisabled(),true);assert.equal(await page.getByTestId('release-publish').isDisabled(),true);
 // Temporarily incomplete metadata must keep the selected authored editor and reject stale proof.
 const productSource=JSON.stringify(product,null,2)+'\n';await fillFile('project.json','{"format":');assert.equal(await page.getByTestId(contract.editor).count(),1);assert.equal(await page.getByTestId('project-choice-website').count(),0);await page.getByTestId(contract.test).click();assert.equal(await page.getByTestId('release-build').isDisabled(),true);assert.equal(await page.getByTestId('release-publish').isDisabled(),true);await fillFile('project.json',productSource);current.incompleteMetadataKeepsAuthoredEditor=true;
 // Player HTML may not become an executable or remotely fetching payload.
 await fillFile('index.html',current.html.replace('</main>','<script>window.parent.__authoredProbe=1</script><img src="https://invalid.example/probe"></main>'));await page.getByTestId(contract.test).click();assert.equal(await page.getByTestId('release-build').isDisabled(),true);assert.equal(await page.evaluate(()=>globalThis.__authoredProbe),undefined);
 await fillFile('index.html',current.html);await page.getByTestId(contract.test).click();await until(()=>page.getByTestId('release-build').isEnabled());if(kind==='webapp')await nativeAppWidgets();await capturePreview();
 await page.getByTestId('project-file-index.html').click();await page.getByTestId(contract.editor).scrollIntoViewIfNeeded();await page.getByTestId(contract.editor).locator('textarea').evaluate(element=>{element.scrollTop=0;});await page.screenshot({path:path.join(current.dir,'native-authoring-desktop.png')});
 current.htmlCssImageFreedom=true;current.changedProofBlocked=true;current.sandboxAndHostileSourceBlocked=true;
 await page.getByTestId('release-build').click();await until(()=>page.getByTestId('release-publish').isEnabled());await page.getByTestId('release-publish').click();
 await page.getByTestId('ending-story').waitFor();await page.getByTestId('ending-story-pause').click();assert.equal(await page.getByTestId('ending-story').getAttribute('data-scene'),'neighbors');assert.match(await page.getByTestId('ending-story-text').innerText(),new RegExp(current.title.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));
 const pausedScene=await page.getByTestId('ending-story').getAttribute('data-scene');assert.equal(await page.getByTestId('ending-story').getAttribute('data-paused'),'true');await page.waitForTimeout(language==='en'&&kind==='website'?10000:300);assert.equal(await page.getByTestId('ending-story').getAttribute('data-scene'),pausedScene);
 if(language==='en'&&kind==='website'){await page.getByTestId('ending-story-pause').click();await until(()=>page.getByTestId('ending-story').getAttribute('data-scene'),'celebration',12000);await page.getByTestId('ending-story-pause').click();await page.keyboard.press('ArrowLeft');assert.equal(await page.getByTestId('ending-story').getAttribute('data-scene'),'neighbors');current.longPauseAndActualAutoAdvance=true;}
 await page.keyboard.press('ArrowRight');assert.equal(await page.getByTestId('ending-story').getAttribute('data-scene'),'celebration');await page.keyboard.press('ArrowLeft');assert.equal(await page.getByTestId('ending-story').getAttribute('data-scene'),'neighbors');await page.getByTestId('ending-story-next').click();await page.getByTestId('ending-story-next').click();assert.equal(await page.getByTestId('ending-story').getAttribute('data-scene'),'home');await page.waitForTimeout(850);assert.equal(await page.getByTestId('ending-story-text').evaluate(element=>{const content=element.closest('.ending-story-content'),body=element.getBoundingClientRect(),area=content.getBoundingClientRect();return body.top>=area.top&&body.bottom<=area.bottom;}),true);assert.equal(await page.getByTestId('ending-story').evaluate(element=>Number(getComputedStyle(element).zIndex)>130),true);await page.screenshot({path:path.join(current.dir,'ending-home.png')});await page.keyboard.press('Escape');
 await page.getByTestId('ending-credits').waitFor();await page.getByTestId('credits-finish').click();assert.equal(await page.getByTestId('credits-finish').count(),0);await page.getByTestId('credits-status').waitFor();
 await until(async()=>!!(await state()).gameplay.career.ending);const saved=await state(),{releaseFiles}=await moduleAt('release.ts');current.publication=releaseFiles(saved);current.permanent={credits:saved.credits,xp:saved.xp,ending:saved.gameplay.career.ending,endingJobs:saved.gameplay.career.endingJobs,completed:saved.gameplay.career.completed,published:saved.gameplay.career.release.published};
 assert.equal(saved.credits,current.earned.credits);assert.equal(saved.xp,current.earned.xp);assert.equal(saved.gameplay.career.completed.length,12);assert.match(await page.getByTestId('credits-continue').innerText(),/6/);
 await page.getByTestId('credits-studio').click();await page.getByTestId('studio-start').click();await page.getByTestId(contract.editor).waitFor();current.endingToActualStudio=true;
 // First publication stays immutable while a separate studio draft is freely edited.
 current.studioTitle=current.title+' — next draft';current.studioHtml=current.html.replaceAll(current.title,current.studioTitle);
 await fillFile('index.html',current.studioHtml);assert.equal(await page.getByTestId(contract.export).isDisabled(),true);await page.getByTestId(contract.test).click();await until(()=>page.getByTestId(contract.export).isEnabled());const studioProduct=await fileText('project.json');await fillFile('project.json','{"format":');assert.equal(await page.getByTestId(contract.editor).count(),1);assert.equal(await page.getByTestId(contract.export).isDisabled(),true);await page.getByTestId(contract.test).click();assert.equal(await page.getByTestId(contract.export).isDisabled(),true);await fillFile('project.json',studioProduct);await page.getByTestId(contract.test).click();await until(()=>page.getByTestId(contract.export).isEnabled());current.studioIncompleteMetadataAndProofRestore=true;await page.getByTestId('studio-snapshot').click();await until(async()=>(await state()).gameplay.career.studio.snapshots.length>0);
 await fillFile('index.html',current.studioHtml.replace('</main>','<p>Unfinished experiment.</p></main>'));assert.equal(await page.getByTestId(contract.export).isDisabled(),true);await page.getByTestId('studio-restore-1').click();await page.getByRole('button',{name:restoreName[language],exact:true}).click();await page.getByTestId(contract.test).click();await until(()=>page.getByTestId(contract.export).isEnabled());
 await capturePreview();current.exported=path.join(current.dir,'my-'+kind+'.html');await app.evaluate(({dialog},destination)=>{dialog.showSaveDialog=async()=>({canceled:false,filePath:destination});},current.exported);await page.getByTestId(contract.export).click();await until(async()=>{try{return (await fs.stat(current.exported)).size>1000;}catch{return false;}});
 await page.waitForFunction(()=>document.querySelector('[data-testid="save-status"]').dataset.state==='saved');await close();
 const after=await state();assert.deepEqual(releaseFiles(after),current.publication);assert.deepEqual({credits:after.credits,xp:after.xp,ending:after.gameplay.career.ending,endingJobs:after.gameplay.career.endingJobs,completed:after.gameplay.career.completed,published:after.gameplay.career.release.published},current.permanent);current.firstPublicationAndProgressPreserved=true;
 await launch();await page.getByTestId('title-continue').click();await page.locator('.pc-shortcuts').getByRole('button',{name:names[language],exact:true}).click();await page.getByTestId('career-release-button').click();await page.getByTestId('release-open-studio').click();assert.match(await fileText('index.html'),/next draft/);if(kind==='webapp'){const restoredFrame=await frame();await restoredFrame.locator('[data-app="items"] input').waitFor();assert.equal(await restoredFrame.locator('[data-app="items"] li').count(),2);assert.equal(await restoredFrame.locator('[data-app="inquiry"] ol li').count(),0);}current.nativeReloadRestoresStudio=true;
 await require('./studio-requests-native.cjs')({page,current,kind,until,fillFile,fileText,frame,state,releaseFiles});
 await page.getByTestId('career-record-button').click();await page.emulateMedia({reducedMotion:'reduce'});await page.getByTestId('ending-credits-open').click();await page.getByTestId('ending-story').waitFor();assert.equal(await page.getByTestId('ending-story').getAttribute('data-auto'),'false');
 // A narrow native QA window uses a lowered minimum only in this isolated profile.
 await app.evaluate(({BrowserWindow})=>{const window=BrowserWindow.getAllWindows()[0];window.setMinimumSize(320,300);window.setContentSize(390,720);});
 await page.getByTestId('ending-story-next').scrollIntoViewIfNeeded();assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);await page.screenshot({path:path.join(current.dir,'ending-story-390.png')});
 await page.getByTestId('ending-story-skip').click();await page.getByTestId('ending-credits').waitFor();await page.getByTestId('credits-continue').click();await page.getByTestId('neighborhood-map').waitFor();
 const clinic=page.getByTestId('map-pin-clinic-form');
 assert.equal(await clinic.getAttribute('aria-pressed'),'true');
 assert.deepEqual((await state()).gameplay.career.accepted,saved.gameplay.career.accepted);
 current.untouchedOptionalBrief=true;current.remainingJobsReturn=true;current.reducedMotionAndSkip=true;await close();
}
async function legacyUpgrade(){
 const id='en-legacy-upgrade',dir=path.join(out,id);await fs.mkdir(dir,{recursive:true});current={id,language:'en',kind:'legacy-upgrade',dir,profile:path.join(dir,'profile-'+Date.now()),externalProbeRequests:0};current.save=path.join(current.profile,'saves/game.json');report.legacyUpgrade=current;await seed(true);await launch();
 await page.getByTestId('title-settings').click();await page.getByRole('combobox',{name:'Language'}).selectOption('en');await page.keyboard.press('Escape');await page.getByTestId('title-continue').click();await page.locator('.pc-shortcuts').getByRole('button',{name:names.en,exact:true}).click();await page.getByTestId('career-release-button').click();await page.getByTestId('release-open-studio').click();await page.getByTestId('studio-start').click();await page.getByTestId('studio-editor').waitFor();assert.equal(await page.getByTestId('studio-upgrade-open').isDisabled(),true);await page.getByTestId('studio-test').click();await until(()=>page.getByTestId('studio-upgrade-open').isEnabled());
 const {studioFiles}=await moduleAt('studio.ts'),{releaseFiles}=await moduleAt('release.ts');await until(async()=>!!(await state()).gameplay.career.studio?.proof?.passed);current.originalDraft=studioFiles(await state());await page.getByTestId('studio-upgrade-open').click();assert.equal(await page.getByTestId('studio-upgrade-format').inputValue(),'website');await page.getByTestId('studio-upgrade-confirm').click();await page.getByTestId(contract.editor).waitFor();assert.equal(await page.getByTestId('studio-editor').count(),0);assert.equal(await page.getByTestId(contract.export).isDisabled(),true);assert.equal(JSON.parse(await fileText('project.json')).format,'website');const migratedHtml=await fileText('index.html');assert.match(migratedHtml,/Bakery calculator/);assert.match(migratedHtml,/Library finder/);await until(async()=>(await state()).gameplay.career.studio?.authoredFormat==='website');const converted=await state();assert.deepEqual(converted.gameplay.career.studio.snapshots[0].files,current.originalDraft);assert.deepEqual(releaseFiles(converted),current.legacyPublication);current.uiUpgradePreservesContentAndOriginalSnapshot=true;
 await page.getByTestId(contract.test).click();await until(()=>page.getByTestId(contract.export).isEnabled());await page.waitForFunction(()=>document.querySelector('[data-testid="save-status"]').dataset.state==='saved');await close();await launch();await page.getByTestId('title-continue').click();await page.locator('.pc-shortcuts').getByRole('button',{name:names.en,exact:true}).click();await page.getByTestId('career-release-button').click();await page.getByTestId('release-open-studio').click();assert.equal(await fileText('index.html'),migratedHtml);assert.equal(JSON.parse(await fileText('project.json')).format,'website');current.nativeReloadRestoresUpgradedEditor=true;
 await page.getByTestId('studio-restore-1').click();await page.getByRole('button',{name:restoreName.en,exact:true}).click();await page.getByTestId('studio-editor').waitFor();await until(async()=>(await state()).gameplay.career.studio?.authoredFormat===undefined);const restored=await state();assert.deepEqual(studioFiles(restored),current.originalDraft);assert.deepEqual(releaseFiles(restored),current.legacyPublication);assert.deepEqual({credits:restored.credits,xp:restored.xp,ending:restored.gameplay.career.ending,endingJobs:restored.gameplay.career.endingJobs,completed:restored.gameplay.career.completed,published:restored.gameplay.career.release.published},current.legacyPermanent);current.snapshotRestoreReturnsToLegacyEditor=true;current.firstPublicationAndProgressPreserved=true;current.passed=true;await close();
}
async function portable(){
 browser=await chromium.launch({channel:'chrome',headless:true});
 for(const row of report.cases){current=row;const context=await browser.newContext({locale:{en:'en-US',ko:'ko-KR',ja:'ja-JP',zh:'zh-CN'}[row.language],viewport:{width:row.previewWidth,height:740}}),portablePage=await context.newPage();let external=0;portablePage.on('request',request=>{if(/^https?:/.test(request.url()))external++;});portablePage.on('pageerror',error=>report.errors.push({case:row.id,portable:String(error)}));
  await portablePage.goto(pathToFileURL(row.exported).href);await portablePage.locator('img[alt="QA imported photo"]').waitFor();await portablePage.waitForFunction(()=>Array.from(document.images).every(image=>image.complete&&image.naturalWidth>0));
  const value=await snapshot(portablePage);assert.equal(value.noOverflow,true);assert.equal(value.importLoaded,true);
  // Electron's fractional display scale changes layout-unit rounding by less than 1/32 CSS pixel.
  // Compare text, images and computed styles exactly; only measured geometry gets this explicit tolerance.
  const {patchWidth,patchHeight,...content}=value,{patchWidth:nativeWidth,patchHeight:nativeHeight,...nativeContent}=row.preview;
  assert.deepEqual(content,nativeContent);
  const geometry={widthDelta:Math.abs(patchWidth-nativeWidth),heightDelta:Math.abs(patchHeight-nativeHeight),toleranceCssPixels:1/32};
  assert.ok(geometry.widthDelta<=geometry.toleranceCssPixels&&geometry.heightDelta<=geometry.toleranceCssPixels,JSON.stringify(geometry));row.previewExportGeometry=geometry;
  const patch=await portablePage.locator('.qa-pixel').screenshot({scale:'css'});row.representativeCssPatchParity=comparePixels(Buffer.from(row.previewPixels,'base64'),patch);await fs.writeFile(path.join(row.dir,'export-color-patch.png'),patch);
  if(row.kind==='webapp'){
   await portablePage.locator('[data-app="items"] input').fill('bookshop');assert.equal(await portablePage.locator('[data-app="items"] li').count(),1);await portablePage.locator('[data-app="items"] input').fill('');
   const message='An inquiry from outside the game';
   await checkInquiry(portablePage,message);
   await portablePage.reload();
   await checkInquiryRow(portablePage.locator('[data-app="inquiry"] ol li'),message);
   row.portableAppSearchAndInquiryPersistence=true;
  }
  row.responsiveWidths=[];
  for(const width of [320,960,961,1280]){
   await portablePage.setViewportSize({width,height:740});
   const measured=await snapshot(portablePage);assert.equal(measured.noOverflow,true,row.id+' width '+width);
   row.responsiveWidths.push(width);
  }
  await portablePage.setViewportSize({width:row.previewWidth,height:740});
  await portablePage.locator('a[href="#intro"]').click();
  await until(()=>portablePage.evaluate(()=>location.hash),'#intro');
  assert.equal(await portablePage.locator('#intro').innerText(),row.note);
  row.localLinkKeptInExport=true;
  assert.equal(external,0);await portablePage.screenshot({path:path.join(row.dir,'export-360.png')});row.previewExportDomAndRepresentativeCssPatchMatch=true;row.offlineExport=true;await context.close();delete row.previewPixels;row.passed=true;
 }
 await browser.close();browser=null;
}
(async()=>{
 await fs.mkdir(out,{recursive:true});const fixture=new PNG({width:40,height:28});for(let i=0;i<fixture.data.length;i+=4){fixture.data[i]=240;fixture.data[i+1]=116;fixture.data[i+2]=63;fixture.data[i+3]=255;}await fs.writeFile(path.join(out,'fixture-photo.png'),PNG.sync.write(fixture));
 for(const language of requested)for(const kind of language==='en'?['website','webapp']:['webapp']){
  const id=language+'-'+kind,dir=path.join(out,id);await fs.mkdir(dir,{recursive:true});current={id,language,kind,dir,profile:path.join(dir,'profile-'+Date.now()),externalProbeRequests:0};current.save=path.join(current.profile,'saves/game.json');report.cases.push(current);await seed();await launch(language==='en');await author(kind,language);assert.equal(current.externalProbeRequests,0);
 }
 if(requested.includes('en'))await legacyUpgrade();await portable();assert.deepEqual(report.errors,[]);report.passed=true;await fs.writeFile(path.join(out,'report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({passed:true,cases:report.cases.length,report:path.join(out,'report.json')}));
})().catch(async error=>{report.passed=false;report.error=String(error);report.stack=error.stack;console.error(error);process.exitCode=1;if(page&&!page.isClosed())await page.screenshot({path:path.join(current?.dir||out,'failure.png')}).catch(()=>{});await fs.mkdir(out,{recursive:true});await fs.writeFile(path.join(out,'report.json'),JSON.stringify(report,null,2));}).finally(async()=>{if(browser)await browser.close().catch(()=>{});if(app){await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().forEach(window=>window.destroy())).catch(()=>{});await app.close().catch(()=>{});}});
