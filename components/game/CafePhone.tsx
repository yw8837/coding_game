'use client';

import {useEffect,useRef} from 'react';
import {useLanguage} from '@/lib/game/i18n';
import {localizedCopy} from '@/lib/game/zh';

/** Fit the 360px customer viewport into a small virtual window without reflowing its content. */
export function CafePhone({document:content,initial=false,draft=false}:{document:string;initial?:boolean;draft?:boolean}){
 const lang=useLanguage();
 const tr=(ko:string,en:string,ja:string,zh:string)=>localizedCopy(ko,en,ja,zh)[lang];
 const screen=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const el=screen.current;
  if(!el)return;
  const observer=new ResizeObserver(([entry])=>{
   if(entry.contentRect.width>0)el.style.setProperty('--phone-scale',String(Math.min(1,entry.contentRect.width/360)));
  });
  observer.observe(el);
  return ()=>observer.disconnect();
 },[]);
 const label=initial?tr('손님이 보낸 화면','Customer photo','お客さんの画面','顾客发来的画面')
  :draft?tr('초안 미리보기','Draft preview','下書きプレビュー','草稿预览')
  :tr('저장한 화면','Saved preview','保存した画面','已保存的预览');
 return <div className="coach-phone">
  <span>{label} · 360px</span>
  <div className="coach-phone-viewport" ref={screen}>
   <iframe className="coach-saved-preview" data-testid={initial?'customer-before-screen':'coach-saved-preview'}
    data-draft={draft} title={label} sandbox="" srcDoc={content}/>
  </div>
 </div>;
}
