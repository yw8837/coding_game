'use client';

import {useCallback,useEffect,useRef,useState} from 'react';

// Keep this in sync with the quest ribbon and backdrop in app/pc.css.
const COMPACT_QUEST='(max-width: 1000px)';
const compact=()=>window.matchMedia(COMPACT_QUEST).matches;

export function useQuestPanel(){
 const [sidebarOpen,setSidebarOpen]=useState(true);
 const sidebarButton=useRef<HTMLButtonElement>(null);
 const docked=useRef(true);

 // A pinned desktop panel must never become a blocking sheet on resize.
 useEffect(()=>{
  const media=window.matchMedia(COMPACT_QUEST);
  const sync=()=>setSidebarOpen(!media.matches&&docked.current);
  media.addEventListener('change',sync);
  return ()=>media.removeEventListener('change',sync);
 },[]);
 const resetSidebar=useCallback(()=>{
  docked.current=true;
  setSidebarOpen(!compact());
 },[]);
 const hideCompactSidebar=useCallback(()=>{
  if(compact())setSidebarOpen(false);
 },[]);
 const closeSidebar=useCallback(()=>{
  if(!compact())docked.current=false;
  setSidebarOpen(false);
  requestAnimationFrame(()=>sidebarButton.current?.focus());
 },[]);
 const toggleSidebar=()=>{
  if(sidebarOpen){closeSidebar();return;}
  if(!compact())docked.current=true;
  setSidebarOpen(true);
 };
 return {sidebarOpen,sidebarButton,toggleSidebar,closeSidebar,hideCompactSidebar,resetSidebar};
}
