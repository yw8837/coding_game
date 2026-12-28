import test from 'node:test';
import assert from 'node:assert/strict';
import {CAREER_JOBS} from './career-content.ts';
import {evaluateCareer} from './career-evaluation.ts';
import {applyLearningStep,careerLearningSteps,learningFormatHint,learningInput,learningProgress,restoreLearningFile} from './career-learning.ts';
import {LEARNING_CLUES} from './career-step-clues.ts';
import {clueObservations} from './learning-display.ts';

test('each client step has its own localized evidence, separate from the answer and the post-edit explanation',()=>{
 const scripts={ko:/[가-힣]/,en:/[a-z]/i,ja:/[あ-んア-ン]/,zh:/[\u4e00-\u9fff]/};
 assert.deepEqual(Object.keys(LEARNING_CLUES).sort(),CAREER_JOBS.map(job=>job.id).sort());
 for(const job of CAREER_JOBS){
  const steps=careerLearningSteps(job.id);
  const clues=LEARNING_CLUES[job.id];
  assert.deepEqual(Object.keys(clues).sort(),steps.map(step=>step.id).sort(),job.id);
  for(const lang of ['ko','en','ja','zh'] as const){
   const seen=new Set<string>();
   for(const step of steps){
    const clue=clues[step.id].question[lang].trim();
    const key=[job.id,step.id,lang].join('/');
    assert.match(clue,scripts[lang],key);
    assert.ok(!seen.has(clue),key);
    seen.add(clue);
    assert.notEqual(clue,step.title[lang],key);
    assert.notEqual(clue,step.why[lang],key);
    assert.notEqual(clue,job.hints[0][lang],key);
    const input=learningInput(step,step.correct,job.act);
    if(/^\d+$/.test(input))assert.ok(!clue.replaceAll(',','').match(/\d+/g)?.includes(input),key);
    else assert.ok(!clue.includes(input),key);
    assert.doesNotMatch(clue,/\b(?:true|false)\b|email\.(?:trim|toLowerCase)\(|\/api\/events|\bGET\b|\bERROR\b|\b503\b/,key);
   }
  }
 }
});

test('the community center follows the list address, method, then evidence of a saved signup',()=>{
 for(const lang of ['ko','en','ja','zh'] as const){
  const clues=LEARNING_CLUES['community-api'];
  assert.match(clues['read.path'].question[lang],/\/api\//);
  assert.doesNotMatch(clues['read.method'].question[lang],/\/api\//);
  assert.doesNotMatch(clues.persist.question[lang],/\/api\/|\bPOST\b|201/);
 }
 const id='community-api',job=CAREER_JOBS.find(j=>j.id===id)!;
 const observe=(files:Record<string,string>)=>clueObservations(id,evaluateCareer(id,files).checks,LEARNING_CLUES[id].persist.cases).map(c=>c.actual);
 assert.deepEqual(observe(job.files),['201','0']);
 const settings=JSON.parse(job.files['routes.json']);
 settings.persist=true;
 assert.deepEqual(observe({'routes.json':JSON.stringify(settings)}),['201','1']);
 settings.write.path='/changed';
 assert.deepEqual(observe({'routes.json':JSON.stringify(settings)}),['404','0']);
 assert.deepEqual(observe({'routes.json':'{'}),[]);
});

test('every guided clue points to visible, current customer results, without revealing private grading cases',()=>{
 for(const job of CAREER_JOBS){
  const {checks}=evaluateCareer(job.id,job.files);
  for(const [step,clue] of Object.entries(LEARNING_CLUES[job.id])){
   const key=job.id+'/'+step;
   const rows=clueObservations(job.id,checks,clue.cases);
   assert.deepEqual(rows.map(row=>row.name.en),clue.cases,key);
   assert.equal(new Set(rows).size,rows.length,key);
   assert.deepEqual(clueObservations(job.id,[],clue.cases),[],key);
  }
 }
 const bakery=CAREER_JOBS.find(job=>job.id==='bakery-price')!;
 const checks=evaluateCareer(bakery.id,bakery.files).checks;
 assert.ok(checks.some(row=>row.name.en==='Rolls in one box'));
 assert.deepEqual(clueObservations(bakery.id,checks,['Rolls in one box']),[]);
});

test('receipt and route briefs give enough evidence to derive the settings without dictating them',()=>{
 const delivery=CAREER_JOBS.find(job=>job.id==='delivery-fees')!;
 const invoice=CAREER_JOBS.find(job=>job.id==='bookstore-invoice')!;
 const [fee,distance]=careerLearningSteps(delivery.id);
 const [coupon,order]=careerLearningSteps(invoice.id);
 const [direction]=careerLearningSteps('school-sort');
 const booking=careerLearningSteps('clinic-form')[2];
 for(const lang of ['ko','en','ja','zh'] as const){
  const route=[delivery.request[lang],fee.title[lang],distance.title[lang]].join(' ');
  const receipt=[invoice.request[lang],coupon.title[lang],order.title[lang]].join(' ');
  assert.match(route,/19,999/);
  assert.match(route,/11\s*km|十一公里/);
  assert.doesNotMatch(route,/20,?000|2만|10\s*km|freeAt|maxKm/i);
  assert.match(receipt,/13,000/);
  assert.match(receipt,/2,000/);
  assert.doesNotMatch(receipt,/15,?000|discountMin|discountBeforeTax|\btrue\b|\bfalse\b/i);
  assert.doesNotMatch(booking.title[lang],/\bsubmit\b/i);
  assert.doesNotMatch(direction.title[lang],/\b(?:asc|desc)\b/);
  const format=learningFormatHint(direction,2)[lang];
  assert.match(format,/asc.*desc/);
  assert.doesNotMatch(format,/세 글자|three-letter|3文字|三个字母/);
 }
 assert.equal(fee.correct,19_999+1);
 assert.equal(distance.correct,11-1);
 assert.equal(coupon.correct,13_000+2_000);
});

for(const job of CAREER_JOBS)test(`${job.id}: incremental learning edits solve the real contract`,()=>{
 let files={...job.files};const starter=JSON.stringify(job.files),steps=careerLearningSteps(job.id);
 assert.ok(steps.length);assert.equal(learningProgress(job.id,files).done,0);
 for(const step of steps){
  for(const language of ['ko','en','ja','zh'] as const){assert.ok(step.title[language]);assert.ok(step.why[language]);}
  const before={...files},result=applyLearningStep(job.id,step.id,files,learningInput(step,step.correct,job.act));
  assert.equal(result.ok,true);if(!result.ok)throw Error('edit failed');
  assert.equal(result.correct,true);assert.deepEqual(files,before);
  files={...files,[result.file]:result.content};
  for(const name of Object.keys(before))if(name!==result.file)assert.equal(files[name],before[name]);
  assert.ok(learningProgress(job.id,files).states[steps.indexOf(step)].done);
 }
 assert.equal(JSON.stringify(job.files),starter);assert.equal(learningProgress(job.id,files).done,steps.length);
 assert.equal(evaluateCareer(job.id,files).passed,true,JSON.stringify(evaluateCareer(job.id,files).checks));
 const step=steps[0],wrong=step.choices.find(value=>JSON.stringify(value)!==JSON.stringify(step.correct))!;
 const experiment=applyLearningStep(job.id,step.id,files,learningInput(step,wrong,job.act));
 assert.equal(experiment.ok,true);if(!experiment.ok)throw Error('experiment failed');
 assert.equal(experiment.correct,false);files={...files,[experiment.file]:experiment.content};
 assert.equal(evaluateCareer(job.id,files).passed,false);assert.equal(learningProgress(job.id,files).done,steps.length-1);
});

test('the club guide tests address expressions on other recipients before changing a rule',()=>{
 const id='contacts-clean',files=CAREER_JOBS.find(job=>job.id===id)!.files;
 for(const key of ['trim','lowercase']){
  for(const guess of ['true','false','"luna@example.test"','email.includes("@")']){
   assert.deepEqual(applyLearningStep(id,key,files,guess),{ok:false,reason:'input'});
  }
 }
 const alternative=applyLearningStep(id,'trim',files,'(email).trim().trim()');
 assert.ok(alternative.ok&&alternative.correct);
 assert.deepEqual(applyLearningStep(id,'trim',files,'email.trim().toLowerCase()'),{ok:false,reason:'input'});
});

test('turning on every switch still sends a duplicate until the identifying column is repaired',()=>{
 const job=CAREER_JOBS.find(job=>job.id==='contacts-clean')!;
 const switches={...JSON.parse(job.files['clean.json']),trim:true,lowercase:true,deduplicate:true,skipBlank:true};
 const files={...job.files,'clean.json':JSON.stringify(switches)};
 const before=evaluateCareer(job.id,files);
 assert.equal(before.passed,false);
 assert.equal(before.checks.find(check=>check.name.en==='Recipient count')?.actual,'3');
 const fix=applyLearningStep(job.id,'dedupeBy',files,'email');
 assert.ok(fix.ok&&fix.correct);
 assert.equal(evaluateCareer(job.id,{...files,'clean.json':fix.content}).passed,true);
 delete switches.dedupeBy;
 const legacy={...files,'clean.json':JSON.stringify(switches)};
 assert.equal(evaluateCareer(job.id,legacy).passed,true);
 assert.equal(learningProgress(job.id,legacy).done,5);
});

test('the bakery gives receipt evidence before the repair and confirms its numeric result afterwards',()=>{
 const job=CAREER_JOBS.find(job=>job.id==='bakery-price')!;
 const before=evaluateCareer(job.id,job.files);
 for(const lang of ['ko','en','ja','zh'] as const){
  const brief=job.title[lang]+' '+job.request[lang];
  assert.match(brief,/13,600/);
  assert.match(brief,/1,800/);
  assert.match(brief,/8|eight|八/);
  assert.doesNotMatch(brief,/여섯|六|\bsix\b|\b6\b|10,?000/i);
  assert.match(LEARNING_CLUES[job.id].packPrice.question[lang],/13,600/);
 }
 for(const name of ['6 rolls total','Price of one box']){
  assert.equal(before.checks.find(c=>c.name.en===name)?.expected,'13,600 − 2 × 1,800');
 }
 const solved={...job.files,'pricing.json':JSON.stringify({packSize:6,unitPrice:1800,packPrice:10000})};
 const receipt=evaluateCareer(job.id,solved);
 assert.ok(receipt.passed);
 assert.equal(receipt.checks.find(c=>c.name.en==='6 rolls total')?.expected,'10000');
});

test('the last repair is inferred from business hours and the whole working week must pass',()=>{
 const job=CAREER_JOBS.find(job=>job.id==='bike-hours')!;
 const [time,days]=careerLearningSteps(job.id);
 for(const lang of ['ko','en','ja','zh'] as const){
  assert.match(job.request[lang],/09:00.18:00/);
  assert.match(time.title[lang],/18:00/);
  assert.doesNotMatch([job.request[lang],time.title[lang],days.title[lang]].join(' '),/17|\bsun\b/i);
 }
 const closed=applyLearningStep(job.id,days.id,job.files,'["sun"]');
 assert.ok(closed.ok);
 const sundayOff={...job.files,[closed.file]:closed.content};
 for(const hour of [16,17,18]){
  const edit=applyLearningStep(job.id,time.id,sundayOff,String(hour));
  assert.ok(edit.ok);
  const result=evaluateCareer(job.id,{...sundayOff,[edit.file]:edit.content});
  assert.equal(result.passed,hour===17);
  assert.equal(result.checks.find(c=>c.name.en==='Monday 17:00')?.passed,hour>=17);
  assert.equal(result.checks.find(c=>c.name.en==='Monday 18:00')?.passed,hour<18);
 }
 const timeOnly=applyLearningStep(job.id,time.id,job.files,'17');
 assert.ok(timeOnly.ok);
 assert.equal(evaluateCareer(job.id,{...job.files,[timeOnly.file]:timeOnly.content}).passed,false);
});

test('the clinic guides players to inspect the input id and accepts a different linked pair',()=>{
 const job=CAREER_JOBS.find(job=>job.id==='clinic-form')!;
 const [label]=careerLearningSteps(job.id);
 for(const lang of ['ko','en','ja','zh'] as const){
  assert.doesNotMatch(job.request[lang],/\b(?:for|id)\s*=|\brequired\b|\bsubmit\b/);
  assert.match(label.title[lang],/id/);
 }
 const form=job.files['booking.html'];
 assert.match(form,/<label for="guest">/);
 assert.match(form,/<input id="name"/);
 const other=form.replace('id="name"','id="visitor" required').replace('type="button"','type="submit"');
 const check=(source:string)=>evaluateCareer(job.id,{'booking.html':source});
 assert.equal(check(other).passed,false);
 assert.equal(check(other.replace('for="guest"','for="visitor"')).passed,true);
});

test('the florist checks the stall and stock ledger without revealing the reserved quantities',()=>{
 const job=CAREER_JOBS.find(job=>job.id==='florist-stock')!;
 const checks=evaluateCareer(job.id,job.files).checks;
 assert.deepEqual(checks.map(check=>check.name.en),['rose available','tulip available','lily available','Keep flower kinds and total stock']);
});

test('edits change one JSON leaf and preserve custom unrelated fields',()=>{
 const files={'pricing.json':'{"custom":{"note":"keep"},"packPrice":10800,"unitPrice":1800,"packSize":5}'};
 const result=applyLearningStep('bakery-price','packSize',files,'6');assert.equal(result.ok,true);
 if(result.ok)assert.deepEqual(JSON.parse(result.content),{custom:{note:'keep'},packPrice:10800,unitPrice:1800,packSize:6});
});
test('the museum guide respects equivalent percentages before the remaining repair',()=>{
 const job=CAREER_JOBS.find(j=>j.id==='museum-layout')!,file='gallery.css';
 for(const width of ['100%','100.0%','0100.00%']){
  const changed=applyLearningStep(job.id,'width',job.files,width);
  assert.ok(changed.ok&&changed.correct,width);
  const partial={[file]:changed.content};
  assert.equal(learningProgress(job.id,partial).done,1,width);
  assert.equal(evaluateCareer(job.id,partial).passed,false,'padding still spills');
  const fix=applyLearningStep(job.id,'box-sizing',partial,'border-box');
  assert.ok(fix.ok&&fix.correct);
  assert.equal(evaluateCareer(job.id,{[file]:fix.content}).passed,true);
 }
 for(const width of ['100px','99.999%','101%']){
  const changed=applyLearningStep(job.id,'width',job.files,width);
  assert.ok(changed.ok&&!changed.correct,width);
 }
 for(const [key,value] of [['width','border-box'],['box-sizing','100%'],['width','10000001px']]){
  assert.deepEqual(applyLearningStep(job.id,key,job.files,value),{ok:false,reason:'input'});
 }
});

test('the museum guide edits the effective declaration and keeps notes and fallback values',()=>{
 const id='museum-layout',file='gallery.css';
 const css='/* old .gallery {width: 1px;} */\n.gallery { width: 75%; /* width: 40%; */ max-width: 900px; padding: 16px; box-sizing: border-box; width: /* actual */ 960px /* keep */ }';
 const files={[file]:css};
 const before=learningProgress(id,files);
 assert.equal(before.states[0].current,'960px');
 assert.equal(before.done,1);
 const fixed=applyLearningStep(id,'width',files,'100%');
 assert.ok(fixed.ok&&fixed.correct);
 assert.equal(fixed.content,css.replace('960px','100%'));
 assert.equal(files[file],css);
 assert.equal(evaluateCareer(id,{[file]:fixed.content}).passed,true);
});

test('clinic guidance follows the id actually used by the patient field as other steps remain',()=>{
 const job=CAREER_JOBS.find(j=>j.id==='clinic-form')!,file='booking.html';
 const form=job.files[file].replace('id="name"', "id='visitor'");
 const attempt=applyLearningStep(job.id,'label-for',{[file]:form},'visitor');
 assert.ok(attempt.ok&&attempt.correct);
 const partial={[file]:attempt.content};
 assert.ok(evaluateCareer(job.id,partial).checks[0].passed);
 assert.equal(learningProgress(job.id,partial).done,1);
 const wrong=applyLearningStep(job.id,'label-for',partial,'name');
 assert.ok(wrong.ok&&!wrong.correct);
 assert.equal(learningProgress(job.id,{[file]:wrong.content}).done,0);
 assert.equal(evaluateCareer(job.id,{[file]:wrong.content}).checks[0].passed,false);
});

test('clinic guidance only changes the intended element and ignores markup in comments',()=>{
 const job=CAREER_JOBS.find(j=>j.id==='clinic-form')!,file='booking.html';
 const note='<!-- <label for="former">Name</label><input id="name" required><button type="submit">Go</button> -->';
 const html=note+job.files[file].replace('for="guest"','title="why for labels" for="guest"');
 let files={[file]:html};
 assert.equal(learningProgress(job.id,files).done,0);
 for(const [key,value] of [['label-for','name'],['input-required','true'],['button-type','submit']]){
  const change=applyLearningStep(job.id,key,files,value);
  assert.ok(change.ok&&change.correct,key);
  assert.ok(change.content.startsWith(note)&&change.content.includes('title="why for labels"'));
  files={[file]:change.content};
 }
 assert.equal(evaluateCareer(job.id,files).passed,true);
});

test('reordered CSS width does not overwrite max-width and CSV supports quoted cells',()=>{
 const css={...CAREER_JOBS.find(j=>j.id==='museum-layout')!.files,'gallery.css':'.gallery { max-width: 900px; width: 960px; padding: 16px; box-sizing: content-box; }'};
 const result=applyLearningStep('museum-layout','width',css,'100%');assert.equal(result.ok,true);
 if(result.ok){assert.match(result.content,/max-width: 900px/);assert.match(result.content,/; width: 100%/);}
 const csv={...CAREER_JOBS.find(j=>j.id==='florist-stock')!.files,'inventory.csv':'name,stock,reserved\n"rose",12,1\ntulip,8,0\nlily,3,0\n'};
 const patched=applyLearningStep('florist-stock','rose-reserved',csv,'5');assert.equal(patched.ok,true);if(patched.ok)assert.equal(patched.content,'name,stock,reserved\nrose,12,5\ntulip,8,0\nlily,3,0\n');
});
test('unsupported sources and invalid inputs offer recovery without mutation',()=>{
 const id='bakery-price',starter=CAREER_JOBS.find(j=>j.id===id)!.files;
 for(const source of ['{broken','{}','[]','{"packSize":"5"}','x'.repeat(20001)]){
  const files={'pricing.json':source};assert.deepEqual(applyLearningStep(id,'packSize',files,'6'),{ok:false,reason:'format'});
  assert.equal(files['pricing.json'],source);assert.deepEqual(learningProgress(id,files).blockedFiles,['pricing.json']);
 }
 for(const input of ['','NaN','6.5','100000000','process.exit()','6'.repeat(101)])assert.deepEqual(applyLearningStep(id,'packSize',starter,input),{ok:false,reason:'input'});
 assert.deepEqual(applyLearningStep('unknown','packSize',starter,'6'),{ok:false,reason:'unknown'});
 assert.deepEqual(applyLearningStep(id,'unknown',starter,'6'),{ok:false,reason:'unknown'});
 const clinic=CAREER_JOBS.find(j=>j.id==='clinic-form')!;
 for(const source of ['<script>alert(1)</script>'+clinic.files['booking.html'],clinic.files['booking.html'].replace('<form>','<form onsubmit="bad()">')])assert.deepEqual(applyLearningStep(clinic.id,'label-for',{'booking.html':source},'name'),{ok:false,reason:'format'});
 assert.equal(restoreLearningFile(id,'pricing.json'),starter['pricing.json']);assert.equal(restoreLearningFile(id,'../pricing.json'),null);assert.equal(restoreLearningFile('unknown','pricing.json'),null);
});
test('act three teaches actual JSON property syntax and bounded expression practice',()=>{
 const job=CAREER_JOBS.find(j=>j.id==='community-api')!,step=careerLearningSteps(job.id)[0];
 assert.equal(learningInput(step,step.correct,3),'"path": "/api/events"');
 for(const input of ['read.path = "/api/events"','"method": "GET"','"path": "/api/events", "persist": true'])assert.deepEqual(applyLearningStep(job.id,step.id,job.files,input),{ok:false,reason:'input'});
 const result=applyLearningStep(job.id,step.id,job.files,'"path": "/api/events",');assert.equal(result.ok,true);if(result.ok){const parsed=JSON.parse(result.content);assert.equal(parsed.read.path,'/api/events');assert.equal(parsed.read.method,'POST');assert.equal(parsed.persist,false);}
 const backup=CAREER_JOBS.find(j=>j.id==='archive-backup')!;
 assert.deepEqual(applyLearningStep(backup.id,'inclusive',backup.files,'daysOld <= 7; process.exit()'),{ok:false,reason:'input'});
});

test('equivalent boundary comparisons and commuted totals update the same client policy',()=>{
 for(const [id,key,input,expected] of [
  ['archive-backup','inclusive','(7 >= daysOld)',true],['archive-backup','inclusive','daysOld<8',true],
  ['archive-backup','inclusive','7>daysOld',false],['festival-report','operation','unit*quantity',true],
  ['festival-report','operation','unit + quantity',false],
  ['festival-report','operation','quantity * (unit)',true],
  ['festival-report','operation','(((unit)) * (quantity))',true],
  ['archive-backup','inclusive','(7) >= (daysOld)',true],
 ] as const){
  const files=CAREER_JOBS.find(job=>job.id===id)!.files;
  const result=applyLearningStep(id,key,files,input);
  assert.equal(result.ok&&result.correct,expected);
  assert.equal(result.ok,true);
 }
 const files=CAREER_JOBS.find(job=>job.id==='festival-report')!.files;
 for(const expr of ['units*quantity','unit * unit','u nit * quantity','unit*quantity + 0','(unit*quantity','quantity(unit)','quanti(ty)*unit','unit * (quantity + unit)']){
  assert.deepEqual(applyLearningStep('festival-report','operation',files,expr),{ok:false,reason:'input'});
 }
});
