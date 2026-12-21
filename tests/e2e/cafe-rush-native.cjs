'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');

// Enter from an earned cafe opening on the real native save. No injected game actions.
module.exports=async function cafeRush({page,w,read,until,out}){
 const by=name=>w.getByTestId('rush-'+name);
 if(!await by('open').isVisible()){
  if(!await w.getByTestId('career-map-button').isVisible())await w.locator('.career-list-toggle').click();
  await w.getByTestId('career-map-button').click();
 }
 await by('open').click();
 const shift=w.getByTestId('cafe-rush');
 await shift.waitFor();
 const unchanged=await read();
 const run=async(source,passed)=>{
  if(source!==null)await by('rule').fill(source);
  await by('run').click();
  await until(async()=>await by('result').getAttribute('data-passed'),String(passed));
 };
 assert.equal(await by('shift-day').isDisabled(),true);
 await run(null,false);
 assert.equal(await by('next').count(),0);
 assert.equal(await by('receipt').isVisible(),true);
 await by('rule').fill('cupps');
 await by('rule').press('Enter');
 assert.equal(await by('rule').getAttribute('aria-invalid'),'true');
 await run('cups',true);
 await by('next').click();
 assert.equal(await shift.getAttribute('data-shift'),'rain');
 await run('cups',false);
 await by('late').waitFor();
 await page.screenshot({path:path.join(out,'rush-rain-counterexample.png')});
 await run('due - walk',true);
 await until(async()=>await by('best').innerText().then(s=>s.includes('29')),true);
 await run('due - walk + 2 * cups',true);
 await until(async()=>await by('result').getAttribute('data-perfect'),'true');
 await run('0',false);
 await by('recall').click();
 assert.equal(await by('rule').inputValue(),'due - walk + 2 * cups');
 await by('rule').press('Enter');
 await by('next').click();
 assert.equal(await shift.getAttribute('data-shift'),'festival');
 await run('due - walk',true);
 await by('next').click();
 assert.equal(await shift.getAttribute('data-shift'),'day');
 await run('due - walk - (cups === 1 ? 3 : 0)',true);
 await until(async()=>await by('result').getAttribute('data-perfect'),'true');
 await until(async()=>(await read()).gameplay.career.rush?.day?.best,'due - walk - (cups === 1 ? 3 : 0)');
 assert.match(await by('result').innerText(),/13\s*\/\s*13/);
 assert.match(await by('result').innerText(),/95/);
 await page.screenshot({path:path.join(out,'rush-perfect-day.png')});
 await by('done').click();
 await until(async()=>await by('count').innerText(),'4 / 4');
 const state=await read();
 assert.equal(state.credits,unchanged.credits);
 assert.equal(state.xp,unchanged.xp);
 assert.deepEqual(state.gameplay.career.completed,unchanged.gameplay.career.completed);
 return {shifts:4,onTime:13,totalWait:95,noClickThrough:true,retryPreserved:true};
};
