import test from 'node:test';
import assert from 'node:assert/strict';
import {authoredStartFiles} from './release-authored.ts';
import {authoredRepairTarget} from './release-guidance.ts';
import {authoredDiagnostic} from './authored-diagnostic.ts';
import {evaluateRelease} from './release.ts';

function location(files:Record<string,string>,id:string) {
 const result=evaluateRelease(files,true,'website');
 const check=result.checks.find(check=>check.id===id);
 assert.equal(check?.passed,false,id+' should fail first');
 const target=authoredRepairTarget(result,files,id);
 const source=files[target.file].replace(/\r\n?/g,'\n');
 assert.ok(target.start>=0&&target.end>=target.start&&target.end<=source.length);
 return {...target,text:source.slice(target.start,target.end)};
}

test('point to the source of a CSS error in a nested rule, not the first width, even after comments and CRLF',()=>{
 const files=authoredStartFiles('website','ja');
 const css='/* ☕️ 試作 */\r\nmain { width:100%; }\r\n@media (max-width: 500px) {\r\n  p { color: teal; /* padding */ colro: plum; }\r\n}';
 files['style.css']=css;
 const issue=location(files,'width');
 assert.equal(issue.file,'style.css');
 assert.equal(issue.text,'colro');
 assert.equal(issue.line,4);
 files['style.css']=css.replace('colro: plum','color: mix(red)');
 assert.equal(location(files,'width').text,'mix(red)');
 files['style.css']=css.replace('colro: plum','min-width: 600px');
 assert.equal(location(files,'width').text,'600px');
 files['style.css']=css.replace('colro: plum','color: teal');
 assert.equal(evaluateRelease(files,true,'website').checks.find(row=>row.id==='width')?.passed,true);
});

test('CSS repair follows the winning declaration through overrides, media rules and selector lists',()=>{
 const files=authoredStartFiles('website','zh');
 files['style.css']='main { width: 640px; max-width: 100%; }\nsection,p { width: 510px; }\nsection { width: 100%; }\np { width: 85%; width: 620px; }';
 assert.equal(location(files,'width').text,'620px');
 files['style.css']='p { width: 640px; }\np { width: 100%; }\n@media (min-width: 560px){ p { white-space: nowrap; } }';
 assert.equal(location(files,'width').text,'nowrap');
 files['style.css']='/* 320px */\nmain { width: 100%;\n';
 assert.equal(location(files,'width').line,2);
 files['style.css']='  ';
 const empty=location(files,'width');
 assert.equal(empty.start,empty.end);
});

test('HTML syntax takes players to the bad token even when the document also has other issues',()=>{
 const files=authoredStartFiles('website','en');
 files['index.html']='<main>\n<h1>Summer</h1>\n<p>🌇</article>\n</main>';
 files['style.css']='p{color: teal; whidth: 32px}';
 for(const id of ['html','title']){
  const mark=location(files,id);
  assert.equal(mark.file,'index.html');
  assert.equal(mark.line,3);
  assert.equal(mark.text,'</article>');
 }
 assert.equal(location(files,'width').text,'whidth');
 files['index.html']='<main><h1>Summer</h1><ul><li class="ok" clss="typo">River</li></ul></main>';
 assert.equal(location(files,'html').text,'clss');
 files['index.html']='<main><h1>Summer</h1><p>River</p>\n';
 const missing=location(files,'html');
 assert.equal(missing.start,files['index.html'].length);
 assert.equal(missing.start,missing.end);
});

test('repair highlights the player-editable starter text, then the unfinished introduction',()=>{
 for (const [lang,title,body] of [
  ['ko','내 프로젝트','여기에 나만의 소개를 써 주세요.'],
  ['en','My project','Write your own introduction here.'],
  ['ja','私のプロジェクト','ここに自分の紹介を書いてください。'],
  ['zh','我的项目','在这里写下你自己的介绍。'],
 ] as const){
  const files=authoredStartFiles('website',lang);
  assert.equal(location(files,'title').text,title);
  files['index.html']=files['index.html'].replace('<h1>'+title,'<h1>River');
  assert.equal(location(files,'title').text,body);
  files['index.html']=files['index.html'].replace(body,'A walk by the river.');
  assert.ok(evaluateRelease(files,true,'website').passed);
 }
});

test('a closing tag shows which element is still open, in the player’s language',()=>{
 const files=authoredStartFiles('website','ja');
 files['index.html']='<main><h1>Summer</h1><p>🌇</article  ></main>';
 const result=evaluateRelease(files,true,'website');
 const text=result.checks.find(check=>check.id==='html')!.actual;
 assert.equal(location(files,'html').text,'</article  >');
 for(const [language,pattern] of Object.entries({ko:/열려/,en:/still open/,ja:/閉じ/,zh:/闭合/})){
  const reason=authoredDiagnostic(text,language);
  assert.match(reason,pattern);
  assert.ok(reason.includes('<p>')&&reason.includes('</article>'));
 }
 files['index.html']='</p><main><h1>Summer</h1></main>';
 const extra=evaluateRelease(files,true,'website').checks.find(check=>check.id==='html')!.actual;
 assert.match(authoredDiagnostic(extra,'ja'),/開始タグ/);
 assert.equal(location(files,'html').text,'</p>');
});
