import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,act} from './engine.ts';
import {currentTask} from './workflow.ts';
import {questProgress} from './quest-progress.ts';
import {CAREER_JOBS} from './career-content.ts';
import {authoredStartFiles,type AuthoredFormat} from './release-authored.ts';
import {releaseFiles,releaseProject,releasePublishedFresh,evaluateRelease} from './release.ts';

function start(format:AuthoredFormat,language:'ko'|'en'|'ja'|'zh',starter?:'delivered'){
 const s=createGame();
 s.mission=2;s.completed=[0,1,2];s.gameplay.openingCelebrated=true;
 s.gameplay.career.completed=CAREER_JOBS.map(j=>j.id);
 return act(s,{type:'career-release-start',format,language,starter});
}

test('a broken document blocks title checks, so the quest points to the cause first',()=>{
 let s=start('website','ja');
 s=act(s,{type:'career-release-edit',file:'index.html',content:'<main><h1>River</h1><p>Water</article></main>'});
 s=act(s,{type:'career-release-test'});
 assert.match(questProgress(s).evidence!.en,/index\.html · HTML structure/);
 assert.match(currentTask(s).localized!.detail.ja,/HTML構造/);
 s=act(s,{type:'career-release-edit',file:'index.html',content:'<main><h1>River</h1></main>'});
 s=act(s,{type:'career-release-test'});
 assert.match(questProgress(s).evidence!.en,/My title and story/);
});

for(const lang of ['ko','en','ja','zh'] as const)for(const format of ['website','webapp'] as const){
 test(`${lang} ${format}: explain the selected product, count only live checks and keep test, build and release distinct`,()=>{
  let s=start(format,lang);
  const count=format==='website'?4:7;
  const pristine=JSON.stringify(s);
  const task=currentTask(s);
  assert.equal(task.id,'release-check');
  const detail=task.localized!.detail[lang];
  assert.ok(detail.includes('index.html'));
  if(format==='website')assert.doesNotMatch(detail,/server|inquir|문의|서버|問い合わせ|服务器|咨询/i);
  else assert.match(detail,/project\.json/);
  assert.equal(questProgress(s).evidence,null);
  assert.equal(questProgress(s).checks,null);
  assert.equal(JSON.stringify(s),pristine);
  assert.equal(releaseProject(releaseFiles(s)).valid,true);
  s=act(s,{type:'career-release-test'});
  const failed=questProgress(s);
  assert.equal(failed.currentId,'check');
  assert.equal(failed.checks?.total,count);
  assert.ok(failed.checks!.passed<count);
  assert.match(failed.evidence![lang],/index\.html/);
  assert.match(currentTask(s).localized!.detail[lang],/index\.html/);
  s=act(s,{type:'career-release-build'});
  assert.equal(s.gameplay.career.release.build,null);
  const files=releaseFiles(s);
  s=act(s,{type:'career-release-edit',file:'index.html',content:files['index.html'].replace(/<h1>.*?<\/h1>/,'<h1>Our neighborhood shelves</h1>').replace(/<p>.*?<\/p>/,'<p>Books to pass along.</p>')});
  assert.equal(questProgress(s).checks,null);
  if(format==='webapp'){
   s=act(s,{type:'career-release-test'});
   assert.equal(questProgress(s).checks?.passed,6);
   assert.match(questProgress(s).evidence![lang],/project\.json/);
   const product={...JSON.parse(files['project.json']),description:'Books I liked',items:[{name:'December',category:'Seasons',detail:'A winter tale'}]};
   s=act(s,{type:'career-release-edit',file:'project.json',content:JSON.stringify(product)});
  }
  s=act(s,{type:'career-release-test'});
  assert.deepEqual(questProgress(s).checks,{total:count,passed:count});
  assert.equal(currentTask(s).id,'release-build');
  assert.match(currentTask(s).localized!.detail[lang],new RegExp(count+'/'+count));
  s=act(s,{type:'career-release-build'});
  assert.equal(currentTask(s).id,'release-publish');
  const edited=act(s,{type:'career-release-edit',file:'style.css',content:files['style.css']+'\n/* edit */'});
  assert.equal(questProgress(edited).checks,null);
  assert.equal(currentTask(edited).id,'release-check');
  assert.equal(releasePublishedFresh(act(edited,{type:'career-release-publish'})),false);
  s=act(s,{type:'career-release-publish'});
  assert.equal(releasePublishedFresh(s),true);
  assert.equal(currentTask(s).id,'career-ending');
 });
}

test('web app checks send users to the bad file and never mark an untouched starter as their own',()=>{
 for(const format of ['website','webapp'] as const){
  const files=authoredStartFiles(format,'zh');
  assert.ok(releaseProject(files).valid);
  assert.equal(evaluateRelease(files,true,format).passed,false);
  const s=start(format,'en','delivered');
  assert.equal(questProgress(s).evidence,null);
  assert.equal(act(s,{type:'career-release-test'}).gameplay.career.release.proof?.passed,false);
 }
 const pristine=start('webapp','en');
 const tested=act(act(pristine,{type:'career-release-edit',file:'project.json',content:'{'}),{type:'career-release-test'});
 assert.match(currentTask(tested).localized!.detail.en,/project\.json/);
 assert.match(questProgress(tested).evidence!.en,/project\.json/);
});
