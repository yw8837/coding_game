import test from 'node:test';
import assert from 'node:assert/strict';
import {CAREER_JOBS} from './career-content.ts';
import {evaluateCareer,exampleSolution} from './career-evaluation.ts';
import {careerDisplayValue} from './career-display.ts';
import {careerFeedback} from './career-feedback.ts';
import {careerHash} from './career.ts';
import {applyLearningStep,learningProgress} from './career-learning.ts';
import {careerScenarios} from './career-playground.ts';

const cases = [
  ['museum-layout','gallery.css','.gallery {\n  width: 100 %;\n  max-width: 900px;\n  padding: 16px;\n  box-sizing: border-box;\n}',2],
  ['museum-layout','gallery.css','.gallery {\n /* chosen by the visitor */\n widht: 100%; max-width: 900px; padding: 16px; box-sizing: border-box;\n}',3],
  ['clinic-form','booking.html','<form>\n <label for="name">Name</label>\n <input id="name" name="name" required required>\n <button type="submit">Book</button>\n</form>',3],
  ['contacts-clean','contacts.csv','name,email\r\nLuna,luna@example.test\r\n"Jun,another@example.test',3],
  ['contacts-clean','clean.json','{\n  "trim": true,\n  "lowercase": ,\n  "skipBlank": true\n}',3],
  ['bookstore-invoice','items.csv','item,quantity,unit\npen,3,1200\nbook,2\n',3],
] as const;

test('only a tested, current parse error can bring the player to its actual file and line',()=>{
 for(const [job,path,file,line] of cases){
  const files={...exampleSolution(job),[path]:file};
  const before=JSON.stringify(files);
  const run=evaluateCareer(job,files);
  assert.equal(run.passed,false,file);
  assert.equal(run.checks[0].name.en,'File format',file);
  assert.equal(careerScenarios(job,files)!.unavailable,true);
  const proof={hash:careerHash(files),passed:false};
  const model=careerFeedback(job,files,run,proof);
  assert.equal(model.total,1);
  assert.equal(model.target?.file,path,file);
  assert.equal(model.target?.line,line,file);
  assert.equal(careerFeedback(job,files,run,undefined).target,null);
  assert.equal(careerFeedback(job,files,run,proof,true).target,null);
  const valid=exampleSolution(job);
  assert.equal(careerFeedback(job,valid,run,proof).target,null);
  assert.equal(JSON.stringify(files),before);
 }
});

test('format errors are local instructions and raw customer data stays intact',()=>{
 for(const [job,path,file] of cases){
  const {checks}=evaluateCareer(job,{...exampleSolution(job),[path]:file});
  for(const check of checks){
   const reports=new Set<string>();
   for(const lang of ['ko','en','ja','zh'] as const){
    const actual=careerDisplayValue(check.actual,lang,check.expected);
    const wanted=careerDisplayValue(check.expected,lang,check.expected);
    assert.ok(actual.trim() && wanted.trim());
    if(lang!=='ko') assert.doesNotMatch(actual+wanted,/[가-힣]/);
    if(lang!=='en'){
     assert.notEqual(actual,check.actual);
     assert.notEqual(wanted,check.expected);
    }
    assert.doesNotMatch(actual,/Luna|another@example|position \d+|unexpected token/i);
    reports.add(actual);
   }
   assert.equal(reports.size,4);
  }
 }
 for(const raw of ['not run','not ready','valid input','a guest','width']){
  assert.equal(careerDisplayValue(raw,'ja','the customer name'),raw);
 }
});

test('museum accepts distinct working layouts, preserves the user’s code, and rejects a broken unit',()=>{
 const id='museum-layout',path='gallery.css';
 const start=CAREER_JOBS.find(j=>j.id===id)!.files;
 for(const declaration of ['width: min(100%, 900px)', 'width: min(900px, 100%); max-width: 1000px','width: 900px; max-width: 100%']){
  const css='.gallery { '+declaration+'; padding: 16px; box-sizing: border-box; }';
  const files={[path]:css};
  assert.equal(evaluateCareer(id,files).passed,true,declaration);
  assert.equal(learningProgress(id,files).done,2);
  assert.equal(files[path],css);
 }
 for(const value of ['100 %','100 px','min(100%, 90em)','min(100%,)','min(%,900px)']){
  assert.deepEqual(applyLearningStep(id,'width',start,value),{ok:false,reason:'input'});
 }
 for(const value of ['min(75%, 900px)','min(100%,899px)','100.001%','min(100%, 800px)']){
  const response=applyLearningStep(id,'width',start,value);
  assert.ok(response.ok && !response.correct,value);
 }
});

test('reader offsets never point into a quoted string and CRLF locations remain usable',()=>{
 const id='contacts-clean',file='clean.json';
 for(const [input,line,column] of [
  ['{\r\n "other": "escaped \\" and : ,",\r\n "trim": ,\r\n "skipBlank": true\r\n}',3,10],
  ['{\n "trim": true,\n "skipBlank": true,\n}',3,19],
 ] as const) {
  const run=evaluateCareer(id,{...exampleSolution(id),[file]:input});
  const source=run.checks[0].source;
  assert.deepEqual(source,{file,line,column,length:1});
  assert.equal(input.split(/\r?\n/)[line-1][column-1],',');
 }
});

test('clinic accepts a custom id across steps and does not count an invisible or duplicate label as usable',()=>{
 const job='clinic-form',path='booking.html';
 const good=exampleSolution(job)[path];
 for(const broken of [good.replace('<label ','<label hidden '),good.replace('<form>','<form id="name">'),good.replace('id="name"','id="two words"').replace('for="name"','for="two words"')]){
  assert.equal(evaluateCareer(job,{[path]:broken}).passed,false,broken);
 }
 const noType=good.replace(' type="submit"','');
 assert.equal(evaluateCareer(job,{[path]:noType}).passed,true);
 assert.equal(learningProgress(job,{[path]:noType}).done,3);
 const missingLink=good.replace(' for="name"','');
 const inserted=applyLearningStep(job,'label-for',{[path]:missingLink},'name');
 assert.ok(inserted.ok&&inserted.correct);
 for(const id of ['patient.id','visitor-2','예약자','来院者','患者姓名','person:8']){
  const own=good.replace('id="name"','id="'+id+'"').replace('for="name"','for="guest"');
  const edit=applyLearningStep(job,'label-for',{[path]:own},id);
  assert.ok(edit.ok && edit.correct);
  assert.ok(evaluateCareer(job,{[path]:edit.content}).passed);
 }
 for(const value of ['patient id','name" required','<label>']){
  assert.deepEqual(applyLearningStep(job,'label-for',{[path]:good},value),{ok:false,reason:'input'});
 }
});
