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
 assert.equal(await page.locator('#mission-sidebar:visible, #career-job-list:visible').count(),0);
 // Listen to the actual, offline MediaElement input without changing game volume or replacing play().
 await page.evaluate(()=>{
  const make=AudioContext.prototype.createMediaElementSource;
  window.rushRecords=[];
  AudioContext.prototype.createMediaElementSource=function(audio){
   const source=make.call(this,audio),probe=this.createAnalyser();
   source.connect(probe);
   window.rushRecords.push({audio,probe});
   return source;
  };
  window.endRecordTest=()=>{
   AudioContext.prototype.createMediaElementSource=make;
   window.rushRecords.forEach(x=>x.probe.disconnect());
   delete window.rushRecords;
   delete window.endRecordTest;
  };
 });
 const records=[];
 async function equip(name){
  assert.equal(await by('music').getAttribute('data-track'),name);
  await by('music').click();
  await until(async()=>(await read()).gameplay.loadout.bgm,name);
  await page.waitForFunction(name=>{
   const last=window.rushRecords.at(-1);
   if(!last)return false;
   const {audio,probe}=last;
   if(audio.error)throw Error([audio.error.code,audio.error.message,audio.currentSrc,audio.canPlayType('audio/ogg; codecs="vorbis"')].join(' '));
   const samples=new Float32Array(probe.fftSize);
   probe.getFloatTimeDomainData(samples);
   return audio.currentSrc.endsWith('/audio/'+name+'.ogg')&&audio.loop&&!audio.paused&&audio.currentTime>0&&samples.some(n=>Math.abs(n)>.001);
  },name);
  records.push(await page.evaluate(()=>{
   const {audio}=window.rushRecords.at(-1);
   return {url:audio.currentSrc,duration:audio.duration,active:window.rushRecords.filter(x=>!x.audio.paused).length};
  }));
  assert.equal(records.at(-1).active,1);
  assert.ok(records.at(-1).duration>120&&records.at(-1).duration<145);
  await page.evaluate(()=>{
   const {audio}=window.rushRecords.at(-1);
   audio.currentTime=audio.duration-.25;
  });
  await page.waitForFunction(()=>{
   const {audio}=window.rushRecords.at(-1);
   return !audio.seeking&&!audio.paused&&audio.currentTime>.03&&audio.currentTime<3;
  });
 }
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
 assert.equal(await by('music').count(),0);
 await run('cups',true);
 await by('reply').waitFor();
 assert.equal(await by('trace').getAttribute('data-stop'),'bus');
 assert.match(await by('arrival').innerText(),/4.*→.*1/);
 assert.equal(await by('record').getAttribute('data-gain'),'0');
 await by('ticket-flowers').click();
 assert.equal(await by('ticket-flowers').getAttribute('aria-pressed'),'true');
 assert.equal(await by('brew-flowers').getAttribute('data-focused'),'true');
 assert.equal(await by('trace').getAttribute('data-stop'),'flowers');
 assert.equal(await by('reply').count(),0);
 await by('ticket-bus').focus();
 await page.keyboard.press('Enter');
 assert.equal(await by('trace').getAttribute('data-stop'),'bus');
 await run(null,true);
 await until(async()=>await by('record').count(),0);
 assert.equal(await by('reply').count(),0);
 assert.equal((await read()).gameplay.loadout.bgm,unchanged.gameplay.loadout.bgm);
 await equip('window-seat');
 await page.getByTestId('tray-sound').click();
 const slider=page.getByTestId('tray-volume-bgm'),volume=await slider.inputValue();
 await slider.fill('0');
 await page.waitForFunction(()=>window.rushRecords.at(-1).audio.paused);
 await slider.fill(volume);
 await page.waitForFunction(()=>!window.rushRecords.at(-1).audio.paused);
 assert.equal(await page.evaluate(()=>window.rushRecords.length),1);
 await page.keyboard.press('Escape');
 await by('next').click();
 assert.equal(await shift.getAttribute('data-shift'),'rain');
 await run('cups',false);
 await by('late').waitFor();
 assert.equal(await by('trace').getAttribute('data-stop'),'clinic');
 assert.equal(await by('record').count(),0);
 const geometry=await shift.evaluate(el=>{
  const box=id=>el.querySelector('[data-testid=rush-'+id+']').getBoundingClientRect();
  const toast=document.querySelector('[data-testid=achievement-toast]')?.getBoundingClientRect();
  const bar=document.querySelector('.pc-topbar').getBoundingClientRect();
  const status=document.querySelector('.pc-topbar>div').getBoundingClientRect();
  return {rail:box('rail').right,pickup:box('pickup').left,width:el.clientWidth,overflow:el.scrollWidth-el.clientWidth,
   achievement:toast?{bottom:toast.bottom,bar:bar.bottom,right:toast.right,status:status.left}:null};
 });
 assert.ok(geometry.overflow<=1,JSON.stringify(geometry));
 if(geometry.achievement){
  const {bottom,bar,right,status}=geometry.achievement;
  assert.ok(bottom<=bar+1&&right<=status+1,JSON.stringify(geometry));
 }
 if(geometry.width>650)assert.ok(geometry.rail<=geometry.pickup,JSON.stringify(geometry));
 await page.screenshot({path:path.join(out,'rush-rain-counterexample.png')});
 await run('due - walk',true);
 await until(async()=>await by('best').innerText().then(s=>s.includes('29')),true);
 await by('reply').waitFor();
 assert.match(await by('arrival').innerText(),/14.*→.*9/);
 await page.screenshot({path:path.join(out,'rush-on-time-clinic.png'),animations:'disabled'});
 await run('due - walk + 2 * cups',true);
 await until(async()=>await by('result').getAttribute('data-perfect'),'true');
 assert.equal(await by('record').getAttribute('data-gain'),'1');
 assert.equal(await by('trace').getAttribute('data-stop'),'bakery');
 assert.match(await by('arrival').innerText(),/6.*→.*4/);
 await page.screenshot({path:path.join(out,'rush-new-best.png'),animations:'disabled'});
 await run('0',false);
 assert.equal(await by('record').count(),0);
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
 await equip('last-stop');
 assert.equal(await page.evaluate(()=>window.rushRecords.length),2);
 await page.evaluate(()=>window.endRecordTest());
 await page.screenshot({path:path.join(out,'rush-perfect-day.png'),animations:'disabled'});
 await by('done').click();
 await until(async()=>await by('count').innerText(),'4 / 4');
 const state=await read();
 assert.equal(state.credits,unchanged.credits);
 assert.equal(state.xp,unchanged.xp);
 assert.deepEqual(state.gameplay.career.completed,unchanged.gameplay.career.completed);
 return {shifts:4,onTime:13,totalWait:95,noClickThrough:true,retryPreserved:true,geometry,records};
};
