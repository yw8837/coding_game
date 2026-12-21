'use client';

import {useState} from 'react';
import {useLanguage} from '@/lib/game/i18n';
import type {CoachStage} from '@/lib/game/coach';
import type {Language} from '@/lib/game/translations';
import {localizedCopy} from '@/lib/game/zh';

// A separate ticket booth, with no access to the player's editor or save actions.
function demonstration(stage:CoachStage,lang:Language,changed:boolean) {
  const tr=(ko:string,en:string,ja:string,zh:string)=>localizedCopy(ko,en,ja,zh)[lang];
  switch(stage){
    case 'sign': {
      const name=changed?tr('달빛 극장','Moon Cinema','月の映画館','月光影院'):tr('별빛 극장','Star Cinema','星の映画館','星光影院');
      return {code:'<h1>'+name+'</h1>', result:name, action:tr('이름 바꾸기','Change the name','名前を変える','换个名字')};
    }
    case 'size': {
      const width=changed?600:300;
      const share=50;
      return {code:'width: '+share+'%;', result:width+'px → '+(width*share/100)+'px',
        frame:{width,share},
        action:changed?tr('좁은 창','Narrow frame','枠を狭く','缩小窗口'):tr('넓은 창','Wider frame','枠を広く','放大窗口')};
    }
    case 'rule': {
      const rows=changed?3:2, seats=4;
      const total=rows*seats;
      return {code:'return rows * seats;', result:rows+' × '+seats+' = '+total,
        seating:{rows,seats},
        action:changed?tr('한 줄 빼기','Remove a row','1列減らす','减少一排'):tr('한 줄 더','Add a row','1列増やす','增加一排')};
    }
    case 'route': {
      const path=changed?'/shows':'/show';
      return {code:'PATH = "'+path+'"', result:'GET /shows → '+(path==='/shows'?200:404),
        action:changed?tr('s 빼기','Remove s','s を外す','去掉 s'):tr('s 붙이기','Add s','s を付ける','加上 s')};
    }
    case 'keep': {
      return {code:'if paid: print(ticket)', result:changed?tr('발권 완료','Ticket printed','発券済み','已出票'):tr('표 없음','No ticket','未発券','未出票'),
        action:changed?tr('결제 취소','Cancel payment','支払いを取り消す','取消付款'):tr('결제하기','Pay for a seat','支払う','付款'), input:changed?'paid = True':'paid = False'};
    }
    default: return null;
  }
}

export function CinemaExample({stage}:{stage:CoachStage}){
  const lang=useLanguage();
  const [changed,setChanged]=useState(false);
  const sample=demonstration(stage,lang,changed);
  if(!sample)return null;
  return <div className="cinema-example" data-testid="cinema-example" data-experiment={stage}>
    <div className="example-script">
      <small>{localizedCopy('동네 극장 예시','Cinema example','映画館の例','影院示例')[lang]}</small>
      <code>{sample.code}</code>
      {sample.input&&<code>{sample.input}</code>}
    </div>
    <output aria-live="polite" aria-atomic="true">
      {sample.seating&&<span aria-hidden="true" className="cinema-seats" data-testid="cinema-seats"
        style={{gridTemplateColumns:'repeat('+sample.seating.seats+', 1fr)'}}>
        {Array.from({length:sample.seating.rows*sample.seating.seats},(_,index)=><i key={index}/>)}
      </span>}
      {sample.frame&&<span aria-hidden="true" className="cinema-scale">
        <span className="cinema-frame" data-testid="cinema-frame" style={{width:sample.frame.width/6+'%'}}>
          <i style={{width:sample.frame.share+'%'}}/>
        </span>
      </span>}
      <b key={String(changed)}>{sample.result}</b>
    </output>
    <button className="outline-button small" type="button" data-testid="cinema-change"
      onClick={()=>setChanged(value=>!value)}>{sample.action}</button>
  </div>;
}
