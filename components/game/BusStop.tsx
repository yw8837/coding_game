'use client';

import {memo,useId} from 'react';
import type {Language} from '@/lib/game/i18n';
import type {Served} from '@/lib/game/cafe-rush';
import {shiftNames} from '@/lib/game/cafe-rush-copy';
import {localizedCopy as c} from '@/lib/game/zh';
import styles from './BusStop.module.css';

function Street({night}:{night:boolean}){
 const sky=useId();
 return <>
  <defs>
   <linearGradient id={sky} x1="0" y1="0" x2="0" y2="1">
    <stop stopColor={night?'#222749':'#94c4d1'}/>
    <stop offset="1" stopColor={night?'#a36c7a':'#fcd1a0'}/>
   </linearGradient>
  </defs>
  <rect width="336" height="70" fill={`url(#${sky})`}/>
  {night?<g fill="#f8deac">
   <path d="M243 7a10 10 0 1 0 11 13 11 11 0 0 1-11-13Z"/>
   <path d="M103 10h2v2h-2zm37 4h1v1h-1zm75-9h2v2h-2zm64 6h1v1h-1zm38-6h2v2h-2z"/>
  </g>:<g>
   <circle cx="247" cy="16" r="10" fill="#fff3b7"/>
   <path d="M85 14h54l-7-3h-10q-6-12-16 0H91zm72 7h50l-6-3h-8q-6-8-12 0h-18z" fill="#fff9df" opacity=".75"/>
  </g>}
  <path d="M0 22h39v10h21v-8h22v15h38v-7h14v-9h30v14h15V26h27v13h38v-6h35V19h31v18h26v28H0Z" fill={night?'#43466a':'#ac998c'}/>
  <path d="M0 42h94v-9h23v22h38v-8h25V34h42v15h39V32h27v14h11V26h37v40H0Z" fill={night?'#263453':'#707480'}/>
  <path d="M101 39h12m-12 6h10m75-5h29m-26 7h9m70-9h17m-12 6h11m19-12h30m-30 6h30" stroke={night?'#e5a373':'#faddb2'} strokeWidth="3" strokeDasharray="5 4 3 5"/>
  <path d="M0 54h336v14H0Z" fill="#203341"/>
  <path d="M0 58h336" stroke="#405a60" strokeWidth="5" strokeDasharray="1 6"/>
  <path d="M0 63h336v25H0Z" fill="#202a42"/>
  <path d="M0 64h336M0 81h336" stroke="#625978" strokeWidth="2"/>
  <path d="M10 85h326" stroke="#e0be86" strokeWidth="2" strokeDasharray="22 12" opacity=".48"/>
  <path d="M0 0h52v69H0Z" fill="#422f40"/>
  <path fill="#f7bb75" d="M0 27h45v29H0Z"/>
  <path fill="#9a644b" d="M0 31h45v4H0Zm0 20h45v7H0Z"/>
  <path stroke="#47374a" strokeWidth="3" d="M9 26v32m22-32v32"/>
  <path fill="#ed8960" d="M0 9h50l7 14v5H0Z"/>
  <path fill="#ffd395" d="M4 9h7l2 19H5zm16 0h7l4 19h-8zm15 0h7l6 19h-8z"/>
  <path fill="#ffdc93" d="M0 7h51v3H0Z"/>
  <path d="M14 40h11v9H14zm10 1h4v5h-4" fill="#fff1cf" stroke="#783e38" strokeWidth="1.5"/>
  <path d="M52 29h7v41h-7zm60 4h4v36h-4zm-50 23h43v4H62zm4 4h3v10h-3zm32 0h3v10h-3Z" fill="#111e31"/>
  <path fill="#c18a62" d="M62 54h43v3H62Z"/>
  <path d="M53 23h60l9 8H53Z" fill="#40576a"/>
  <path d="M53 30h70v4H53Z" fill="#f5bf74"/>
  <path d="M53 34h70v3H53Z" fill="#101c2e"/>
  <path d="M129 68V26" stroke="#151e34" strokeWidth="4"/>
  <circle cx="129" cy="22" r="9" fill="#f1ebcb" stroke="#d88059" strokeWidth="3"/>
  <path fill="#1f3d49" d="M124 18h10v7h-10Z"/>
  <path fill="#ffdd9e" d="M125 19h8v3h-8Zm0 6h2v2h-2zm6 0h2v2h-2Z"/>
  <path d="M314 66V10h-17" stroke="#1a2b45" strokeWidth="4" fill="none"/>
  <path fill="#fff0ba" d="M292 10h14v4h-14Z"/>
  <path fill="#ffc881" opacity=".13" d="M292 14l-19 50h53l-20-50Z"/>
 </>;
}

function Passenger(){
 return <g>
  <path fill="#412e3b" d="M-8-21v-9l5-6h9l3 7-3 10Z"/>
  <path fill="#f8bc86" d="M-4-30H7v5h2v2H7v3H2v4h-6Z"/>
  <path fill="#201e35" d="M4-27h2v3H4Z"/>
  <path fill="#de664b" d="M-10-30q0-10 8-10t9 10Z"/>
  <path fill="#ffac6f" d="M-11-33H9v4h-20Z"/>
  <path fill="#417c79" d="M-7-20H3l4 13H-9Z"/>
  <path fill="#f7b45e" d="M-7-21H5v4H-7Zm0 1-10 3 3 4 9-6Z"/>
  <path d="M-2-15l5 4 10-3" fill="none" stroke="#70b6a2" strokeWidth="5" strokeLinejoin="round"/>
  <path d="M10-22h8l-1 9h-6Z" fill="#fff9df" stroke="#352738"/>
  <path fill="#d67839" d="M11-19h7v3h-7Z"/>
  <path fill="#4c3540" d="M9-24h10v3H9Z"/>
  <path stroke="#fff6cd" d="M13-26q-3-2 0-5m3 5q-2-3 1-5" fill="none" strokeWidth="1.4"/>
 </g>;
}

function Bus({boarded}:{boarded:boolean}){
 return <g className={styles.bus}>
  <ellipse cx="72" cy="73" rx="72" ry="5" fill="#101929" opacity=".7"/>
  <path d="M5 67V24Q5 20 13 20H123Q133 20 135 29L143 48V69H5Z" fill="#f5d79e" stroke="#142538" strokeWidth="3"/>
  <path d="M8 25h120l6 9 6 14H8Z" fill="#24394a"/>
  <path fill="#f49958" d="M19 17h53v4H19Zm65 0h22v4H84ZM5 22h122v3H5Z"/>
  <path d="M9 28h16v16H9Zm20 0h20v16H29Zm24 0h18v16H53Zm22 0h16v16H75Zm42 0h11l9 16h-20Z" fill="#f7b474"/>
  <path d="M11 28h7l-6 14h-1zm23 0h11l-8 16h-8v-4Zm44 0h6l-7 16h-2v-7Z" fill="#fff1b3" opacity=".6"/>
  <path fill="#425060" d="M16 44v-5h3v-5h4v10Zm44 0V33h5v6h4v5Zm16 0v-5h3v-6h5v6h4v5Zm42 0v-9h3v-4h5v6h-3v3h5v4Z"/>
  {boarded&&<g className={styles.onboard}><g transform="translate(39 54) scale(.64)"><Passenger/></g></g>}
  <path d="M5 46h138v21H5Z" fill="#337575"/>
  <path d="M5 47h138v6H5Z" fill="#f2f1c9"/>
  <path d="M5 54h138v3H5Z" fill="#63bbb0"/>
  <path d="M94 27h20v41H94Z" fill="#182c40"/>
  <path fill="#ed9a59" d="M97 30h14v31H97Z"/>
  <path d="M97 65h14" stroke="#f5d9a1" strokeWidth="2"/>
  <g className={styles.doors}>
   <path fill="#213b49" d="M95 28h18v39H95Z"/>
   <path fill="#89abac" d="M97 31h6v23h-6Zm8 0h6v23h-6Z"/>
   <path fill="#d5c68c" d="M97 58h6v2h-6Zm8 0h6v2h-6Z"/>
  </g>
  <path d="M3 68h142" stroke="#162035" strokeWidth="4"/>
  <path fill="#fffabb" d="M134 57h10v6h-10Z"/>
  <path d="M144 57l35-3v13l-35-4Z" opacity=".29" fill="#ffdd8a"/>
  <path fill="#fb7150" d="M4 48h5v9H4Zm0 11h5v4H4Z"/>
  {[27,121].map(x=><g key={x} transform={`translate(${x} 67)`}>
   <circle r="10" fill="#152235"/>
   <circle r="5.7" fill="#849aa3"/>
   <path className={styles.hubs} d="M0-5V5M-5 0H5" stroke="#425363" strokeWidth="2"/>
   <circle r="1.7" fill="#f5d79e"/>
  </g>)}
 </g>;
}

/** One trip from a real order, not a second simulation clock. */
export const BusStop=memo(function BusStop({ticket,night,lang,animate}:{
 ticket:Served;night:boolean;lang:Language;animate:boolean;
}){
 const caught=ticket.onTime;
 const label=shiftNames[night?'last-bus':'bus'][lang];
 const result=caught?c('탑승','Caught it','乗車','赶上了'):c('놓침','Missed it','乗り遅れ','没赶上');
 return <figure className={styles.stop} data-testid="rush-bus-scene" data-caught={caught} data-animate={animate}>
  <figcaption>
   <b>{label} · {result[lang]}</b>
   <span>{ticket.arrival} / {ticket.due} {c('분','min','分','分钟')[lang]}</span>
  </figcaption>
  <svg viewBox="0 0 336 88" aria-hidden="true" focusable="false">
   <Street night={night}/>
   <g transform="translate(51 0)"><Bus boarded={caught}/></g>
   <g transform="translate(76 78)">
    <g className={styles.runner}>
     <path className={styles.leg} d="M-5-8v8h5" fill="none" stroke="#242434" strokeWidth="5"/>
     <path className={styles.step} d="M2-8v8h6" fill="none" stroke="#473848" strokeWidth="5"/>
     <g className={styles.coat}><Passenger/></g>
     {!caught&&<path className={styles.alarm} d="M-6-56h5l-1 10h-3Zm1 12h3v3h-3Z" fill="#fff1ad" stroke="#462831" strokeWidth=".65"/>}
    </g>
   </g>
  </svg>
 </figure>;
});
