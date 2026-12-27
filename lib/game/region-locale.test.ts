import test from 'node:test';
import assert from 'node:assert/strict';
import {countryLanguage,regionLocaleResponse,fetchRegionLanguage,traceLanguage} from './region-locale.ts';
import {createLocaleStore,type LanguagePreference} from './locale.ts';

test('only valid country metadata chooses Korean, Japanese, Simplified Chinese or English',()=>{
 assert.equal(countryLanguage('KR'),'ko');assert.equal(countryLanguage('jp'),'ja');assert.equal(countryLanguage('CN'),'zh');
 for(const country of ['US','GB','FR','DE','TW','AQ'])assert.equal(countryLanguage(country),'en');
 for(const country of [null,undefined,'','XX','ZZ','T1','EU','Korea',{},42])assert.equal(countryLanguage(country),null);
});
test('locale endpoint returns language only, no-store, and ignores forged country/IP headers',async()=>{
 const req=new Request('https://example.com/api/locale',{headers:{'cf-ipcountry':'JP','x-forwarded-for':'127.0.0.1'}});
 assert.deepEqual(await regionLocaleResponse(req).json(),{language:null});
 Object.assign(req,{cf:{country:'KR',city:'Seoul'}});
 const response=regionLocaleResponse(req);assert.equal(response.status,200);assert.deepEqual(await response.json(),{language:'ko'});
 assert.match(response.headers.get('Cache-Control')!,/no-store/);assert.equal(response.headers.get('CDN-Cache-Control'),'no-store');
 assert.equal(regionLocaleResponse(new Request(req.url,{method:'POST'})).status,405);
 assert.equal(await regionLocaleResponse(new Request(req.url,{method:'HEAD'})).text(),'');
});
test('web country lookup supplies unsupported device fallback without storing detected language',async()=>{
 const writes:LanguagePreference[]=[];
 for(const [country,expected] of [['KR','ko'],['JP','ja'],['CN','zh'],['US','en']] as const){
  const store=createLocaleStore({readPreference:()=>null,writePreference:p=>writes.push(p),browserLanguages:()=>['fr-FR'],isDesktop:()=>false,regionLanguage:async()=>countryLanguage(country)});
  await store.restore();assert.equal(store.getLanguage(),expected);assert.equal(store.getPreference(),'auto');
 }
 assert.deepEqual(writes,[]);
});
test('manual preference skips region lookup and later selection cancels pending web detection',async()=>{
 let calls=0,signal:AbortSignal|undefined,finish!:(r:Response)=>void,stored:unknown='ko';
 const store=createLocaleStore({readPreference:()=>stored,writePreference:p=>{stored=p;},browserLanguages:()=>['fr-FR'],isDesktop:()=>false,regionLanguage:s=>{calls++;signal=s;return fetchRegionLanguage(()=>new Promise(r=>{finish=r;}),s);}});
 await store.restore();assert.equal(calls,0);assert.equal(store.getLanguage(),'ko');
 const auto=store.setPreference('auto');assert.equal(calls,1);
 await store.setPreference('ja');await auto;assert.equal(signal?.aborted,true);assert.equal(stored,'ja');
 finish(Response.json({language:'en'}));await Promise.resolve();assert.equal(store.getLanguage(),'ja');
});
test('newer region detection wins over delayed old response',async()=>{
 const pending:Array<(v:'ko'|'ja')=>void>=[];
 const store=createLocaleStore({readPreference:()=>null,writePreference:()=>{},browserLanguages:()=>['fr-FR'],isDesktop:()=>false,regionLanguage:()=>new Promise(resolve=>pending.push(resolve))});
 const old=store.restore(),recent=store.setPreference('auto');pending[1]('ja');await recent;pending[0]('ko');await old;assert.equal(store.getLanguage(),'ja');
});
test('unavailable or failed regional lookup preserves browser language',async()=>{
 for(const regionLanguage of [async()=>null,async()=>{throw Error('offline');}]){
  const store=createLocaleStore({readPreference:()=>null,writePreference:()=>{},browserLanguages:()=>['ko-KR'],isDesktop:()=>false,regionLanguage});
  await store.restore();assert.equal(store.getLanguage(),'ko');
 }
});
test('region client uses same-origin minimal request and rejects invalid/failing results',async()=>{
 let url='',options:RequestInit={};const controller=new AbortController();
 const result=await fetchRegionLanguage(async(u,o)=>{url=u;options=o;return Response.json({language:'ja'});},controller.signal);
 assert.equal(result,'ja');assert.equal(url,'/api/locale');assert.equal(options.cache,'no-store');assert.equal(options.credentials,'same-origin');assert.equal(options.redirect,'error');assert.ok(options.signal);
 for(const response of [Response.json({country:'JP'}),Response.json({language:'fr'}),Response.json(['ko']),Response.json(null),new Response('invalid JSON'),new Response('',{status:503})])assert.equal(await fetchRegionLanguage(async()=>response,controller.signal),null);
 assert.equal(await fetchRegionLanguage(async()=>{throw Error('network');},controller.signal),null);
});
test('region timeout aborts fetch and completes even if network ignores abort',async()=>{
 let signal:AbortSignal|undefined;
 assert.equal(await fetchRegionLanguage(async(_u,o)=>{signal=o.signal as AbortSignal;return new Promise<Response>(()=>{});},new AbortController().signal,5),null);assert.equal(signal?.aborted,true);
 const aborted=new AbortController();aborted.abort();let called=false;assert.equal(await fetchRegionLanguage(async()=>{called=true;return Response.json({language:'ko'});},aborted.signal),null);assert.equal(called,false);
});
test('hosting without request.cf uses visitor edge country without returning diagnostics',async()=>{
 for(const [country,expected] of [['KR','ko'],['JP','ja'],['US','en']] as const){
  const urls:string[]=[];
  const result=await fetchRegionLanguage(async url=>{urls.push(url);return url==='/api/locale'?Response.json({language:null}):new Response('h=example.com\nip=198.51.100.2\nloc='+country+'\n');},new AbortController().signal);
  assert.equal(result,expected);assert.deepEqual(urls,['/api/locale','/cdn-cgi/trace']);
 }
 for(const body of ['loc=XX\n','loc=KR\nloc=JP\n','<p>loc=KR</p>','x'.repeat(4097)])assert.equal(traceLanguage(body),null);
 assert.equal(traceLanguage('loc=JP\r\n'),'ja');
 assert.equal(await fetchRegionLanguage(async url=>url==='/api/locale'?Response.json({language:null}):new Response('loc=KR',{headers:{'Content-Type':'text/html'}}),new AbortController().signal),null);
});
test('a stalled host cannot exhaust the visitor edge timeout or replace its answer later',async()=>{
 const requests:string[]=[];
 let host:AbortSignal|undefined,respond!:(v:Response)=>void;
 const answer=await fetchRegionLanguage((url,init)=>{
  requests.push(url);
  if(url==='/api/locale'){
   host=init.signal as AbortSignal;
   return new Promise<Response>(resolve=>{respond=resolve;});
  }
  assert.equal(init.signal?.aborted,false);
  return Promise.resolve(new Response('loc=CN\n'));
 },new AbortController().signal,15);
 assert.equal(host?.aborted,true);
 assert.equal(answer,'zh');
 assert.deepEqual(requests,['/api/locale','/cdn-cgi/trace']);
 respond(Response.json({language:'en'}));
});
test('a manual choice while the edge lookup is pending cancels even a non-cooperative fetch',async()=>{
 let started!:()=>void,answer!:(v:Response)=>void,edge:AbortSignal|undefined;
 const queried=new Promise<void>(resolve=>{started=resolve;});
 const store=createLocaleStore({readPreference:()=>null,writePreference:()=>{},browserLanguages:()=>['fr-FR'],
  regionLanguage:signal=>fetchRegionLanguage((url,init)=>{
   if(url==='/api/locale')return Promise.resolve(Response.json({language:null}));
   edge=init.signal as AbortSignal;
   started();
   return new Promise<Response>(resolve=>{answer=resolve;});
  },signal)});
 const pending=store.restore();
 await queried;
 await store.setPreference('ko');
 await pending;
 assert.equal(edge?.aborted,true);
 answer(new Response('loc=CN\n'));
 await Promise.resolve();
 assert.equal(store.getLanguage(),'ko');
 assert.equal(store.getPreference(),'ko');
});
test('desktop never calls region endpoint, retaining Steam then OS then browser order',async()=>{
 for(const [platform,expected] of [[{steamLanguage:'koreana',osLanguages:['ja-JP']},'ko'],[{steamLanguage:'french',osLanguages:['ja-JP']},'ja'],[null,'en']] as const){
  let regions=0;const store=createLocaleStore({readPreference:()=>null,writePreference:()=>{},browserLanguages:()=>['en-US'],isDesktop:()=>true,platformInfo:async()=>platform,regionLanguage:async()=>{regions++;return 'ko';}});
  await store.restore();assert.equal(store.getLanguage(),expected);assert.equal(regions,0);
 }
 const failed=createLocaleStore({readPreference:()=>null,writePreference:()=>{},browserLanguages:()=>['ja-JP'],isDesktop:()=>true,platformInfo:async()=>{throw Error('offline bridge');},regionLanguage:async()=>{throw Error('must not call');}});await failed.restore();assert.equal(failed.getLanguage(),'ja');
});
