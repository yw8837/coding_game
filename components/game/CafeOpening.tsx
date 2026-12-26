'use client';

import {ArrowRight,FolderOpen,TerminalSquare} from 'lucide-react';
import {useLanguage} from '@/lib/game/i18n';
import {localizedCopy} from '@/lib/game/zh';
import type {Files} from '@/lib/game/engine';
import {CharacterPortrait} from './StoryArt';
import {CafePhone} from './CafePhone';
import styles from './CafeOpening.module.css';

type Props={
 files:Files;
 initial:boolean;
 request:string;
 onSetup:()=>void;
 onManual:()=>void;
 onInvestigate:(part:'sign'|'size')=>void;
};

/** Opening files is optional help. Inspecting the customer's screen never edits those files. */
export function CafeOpening({files,initial,request,onSetup,onManual,onInvestigate}:Props){
 const lang=useLanguage();
 const tr=(ko:string,en:string,ja:string,zh:string)=>localizedCopy(ko,en,ja,zh)[lang];
 return <div className={'coach-layout '+styles.opening}>
  <div className={'coach-play '+styles.evidence}>
   <CafePhone files={files} initial={initial} investigate={initial?undefined:onInvestigate}/>
  </div>
  <section className={styles.case} aria-label={tr('지우와의 대화','Chat with Jiwoo','ジウとの会話','与智友的对话')}>
   <div className={styles.message}>
    <CharacterPortrait name="지우"/>
    <div><strong>{tr('지우 · 모노 카페','Jiwoo · Mono Cafe','ジウ · モノカフェ','智友 · 莫诺咖啡馆')}</strong>
     <p data-testid="coach-request" role="status">{request}</p>
    </div>
   </div>
   <div className={styles.actions} data-coach-next>
    {initial?<><p data-testid="coach-goal">
     {tr('카페 파일을 가져오면 고장 난 곳을 직접 고칠 수 있어요.','Get a working copy of the café site so you can make the repairs.','カフェのファイルを手元に用意したら、自分で直せます。','先取得咖啡馆网站的副本，再动手修复。')}
    </p>
    <button type="button" className={styles.start} data-testid="coach-prepare" onClick={onSetup}>
     <FolderOpen aria-hidden="true"/><span>
      <b>{tr('민서와 파일 열기','Open files with Minseo','ミンソとファイルを開く','和敏瑞一起打开文件')}</b>
      <small>{tr('준비만 맡기고 수정은 내가 할게요.','Minseo handles setup. You fix the site.','準備はお任せ。修正は自分の手で。','让敏瑞准备环境，网站由我来修。')}</small>
     </span><ArrowRight aria-hidden="true"/>
    </button>
    <button type="button" data-testid="coach-manual-setup" onClick={onManual}>
     <TerminalSquare aria-hidden="true"/><span>
      <b>{tr('터미널로 직접 준비하기','Use the terminal myself','ターミナルで自分で準備する','自己在终端中准备')}</b>
      <small>{tr('복제, 설치, 실행을 연습할 수 있어요.','Practice cloning, installing and launching.','複製・インストール・起動を練習しよう。','练习克隆、安装和启动。')}</small>
     </span><ArrowRight aria-hidden="true"/>
    </button></>:<><p data-testid="coach-goal">
     {tr('어디부터 고칠까요? 손님 화면을 짚거나 아래에서 골라요.','Where would you start? Pick a spot on the phone or a file below.','どこから直す？ スマホの画面か、下のファイルを選んでみよう。','想先修哪里？可以点手机上的位置，也可以选择下面的文件。')}
    </p>
    <button type="button" data-testid="coach-inspect" onClick={()=>onInvestigate('sign')}>
     <em aria-hidden="true">A</em><span>
      <b>{tr('가게 이름 조사하기','Inspect the shop name','店名を調べる','检查店名')}</b>
      <small><code>index.html</code> · {tr('화면에 쓸 글','Page text','画面に出す文字','页面文字')}</small>
     </span><ArrowRight aria-hidden="true"/>
    </button>
    <button type="button" data-testid="coach-inspect-menu" onClick={()=>onInvestigate('size')}>
     <em aria-hidden="true">B</em><span>
      <b>{tr('메뉴가 잘리는 곳 조사하기','Inspect the menu edge','メニューの端を調べる','检查菜单边缘')}</b>
      <small><code>style.css</code> · {tr('크기와 배치','Size and layout','大きさと配置','大小与布局')}</small>
     </span><ArrowRight aria-hidden="true"/>
    </button></>}
   </div>
  </section>
 </div>;
}
