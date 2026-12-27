import type {DesktopBridge} from './platform.ts';

type ReadRecord=NonNullable<DesktopBridge['readCafeRecord']>;
type RecordId=Parameters<ReadRecord>[0];
export type RecordSource={play:()=>Promise<void>;pause:()=>void;dispose:()=>void};

/** An HTML media element may briefly go silent as it seeks back to the beginning.
 * Decode the selected offline album once, then let the audio clock wrap the PCM.
 * Decodes cannot be cancelled, so wait for a pending one before starting another. */
export function createRecordLoader(ctx:AudioContext,read:ReadRecord){
 let queue=Promise.resolve();
 return (id:RecordId,output:AudioNode):RecordSource=>{
  let source:AudioBufferSourceNode|null=null;
  let disposed=false,playing=false,offset=0,started=0;
  const ready=queue.then(async()=>{
   if(disposed)return null;
   const data=await read(id);
   return disposed?null:ctx.decodeAudioData(data);
  });
  queue=ready.then(()=>{},()=>{});

  async function play(){
   if(disposed||playing)return;
   playing=true;
   const buffer=await ready;
   if(disposed||!playing||source||!buffer)return;
   const node=ctx.createBufferSource();
   node.buffer=buffer;
   node.loop=true;
   node.connect(output);
   started=ctx.currentTime;
   node.start(started,offset);
   source=node;
  }
  function pause(){
   playing=false;
   if(!source)return;
   offset=(offset+ctx.currentTime-started)%source.buffer!.duration;
   source.stop();
   source.disconnect();
   source=null;
  }
  return {play,pause,dispose(){disposed=true;pause();}};
 };
}

/** Retain native streaming for browsers and desktop shells without an album reader. */
export function streamRecord(ctx:AudioContext,audio:HTMLAudioElement,url:string,output:AudioNode,onError:()=>void):RecordSource{
 const source=ctx.createMediaElementSource(audio);
 source.connect(output);
 audio.loop=true;
 audio.onerror=onError;
 audio.src=url;
 return {
  play:()=>audio.play(),
  pause:()=>audio.pause(),
  dispose(){
   audio.onerror=null;
   audio.pause();
   source.disconnect();
   audio.removeAttribute('src');
   audio.load();
  },
 };
}
