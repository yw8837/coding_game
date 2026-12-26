'use strict';
// Source runtime smoke with isolated on-disk saves, real IPC and blocked network.
const path=require('node:path'),fs=require('node:fs/promises'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {_electron}=require(process.env.PLAYWRIGHT_PACKAGE || path.join(process.env.USERPROFILE,'.codex/skills/webapp-testing/.venv/Lib/site-packages/playwright/driver/package'));
const root=path.resolve(__dirname,'../..'),out=path.join(root,'output/steam-qa');
const profile=path.join(out,'native-'+Date.now()),save=path.join(profile,'saves/game.json');
let app,page;const errors=[],report={profile};
async function launch(){
 await fs.access(path.join(root,"desktop/renderer/index.html"));
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 app=await _electron.launch({executablePath:path.join(root,'desktop/node_modules/electron/dist/electron.exe'),args:[path.join(root,'desktop'),'--qa-user-data='+profile],env,timeout:25000});
 page=await app.firstWindow();page.setDefaultTimeout(12000);page.on('pageerror',e=>errors.push(String(e.stack||e)));
 await page.addLocatorHandler(page.getByTestId('level-up-overlay'),async overlay=>{
  await overlay.getByRole('button',{name:/^(확인|OK)$/}).click();
  report.levelUpAcknowledgements=(report.levelUpAcknowledgements||0)+1;
 });
 await page.waitForFunction(()=>document.querySelector('.pc-play')&&!document.querySelector('.pc-play').disabled);
 return page;
}
async function close(){const stopped=app.waitForEvent('close');await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].close());await stopped;app=null;}
async function read(){return JSON.parse(await fs.readFile(save,'utf8'));}
async function until(fn,value){const end=Date.now()+12000;while(Date.now()<end){try{if(await fn()===value)return;}catch{}await new Promise(r=>setTimeout(r,50));}assert.equal(await fn(),value);}
(async()=>{
 await fs.mkdir(out,{recursive:true});await launch();
 assert.equal(await page.locator('.title-environment').evaluate(el=>el.complete&&el.naturalWidth>0),true);
 const info=await page.evaluate(()=>window.desktopBridge.getPlatformInfo());assert.equal(info.runtime,'desktop');assert.equal(info.steamAvailable,false);report.platform=info;
 const isolation=await page.evaluate(()=>({node:typeof window.require,process:typeof window.process,bridge:Object.keys(window.desktopBridge)}));assert.equal(isolation.node,'undefined');assert.equal(isolation.process,'undefined');report.isolation=isolation;
 assert.equal(await page.evaluate(async()=>{try{await fetch('https://example.com');return false;}catch{return true;}}),true);
 await page.getByTestId('title-settings').click();await page.getByRole('combobox',{name:'Language'}).selectOption('ko');await page.keyboard.press('Escape');await page.locator('.pc-play').click();
 assert.equal(await page.locator('.pc-window:visible').count(),0);
 await page.locator('.pc-tray-settings').click();
 const audioSettings=page.getByTestId('audio-settings');await audioSettings.getByRole('slider',{name:'전체 음량',exact:true}).fill('64');await audioSettings.getByRole('slider',{name:'조작음',exact:true}).fill('30');await audioSettings.getByTestId('reduce-motion').click();await audioSettings.getByRole('button',{name:'보상',exact:true}).click();
 assert.equal(await page.locator('html').getAttribute('data-game-reduced-motion'),'true');report.nativeFeedbackSettings=true;
 const guided=page.getByTestId('guided-mode-toggle');if(await guided.getAttribute('aria-pressed')==='true')await guided.click();await page.getByRole('button',{name:'설정 닫기',exact:true}).click();
 await page.locator('.pc-shortcuts').getByRole('button',{name:'메시지',exact:true}).click();await page.getByRole('button',{name:'의뢰 수락',exact:true}).click();
 await until(async()=>(await read()).accepted,true);
 const active=()=>page.locator('.pc-window[data-active="true"]');
 const follow=async()=>{const button=page.getByTestId('quest-task-action');if(await button.isVisible())await button.click();};
 await follow();
 // Opening CatHub discovers the project; the next task opens the local computer.
 if(!await active().getByRole('button',{name:'프로젝트 복사',exact:true}).isVisible())await follow();
 for(const name of ['프로젝트 복사','준비물 받기','미리보기 켜기'])await active().getByRole('button',{name,exact:true}).click();
 await follow();await active().getByRole('button',{name:'360px',exact:true}).click();await active().getByRole('button',{name:'문제 확인 · 파일 고치기',exact:true}).click();
 const firstEdits=[
  ['index.html','간판 글자 선택','우리 동네 카페','모노 카페'],
  ['style.css','너비 값 선택','960px','100%'],
 ];
 for(const [file,label,original,answer] of firstEdits){
  await follow();
  const editor=active().locator('.editor-app');
  await editor.locator('.file-explorer button').filter({has:page.getByText(file,{exact:true})}).click();
  await editor.getByRole('button',{name:label,exact:true}).click();
  const field=editor.locator('textarea');
  assert.deepEqual(await field.evaluate(el=>({
   focused:document.activeElement===el,selected:el.value.slice(el.selectionStart,el.selectionEnd),
  })),{focused:true,selected:original},file);
  await page.keyboard.insertText(answer);
  assert.ok((await field.inputValue()).includes(answer),file);
 }
 report.nativeMenuSelections=firstEdits.length;
 await active().getByRole('button',{name:'검사 실행',exact:true}).click();
 await until(async()=>!!(await read()).tests?.checks.every(c=>c.passed),true);report.nativeIframeLayoutChecks=true;
 for(let i=0;i<3;i++){await follow();await active().locator('.terminal-form input').press('Enter');}
 await follow();await active().getByRole('button',{name:/PR 만들기/}).click();await active().getByRole('button',{name:'PR 병합',exact:true}).click();await active().getByRole('button',{name:'검토한 버전 배포',exact:true}).click();await until(async()=>(await read()).completed.length,1);

 // Read the same task descriptor as the visible quest, but perform every action in UI.
 const {currentTask}=await import(pathToFileURL(path.join(root,'lib/game/workflow.ts')).href);
 for(let step=0;step<100;step++){
  const state=JSON.parse((await page.evaluate(()=>window.desktopBridge.loadSave())).raw);
  if(state.gameplay.openingCelebrated)break;
  const reward=page.getByRole('button',{name:'이야기 계속하기',exact:true});
  if(await reward.isVisible()){await reward.click();await reward.waitFor({state:'hidden'});continue;}
  const task=currentTask(state),title=task.title;await follow();const w=active();
  if(title.includes('메시지')||title.includes('의뢰 읽고')){const button=w.getByRole('button',{name:'작업 시작하기',exact:true});if(await button.isVisible())await button.click();}
  else if(title.includes('계산대에서')){for(let i=0;i<3;i++)await w.getByRole('button',{name:'수량 늘리기'}).click();await w.getByRole('button',{name:'문제 확인 · 파일 고치기',exact:true}).click();}
  else if(['rule','route','keep'].includes(task.id)){await w.locator('.file-explorer button').filter({has:page.getByText(task.file,{exact:true})}).click();await w.getByRole('button',{name:'고칠 글자 찾기',exact:true}).click();await page.keyboard.insertText(task.id==='rule'?'*':task.id==='route'?'/api/menu':'True');}
  else if(title.includes('서버 앱에서'))await w.getByRole('button',{name:'Ubuntu 설치',exact:true}).click();
  else if(title.includes('API 앱에서')){
   const response=w.getByTestId('api-response'),result=w.getByTestId('api-outcome');
   const send=w.getByRole('button',{name:'전송',exact:true});
   if(title.includes('주문')){
    await w.getByRole('button',{name:'POST 주문 보내기'}).click();
    assert.equal(await response.getAttribute('data-previous'),'true');
    const body=w.getByTestId('api-body');
    const order=JSON.parse(await body.inputValue());
    assert.equal(order.item,'아메리카노');
    await body.fill(JSON.stringify({...order,quantity:'2'}));
    await send.click();
    assert.equal(await response.getAttribute('data-status'),'422');
    assert.match(await result.innerText(),/quantity/);
    assert.equal((await read()).orders.length,0);
    await w.getByTestId('api-orders-tab').click();
    await body.fill(JSON.stringify(order,null,2));
    await send.click();
    await until(async()=>(await read()).orders.length,1);
    assert.equal(await response.getAttribute('data-status'),'201');
    assert.equal(await result.getAttribute('data-kind'),'stored');
    assert.equal(await w.getByTestId('api-ticket').locator('bdi').innerText(),order.item);
    await w.getByTestId('api-orders-tab').click();
    assert.equal(await w.getByTestId('api-orders').locator('tbody tr').count(),1);
    report.nativeOrderProof={invalidQuantity:422,saved:201,orders:1};
   }else{
    await send.click();
    assert.equal(await response.getAttribute('data-status'),'200');
    assert.equal(await result.getAttribute('data-kind'),'menu');
   }
  }
  else if(title.includes('검사하기')){await w.getByRole('button',{name:'검사 실행',exact:true}).click();await until(async()=>!!(await read()).tests?.checks.every(c=>c.passed),true);}
  else if(title.includes('검토 요청'))await w.getByRole('button',{name:/PR 만들기/}).click();
  else if(title.includes('수정본 확정'))await w.getByRole('button',{name:'PR 병합',exact:true}).click();
  else if(title.includes('수정본 전달'))await w.getByRole('button',{name:'검토한 버전 배포',exact:true}).click();
  else if(title.includes('OPEN'))await w.getByRole('button',{name:/OPEN/}).click();
  else if(task.command){await w.locator('.terminal-form input').fill(task.command);await w.locator('.terminal-form input').press('Enter');}
  else throw Error('Unhandled native task: '+title);
 }
 await until(async()=>(await read()).gameplay.openingCelebrated,true);report.nativeCafeUI=3;
 await page.getByTestId('opening-first-client').click();
 await active().getByTestId('neighborhood-map').waitFor();
 assert.equal(await active().locator('.map-job-card').count(),6);
 assert.deepEqual((await read()).gameplay.career.accepted,[]);
 await active().getByRole('button',{name:'창 최대화 또는 복원',exact:true}).click();
 report.rush=await require('./cafe-rush-native.cjs')({page,w:active(),read,until,out});
 const {exampleSolution}=await import(pathToFileURL(path.join(root,'lib/game/career-evaluation.ts')).href);
 const jobs=await active().locator('[data-testid^=career-job-]').evaluateAll(elements=>elements.map(el=>el.dataset.testid));
 assert.equal(jobs.length,18);
 report.counters=[];
 for(let index=0;index<jobs.length;index++){
  const w=active();if(!await w.getByTestId(jobs[index]).isVisible())await w.locator('.career-list-toggle').click();await w.getByTestId(jobs[index]).click();await w.getByTestId('career-accept').click();
  const id=jobs[index].slice('career-job-'.length);
  const checkCounter=await require('./client-counters-native.cjs')({id,page,w,read,until,out});
  if(id==='bakery-price'){
   // A single roll already rings up correctly. Direct Work can investigate a broken
   // order in one step, but a working control must never count as a diagnosis.
   const select=w.getByTestId('career-scenario-select'),inspect=w.getByTestId('career-inspect');
   const broken=await select.inputValue();
   await select.selectOption({label:'낱개 1개'});
   await inspect.click();
   await w.locator('.career-scenario-ticket.matched').waitFor();
   assert.ok(await inspect.isDisabled());
   assert.equal((await read()).gameplay.career.inspected.includes(id),false);
   assert.equal(await w.getByTestId('career-code-mode').count(),0);
   await select.selectOption(broken);
   assert.ok(await inspect.isEnabled());
   report.directControlChecked=true;
  }
  await w.getByTestId('career-inspect').click();assert.equal(await w.getByTestId('career-code-mode').getAttribute('aria-pressed'),'true','Direct Work must start in full code');
  const answers=Object.entries(exampleSolution(id));
  for(const [filename,source] of answers){await w.locator('.career-file-tabs button').filter({has:page.getByText(filename,{exact:true})}).click();await w.locator('.career-code-input textarea').fill(source);}
  if(checkCounter)report.counters.push(await checkCounter());
  await w.getByTestId('career-test').click();await w.getByTestId('career-reply-'+(index%2===0?'care':'craft')).check();await w.getByTestId('career-deliver').click();await until(async()=>(await read()).gameplay.career.completed.length,index+1);
 }
 assert.equal(report.counters.length,8);
 await active().getByTestId('career-final-project').click();
 const release=active();await release.getByTestId('project-choice-website').click();await release.getByTestId('release-start').click();
 await release.getByTestId('project-file-index.html').click();await release.getByTestId('project-editor').locator('textarea').fill('<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>우리 동네 산책</title><link rel="stylesheet" href="style.css"></head><body><main class="portal"><h1>우리 동네 산책</h1><p>내가 직접 걸으며 찾은 조용한 길과 가게를 소개합니다.</p></main></body></html>');
 await release.getByTestId('project-file-style.css').click();await release.getByTestId('project-editor').locator('textarea').fill('body { margin: 0; font-family: system-ui; } .portal { width: 100%; max-width: 960px; padding: 20px; box-sizing: border-box; }');
 await release.getByTestId('project-test').click();await until(async()=>(await read()).gameplay.career.release.proof.passed,true);
 await release.getByTestId('release-build').click();await release.getByTestId('release-publish').click();await until(async()=>!!(await read()).gameplay.career.release.published,true);
 // Publishing an authored project starts the ending automatically.
 await until(async()=>(await read()).gameplay.career.ending,'balanced');report.nativeCareerUI=18;report.nativeFinalRelease=true;
 await page.getByTestId('ending-story').waitFor();await page.keyboard.press('Escape');await page.getByTestId('credits-desktop').click();report.endingAndCredits=true;
 // Visit a delivered client to start their follow-up without marking it solved.
 await page.locator('.pc-start-button').click();
 await page.locator('.pc-start-apps').getByRole('button',{name:'의뢰 센터',exact:true}).click();
 await active().getByTestId('career-map-button').waitFor({state:'attached'});
 if(!await active().getByTestId('career-map-button').isVisible())await active().locator('.career-list-toggle').click();
 await active().getByTestId('career-map-button').click();
 await active().locator('.map-chapters button').first().click();
 await active().getByTestId('map-card-contacts-clean').click();
 await active().getByTestId('map-lab-dedupe').click();
 await active().locator('[data-testid="lab-job-dedupe"][aria-current="page"]').waitFor({state:'attached'});
 assert.equal(await active().getByTestId('code-lab-tab').getAttribute('aria-pressed'),'true');
 const afterInvite=await read();
 assert.equal(afterInvite.gameplay.career.completed.length,18);
 assert.deepEqual(afterInvite.gameplay.lab.completed,[]);
 report.mapToLab=true;
 const receipt=active().getByTestId('lab-job-receipt');
 if(!await receipt.isVisible())await active().locator('.lab-list-toggle').click();
 await receipt.click();
 await page.getByTestId('lab-source').locator('textarea').fill('function solve(input) { return input.price * input.quantity; }');await page.getByTestId('lab-run').click();
 await until(async()=>(await read()).gameplay.lab.completed.includes('receipt'),true);report.nativeCodeLab=true;
 await page.screenshot({animations:'disabled',path:path.join(out,'native-lab.png')});
 await page.getByTestId('lab-terminal-workspace').locator('xpath=ancestor::details').locator('summary').first().click();await page.getByTestId('lab-terminal-workspace').click();
 async function command(text){const input=page.locator('.pc-window[data-active=true] .terminal-form input');await input.fill(text);await input.press('Enter');await until(async()=>(await read()).history.at(-1)?.command,text);return (await read()).history.at(-1);}
 const labCredits=(await read()).credits;
 assert.equal((await command('cd /home/dev/code-lab')).error,false);assert.equal((await command('node --test receipt.test.cjs')).error,false);
 assert.equal((await command('code receipt.input.json')).error,false);await page.getByTestId('virtual-file-source').locator('textarea').fill('{"price":3,"quantity":4}');await page.getByTestId('virtual-file-terminal').click();
 assert.equal((await command('node run.cjs receipt.js receipt.input.json')).output,'12');assert.equal((await read()).credits,labCredits);
 await page.getByTestId('taskbar-clock').click();await page.getByTestId('calendar-next').click();await page.keyboard.press('Escape');assert.equal(await page.getByTestId('desktop-calendar').count(),0);
 report.nativeTerminalFiles=true;report.nativeCalendar=true;await close();

 const first=await read();assert.equal(first.gameplay.lab.proofs.receipt.passed,true);assert.equal(first.accepted,true);assert.equal(first.gameplay.career.completed.length,18);report.closeSave=true;
 assert.equal(first.gameplay.career.rush.day.best,'due - walk - (cups === 1 ? 3 : 0)');
 assert.equal(first.gameplay.career.rush.night.best,'due + cups + 2 * walk');
 assert.equal(first.gameplay.loadout.theme,'afterhours');
 await launch();assert.equal(await page.locator('html').getAttribute('lang'),'ko');await page.locator('.pc-play').click();
 await page.locator('.pc-tray-settings').click();assert.equal(await page.getByTestId('audio-settings').getByRole('slider',{name:'전체 음량',exact:true}).inputValue(),'64');assert.equal(await page.getByTestId('audio-settings').getByRole('slider',{name:'조작음',exact:true}).inputValue(),'30');assert.equal(await page.getByTestId('reduce-motion').getAttribute('aria-pressed'),'true');report.nativeFeedbackPersist=true;await page.screenshot({animations:'disabled',path:path.join(out,'native-audio-settings.png')});await page.getByRole('button',{name:'설정 닫기',exact:true}).click();
 await page.locator('.pc-shortcuts').getByRole('button',{name:'터미널',exact:true}).click();await command('code /home/dev/code-lab/receipt.js');await page.getByTestId('virtual-file-editor').waitFor({state:'visible'});
 // Import this run's UI-earned save; do not depend on an untracked prior browser run.
 const earnedBackup=path.join(profile,'ui-earned-backup.json');await fs.writeFile(earnedBackup,JSON.stringify(first));
 await page.locator('.pc-tray-settings').click();await page.locator('.save-tools input[type=file]').setInputFiles(earnedBackup);
 await page.getByRole('button',{name:'이 저장으로 이어하기',exact:true}).click();await until(async()=>(await read()).gameplay.career.ending,'balanced');
 await page.locator('.pc-play').click();await page.locator('.pc-shortcuts').getByRole('button',{name:'에디터',exact:true}).click();assert.equal(await page.getByTestId('virtual-file-editor').count(),0);report.importClearsEditorTarget=true;
 await page.locator('.pc-start-button').click();await page.locator('.pc-start-apps').getByRole('button',{name:'의뢰 센터',exact:true}).click();await page.getByTestId('career-record-button').click();await page.locator('.career-conclusion').waitFor({state:'visible'});
 await page.screenshot({animations:'disabled',path:path.join(out,'native-ending.png')});
 await app.evaluate(({dialog},file)=>{dialog.showSaveDialog=async()=>({canceled:false,filePath:file});},path.join(profile,'exported.json'));
 await page.locator('.pc-tray-settings').click();await page.getByRole('button',{name:'백업 내보내기',exact:true}).click();
 await until(async()=>JSON.parse(await fs.readFile(path.join(profile,'exported.json'),'utf8')).gameplay.career.ending,'balanced');report.nativeExport=true;await page.getByRole('combobox',{name:'Language'}).selectOption('en');await app.evaluate(({dialog})=>{dialog.showSaveDialog=async(_window,options)=>{globalThis.qaExportTitle=options.title;return {canceled:true};};});await page.getByRole('button',{name:'Export backup',exact:true}).click();await until(async()=>await app.evaluate(()=>globalThis.qaExportTitle),'Export Localhost Hero progress backup');report.manualNativeDialogLanguage=true;await page.getByRole('combobox',{name:'Language'}).selectOption('ko');
 await close();report.importAndEnding=true;
 // Corrupt primary after an orderly close; backup must restore real progress.
 await fs.writeFile(save,'{corrupt');await launch();await page.locator('.pc-play').click();await page.locator('.pc-start-button').click();await page.locator('.pc-start-apps').getByRole('button',{name:'의뢰 센터',exact:true}).click();await page.getByTestId('career-record-button').click();await page.locator('.career-conclusion').waitFor({state:'visible'});await close();
 assert.equal((await read()).gameplay.career.ending,'balanced');report.corruptPrimaryRecovered=true;
 assert.deepEqual(errors,[]);report.errors=errors;
 await fs.writeFile(path.join(out,'native-report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
})().catch(async error=>{if(page&&!page.isClosed()){await fs.writeFile(path.join(out,'native-failure-ui.json'),JSON.stringify(await page.evaluate(()=>({activeElement:document.activeElement?.outerHTML,terminals:[...document.querySelectorAll('.terminal-form input')].map(el=>({value:el.value,visible:!!el.getClientRects().length,active:el.closest('.pc-window')?.getAttribute('data-active')}))})).catch(()=>({})),null,2)).catch(()=>{});await page.screenshot({animations:'disabled',path:path.join(out,'native-failure.png')}).catch(()=>{});}console.error(error);console.error(JSON.stringify({errors}));await fs.writeFile(path.join(out,'native-failure.json'),JSON.stringify({error:String(error),errors},null,2));process.exitCode=1;}).finally(async()=>{if(app){if(process.exitCode)await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().forEach(w=>w.destroy())).catch(()=>{});await app.close();}});
