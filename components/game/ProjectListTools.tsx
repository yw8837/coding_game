'use client';
import {useState} from 'react';
import {CAREER_JOBS} from '@/lib/game/career-content';
import {useLanguage} from '@/lib/game/i18n';
import {localizedCopy} from '@/lib/game/zh';
import {parseReleaseProduct} from '@/lib/game/release-product';
import {applyListRules,listTools,listToolSource,withListRules,type ListRules,type ListTool} from '@/lib/game/project-list';
import type {AuthoredFormat} from '@/lib/game/release-authored';
import './project-list-tools.css';

type Props={
 source:string;
 completed:readonly string[];
 format:AuthoredFormat;
 catalog:boolean;
 onApply:(source:string)=>void;
 onPlace:()=>void;
};

export function ProjectListTools(props:Props){
 const language=useLanguage();
 const [open,setOpen]=useState(false);
 return <details className="project-list-tools" onToggle={event=>setOpen(event.currentTarget.open)}>
  <summary data-testid="project-list-toggle">{localizedCopy(
   '동네에서 배운 기능으로 목록 만들기','Use skills from your jobs on this list',
   '町で覚えた技をリストに使う','用委托中学到的技巧整理列表'
  )[language]}</summary>
  {open&&<ListEditor key={props.source} {...props}/>}
 </details>;
}

function ListEditor({source,completed,format,catalog,onApply,onPlace}:Props){
 const lang=useLanguage();
 const tr=(ko:string,en:string,ja:string,zh:string)=>localizedCopy(ko,en,ja,zh)[lang];
 const parsed=parseReleaseProduct(source);
 const original=parsed.listRules??{};
 const [rules,setRules]=useState<ListRules>(original);
 if(!parsed.present||!parsed.valid)return <p role="status">{tr(
  '먼저 project.json의 형식을 확인하세요. listRules에는 조건을 두 개까지 쓸 수 있어요.',
  'Check project.json first. Put at most two rules in listRules.',
  '先に project.json の書式を確認。listRules に書ける条件は2つまでです。',
  '请先检查 project.json。listRules 最多可写两条规则。'
 )}</p>;
 const items=parsed.product.items;
 const offered=listTools(completed);
 const origin=(tool:ListTool)=>{
  const id=listToolSource(tool,completed);
  return CAREER_JOBS.find(job=>job.id===id)?.client[lang].split(' · ').at(-1)??'';
 };
 const keys=Object.keys(rules);
 const used=keys.length;
 const canEdit=(key:keyof ListRules)=>used<2||!!rules[key];
 const change=(key:keyof ListRules,value?:string|number|true)=>{
  const draft={...rules};
  if(value===undefined||value==='')delete draft[key];
  else Object.assign(draft,{[key]:value});
  setRules(draft);
 };
 const choices=Array.from(new Set(items.map(item=>item.category).filter(Boolean)));
 const matches=applyListRules(items,rules,JSON.parse(source).language);
 const next=withListRules(source,rules);
 const changed=JSON.stringify(original)!==JSON.stringify(rules);
 const missingSlot=format==='website'&&!catalog;
 const sortOptions=(['name','category'] as const).filter(key=>offered.includes(key)||rules.sortBy===key);
 const title=tr('선택한 기능','Selected skills','選んだ技','已选技巧');
 const nothing=tr('그대로','Keep all','そのまま','保留全部');
 return <div className="project-list-body" data-testid="project-list-tools">
  <p>{tr('어떤 항목을 먼저 보여 줄까요? 원본은 남겨 두고, 공개할 목록만 바꿔요.',
   'What should visitors see first? Change the published list while keeping all your source items.',
   '何を先に見せたい？ 元のデータを残して、公開する一覧だけを変えます。',
   '想让访客先看到什么？保留原始数据，只调整对外展示的列表。')}</p>
  {!items.length?<p>{tr(
   '아래 items에 name, detail, category를 채워 보세요. 작성 힌트에 예시가 있어요.',
   'Add a name, detail and category to items below. The writing hint has an example.',
   '下の items に name、detail、category を追加。書き方のヒントに例があります。',
   '请在下方的 items 中填写 name、detail 和 category。写作提示里有示例。'
  )}</p>:<>
   <strong>{title} · {used} / 2</strong>
   {(offered.includes('onlyCategory')||rules.onlyCategory)&&<label>
    <span>{tr('이 분류만','Only this category','この分類だけ','只展示此分类')} <small>{origin('onlyCategory')}</small></span>
    <select data-testid="list-category" disabled={!canEdit('onlyCategory')||(!choices.length&&!rules.onlyCategory)} value={rules.onlyCategory??''} onChange={e=>change('onlyCategory',e.target.value)}>
     <option value="">{nothing}</option>
     {rules.onlyCategory&&!choices.includes(rules.onlyCategory)&&<option disabled value={rules.onlyCategory}>{rules.onlyCategory}</option>}
     {choices.map(category=><option key={category} value={category}>{category}</option>)}
    </select>
   </label>}
   {(offered.includes('uniqueNames')||rules.uniqueNames)&&<label>
    <span>{tr('같은 이름은 첫 항목만','First of each name','同名なら先頭だけ','重名只留第一项')} <small>{origin('uniqueNames')}</small></span>
    <input type="checkbox" data-testid="list-unique" checked={!!rules.uniqueNames} disabled={!canEdit('uniqueNames')} onChange={e=>change('uniqueNames',e.target.checked?true:undefined)}/>
   </label>}
   {(offered.includes('last')||rules.last)&&<label>
    <span>{tr('마지막 N개','Keep last N items','末尾から残す件数','保留末尾几项')} <small>{origin('last')}</small></span>
    <select data-testid="list-last" disabled={!canEdit('last')} value={rules.last??''} onChange={e=>change('last',Number(e.target.value)||undefined)}>
     <option value="">{nothing}</option>
     {Array.from({length:Math.max(items.length,rules.last??0)},(_,i)=><option key={i+1} value={i+1}>{i+1}</option>)}
    </select>
   </label>}
   {sortOptions.length>0&&<label>
    <span>{tr('마지막으로 정렬','Then sort by','最後に並べ替え','最后排序')}</span>
    <select data-testid="list-sort" disabled={!canEdit('sortBy')} value={rules.sortBy??''} onChange={e=>change('sortBy',e.target.value)}>
     <option value="">{tr('입력 순서','Entry order','入力順','输入顺序')}</option>
     {sortOptions.map(key=><option key={key} value={key}>
      {key==='name'?tr('이름순','Name','名前順','按名称'):tr('분류순','Category','分類順','按分类')}{origin(key)?' · '+origin(key):''}
     </option>)}
    </select>
   </label>}
   <div className="project-list-result" role="status" data-testid="list-result">
    <strong>{tr('공개할 목록','For visitors','公開する一覧','将要展示')} · {matches.length} / {items.length}</strong>
    <span>{matches.slice(0,3).map(item=>item.name).join(' → ')}{matches.length>3?' …':''}</span>
    {!matches.length&&<span>{tr('표시할 항목이 없어요. 분류를 다시 골라 보세요.','No matches. Try another category.','該当なし。分類を選び直してください。','没有匹配项，请更换分类。')}</span>}
    {!!used&&<code>{JSON.stringify(rules)}</code>}
   </div>
  </>}
  {missingSlot&&items.length>0&&<p>{tr(
   '웹사이트에서 목록을 펼칠 자리가 필요해요. index.html에 이 태그를 넣으세요.',
   'Give your list a place on the page. Add this tag in index.html.',
   '一覧の表示場所を決めます。index.html にこのタグを置きましょう。',
   '请在 index.html 想放列表的位置加入这个标签。'
  )} <code>{'<section data-app="catalog"></section>'}</code> <button type="button" className="outline-button small" data-testid="project-list-place" onClick={onPlace}>{tr('HTML 위치 찾기','Find a spot in HTML','HTML の位置を探す','定位 HTML')}</button></p>}
  <div className="project-list-actions">
   <button className="primary-button small" data-testid="project-list-apply" type="button" disabled={!changed||!next||!!used&&(!matches.length||missingSlot)} onClick={()=>{if(next)onApply(next);}}>
    {tr('project.json에 반영','Write to project.json','project.json に反映','写入 project.json')}
   </button>
   <button className="outline-button small" data-testid="project-list-clear" type="button" disabled={!used} onClick={()=>setRules({})}>
    {tr('선택 해제','Clear selection','選択を解除','清除选择')}
   </button>
  </div>
 </div>;
}
