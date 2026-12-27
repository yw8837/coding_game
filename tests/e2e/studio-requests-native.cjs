'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');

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
 const faq=preview.locator('details');
 assert.equal(await faq.locator('summary').innerText(),'When do we meet?');
 assert.equal(await faq.locator('p').isVisible(),false);
 await faq.locator('summary').click();
 assert.equal(await faq.locator('p').isVisible(),true);
 assert.equal(await faq.locator('p').innerText(),'Sunset by the river.');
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
