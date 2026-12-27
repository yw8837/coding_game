import {dbGain} from './audio-feedback.ts';
import {bgmMood,createBgmPlayer,type BgmPlayer,type BgmMood} from './bgm.ts';
import {createRecordLoader,streamRecord,type RecordSource} from './cafe-record.ts';
import {desktopBridge} from './platform.ts';

/** Only these two local files can be selected. Never turn save data into a URL. */
const tracks={'window-seat':'./audio/window-seat.ogg','last-stop':'./audio/last-stop.ogg'} as const;
export function musicChoice(value?:string|null):BgmMood|keyof typeof tracks{
 return value==='window-seat'||value==='last-stop'?value:bgmMood(value);
}
export type MusicPlayer=Pick<BgmPlayer,'start'|'stop'|'setLevel'|'setMood'|'duck'|'dispose'>;

type Loop={record:RecordSource;gain:GainNode;duck:GainNode};
/** A single audio graph for the optional café records and the original synthesizer.
 * Muting pauses at the current bar. Changing records releases the old decoder.
 * A broken file is non-fatal and falls back to the built-in lo-fi loop. */
export function createMusicPlayer(ctx:AudioContext,initialMood?:string|null,makeAudio=()=>new Audio(),read=desktopBridge()?.readCafeRecord):MusicPlayer{
 const synth=createBgmPlayer(ctx,initialMood);
 const load=read?createRecordLoader(ctx,read):null;
 let choice=musicChoice(initialMood),level=0,active=false,disposed=false,serial=0;
 let loop:Loop|null=null,failed=false;
 function release(){
  serial++;
  if(!loop)return;
  const {record,gain,duck}=loop;
  loop=null;
  record.dispose();duck.disconnect();gain.disconnect();
 }
 function fallback(){
  if(disposed||failed)return;
  failed=true;
  release();
  synth.setMood('lofi');
  if(active)synth.start();
 }
 function play(){
  if(!active||disposed)return;
  if(failed||choice==='lofi'||choice==='synthwave'){
   synth.setMood(failed?'lofi':choice);
   synth.start();
   return;
  }
  synth.stop();
  try{
   if(!loop){
    const gain=ctx.createGain(),duck=ctx.createGain();
    const record=load?load(choice,duck):streamRecord(ctx,makeAudio(),tracks[choice],duck,()=>{
     if(loop?.duck===duck)fallback();
    });
    loop={record,gain,duck};
    gain.gain.value=0;
    duck.connect(gain);gain.connect(ctx.destination);
   }
   const ticket=++serial;
   const {record,gain}=loop;
   gain.gain.setTargetAtTime(level,ctx.currentTime,.15);
   void record.play().catch(()=>{if(active&&ticket===serial)fallback();});
  }catch{fallback();}
 }
 return {
  start(){if(!disposed&&!active){active=true;play();}},
  stop(){
   if(!active)return;
   active=false;serial++;
   synth.stop();
   if(loop){loop.record.pause();loop.gain.gain.setTargetAtTime(0,ctx.currentTime,.04);}
  },
  setMood(value){
   const next=musicChoice(value);
   if(disposed||choice===next)return;
   release();choice=next;failed=false;
   play();
  },
  setLevel(value){
   level=Math.max(0,value);
   synth.setLevel(level);
   if(active&&loop)loop.gain.gain.setTargetAtTime(level,ctx.currentTime,.08);
  },
  duck(db){
   if(!active||!(db<0))return;
   if(!loop){synth.duck(db);return;}
   const now=ctx.currentTime,param=loop.duck.gain;
   param.cancelScheduledValues(now);
   param.setTargetAtTime(dbGain(db),now,.02);
   param.setTargetAtTime(1,now+.45,.35);
  },
  dispose(){if(disposed)return;disposed=true;active=false;release();synth.dispose();},
 };
}
