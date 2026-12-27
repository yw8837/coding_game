'use strict';
const assert=require('node:assert/strict');

// Identity comes from the bytes passed to the actual Electron decoder, not a
// track name in the save or an unrelated effect playing in the same context.
const album={
 'window-seat':{duration:124.444,sha256:'290041350e9c5afdf2a6a31ea8f46c2cb230a7f0f5c846f1c6b9ee03912f7e03'},
 'last-stop':{duration:142.222,sha256:'92fb38b5aa6b83c37d9857d43ae67bdd9a53725dce9566c3ace930bb45b48f10'},
};

function observeRecords(){
 const decoded=new WeakMap(),plays=[];
 const decode=BaseAudioContext.prototype.decodeAudioData;
 const start=AudioBufferSourceNode.prototype.start;
 BaseAudioContext.prototype.decodeAudioData=function(bytes,...args){
  // decodeAudioData detaches its input synchronously.
  const digest=crypto.subtle.digest('SHA-256',bytes);
  const promise=decode.call(this,bytes,...args);
  promise.then(buffer=>decoded.set(buffer,digest),()=>{});
  return promise;
 };
 AudioBufferSourceNode.prototype.start=function(...args){
  const result=start.apply(this,args);
  const buffer=this.buffer;
  if(!buffer||buffer.duration<120||!(this.context instanceof AudioContext))return result;
  const meter=this.context.createAnalyser();
  this.connect(meter);
  const play={node:this,meter,started:args[0],offset:args[1],ended:false};
  plays.push(play);
  this.addEventListener('ended',()=>{
   play.ended=true;
   play.endTime=this.context.currentTime;
  },{once:true});
  return result;
 };
 function active(){return plays.filter(p=>!p.ended);}
 function peak(){
  const play=plays.at(-1);
  if(!play||play.ended||play.node.context.state!=='running')return 0;
  const samples=new Float32Array(play.meter.fftSize);
  play.meter.getFloatTimeDomainData(samples);
  let value=0;
  for(const n of samples)value=Math.max(value,Math.abs(n));
  return value;
 }
 async function describe(){
  const {node,offset}=plays.at(-1),buffer=node.buffer;
  const digest=await decoded.get(buffer);
  if(!digest)throw Error('Playing buffer did not come from the offline decoder');
  const sha256=Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('');
  return {sha256,offset,peak:peak(),loop:node.loop,duration:buffer.duration,channels:buffer.numberOfChannels,
   rate:node.playbackRate.value,active:active().length,starts:plays.length};
 }
 async function boundary(){
  // Render both sides of the wrap with the same decoded PCM and loop settings.
  // Offline output never reaches the speakers or seeks the player's real track.
  const {node}=plays.at(-1),buffer=node.buffer,sr=buffer.sampleRate;
  const half=Math.round(sr/4);
  const copy=new OfflineAudioContext(2,2*half,sr);
  const source=copy.createBufferSource();
  source.buffer=buffer;
  source.loop=node.loop;
  source.loopStart=node.loopStart;
  source.loopEnd=node.loopEnd;
  source.connect(copy.destination);
  source.start(0,(buffer.length-half)/sr);
  const pcm=await copy.startRendering();
  let longest=0,error=0;
  for(let channel=0;channel<2;channel++){
   const samples=pcm.getChannelData(channel),original=buffer.getChannelData(channel);
   let zeros=0;
   for(let i=0;i<samples.length;i++){
    zeros=Math.abs(samples[i])<1e-6?zeros+1:0;
    longest=Math.max(longest,zeros);
    error=Math.max(error,Math.abs(samples[i]-original[(buffer.length-half+i)%buffer.length]));
   }
  }
  return {silenceMs:1000*longest/sr,error,frames:pcm.length};
 }
 window.rushAudio={plays,active,peak,describe,boundary,restore(){
  BaseAudioContext.prototype.decodeAudioData=decode;
  AudioBufferSourceNode.prototype.start=start;
  for(const {node,meter,ended} of plays)if(!ended)node.disconnect(meter);
  delete window.rushAudio;
 }};
}

module.exports=async function monitorRecords(page){
 await page.evaluate(observeRecords);
 const records=[];
 async function heard(name,starts){
  await page.waitForFunction(count=>{
   const r=window.rushAudio;
   return r.plays.length>=count&&r.active().length===1&&r.peak()>.001;
  },starts);
  const track=await page.evaluate(()=>window.rushAudio.describe());
  assert.equal(track.sha256,album[name].sha256,name+' must be the record actually heard');
  assert.equal(track.starts,starts);
  assert.equal(track.loop,true);
  assert.equal(track.channels,2);
  assert.equal(track.rate,1);
  assert.equal(track.active,1);
  assert.ok(track.peak>.001);
  assert.ok(Math.abs(track.duration-album[name].duration)<.02);
  return track;
 }
 async function check(name){
  const track=await heard(name,records.length?3:1);
  assert.equal(track.offset,0);
  const wrap=await page.evaluate(()=>window.rushAudio.boundary());
  assert.ok(wrap.error<.0001&&wrap.silenceMs<.5,JSON.stringify(wrap));
  records.push({name,...track,wrap});
 }
 async function checkMute(slider){
  const volume=await slider.inputValue();
  assert.ok(Number(volume)>0);
  await slider.fill('0');
  await page.waitForFunction(()=>window.rushAudio.active().length===0);
  await slider.fill(volume);
  const resumed=await heard('window-seat',2);
  const timing=await page.evaluate(()=>{
   const [a,b]=window.rushAudio.plays;
   return {sameBuffer:a.node.buffer===b.node.buffer,elapsed:a.endTime-a.started};
  });
  assert.ok(timing.sameBuffer&&resumed.offset>0&&Math.abs(timing.elapsed-resumed.offset)<.15,
   JSON.stringify({timing,resumed}));
  records[0].resumedAt=resumed.offset;
 }
 return {records,check,checkMute,restore:()=>page.evaluate(()=>window.rushAudio.restore())};
};
