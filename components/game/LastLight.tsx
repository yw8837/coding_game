'use client';

import {memo,useId} from 'react';
import styles from './LastLight.module.css';

// A quiet view across the canal, built in layers so the train can pass behind the shop.
const towers=[
 [0,68,43],[42,100,38],[79,128,24],[102,97,44],[148,142,27],[171,118,39],
 [209,102,23],[231,132,31],[257,86,36],[295,110,39],[531,90,25],[556,48,64],[611,68,37],
] as const;
function Skyline(){
 return <g>
  <path fill="#434766" d="M0 76h33V55h43v39h8V81h27v29h46v11h21V98h47v17h15V76h29V58h41v40h48v86H0Z"/>
  {towers.map(([x,y,w],i)=><g key={x} transform={`translate(${x} ${y})`}>
   <path fill={i%2?'#263653':'#303954'} d={`M0 0h${w}v${200-y}H0ZM5 0v-5h${w/3}v5Z`}/>
   <path fill="#737496" d={`M0 0h${w}v1H0ZM5 -5h4v-8H8v7H5Z`}/>
   {Array.from({length:Math.max(1,Math.floor((176-y)/9))},(_,row)=>
    <path key={row} d={`M4 ${row*9+5}h${w-8}`} stroke={(i+3*row)%7===0?'#f0ba82':(i+row)%3?'#495d78':'#6d8095'} strokeWidth={3} strokeDasharray={['5 3 3 6','6 4 6 11','3 11 4 3'][(i+row)%3]}/>)}
  </g>)}
  <path d="M166 122l6 -62 6 62m-9 -20h6m-5 -12h4m-5 -10h5m-2 -12V47" fill="none" stroke="#2a3249" strokeWidth="1.6"/>
  <circle r="1.7" cx="172" cy="48" fill="#ff9d7c"/>
  <g className={styles.train}>
   {[0,1,2].map(i=><g key={i} transform={`translate(${i*67} 0)`}>
    <path fill="#b6c3c6" d="M0 184v-13l3-3h57l5 5v11Z"/>
    <path stroke="#425472" strokeWidth="5" d="M1 174h63"/>
    <path stroke="#ffd29a" strokeWidth="4" strokeDasharray="5 2 4 2 4 6" d="M3 174h57"/>
    <path stroke="#df775b" strokeWidth="2" d="M0 180h65"/>
   </g>)}
  </g>
  <path fill="#17263d" d="M0 184h355v8H0Zm7 8h12v33H7Zm66 0h9v33h-9Zm70 0h9v33h-9Zm70 0h9v33h-9Zm70 0h9v33h-9Z"/>
  <path stroke="#8295ab" d="M0 184h345"/>
  <path fill="#192d45" d="M0 211h321v13H0z"/>
  <path stroke="#f6bf89" strokeDasharray="4 8 1 4 10 12" d="M0 208h305"/>
 </g>;
}

function Bicycle(){
 return <g transform="translate(279 267)" fill="none" stroke="#151c30" strokeWidth="2.1">
  <circle cx="0" cy="12" r="11"/><circle cx="32" cy="12" r="11"/>
  <path d="M0 12l10-14 5 14H0l10-14h16L15 12m17 0-8-24h6M10-2l-3-6M3-9h9m-3 22h11l2 4"/>
  <path d="M-11 -6h17v-12h-17Z" fill="#ca764b"/>
  <path stroke="#ffc881" strokeWidth="1.5" d="M-10-14h15m17 5h6"/>
 </g>;
}

function Counter(){
 return <g>
  <path d="M337 248h195v9H337Zm17 9h4v24h-4zm153 0h4v24h-4z" fill="#613838"/>
  <path fill="#73423b" d="M389 223h33v23h-33Zm-7 21h46v4h-46Z"/>
  <path fill="#eb9f60" d="M391 231h25v11h-25Z"/>
  <path fill="#ffe0a1" d="M393 218h8v5h-8zm10 0h7v5h-7zm-7 17h6v5h-6zm10 0h6v5h-6z"/>
  <path d="M394 225h17m1 0h2" stroke="#edbb79" strokeWidth="2"/>
  <g fill="#402c36">
   <path d="M456 248v-15l5-6h4v-9h13v10l7 4v16Z"/>
   <path d="M463 222l-4-3 1-9 6-5h10l5 4v10l-3 7-5 1v-12l-9 2Z"/>
   <circle cx="480" cy="207" r="5"/>
   <path d="M465 227l6 5 5-6 4 5-2 17h-11z" fill="#7d4843"/>
  </g>
  <path d="M464 216l9-2v9l-4 3-6-3z" fill="#e2955b"/>
  <path d="M458 235l-5 6-10-1-1 4 13 2 5-5" stroke="#543541" strokeWidth="2" fill="#b56645"/>
  <path d="M435 241h9v7h-9zm-7-2h5v9h-5z" fill="#ffedb5"/>
  <g fill="#643c3b">
   <path d="M491 220h34v3h-34zm0 13h34v3h-34z"/>
   {[493,501,509,517].map(x=><path key={x} d={`M${x} 220v-6h2v-4h2v4h2v6zm0 13v-7h5v7Z`}/>)}
  </g>
  {[403,486,509].map((x,i)=><g key={x} transform={`translate(${x} ${i===0?199:202})`}>
   <path d="M0 0v-23" stroke="#643738" strokeWidth="1.3"/>
   <circle cy="3" r="4" fill="#fff5b0"/>
   <path d="M-10 2l7-6h6l7 6z" fill="#62393c"/>
  </g>)}
 </g>;
}

function Storefront({uid}:{uid:string}){
 return <g>
  <path d="M322 75h237v202H322Z" fill="#463649"/>
  <path d="M331 70h216v67H331Z" fill="#513f53"/>
  <path d="M308 69h254v8H308Zm29-20h39v20h-39Zm143 2h9v18h-9Z" fill="#192138"/>
  <path d="M306 67h258v3H306ZM336 47h42v2h-42Z" fill="#9b7372"/>
  <path d="M350 68V36h-2m4 4h24m-24-3h20" stroke="#18203b" fill="none" strokeWidth="1.7"/>
  {[336,408,480].map((x,i)=><g key={x} transform={`translate(${x} 83)`}>
   <rect width="59" height="50" fill="#231f35"/>
   <path d="M4 4h51v41H4Z" fill={i===1?'#d68356':'#324764'}/>
   <path d="M4 4h51v9H4Z" fill="#151c33" opacity=".6"/>
   <path d="M4 22h51M31 3v43M18 3v43M44 3v43" stroke="#282237" strokeWidth="2.4"/>
   {i===1&&<path d="M5 43V16l9 11 1 17zm49-29-9 14v16h9Z" fill="#803f3d"/>}
   <path d="M-2 49h63v3H-2Z" fill="#906469"/>
  </g>)}
  <path d="M318 121h239v17H318Zm-3 17h250v145H315Z" fill="#28263a"/>
  <path d="M322 138h227v139H322Z" fill="#593d42"/>
  <path fill="#402a33" d="M331 177h205v99H331Z"/>
  <path fill={`url(#${uid}glass)`} d="M336 182h195v87H336Z"/>
  <Counter/>
  <path fill="#302131" d="M335 181h4v93h-4zm44 0h5v92h-5zm60 0h4v89h-4zm43 0h4v89h-4zm45 0h4v92h-4zM384 251h144v5H384Zm-45-11h40v35h-40Z"/>
  <path fill="#5b3d3e" d="M342 244h33v24h-33Z"/>
  <path d="M373 224v13" stroke="#754335" strokeWidth="2.5"/>
  <path d="M345 221h22v10h-22z" fill="#335557"/><path stroke="#ffc985" strokeWidth="1.6" d="M349 225h13m-11 3h9"/>
  <path stroke="#fff2c1" strokeWidth="3" opacity=".23" d="M346 237l21-42m23 42 23-44m76 53 29-58"/>
  <path d="M318 156h234l12 22H306Z" fill="#ab4d3c"/>
  {Array.from({length:11},(_,i)=><path key={i} fill="#f3ba7b" d={`M${322+i*22} 156h10l${(i-5)*2} 22h-11Z`}/>)}
  <path fill="#5b3035" d="M306 178h258v6H306Z"/>
  <path fill="#271f33" d="M362 117h146v38H362Z"/>
  <rect x="365" y="120" width="140" height="32" fill="#244347" stroke="#e6a763" strokeWidth="1.5"/>
  {/* Hand-lettered MONO sign and the café cup. */}
  <g transform="translate(380 127)" stroke="#ffe8af" fill="none" strokeWidth="3.3">
   <path d="M0 18V0l8 11 8-11v18M25 0h11l2 2v14l-2 2H25l-2-2V2ZM45 18V0l15 18V0M69 0h11l2 2v14l-2 2H69l-2-2V2Z"/>
   <path d="M95 6h13v7l-3 3h-7l-3-3zM108 7h4v5h-4M93 19h17" strokeWidth="2"/>
   <path d="M99 3q3-2 0-6m5 6q3-2 0-6" strokeWidth="1.5" className={styles.steam}/>
  </g>
  <path d="M308 277h248v6H308Zm12-12h11v12h-11Zm215-1h19v12h-19Z" fill="#a06b53"/>
  <path d="M315 265l-7-16 10 3 2-15 7 16 10-5-5 17Zm215 0-8-14 10 2-5-13 12 6 2-19 8 14 12-10-3 16 8 1-15 17Z" fill="#244342"/>
  <path d="M542 252l2-11m6 7 5-10m-231 23-4-11" stroke="#77a275" strokeWidth="2"/>
 </g>;
}

function Canal({uid}:{uid:string}){
 return <g>
  <path d="M0 221h640v58H0Z" fill={`url(#${uid}water)`}/>
  <path fill="#17263d" opacity=".7" d="M7 221h12v18H7Zm66 0h9v9h-9Zm70 0h9v21h-9Zm70 0h9v19h-9Zm70 0h9v21h-9Z"/>
  <g className={styles.glints}>
   {[21,57,90,122,193,237,261,606].map((x,i)=>
    <path key={x} transform={`translate(${x} 223)`} stroke={i%3?'#88adbe':'#f8b879'} opacity={i%3?'.52':'.82'}
     strokeWidth={i%2?'1.4':'.9'} d={`M0 0h6m-10 3h18m-14 3h7m-1 3h6m-18 3h11${i%2?'':'m-2 3h13m-12 4h4m-8 4h14'}`}/>)}
  </g>
  <path fill="none" stroke="#90b4bf" opacity=".38" d="M0 235h28m20 12h27m101-17h10m2 12h24m3 0h9m22-5h31m279-2h67"/>
  <path fill="#131e30" d="M0 247h640v3H0Zm0 12h640v1H0Zm0 7h640v1H0Z"/>
  {[9,61,113,165,217,269,582,634].map(x=><path key={x} d={`M${x} 245h4v32h-4Z`} fill="#111c2e"/>)}
  <path stroke="#748597" d="M0 247h640"/>
 </g>;
}

function Street({uid}:{uid:string}){
 return <g>
  <path fill="#44516a" d="M0 273h640v87H0Z"/>
  <path stroke="#2a334c" fill="none" d="M0 281h640M0 296h640M187 273l-13 26m74-26-8 26m98-26 5 26m90-26 17 26m83-26 23 26m35-26 35 26"/>
  <path fill="#272b43" d="M0 299h640v61H0Z"/>
  <path fill={`url(#${uid}pool)`} d="M0 274h640v86H0Z"/>
  <path fill="#24283e" d="M0 299h640v6H0Z"/>
  <path d="M0 299h640" stroke="#c99784" strokeDasharray="40 1 13 1 36 2" opacity=".69" strokeWidth="1.8"/>
  <path d="M0 314h640" stroke="#764e55" opacity=".86" strokeWidth="3"/>
  <path d="M0 345h640" stroke="#69728b" strokeWidth="4" strokeDasharray="99 62" opacity=".64"/>
  <path fill="#7d5560" d="M289 309h201l29 4-116 3h122l7 3h-45l-6 4 75-1-27 5-151-1 46-4-101-3 28-2z"/>
  <path stroke="#eda46d" opacity=".84" d="M342 312h51m5 1h58m9-3h6m-66 5h14m22 2h50m-129 1h32m56 4h33m3 0h12m-38 2h46"/>
  <path stroke="#e9a174" strokeWidth="1.3" opacity=".48" d="M336 330h120m10-1h36m3 0h28m-122 4h132m-113 5h32m7 0h12m-89 10h102m10 0h37"/>
  <path fill="#30354c" d="M0 318h83l5-4h106l6 7H95l-6 3H0z"/>
  <path stroke="#a4b0c2" opacity=".44" strokeDasharray="9 3 20 6 16 3" d="M6 321h87m5-4h86m-31 12h103"/>
 </g>;
}

function Cat(){
 return <g transform="translate(390 292)">
  <ellipse cx="1" cy="0" rx="23" ry="2.1" fill="#392d39" opacity=".65"/>
  <path d="M5-1q17 4 20-3" fill="none" stroke="#191b2c" strokeLinecap="round" strokeWidth="3" className={styles.tail}/>
  <path fill="#191b2c" d="M-7 0v-3l2-2v-8l-4-4v-8l5 5h6l5-5v9l-4 4 5 8v4Z"/>
  <path fill="#ebb073" d="M-4-11l5 1-4 4v5h-2zM-7-17h2v1h-2zm7 0h2v1H0z"/>
 </g>;
}

// Keep the same illustration in the reward preview and on the desktop.
export const LastLight=memo(function LastLight(){
 const uid=useId();
 return <svg className={styles.scene} aria-hidden="true" viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice">
  <defs>
   <linearGradient id={uid+'sky'} x2="0" y2="1">
    <stop stopColor="#141d39"/><stop offset=".42" stopColor="#343c64"/><stop offset=".78" stopColor="#a26d79"/><stop offset="1" stopColor="#f8ad74"/>
   </linearGradient>
   <linearGradient id={uid+'water'} x2="0" y2="1">
    <stop stopColor="#334b62"/><stop offset="1" stopColor="#1d273e"/>
   </linearGradient>
   <linearGradient id={uid+'glass'} x2="0" y2="1">
    <stop stopColor="#cb6b42"/><stop offset=".41" stopColor="#ffd18c"/><stop offset=".76" stopColor="#ef995b"/><stop offset="1" stopColor="#8f4b3b"/>
   </linearGradient>
   <radialGradient id={uid+'pool'} cx=".68" cy=".2" r=".39" gradientTransform="matrix(.62 0 0 1 .26 0)">
    <stop stopColor="#f3b478" stopOpacity=".86"/><stop offset="1" stopColor="#bd735d" stopOpacity="0"/>
   </radialGradient>
   <radialGradient id={uid+'halo'}>
    <stop stopColor="#ffe3a1" stopOpacity=".48"/><stop offset="1" stopColor="#ffe09e" stopOpacity="0"/>
   </radialGradient>
   <linearGradient id={uid+'shade'}>
    <stop stopColor="#071328" stopOpacity=".79"/><stop offset=".32" stopColor="#071328" stopOpacity="0"/><stop offset=".79" stopColor="#071328" stopOpacity="0"/><stop offset="1" stopColor="#071328" stopOpacity=".59"/>
   </linearGradient>
  </defs>
  <path d="M0 0h640v222H0Z" fill={`url(#${uid}sky)`}/>
  <circle cx="221" cy="56" r="41" opacity=".51" fill={`url(#${uid}halo)`}/>
  <path fill="#fff0bc" d="M226 40a16 16 0 1 0 11 22 17 17 0 0 1-11-22Z"/>
  <path d="M107 25h2m64-8h1m65 4h1m76 2h1m-42 23h2m11-15h1M61 42h1m25-2h2m28 26h1m19-9h1m119 4h1m141-38h2m7 15h1m146-16h1m26 12h2m18-17h1" stroke="#fce3b1" strokeWidth="1.5"/>
  <path fill="#e19886" opacity=".35" d="M33 74h46l20-4h29l5 2h31l-60 4H47zm146 9h24l13-3h40l9 3h18l-15 3h-64Zm77-38h17l9-3h25l23 4h-69z"/>
  <Skyline/>
  <Canal uid={uid}/>
  <Street uid={uid}/>
  <path d="M0 21q128 40 306-5 158 46 334 16M0 28q107 36 306-12 184 58 334 22" fill="none" stroke="#141d31" strokeWidth="1.2"/>
  <path d="M565 152h75v127h-75z" fill="#1d2537"/>
  <path d="M568 171h69v62h-69z" fill="#3c3948"/>
  <path d="M571 175h67v3h-67zm10 4h3v91h-3z" fill="#1d2436"/>
  <path stroke="#c98261" strokeWidth="2" strokeDasharray="9 6" d="M586 185h55"/>
  <path fill="#171e30" d="M302 7h5v274h-5Zm-11 8h28v3h-28Zm-2 16h32v3h-32Z"/>
  <path d="M295 12v5m20-5v5m-25 11v5m26-5v5" stroke="#90808c" strokeWidth="2"/>
  <Storefront uid={uid}/>
  <Bicycle/>
  <Cat/>
  <path d="M238 283h-11v-6h3V151h4v126h4zm-4-129h-23v-4h23zm-25 1h8l5 4h-18Z" fill="#152136"/>
  <circle cx="213" cy="162" r="26" fill={`url(#${uid}halo)`}/>
  <path fill="#ffe6a5" d="M205 159h16l-2 4h-12Z"/>
  <path d="M0 0h640v360H0Z" fill={`url(#${uid}shade)`}/>
 </svg>;
});
