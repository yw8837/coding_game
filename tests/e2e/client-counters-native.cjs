'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');

// One specific counterexample per client, including several where the default selection differs.
const cases={
 'florist-stock':2,'bike-hours':3,'contacts-clean':2,'market-filter':4,
 'school-sort':0,'bookstore-invoice':1,'archive-backup':1,'festival-report':0,
};

module.exports=async function inspectCounter({id,page,w,read,until,out}){
 const index=cases[id];
 if(index===undefined)return null;
 const panel=w.getByTestId('client-counter'),pin=w.getByTestId('career-pinned');
 const result=w.getByTestId('career-scenario-result');
 const customer=w.getByTestId('counter-try-'+index);
 const expected=String(index);
 await until(async()=>(await read()).gameplay.career.accepted.includes(id),true);
 const start=await read();
 assert.equal(await page.getByTestId('progress-moment').count(),0,'new client must be clear of the previous reward');
 assert.equal(await panel.getAttribute('data-kind'),id);
 const choose=async verdict=>{
  await customer.focus();
  await customer.press('Enter');
  await until(async()=>await customer.getAttribute('aria-pressed'),'true');
  assert.equal(await w.getByTestId('career-scenario-select').inputValue(),expected);
  assert.equal(await result.evaluate((el,cls)=>el.classList.contains(cls),verdict),true,id+' wrong ticket');
  assert.equal(await panel.locator('.counter-hint').getAttribute('data-result'),verdict==='matched'?'ok':'warning');
  await panel.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
  const geometry=await panel.evaluate(el=>{
   const buttons=[...el.querySelectorAll('button')];
   return {layout:getComputedStyle(el.querySelector('.counter-picks')).display,
    overflow:Math.max(el.scrollWidth-el.clientWidth,...buttons.map(b=>b.scrollWidth-b.clientWidth)),
    width:el.clientWidth,height:el.clientHeight,minButton:Math.min(...buttons.map(b=>b.clientHeight))};
  });
  assert.equal(geometry.layout,'grid',id+' counter styles are missing');
  assert.ok(geometry.overflow<=1&&geometry.minButton>=40,id+' '+JSON.stringify(geometry));
  await page.screenshot({path:path.join(out,'counter-'+id+'-'+verdict+'.png'),animations:'disabled'});
  return {result:await w.getByTestId('career-scenario-actual').innerText(),geometry};
 };
 const before=await choose('mismatched');
 const committed=await read();
 assert.deepEqual(committed.gameplay.career,start.gameplay.career);
 assert.equal(committed.credits,start.credits);
 assert.equal(committed.xp,start.xp);
 return async()=>{
  await until(async()=>await pin.getAttribute('data-ok'),'true');
  assert.match(await pin.innerText(),/→/);
  await w.getByTestId('career-scenario-toggle').click();
  assert.equal(await customer.getAttribute('aria-pressed'),'true');
  assert.equal(await w.getByTestId('career-scenario-actual').innerText(),'—','an old run must not survive a file edit');
  const after=await choose('matched');
  assert.notEqual(before.result,after.result,id+' result did not change');
  const edited=await read();
  assert.equal(edited.gameplay.career.proofs[id],undefined,'local try must not grant a delivery proof');
  assert.equal(edited.credits,start.credits);
  assert.equal(edited.xp,start.xp);
  await w.getByTestId('career-scenario-toggle').click();
  return {id,index,before,after};
 };
};
