import test from 'node:test';
import assert from 'node:assert/strict';
import {createLocaleStore,demoTitleLanguage,parseLanguagePreference,normalizeLanguage,resolveLanguage,type LanguagePlatformInfo,type LanguagePreference} from './locale.ts';

test('the first demo title and its links use a supported visit or browser language before startup',()=>{
 assert.equal(demoTitleLanguage('zh','ko-KR, en;q=0.5'),'zh');
 assert.equal(demoTitleLanguage('auto','fr-FR, en-US;q=0.3, ja-JP;q=0.9'),'ja');
 assert.equal(demoTitleLanguage(undefined,'zh-Hans-CN,ja;q=1.0'),'zh');
 assert.equal(demoTitleLanguage('bad','ko-KR;q=0, ja;q=1.2, en-US;q=0.7'),'en');
 assert.equal(demoTitleLanguage('ja',null),'ja');
 assert.equal(demoTitleLanguage(null,'*;q=0.9,zh-Hans;q=bad, KO;q=0.75'),'ko');
 assert.equal(demoTitleLanguage(undefined,'fr-FR, de, *'),'en');
 assert.equal(demoTitleLanguage(undefined,null),'en');
});

test('manual preference wins, and legacy values stay manual',()=>{
 for(const language of ['ko','en','ja','zh'] as const){assert.equal(parseLanguagePreference(language),language);assert.equal(resolveLanguage(language,{steamLanguage:'koreana',osLanguages:['ja-JP']}),language);}
 for(const corrupt of [null,undefined,'bad','"ko"',{},17])assert.equal(parseLanguagePreference(corrupt),'auto');
});

test('Steam language wins over OS, with first supported preferred locale and English fallback',()=>{
 assert.equal(resolveLanguage('auto',{steamLanguage:'koreana',osLanguages:['ja-JP']}),'ko');
 assert.equal(resolveLanguage('auto',{steamLanguage:'english',osLanguages:['ko-KR']}),'en');
 assert.equal(resolveLanguage('auto',{steamLanguage:'japanese',osLanguages:['ko-KR']}),'ja');
 assert.equal(resolveLanguage('auto',{steamLanguage:'french',osLanguages:['de-DE','ja-JP','ko-KR']}),'ja');
 assert.equal(resolveLanguage('auto',{browserLanguages:['fr-FR','ko-KR','en-US']}),'ko');
 assert.equal(resolveLanguage('auto',{osLanguages:['ja-JP'],browserLanguages:['ko-KR']}),'ja');
 assert.equal(resolveLanguage('auto',{osLanguages:[],browserLanguages:['ko-KR']}),'ko');
 assert.equal(resolveLanguage('auto',{osLanguages:['fr-FR','de-DE']}),'en');
 assert.equal(resolveLanguage('auto',{steamLanguage:'constructor',browserLanguages:['ja-JP']}),'ja');
 assert.equal(resolveLanguage('auto'),'en');
 assert.equal(normalizeLanguage(' JA_jp '),'ja');assert.equal(normalizeLanguage('en-GB'),'en');assert.equal(normalizeLanguage('ko-KR'),'ko');assert.equal(normalizeLanguage('koreana'),null);
});

test('restore never persists the detected language; next launch follows changed Steam language',async()=>{
 const writes:LanguagePreference[]=[];let steam='koreana';
 const environment={readPreference:()=> 'auto',writePreference:(value:LanguagePreference)=>writes.push(value),browserLanguages:()=>['ja-JP'],platformInfo:async()=>({steamLanguage:steam})};
 const first=createLocaleStore(environment);await first.restore();assert.equal(first.getLanguage(),'ko');assert.equal(first.getPreference(),'auto');assert.deepEqual(writes,[]);
 steam='japanese';const second=createLocaleStore(environment);await second.restore();assert.equal(second.getLanguage(),'ja');assert.equal(second.getPreference(),'auto');assert.deepEqual(writes,[]);
});

test('manual selection persists and cancels a pending Steam response',async()=>{
 let finish!:(value:LanguagePlatformInfo)=>void;let stored:unknown=null;const platform=new Promise<LanguagePlatformInfo>(resolve=>{finish=resolve;});
 const store=createLocaleStore({readPreference:()=>stored,writePreference:value=>{stored=value;},browserLanguages:()=>['ko-KR'],platformInfo:()=>platform});
 const restoring=store.restore();assert.equal(store.getLanguage(),'ko');assert.equal(store.getPreference(),'auto');
 await store.setPreference('ja');finish({steamLanguage:'english'});await restoring;
 assert.equal(store.getLanguage(),'ja');assert.equal(store.getPreference(),'ja');assert.equal(stored,'ja');
});

test('newer automatic detection wins over an older response',async()=>{
 const pending:Array<(value:LanguagePlatformInfo)=>void>=[];
 const store=createLocaleStore({readPreference:()=>null,writePreference:()=>{},browserLanguages:()=>['en-US'],platformInfo:()=>new Promise(resolve=>pending.push(resolve))});
 const old=store.restore(),fresh=store.setPreference('auto');pending[1]({steamLanguage:'japanese'});await fresh;pending[0]({steamLanguage:'koreana'});await old;
 assert.equal(store.getLanguage(),'ja');assert.equal(store.getPreference(),'auto');
});

test('blocked storage and platform failures still permit browser detection and manual choices',async()=>{
 const store=createLocaleStore({readPreference:()=>{throw new Error('blocked');},writePreference:()=>{throw new Error('blocked');},browserLanguages:()=>['fr','ja-JP'],platformInfo:async()=>{throw new Error('offline');}});
 await store.restore();assert.equal(store.getLanguage(),'ja');await store.setPreference('ko');assert.equal(store.getLanguage(),'ko');assert.equal(store.getPreference(),'ko');
 const unavailable=createLocaleStore({readPreference:()=>null,writePreference:()=>{},browserLanguages:()=>{throw new Error('unavailable');}});await unavailable.restore();assert.equal(unavailable.getLanguage(),'en');
});

test('legacy manual setting avoids Steam detection and automatic choice persists as auto',async()=>{
 let stored:unknown='ko',calls=0;const changes:string[]=[];
 const store=createLocaleStore({readPreference:()=>stored,writePreference:value=>{stored=value;},browserLanguages:()=>['ja-JP'],platformInfo:async()=>{calls++;return {steamLanguage:'english'};},onChange:(language,preference)=>changes.push(preference+':'+language)});
 await store.restore();assert.equal(store.getLanguage(),'ko');assert.equal(store.getPreference(),'ko');assert.equal(calls,0);
 await store.setPreference('auto');assert.equal(stored,'auto');assert.equal(store.getLanguage(),'en');assert.equal(calls,1);assert.ok(changes.includes('auto:en'));
});

test('supported device language precedes regional hints, including the official Korean domain',async()=>{
 for(const language of ['en','ja','zh'] as const){
  assert.equal(resolveLanguage('auto',{browserLanguages:[language],timeZone:'Asia/Seoul',hostname:'code.yeolmaeapps.kr'}),language);
 }
 assert.equal(resolveLanguage('auto',{browserLanguages:['fr-FR'],timeZone:'Asia/Seoul'}),'ko');
 assert.equal(resolveLanguage('auto',{browserLanguages:['fr-FR'],hostname:'example.jp'}),'en');
 assert.equal(resolveLanguage('auto',{browserLanguages:['fr-FR'],timeZone:'Asia/Shanghai'}),'zh');
 assert.equal(resolveLanguage('auto',{steamLanguage:'schinese',osLanguages:['ja-JP'],hostname:'code.yeolmaeapps.kr'}),'zh');
 assert.equal(normalizeLanguage('zh-CN'),'zh');assert.equal(normalizeLanguage('zh_Hans'),'zh');
 const store=createLocaleStore({readPreference:()=>null,writePreference:()=>{},browserLanguages:()=>['zh-CN'],clientContext:()=>({timeZone:'Asia/Seoul',hostname:'code.yeolmaeapps.kr'})});
 await store.restore();assert.equal(store.getLanguage(),'zh');assert.equal(store.getPreference(),'auto');
});

test('a web demo entry language applies only for that visit in automatic mode',async()=>{
 const writes:LanguagePreference[]=[];
 const store=createLocaleStore({
  readPreference:()=>null,writePreference:value=>writes.push(value),
  browserLanguages:()=>['en-US'],isDesktop:()=>false,platformInfo:async()=>null,
 });
 for(const hint of ['ko','ja','zh','en'] as const){
  await store.restore(hint);
  assert.equal(store.getLanguage(),hint);
  assert.equal(store.getPreference(),'auto');
 }
 for(const hint of [undefined,null,'','auto','zh-CN','ja<script>','constructor']){
  await store.restore(hint);
  assert.equal(store.getLanguage(),'en');
 }
 assert.deepEqual(writes,[]);
});

test('stored game language and Steam each take precedence over a web entry language',async()=>{
 let stored:LanguagePreference='ko';
 const env={readPreference:()=>stored,writePreference:(value:LanguagePreference)=>{stored=value;},browserLanguages:()=>['ja-JP']};
 const web=createLocaleStore(env);
 await web.restore('zh');
 assert.equal(web.getLanguage(),'ko');
 await web.setPreference('auto');
 assert.equal(web.getLanguage(),'ja');
 await web.restore('zh');
 assert.equal(web.getLanguage(),'zh');
 await web.setPreference('en');
 assert.equal(web.getLanguage(),'en');
 assert.equal(stored,'en');
 const desktop=createLocaleStore({...env,readPreference:()=>null,platformInfo:async()=>({steamLanguage:'koreana'})});
 await desktop.restore('zh');
 assert.equal(desktop.getLanguage(),'ko');
});

test('entering a localized demo cancels older region detection without a second lookup',async()=>{
 let finish!:(language:'ko')=>void;
 const pending=new Promise<'ko'>(resolve=>{finish=resolve;});
 const signals:AbortSignal[]=[];
 const store=createLocaleStore({
  readPreference:()=>null,writePreference:()=>{},browserLanguages:()=>['fr-FR'],
  regionLanguage:signal=>{signals.push(signal);return pending;},
 });
 const first=store.restore();
 const localized=store.restore('ja');
 finish('ko');
 await Promise.all([first,localized]);
 assert.equal(signals.length,1);
 assert.equal(signals[0].aborted,true);
 assert.equal(store.getLanguage(),'ja');
});
