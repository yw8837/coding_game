import test from 'node:test';
import assert from 'node:assert/strict';
import {assist} from './assisted.ts';
import {act,calculateTotal,createGame,runCodeChecks,projectFiles,sourceHash} from './engine.ts';
import {lessonFacts} from './lesson.ts';
import {MISSIONS} from './content.ts';
import {readSave} from './save.ts';
import {failedMissionChecks} from './check-feedback.ts';
import {translate} from './translations.ts';
import {counterComparison} from './guided-checkout.ts';

function checked(source:string){
 const state=withRule(source);
 state.tests={mission:1,hash:sourceHash(projectFiles(state)),checks:runCodeChecks(state)};
 return state;
}

test('the failed order on screen matches the receipt tested, without renaming the evidence',()=>{
 const state=checked('function calculateTotal(price, quantity) { return 13500; }');
 for(const copy of [state,readSave(JSON.stringify(state))]){
  const saved=JSON.stringify(copy.tests);
  const row=failedMissionChecks(copy)[0];
  assert.equal(row.name,'1,800 × 4 = 7,200 ₩');
  assert.equal(row.detail,'실제 결과: 13,500원');
  assert.deepEqual(row.order,{price:1800,quantity:4});
  assert.equal(translate(row.detail!,'ja'),'実際の結果：13,500ウォン');
  assert.equal(JSON.stringify(copy.tests),saved);
 }
});

test('a failing extra price and large quantity can be compared on the counter',()=>{
 const code='function calculateTotal(price, quantity) { return price * quantity; }';
 assert.deepEqual(counterComparison(code,1800,4,'cups'),{price:1800,cups:5,charged:7200,next:9000,delta:1800,expected:1800});
 assert.equal(counterComparison(code,5000,12,'cups')?.cups,11);
 assert.equal(counterComparison(code,0,4,'price')?.price,4500);
 assert.equal(counterComparison(code,100,55,'cups'),null);
});

test('parser diagnostics for the register and odd totals are readable in every shipped language',()=>{
 const expressions=['return pric * quantity;', 'return price × quantity;', 'return (price;', 'return 2/0;', '',
  'return;', 'return price; return 0;', 'let price=0; return price;', 'let = 3;', 'return -1.1;'];
 for(const expression of expressions){
  const failure=failedMissionChecks(checked('function calculateTotal(price, quantity) { '+expression+' }'))[0];
  assert.ok(failure.detail);
  for(const lang of ['en','ja','zh'] as const){
   const detail=translate(failure.detail!,lang);
   assert.doesNotMatch(detail,/[가-힣]/);
   if(expression.includes('pric '))assert.match(detail,/pric/);
  }
 }
});

function withRule(source:string){
 let state=assist(createGame(),'prepare');state.mission=1;state.completed=[0];
 state=act(state,{type:'edit',path:'app.js',content:source});return state;
}

test('cafe arithmetic accepts simple ASI and multiline equivalent expressions',()=>{
 for(const newline of ['\n','\r\n']){
  const source=['function calculateTotal(price, quantity) {',' const unit = price',' let total = unit *',' quantity',' return total','}'].join(newline);
  assert.equal(calculateTotal(source,1800,7),12600);
  const state=withRule(source);
  assert.equal(lessonFacts(state).rule,true);
  assert.ok(runCodeChecks(state).every(check=>check.passed));
 }
 assert.equal(calculateTotal('function calculateTotal(price, quantity) { const/* unit */total = quantity * price; return total; }',2300,5),11500);
});

test('ASI support does not turn a bare return or missing separator into a valid result',()=>{
 for(const body of ['return\n price * quantity','return  \r\n price * quantity','return /* newline\n comment */ price * quantity','const total = price * quantity return total','const total = price *\n return total']){
  assert.throws(()=>calculateTotal('function calculateTotal(price, quantity) { '+body+' }',4500,3));
 }
 assert.equal(calculateTotal('function calculateTotal(price, quantity) { return(\n price * quantity\n); }',5000,2),10000);
});

test('cafe checks reject a training-only rule and preserve the four saved check names',()=>{
 const state=withRule('function calculateTotal(price, quantity) { return price * quantity + quantity * (quantity - 1) * (quantity - 2) * (quantity - 3); }');
 assert.equal(lessonFacts(state).rule,false);
 const checks=runCodeChecks(state);
 assert.deepEqual(checks.map(check=>check.name),MISSIONS[1].checkNames);
 assert.ok(checks.some(check=>!check.passed));
 assert.equal(lessonFacts(readSave(JSON.stringify(state))).rule,false);
 assert.match(checks.find(check=>!check.passed)!.detail!,/× 4|× 5|× 6/);
});

test('an equivalent arithmetic rule passes new prices, larger counts and zero-price orders',()=>{
 const state=withRule('function calculateTotal(price, quantity) { const half = price / 2; return quantity * (half + half); }');
 assert.equal(lessonFacts(state).rule,true);
 assert.ok(runCodeChecks(state).every(check=>check.passed));
 assert.ok(runCodeChecks(readSave(JSON.stringify(state))).every(check=>check.passed));
});
