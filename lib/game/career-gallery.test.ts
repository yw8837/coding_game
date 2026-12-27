import test from 'node:test';
import assert from 'node:assert/strict';
import {galleryRule,measureGallery,GALLERY_SCREENS} from './career-gallery.ts';
import {CAREER_JOBS} from './career-content.ts';
import {evaluateCareer} from './career-evaluation.ts';
import {applyLearningStep} from './career-learning.ts';

const id='museum-layout',file='gallery.css';
const original=CAREER_JOBS.find(job=>job.id===id)!.files[file];
const fluid=original.replace('960px','100.0%');
const fixed=fluid.replace('content-box','border-box');

test('museum screen and checks agree through both edits and the whole range of window widths',()=>{
 for(const css of [original,fluid,fixed]){
  const rule=galleryRule(css);
  const run=evaluateCareer(id,{[file]:css});
  assert.equal(run.passed,css===fixed);
  for(const [i,view] of GALLERY_SCREENS.entries()){
   const size=measureGallery(rule,view);
   assert.equal(Number(run.checks[i].actual),size.total);
   assert.equal(Number(run.checks[i].expected),size.expected);
  }
  for(let view=320;view<=1200;view++){
   const result=measureGallery(rule,view);
   const target=Math.min(900,view);
   const total=css===original?932:css===fluid?target+32:target;
   assert.deepEqual(result,{expected:target,content:total-32,total,spill:Math.max(0,total-view)});
  }
 }
});

test('the gallery distinguishes exceeding a width cap from overflowing a visitor screen',()=>{
 const initial=galleryRule(original);
 assert.deepEqual(measureGallery(initial,320),{expected:320,content:900,total:932,spill:612});
 assert.deepEqual(measureGallery(initial,1200),{expected:900,content:900,total:932,spill:0});
 assert.deepEqual(measureGallery(galleryRule(fluid),360),{expected:360,content:360,total:392,spill:32});
 const narrow=galleryRule(fixed.replace('900px','90%'));
 assert.equal(measureGallery(narrow,320).total,288);
 assert.equal(evaluateCareer(id,{[file]:fixed.replace('900px','90%')}).passed,false);
 const tiny=galleryRule(fixed.replace('100.0%','1px'));
 assert.equal(measureGallery(tiny,360).total,32);
 assert.equal(measureGallery(tiny,360).content,0);
});

test('the last sizing declaration is the one an edit changes and the rest of the file is preserved',()=>{
 const css=fixed.replace('border-box;', 'border-box; /* old */ box-sizing: content-box;');
 const attempt=applyLearningStep(id,'box-sizing',{[file]:css},'border-box');
 assert.ok(attempt.ok && attempt.correct);
 assert.equal(attempt.content,css.replace('content-box','border-box'));
 assert.ok(evaluateCareer(id,{[file]:attempt.content}).passed);
 for(const invalid of [fixed+' .another {}',fixed.replace('100.0%','auto'),fixed.replace('16px','-1px'),fixed.replace('900px','90vw'),fixed.replace('100.0%','2em'),fixed.replace('border-box','inherit')]){
  assert.throws(()=>galleryRule(invalid));
  assert.equal(evaluateCareer(id,{[file]:invalid}).passed,false);
 }
});
