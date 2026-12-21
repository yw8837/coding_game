import assert from 'node:assert/strict';
import test from 'node:test';
import {authoredStartFiles,buildAuthoredHtml,type AuthoredFormat} from './release-authored.ts';
import {evaluateRelease} from './release.ts';
import type {ReleaseItem} from './release-product.ts';
import {studioRequests} from './studio-requests.ts';

const oldItems=[{name:'Canal',detail:'A short walk',category:'Routes'}];
const site=(extra='',items?:ReleaseItem[],broken=false)=>{
 const format:AuthoredFormat=items?'webapp':'website';
 const files=authoredStartFiles(format,'en');
 files['index.html']='<main><h1>After Hours</h1><p>Walks by the river.</p>'+extra+
  (items?'<section data-app="items"></section><section data-app="inquiry"></section>':'')+'</main>';
 files['project.json']=JSON.stringify({...JSON.parse(files['project.json']),description:'Walk with us.',items:items??[]});
 if(broken)files['style.css']='.unfinished {';
 const result=evaluateRelease(files,true,format);
 assert.equal(result.passed,!broken,JSON.stringify(result.checks));
 return result;
};
const story='<section><h2 id="pier">Pier</h2><p>Meet at dusk.</p></section>';
const link='<a href="#pier">Go to the pier</a>';
const faq='<details><summary>When does it start?</summary><p>After <strong>six</strong>.</p></details>';
const full=link+story+faq;

test('a studio request needs a real edit, a passing check and a matching snapshot',()=>{
 const original=site();
 const current=site(full);
 assert.deepEqual(studioRequests(original,original,true,1).map(x=>x.stage),['open','open','open']);
 for(const [fresh,snapshotId,stage] of [[false,undefined,'draft'],[true,undefined,'checked'],
  [true,2,'saved'],[false,1,'draft']] as const){
  const entries=studioRequests(original,current,fresh,snapshotId);
  assert.deepEqual(entries.map(x=>x.id),['story','shortcut','faq']);
  assert.deepEqual(entries.map(x=>x.example),['Pier','Go to the pier','When does it start?']);
  assert.ok(entries.every(x=>x.stage===stage&&x.file==='index.html'));
 }
 assert.ok(studioRequests(original,site(full,undefined,true),true,2).every(x=>x.stage==='draft'));
});

test('unchanged versions, whitespace, headings without text and empty accordions earn nothing',()=>{
 const original=site(full);
 const formatted=site(full.replace('Pier','<em> PIER </em>').replace('Meet at','Meet    at').replace('six',' SIX '));
 assert.ok(studioRequests(original,formatted,true,1).every(x=>x.stage==='open'));
 for(const stub of ['<!--'+full+'-->','<section><h2>News</h2></section>',
  '<details><summary>What?</summary></details>','<details><summary>?</summary>Yes</details>',
  '<details><summary>Same</summary><p>Same</p></details>',
  '&lt;a href="#pier"&gt;Pier&lt;/a&gt;']){
  assert.ok(studioRequests(site(),site(stub),true,1).every(x=>x.stage==='open'));
 }
});

test('a shortcut must be labelled and lead to one real named destination',()=>{
 for(const value of [link,story+'<a href="#pier"></a>',link+story+'<h2 id="pier">Duplicate</h2>',
   '<a href="#Pier">Typo</a>'+story,link+'<section id="pier"></section>']){
  assert.equal(studioRequests(site(),site(value),true,1)[1].stage,'open');
 }
 const linked='<a href="#pier"><em>A &amp; B</em></a>'+story;
 assert.equal(studioRequests(site(),site(linked),true,1)[1].example,'A & B');
 assert.equal(studioRequests(site(linked),site(linked.replace('A &amp; B','New words')),true,1)[1].stage,'open');
});

test('webapps get searchable items, category filters and a working answer in either order',()=>{
 const original=site('',oldItems);
 const second={name:'City Hall',detail:'A quiet courtyard',category:'Places'};
 const updated=site(faq,[second,...oldItems]);
 const requests=studioRequests(original,updated,true,2);
 assert.deepEqual(requests.map(x=>x.id),['listing','filters','faq']);
 assert.deepEqual(requests.map(x=>x.file),['project.json','project.json','index.html']);
 assert.ok(requests.every(x=>x.stage==='saved'));
 assert.equal(requests[0].example,'City Hall');
 assert.ok(studioRequests(updated,site(faq,[...oldItems,second]),true,3).every(x=>x.stage==='open'));
 for(const item of [{...second,category:''},{...second,category:' routes '}]){
  assert.equal(studioRequests(original,site('',[...oldItems,item]),true,3)[1].stage,'open');
 }
 for(const item of [{...second,name:' CANAL '},{...second,detail:''}]){
  assert.equal(studioRequests(original,site('',[...oldItems,item]),true,3)[0].stage,'open');
 }
});

test('only srcdoc anchors get a frame-local URL, never user text or a portable export',()=>{
 const files=authoredStartFiles('website','en');
 files['index.html']='<h1>Press</h1><p>Print href="#pier" here.</p><a class="nav" href="#pier">Pier</a>'+story;
 const preview=buildAuthoredHtml(files,'en',undefined,undefined,{srcDoc:true});
 const html=buildAuthoredHtml(files,'en');
 assert.ok(preview.includes('<a class="nav" href="about:srcdoc#pier">'));
 assert.ok(preview.includes('<p>Print href=&quot;#pier&quot; here.</p>'));
 assert.ok(html.includes('<a class="nav" href="#pier">'));
 assert.equal(preview.replace('about:srcdoc#pier','#pier'),html);
});

test('at the 12 item limit a replacement or a reassignment still counts',()=>{
 const list=Array.from({length:12},(_,index)=>({name:'Route '+index,detail:'Evening',category:'Routes'}));
 const original=site('',list);
 const moved=site('',[...list.slice(0,11),{...list[11],category:'Hikes'}]);
 assert.deepEqual(studioRequests(original,moved,true,2).map(x=>x.stage),['open','saved','open']);
 const next=site('',[...list.slice(0,11),{name:'River',detail:'By bridge',category:'Routes'}]);
 assert.deepEqual(studioRequests(original,next,true,3).map(x=>x.stage),['saved','open','open']);
});
