'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');

// A summary below the imported photo can be outside both scrolling areas.
// Approach it as a player would. One click must open it and reveal the answer.
async function checkStudioFaq(page,preview,current){
 const faq=preview.locator('details'),summary=faq.locator('summary'),answer=faq.locator('p');
 assert.equal(await summary.innerText(),'When do we meet?');
 assert.equal(await answer.isVisible(),false);
 const trace=await summary.evaluateHandle(node=>{
  const result={hits:[],misses:[]},controller=new AbortController();
  for(const type of ['pointerdown','pointerup','click']){
   document.addEventListener(type,event=>{
    if(!event.isTrusted)return;
    if(node.contains(event.target))result.hits.push(type);
    else result.misses.push([type,event.target.tagName]);
   },{capture:true,passive:true,signal:controller.signal});
  }
  return {result,stop:()=>controller.abort()};
 });
 try{
  await preview.evaluate(async()=>{
   await document.fonts.ready;
   await Promise.all(Array.from(document.images,image=>image.decode()));
  });
  await summary.scrollIntoViewIfNeeded();
  await summary.hover();
  await summary.click();
  assert.equal(await answer.isVisible(),true);
  assert.equal(await answer.innerText(),'Sunset by the river.');
  const input=await trace.evaluate(probe=>probe.result);
  assert.deepEqual(input,{hits:['pointerdown','pointerup','click'],misses:[]});
  // Opening the disclosure schedules a reveal on the next animation frame.
  const open=await faq.evaluate(async node=>{
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
   return node.open;
  });
  assert.equal(open,true);
  const box=await answer.boundingBox(),frame=await page.getByTestId('project-preview').boundingBox();
  const desk=await page.locator('.career-main').boundingBox();
  assert.ok(box&&frame&&desk,'the answer must stay in the live preview');
  for(const area of [frame,desk]){
   assert.ok(box.width>0&&box.height>0&&box.x>=area.x-1&&box.y>=area.y-1&&
    box.x+box.width<=area.x+area.width+1&&box.y+box.height<=area.y+area.height+1,
    'the answer is clipped by the project preview or job desk');
  }
  current.studioFaq={...input,open,answer:box,frame,desk};
  await page.screenshot({path:path.join(current.dir,'studio-faq-open.png')});
 }catch(error){
  current.studioFaqFailure={
   input:await trace.evaluate(probe=>probe.result).catch(()=>null),
   summary:await summary.boundingBox().catch(()=>null),answer:await answer.boundingBox().catch(()=>null),
   open:await faq.evaluate(el=>el.open).catch(()=>null),
  };
  throw error;
 }finally{
  await trace.evaluate(probe=>probe.stop()).catch(()=>{});
  await trace.dispose();
 }
}

module.exports=async function proveStudioRequests({page,current,kind,until,fillFile,fileText,frame,state,releaseFiles}){
 const get=id=>page.getByTestId(id);
 const board=get('studio-requests');
 const first=kind==='website'?'story':'listing';
 const second=kind==='website'?'shortcut':'filters';
 const card=id=>get('studio-request-'+id);
 const stage=(id,expected)=>until(()=>card(id).getAttribute('data-stage'),expected);
 await board.waitFor();
 await until(()=>board.getAttribute('data-count'),'0');
 assert.equal(await get('studio-stamp').count(),0);
 for(const id of [first,second,'faq']){
  await card(id).click();
  await stage(id,'open');
  await get('studio-request-edit').click();
  const file=['listing','filters'].includes(id)?'project.json':'index.html';
  await until(()=>get('project-file-'+file).getAttribute('aria-pressed'),'true');
  await until(()=>get('project-editor').locator('textarea').evaluate(el=>el===document.activeElement));
 }
 await card(first).click();
 await board.evaluate(el=>el.scrollIntoView({block:'center'}));
 assert.equal(await board.evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
 await page.screenshot({path:path.join(current.dir,'studio-request-inbox.png')});
 const block='<details><summary>When do we meet?</summary><p>Sunset by the river.</p></details>';
 const note='<a href="#pier">To the pier</a><section><h2 id="pier">The old pier</h2><p>Bring a sketchbook.</p></section>';
 const nextHtml=current.studioHtml.replace('</main>',(kind==='website'?note:'')+block+'</main>');
 if(kind==='webapp'){
  const data=JSON.parse(await fileText('project.json'));
  data.items.push({name:'North Pier',detail:'A sunset walk',category:'Outings'});
  await fillFile('project.json',JSON.stringify(data,null,2)+'\n');
 }
 await fillFile('index.html',nextHtml);
 for(const id of [first,second,'faq'])await stage(id,'draft');
 assert.equal(await get('studio-snapshot').isDisabled(),true);
 assert.equal(await get('studio-stamp').count(),0);
 const preview=await frame();
 await checkStudioFaq(page,preview,current);
 if(kind==='webapp'){
  await preview.locator('input[type="search"]').fill('North Pier');
  await preview.locator('select').selectOption('Outings');
  assert.equal(await preview.locator('[data-app="items"] li').count(),1);
  assert.equal(await preview.locator('[data-app="items"] li strong').innerText(),'North Pier');
 }else{
  await preview.locator('a[href="about:srcdoc#pier"]').click();
  await until(()=>preview.evaluate(()=>location.hash),'#pier');
  assert.equal(await preview.locator('#pier').innerText(),'The old pier');
  assert.equal(await preview.locator('details p').isVisible(),true);
 }
 await get('studio-compare').click();
 await until(async()=>await (await frame()).locator('h1').innerText(),current.title);
 assert.equal(await (await frame()).locator('details').count(),0);
 assert.equal(await fileText('index.html'),nextHtml);
 await get('studio-compare').click();
 await until(async()=>await (await frame()).locator('h1').innerText(),current.studioTitle);
 assert.equal(await (await frame()).locator('details summary').innerText(),'When do we meet?');
 await get('studio-request-next').click();
 await until(()=>get('project-test').evaluate(el=>el===document.activeElement));
 await page.keyboard.press('Enter');
 for(const id of [first,second,'faq'])await stage(id,'checked');
 assert.equal(await get('studio-stamp').count(),0);
 await get('studio-request-next').click();
 await until(()=>get('studio-snapshot').evaluate(el=>el===document.activeElement));
 await page.keyboard.press('Enter');
 await until(()=>board.getAttribute('data-count'),'3');
 await get('studio-stamp').waitFor();
 assert.match(await get('studio-stamp').innerText(),/When do we meet\?/);
 await get('studio-stamp').evaluate(el=>el.scrollIntoView({block:'center'}));
 await page.screenshot({path:path.join(current.dir,'studio-replies.png')});
 await until(async()=>(await state()).gameplay.career.studio.snapshots.length,2);
 const saved=await state();
 assert.deepEqual(releaseFiles(saved),current.publication);
 assert.equal(saved.credits,current.permanent.credits);
 assert.equal(saved.xp,current.permanent.xp);
 await fillFile('index.html',nextHtml+' ');
 assert.equal(await get('studio-stamp').count(),0);
 assert.equal(await get('studio-snapshot').isDisabled(),true);
 await fillFile('index.html',nextHtml);
 await get('project-test').click();
 await until(()=>board.getAttribute('data-count'),'3');
 assert.equal(await get('studio-snapshot').isDisabled(),true);
 current.optionalStudioRequests={format:kind,stamps:3,firstVersionCompared:true,actualPreviewActions:true,
  noRewardInflation:true,anyEditInvalidates:true};
};
