import type {AuthoredEvaluation} from './release-authored.ts';
import {filterReleaseItems,type ReleaseItem} from './release-product.ts';
import type {ReleaseEvaluation} from './release.ts';

export type RequestId='story'|'shortcut'|'listing'|'filters'|'faq';
export type RequestStage='open'|'draft'|'checked'|'saved';
export type StudioRequest={
 id:RequestId;
 file:'index.html'|'project.json';
 stage:RequestStage;
 example:string;
};

const key=(value:string)=>value.normalize('NFKC').replace(/[\s\u200b-\u200d\ufeff]+/gu,'').toLowerCase();
const letterOrNumber=new RegExp('[\\p{L}\\p{N}]','u');
const readable=(value:string)=>letterOrNumber.test(value);
const plain=(value:string)=>value.replace(/&(amp|lt|gt|quot|#39);/g,(_,entity:string)=>
 ({amp:'&',lt:'<',gt:'>',quot:'"','#39':"'"} as Record<string,string>)[entity]);
type Part={tag:string;id:string;href:string;text:string;start:number;end:number;parent?:Part};

/** Only the compiler's bounded, balanced and escaped body is read here. No draft HTML is executed. */
function readBody(authored:AuthoredEvaluation|undefined){
 const parts:Part[]=[],stack:Part[]=[],ids=new Map<string,number>();
 for(const token of (authored?.bodyHtml??'').matchAll(/<[^>]*>|[^<]+/g)){
  const raw=token[0];
  if(!raw.startsWith('<')){
   const value=plain(raw);
   for(const parent of stack)parent.text+=value;
  }else if(raw.startsWith('</')){
   const parent=stack.pop();
   if(parent)parent.end=parts.length;
  }else{
   const tag=/^<([a-z0-9]+)/.exec(raw)?.[1]??'';
   const id=/ id="([^"]*)"/.exec(raw)?.[1]??'';
   const href=/ href="#([^"]+)"/.exec(raw)?.[1]??'';
   const node={tag,id,href,text:'',start:parts.length,end:parts.length+1,parent:stack.at(-1)};
   parts.push(node);
   if(id)ids.set(id,(ids.get(id)??0)+1);
   if(!['br','hr','img'].includes(tag))stack.push(node);
  }
 }
 const stories=new Map<string,string>(),answers=new Map<string,string>(),jumps=new Map<string,string>();
 const targets=new Set(parts.filter(node=>node.id&&ids.get(node.id)===1&&
  /^(h[1-6]|section|article|main|footer)$/.test(node.tag)&&readable(node.text)).map(node=>node.id));
 for(const node of parts){
  const label=node.text.trim().replace(/\s+/gu,' ');
  if(!readable(label))continue;
  if(node.tag==='a'&&targets.has(node.href)){
   jumps.set(node.href,label);
  }else if(node.tag==='section'||node.tag==='article'){
   const inner=parts.slice(node.start+1,node.end);
   const heading=inner.find(n=>/^h[2-6]$/.test(n.tag)&&readable(n.text));
   const paragraph=heading&&inner.find(n=>n.tag==='p'&&n.start>=heading.end&&readable(n.text));
   if(heading&&paragraph&&key(heading.text)!==key(paragraph.text)){
    stories.set(key(heading.text)+'|'+key(paragraph.text),heading.text.trim());
   }
  }else if(node.tag==='summary'&&node.parent?.tag==='details'&&node.start===node.parent.start+1){
   const answer=node.parent.text.trim().slice(node.text.trim().length).trim();
   if(readable(answer)&&key(answer)!==key(label))answers.set(key(label)+'|'+key(answer),label);
  }
 }
 return {stories,jumps,answers};
}

function newDetail(before:Map<string,string>,now:Map<string,string>){
 for(const [identity,text] of now)if(!before.has(identity))return text;
 return '';
}

function listChanges(before:ReleaseItem[],now:ReleaseItem[]){
 const oldNames=new Set(before.map(item=>key(item.name)));
 const listing=now.find(item=>readable(item.name)&&readable(item.detail)&&
  key(item.name)!==key(item.detail)&&!oldNames.has(key(item.name))&&
  filterReleaseItems(now,item.name,'').includes(item));
 const categories=new Map(now.map(item=>[key(item.category),item.category]));
 const changed=now.some(item=>!before.some(old=>key(old.name)===key(item.name)&&key(old.category)===key(item.category)));
 const filters=changed&&categories.size>1&&now.every(item=>readable(item.category))?
  [...categories.values()].slice(0,2).join(' · '):'';
 return {listing:listing?.name??'',filters};
}

/**
 * Each stamp describes this exact saved version. Never grant progress, alter 1.0 or depend
 * on a new save field. Restoring an older snapshot requires checking it again.
 */
export function studioRequests(
 original:ReleaseEvaluation,current:ReleaseEvaluation,fresh:boolean,snapshotId?:number
):StudioRequest[]{
 const draft=current.preview.authored;
 if(!draft)return [];
 const baseline=readBody(original.preview.authored);
 const updated=readBody(draft);
 function request(id:RequestId,example:string):StudioRequest{
  const stage=!example?'open':!current.passed||!fresh?'draft':snapshotId?'saved':'checked';
  return {id,file:id==='listing'||id==='filters'?'project.json':'index.html',stage,
   example:Array.from(example).length>52?Array.from(example).slice(0,51).join('')+'…':example};
 }
 const faq=request('faq',newDetail(baseline.answers,updated.answers));
 if(draft.format==='webapp'){
  const changes=listChanges(original.preview.product.items,draft.product.items);
  return [request('listing',changes.listing),request('filters',changes.filters),faq];
 }
 return [request('story',newDetail(baseline.stories,updated.stories)),
  request('shortcut',newDetail(baseline.jumps,updated.jumps)),faq];
}
