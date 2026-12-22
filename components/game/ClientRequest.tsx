'use client';
import {ArrowRight,Check} from 'lucide-react';
import {useLanguage} from '@/lib/game/i18n';
import {localizedCopy} from '@/lib/game/zh';
import {clientRequest} from '@/lib/game/client-request';
import type {GameProps} from './types';
import styles from './ClientRequest.module.css';

type Props=Pick<GameProps,'state'|'edition'|'onOpen'|'onWorkContext'>&{delivery:string;client:string};

export function ClientRequest({state,delivery,client,edition,onOpen,onWorkContext}:Props){
 const language=useLanguage();
 const tr=(ko:string,en:string,ja:string,zh:string)=>localizedCopy(ko,en,ja,zh)[language];
 const link=edition==='demo'?null:clientRequest(state,delivery);
 if(!link||!onWorkContext)return null;
 const {app,context,title,status,thanks}=link;
 const tool=app==='challenges'?'JavaScript':app==='python'?'Python':'SQL';
 const action=status==='completed'?tr('완료','Done','完了','完成'):status==='in-progress'
  ?tr('이어서 작업','Resume','続きから','继续')
  :tr('요청 읽기','Read request','依頼を読む','查看委托');
 return <section className={styles.request} data-testid="client-request" data-client-job={context.id} data-status={status}>
  <div>
   <small>{tr('선택 의뢰','Optional job','寄り道の依頼','可选委托')} · {client} · <b>{tool}</b></small>
   <strong>{title[language]}</strong>
   {status==='completed'&&<p>{thanks[language]}</p>}
  </div>
  {status==='completed'?<span><Check size={15} aria-hidden="true"/> {action}</span>:
   <button className="outline-button" type="button" onClick={()=>{onWorkContext(context);onOpen(app);}}>
    {action} <ArrowRight size={15} aria-hidden="true"/>
   </button>}
 </section>;
}
