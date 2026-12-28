import test from 'node:test';
import assert from 'node:assert/strict';
import {CAREER_JOBS} from './career-content.ts';
import {evaluateCareer,exampleSolution} from './career-evaluation.ts';
import {careerDayLabel,careerDisplayValue,customerCaseName,customerOutcome,receiptValue} from './career-display.ts';
import {careerScenarios} from './career-playground.ts';

function casesFor(id:string){
 const files=CAREER_JOBS.find(job=>job.id===id)!.files;
 return careerScenarios(id,files)!.cases;
}

test('bookshop tickets identify the input and amount under review, leaving the threshold for the player to find',()=>{
 const [,bill,,discount]=casesFor('bookstore-invoice');
 assert.equal(bill.name.en,'Invoice at 15,000 boundary');
 assert.equal(discount.name.en,'No discount at 14,999');
 for(const lang of ['ko','en','ja','zh'] as const){
  const a=customerCaseName(bill.name,lang),b=customerCaseName(discount.name,lang);
  assert.match(a,/15,000/);
  assert.match(b,/14,999/);
  assert.doesNotMatch(a+b,/경계|없음|boundary|no discount|境界|割引なし|门槛|无折扣/i);
 }
 assert.equal(bill.expected,'14300');
 assert.equal(discount.expected,'0');
});

test('customer labels describe stock and sales without renaming the underlying records',()=>{
 const labels=[
  ['florist-stock','판매할 장미','Roses for sale','販売用のバラ','可售玫瑰'],
  ['market-filter','사과','Apples','りんご','苹果'],
  ['festival-report','빵집 매출','Bakery sales','パン屋の売上','面包店销售额'],
  ['archive-backup','오늘 사본','Today’s copy','今日のコピー','今天的备份'],
 ];
 for(const [id,...names] of labels){
  const files=CAREER_JOBS.find(item=>item.id===id)!.files;
  const {cases}=careerScenarios(id,files)!;
  const before=JSON.stringify(cases);
  assert.deepEqual((['ko','en','ja','zh'] as const).map(lang=>customerCaseName(cases[0].name,lang)),names);
  assert.equal(JSON.stringify(cases),before);
 }
 const carrot=casesFor('market-filter')[1];
 assert.equal(customerOutcome('market-filter',carrot,'carrot','ko'),'진열 중');
 assert.equal(customerOutcome('market-filter',carrot,'apple','ko'),'apple');
 assert.equal(customerOutcome('market-filter',carrot,'true','ko'),'true');
 assert.equal(receiptValue('market-filter','carrot','ko'),'carrot');
 assert.equal(customerOutcome('contacts-clean',casesFor('contacts-clean')[3],'true','zh'),'含空地址');
 assert.equal(customerOutcome('workshop-slots',casesFor('workshop-slots')[2],'false','ja'),'順番が違う');
 assert.equal(customerOutcome('photo-cache',casesFor('photo-cache')[3],'true','en'),'Separate albums');
});

test('the meaning of an observation travels with the check even when the choices are reversed',()=>{
 const clinic=casesFor('clinic-form').reverse();
 const render=(value:string)=>clinic.map(check=>customerOutcome('clinic-form',check,value,'en'));
 assert.deepEqual(render('true'),['Booking sent','Blank blocked','Cursor moves']);
 assert.deepEqual(render('false'),['Not sent','Blank allowed','No focus']);
});

test('shop screens report what changed, while receipts keep the raw program output',()=>{
 for(const lang of ['ko','en','ja','zh'] as const){
  const results=new Set<string>();
  for(const mark of ['true','false']){
   for(const check of casesFor('clinic-form')){
    const outcome=customerOutcome('clinic-form',check,mark,lang);
    assert.doesNotMatch(outcome,/^(?:Yes|No|true|false|예|아니요|はい|いいえ|是|否)$/);
    if(lang!=='ko')assert.doesNotMatch(outcome,/[가-힣]/);
    results.add(outcome);
   }
   for(const id of ['library-loans','bike-hours','market-filter','archive-backup']){
    const check=casesFor(id).find(item=>['true','false'].includes(item.expected))!;
    const outcome=customerOutcome(id,check,mark,lang);
    assert.equal(receiptValue(id,mark,lang),outcome+' ('+mark+')');
   }
  }
  assert.equal(results.size,6);
 }
 assert.equal(customerOutcome('clinic-form',casesFor('clinic-form')[1],'false','en'),'Blank allowed');
 assert.equal(customerOutcome('library-loans',casesFor('library-loans')[0],'true','ko'),'대출 가능');
 assert.equal(customerOutcome('museum-layout',casesFor('museum-layout')[0],'320','en'),'320px');
 assert.equal(customerOutcome('bakery-price',casesFor('bakery-price')[0],'12600','ko'),'12,600 ₩');
 assert.equal(customerOutcome('workshop-slots',casesFor('workshop-slots')[1],'30','ja'),'30分');
 assert.equal(customerOutcome('contacts-clean',casesFor('contacts-clean')[0],'missing','zh'),'不在列表中');
});
test('day stamps read as plain words in every language while the judged string stays untouched',()=>{
 const cases:[string,string,string,string][]=[
  ['D+1 08:00','다음 날 08:00','Next day 08:00','翌日 08:00'],['D-1 23:00','전날 23:00','Previous day 23:00','前日 23:00'],
  ['D+0 11:00','같은 날 11:00','Same day 11:00','同じ日 11:00'],['D+2 01:30','2일 뒤 01:30','2 days later 01:30','2日後 01:30'],['D-3 05:00','3일 전 05:00','3 days earlier 05:00','3日前 05:00']];
 for(const [raw,ko,en,ja] of cases)assert.deepEqual([careerDisplayValue(raw,'ko'),careerDisplayValue(raw,'en'),careerDisplayValue(raw,'ja')],[ko,en,ja]);
 for(const raw of ['12600','true','D+1 8:00','D+1 08:00 ','UTC 23:00','["a","b"]'])assert.equal(careerDisplayValue(raw,'ko'),raw);
 assert.equal(careerDayLabel(1,'ja'),'翌日');
 const evaluation=evaluateCareer('tutor-timezone',exampleSolution('tutor-timezone'));assert.equal(evaluation.passed,true);
 assert.deepEqual(evaluation.checks.map(check=>check.actual),['D+1 08:00','D+0 11:00','D+1 03:00']);
 assert.deepEqual(evaluation.checks.map(check=>careerDisplayValue(check.actual,'ko')),['다음 날 08:00','같은 날 11:00','다음 날 03:00']);
});

test('the kept-log check reads as a line count, and only for log lines',()=>{
 const job=CAREER_JOBS.find(item=>item.id==='transit-logs')!,count=job.files['service.log'].trim().split(/\r?\n/).length;
 const keep=(files:Record<string,string>)=>evaluateCareer(job.id,files).checks.find(check=>check.name.en==='Keep every original log entry')!;
 const kept=keep(exampleSolution(job.id));assert.equal(kept.passed,true);
 assert.equal(careerDisplayValue(kept.expected,'ko',kept.expected),`${count}줄 모두 유지`);
 assert.equal(careerDisplayValue(kept.actual,'en',kept.expected),`All ${count} lines kept`);
 const trimmed=exampleSolution(job.id);trimmed['service.log']=trimmed['service.log'].trim().split(/\r?\n/).slice(1).join('\n')+'\n';
 const dropped=keep(trimmed);assert.equal(dropped.passed,false);
 assert.equal(careerDisplayValue(dropped.actual,'ko',dropped.expected),`${count-1}줄 · 원본 ${count}줄과 다름`);
 assert.equal(careerDisplayValue(dropped.actual,'ja',dropped.expected),`${count-1}行 · 元の${count}行と違います`);
 assert.equal(careerDisplayValue('["a@x.test","b@x.test"]','ko','["a@x.test"]'),'["a@x.test","b@x.test"]');
 assert.equal(careerDisplayValue('not json','ko',kept.expected),'not json');
});
