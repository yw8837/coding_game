import type {Language} from './translations.ts';

export type LanguagePreference='auto'|Language;
export type LanguagePlatformInfo={steamLanguage?:string;osLanguages?:readonly string[]};
export type LanguageContext=LanguagePlatformInfo&{browserLanguages?:readonly string[];timeZone?:string;hostname?:string};
export const LANGUAGE_PREFERENCE_KEY='codeshift-language';

export function parseLanguagePreference(value:unknown):LanguagePreference{
 return value==='ko'||value==='en'||value==='ja'||value==='zh'?value:'auto';
}

export function normalizeLanguage(value:unknown):Language|null{
 if(typeof value!=='string')return null;
 const base=value.trim().toLowerCase().replaceAll('_','-').split('-')[0];
 return base==='ko'||base==='en'||base==='ja'||base==='zh'?base:null;
}

/** Only for the first web render. Restore still owns the saved choice and regional fallback. */
export function demoTitleLanguage(entry:unknown,acceptLanguage:string|null):Language{
 const hint=parseLanguagePreference(entry);
 if(hint!=='auto')return hint;
 let best:Language='en',priority=0;
 for(const item of acceptLanguage?.split(',')??[]){
  const match=/^([a-z]{2}(?:-[a-z0-9]{1,8})*)(?:\s*;\s*q=(0(?:\.\d{0,3})?|1(?:\.0{0,3})?))?$/i.exec(item.trim());
  if(!match)continue;
  const language=normalizeLanguage(match[1]),weight=Number(match[2]??1);
  if(language&&weight>priority){best=language;priority=weight;}
 }
 return best;
}

export function steamLanguage(value:unknown):Language|null{
 if(typeof value!=='string')return null;
 const codes:Record<string,Language>={koreana:'ko',english:'en',japanese:'ja',schinese:'zh'};
 const code=value.trim().toLowerCase();return Object.hasOwn(codes,code)?codes[code]:null;
}

export function resolveLanguage(preference:LanguagePreference,context:LanguageContext={}):Language{
 if(preference!=='auto')return preference;
 const steam=steamLanguage(context.steamLanguage);if(steam)return steam;
 const os=Array.isArray(context.osLanguages)?context.osLanguages:[];
 const browser=Array.isArray(context.browserLanguages)?context.browserLanguages:[];
 const preferred=os.length?os:browser;
 const tz=(context.timeZone||'').toLowerCase();
 // A website's domain describes its publisher, not the visitor's location.
 const isKoreaRegion=tz==='asia/seoul';
 const isJapanRegion=tz==='asia/tokyo';
 for(const value of preferred){const supported=normalizeLanguage(value);if(supported)return supported;}
 if(isKoreaRegion)return 'ko';
 if(isJapanRegion)return 'ja';
 if(tz.includes('shanghai')||tz.includes('chongqing'))return 'zh';
 return 'en';
}

type LocaleEnvironment={
 readPreference:()=>unknown;
 writePreference:(preference:LanguagePreference)=>void;
 browserLanguages:()=>readonly string[];
 clientContext?:()=>{timeZone?:string;hostname?:string};
 platformInfo?:()=>Promise<LanguagePlatformInfo|null|undefined>;
 isDesktop?:()=>boolean;
 regionLanguage?:(signal:AbortSignal)=>Promise<Language|null>;
 onChange?:(language:Language,preference:LanguagePreference)=>void;
};

/** Separate the persisted choice from detection. Revision checks prevent a slow
 * automatic response from replacing a manual choice or a newer detection request.
 */
export function createLocaleStore(environment:LocaleEnvironment){
 const browserLanguages=()=>{try{return environment.browserLanguages();}catch{return [];}};
 const getContext=(browser:readonly string[]):LanguageContext=>{
  try{return {browserLanguages:browser,...(environment.clientContext?.()??{})};}catch{return {browserLanguages:browser};}
 };
 // Server render and first client render must agree; restore detects after mount.
 let preference:LanguagePreference='auto',language:Language='en',revision=0,pending:AbortController|null=null;
 const publish=(nextPreference:LanguagePreference,nextLanguage:Language)=>{
  preference=nextPreference;language=nextLanguage;
  // Also synchronize the host document's lang when the fallback is unchanged.
  environment.onChange?.(language,preference);
 };
 const cancel=()=>{pending?.abort();pending=null;return ++revision;};
 const isDesktop=()=>environment.isDesktop?environment.isDesktop():!!environment.platformInfo;
 const detect=async(token:number,browser:readonly string[])=>{
  const controller=new AbortController();pending=controller;
  let next:Language|null=null;
  try{
   if(isDesktop()){
    let platform:LanguagePlatformInfo|null|undefined;
    try{platform=await environment.platformInfo?.();}catch{/* Keep browser fallback when the desktop bridge fails. */}
    next=resolveLanguage('auto',{...platform,browserLanguages:browser});
   }else if(environment.regionLanguage&&!browser.some(value=>normalizeLanguage(value)!==null)){
    next=await environment.regionLanguage(controller.signal);
   }
  }catch{/* Detection failure keeps the immediate browser fallback. */}
  finally{if(pending===controller)pending=null;}
  if(token!==revision||preference!=='auto'||controller.signal.aborted||!next)return;
  publish('auto',next);
 };
 const setPreference=async(next:LanguagePreference)=>{
  const choice=parseLanguagePreference(next),token=cancel(),browser=browserLanguages();
  publish(choice,resolveLanguage(choice,getContext(browser)));
  try{environment.writePreference(choice);}catch{/* The session choice still works without writable storage. */}
  if(choice==='auto')await detect(token,browser);
 };
 const restore=async(entryLanguage?:string|null)=>{
  const token=cancel();let stored:unknown;
  try{stored=environment.readPreference();}catch{/* Missing or blocked storage means automatic detection. */}
  const choice=parseLanguagePreference(stored),hint=parseLanguagePreference(entryLanguage);
  // A localized demo link applies to this visit only. Keep manual choices and Steam detection intact.
  if(choice==='auto'&&hint!=='auto'&&!isDesktop()){
   publish('auto',hint);
   return;
  }
  const browser=browserLanguages();
  publish(choice,resolveLanguage(choice,getContext(browser)));
  if(choice==='auto')await detect(token,browser);
 };
 return {getLanguage:()=>language,getPreference:()=>preference,setPreference,restore};
}
