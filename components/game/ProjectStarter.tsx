'use client';
import {useLanguage} from '@/lib/game/i18n';
import {localizedCopy} from '@/lib/game/zh';
import {defaultPortfolioJobs,PORTFOLIO_LIMIT,type DeliveredWork} from '@/lib/game/neighborhood-followthrough';
import './neighborhood-followthrough.css';

type Props={
 works:readonly DeliveredWork[];
 value:'custom'|'delivered';
 onChange:(value:'custom'|'delivered')=>void;
 selected:readonly string[];
 onSelect:(ids:string[])=>void;
};
export function ProjectStarter({works,value,onChange,selected,onSelect}:Props){
 const language=useLanguage(),tr=(ko:string,en:string,ja:string,zh:string)=>localizedCopy(ko,en,ja,zh)[language];
 return <fieldset className="project-starter" data-testid="project-starter"><legend>{tr('처음 담을 내용','Starting content','最初に載せる内容','起始内容')}</legend>
  <label><input type="radio" name="project-starter" checked={value==='custom'} onChange={()=>onChange('custom')}/><span><strong>{tr('내 아이디어로 시작 (추천)','Start with my own idea (Recommended)','自分のアイデアで始める（おすすめ）','从自己的想法开始（推荐）')}</strong><small>{tr('소개·여행·작품집 등 주제를 자유롭게 정해요. 내용은 직접 작성합니다.','Choose any topic: a journal, a guide or a portfolio. Write the content yourself.','紹介・旅・作品集など題材は自由。内容を自分で書きます。','自由选择日记、指南、作品集等主题，自己撰写内容。')}</small></span></label>
  {works.length>0&&<label><input type="radio" name="project-starter" data-testid="project-starter-delivered" checked={value==='delivered'} onChange={()=>onChange('delivered')}/><span><strong>{tr('전달한 작업을 재료로 쓰기','Use my delivered work','提出した仕事を素材にする','使用已交付的成果')}</strong><small>{tr('해결한 결과를 편집 가능한 글과 목록으로 복사해요. 웹앱에서는 검색·분류할 수 있어요. 제목과 설명은 내 말로 다듬으세요.','Copy solved results into editable text and items. Web apps can search and filter them. Give the project your own title and descriptions.','解決した結果を編集できる文章と一覧にコピー。ウェブアプリでは検索・分類できます。タイトルと説明を自分の言葉にしましょう。','把修复结果复制成可编辑的文字和列表。网页应用可搜索和筛选这些内容。请自行取名并修改介绍。')}</small></span></label>}
  {value==='delivered'&&<details className="portfolio-picker" data-testid="project-starter-preview">
   <summary data-testid="portfolio-toggle">
    {tr('담을 작업 고르기','Choose work to include','載せる仕事を選ぶ','选择要展示的成果')}
    <span role="status" data-testid="portfolio-count">{selected.length} / {PORTFOLIO_LIMIT}</span>
   </summary>
   <p>{tr('체크한 순서로 담겨요. 다른 작업을 넣으려면 하나를 빼고 골라 보세요.',
    'Items appear in the order you select them. To swap a job, uncheck it and pick another.',
    '選んだ順に並びます。入れ替えるときは、チェックを外してから別の仕事を選びます。',
    '按勾选顺序排列。想换一项时，先取消勾选，再选另一项。')}</p>
   <div className="portfolio-actions">
    <button className="outline-button small" data-testid="portfolio-reset" type="button" onClick={()=>onSelect(defaultPortfolioJobs(works))}>
     {tr('구역별로 고르게 담기','Balance districts','各エリアから均等に選ぶ','均衡选取各区的成果')}
    </button>
    <button className="outline-button small" data-testid="portfolio-clear" type="button" disabled={!selected.length} onClick={()=>onSelect([])}>
     {tr('선택 해제','Clear selection','選択を解除','清除选择')}
    </button>
   </div>
   {[1,2,3].map(district=>{
    const group=works.filter(({job})=>job.act===district);
    if(!group.length)return null;
    return <fieldset key={district} data-testid={'portfolio-district-'+district}>
     <legend>{tr(district+'구역','District '+district,'エリア'+district,'第'+district+'区')}</legend>
     <div className="portfolio-jobs">
      {group.map(({job})=>{
       const index=selected.indexOf(job.id),checked=index>=0;
       return <label key={job.id}>
        <input data-testid={'portfolio-job-'+job.id} type="checkbox" checked={checked} disabled={!checked&&selected.length>=PORTFOLIO_LIMIT}
         onChange={()=>onSelect(checked?selected.filter(id=>id!==job.id):[...selected,job.id])}/>
        <span><strong>{checked&&<b>{index+1}. </b>}{job.client[language].split(' · ').at(-1)}</strong>
         <span data-testid={'portfolio-title-'+job.id}>{job.title[language]}</span></span>
       </label>;
      })}
     </div>
    </fieldset>;
   })}
  </details>}
  {value==='delivered'&&!selected.length&&<p role="status">{tr(
   '작업을 한 개 이상 고르거나 내 아이디어로 시작하세요.',
   'Select at least one job, or start with your own idea.',
   '仕事を1つ以上選ぶか、自分のアイデアで始めましょう。',
   '请至少选择一项成果，或从自己的想法开始。'
  )}</p>}
 </fieldset>;
}
