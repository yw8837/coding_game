import type {ReleaseItem} from './release-product.ts';

/** The game compiles these data transforms before export. No player script is run. */
export type ListRules={
 onlyCategory?:string;
 uniqueNames?:true;
 last?:number;
 sortBy?:'name'|'category';
};
export type ListTool='name'|'category'|'onlyCategory'|'uniqueNames'|'last';

const learned:ReadonlyArray<readonly [ListTool,string[]]>=[
 ['onlyCategory',['market-filter','festival-report']],
 ['uniqueNames',['contacts-clean']],
 ['last',['archive-backup']],
 ['name',['school-sort']],
 ['category',['transit-logs']]
];

export function listToolSource(tool:ListTool,delivered:readonly string[]):string|undefined{
 return learned.find(([name])=>tool===name)?.[1].find(id=>delivered.includes(id));
}

export function listTools(delivered:readonly string[]):ListTool[]{
 return learned.filter(([,jobs])=>jobs.some(id=>delivered.includes(id))).map(([tool])=>tool);
}

export function validListRules(value:unknown):value is ListRules{
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 const entries=Object.entries(value);
 return entries.length>0&&entries.length<=2&&entries.every(([key,v])=>{
  switch(key){
   case 'onlyCategory':return typeof v==='string'&&v!==''&&v===v.trim()&&Array.from(v).length<=32&&!/[\x00-\x1f\x7f]/.test(v);
   case 'uniqueNames':return v===true;
   case 'last':return Number.isInteger(v)&&v>=1&&v<=12;
   case 'sortBy':return v==='name'||v==='category';
   default:return false;
  }
 });
}

/** Filter, keep the first name, keep the tail, then sort. Editing never discards a source row. */
export function applyListRules(items:readonly ReleaseItem[],rules:ListRules,language:string):ReleaseItem[]{
 let rows=items.filter(item=>!rules.onlyCategory||rules.onlyCategory===item.category);
 const locale=['ko','en','ja','zh'].includes(language)?language:'en';
 if(rules.uniqueNames){
  const seen=new Set<string>();
  rows=rows.filter(({name})=>{
   const key=name.trim().normalize('NFC').toLocaleLowerCase(locale);
   if(seen.has(key))return false;
   seen.add(key);
   return true;
  });
 }
 if(rules.last)rows=rows.slice(-rules.last);
 const key=rules.sortBy;
 if(key){
  const sort=new Intl.Collator(locale,{numeric:true,sensitivity:'base'});
  rows.sort((a,b)=>sort.compare(a[key],b[key]));
 }
 return rows;
}

/** An explicit editor action. Only project.json changes, as one undoable edit. */
export function withListRules(source:string,rules:ListRules):string|null{
 if(source.length>20000)return null;
 try{
  const data=JSON.parse(source);
  if(!data||!['website','webapp'].includes(data.format)||data.version!==1||!Array.isArray(data.items))return null;
  if(!Object.keys(rules).length)delete data.listRules;
  else if(validListRules(rules))data.listRules=rules;
  else return null;
  const next=JSON.stringify(data,null,2)+'\n';
  return next.length<=20000?next:null;
 }catch{return null;}
}
