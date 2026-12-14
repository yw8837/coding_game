'use client';
import {useMemo} from 'react';
import {useLanguage} from '@/lib/game/i18n';
import {localizedCopy} from '@/lib/game/zh';
import {deliveredWork} from '@/lib/game/neighborhood-followthrough';
import type {GameState} from '@/lib/game/engine';
import './neighborhood-followthrough.css';

export function ProjectStarter({state,value,onChange}:{state:GameState;value:'custom'|'delivered';onChange:(value:'custom'|'delivered')=>void}){
 const language=useLanguage(),tr=(ko:string,en:string,ja:string,zh:string)=>localizedCopy(ko,en,ja,zh)[language],works=useMemo(()=>deliveredWork(state).slice(0,12),[state]);
 return <fieldset className="project-starter" data-testid="project-starter"><legend>{tr('처음 담을 내용','Starting content','最初に載せる内容','起始内容')}</legend>
  <label><input type="radio" name="project-starter" checked={value==='custom'} onChange={()=>onChange('custom')}/><span><strong>{tr('내 아이디어로 시작 (추천)','Start with my own idea (Recommended)','自分のアイデアで始める（おすすめ）','从自己的想法开始（推荐）')}</strong><small>{tr('소개·여행·작품집 등 주제를 자유롭게 정해요. 내용은 직접 작성합니다.','Choose any topic: a journal, a guide or a portfolio. Write the content yourself.','紹介・旅・作品集など題材は自由。内容を自分で書きます。','自由选择日记、指南、作品集等主题，自己撰写内容。')}</small></span></label>
  {works.length>0&&<label><input type="radio" name="project-starter" data-testid="project-starter-delivered" checked={value==='delivered'} onChange={()=>onChange('delivered')}/><span><strong>{tr('전달한 작업을 재료로 쓰기','Use my delivered work','提出した仕事を素材にする','使用已交付的成果')}</strong><small>{tr('해결한 결과를 편집 가능한 글과 목록으로 복사해요. 웹앱에서는 검색·분류할 수 있어요. 제목과 설명은 내 말로 다듬으세요.','Copy solved results into editable text and items. Web apps can search and filter them. Give the project your own title and descriptions.','解決した結果を編集できる文章と一覧にコピー。ウェブアプリでは検索・分類できます。タイトルと説明を自分の言葉にしましょう。','把修复结果复制成可编辑的文字和列表。网页应用可搜索和筛选这些内容。请自行取名并修改介绍。')}</small></span></label>}
  {value==='delivered'&&<ul data-testid="project-starter-preview">{works.map(({job})=><li key={job.id}>{job.client[language]} · {job.title[language]}</li>)}</ul>}
 </fieldset>;
}
