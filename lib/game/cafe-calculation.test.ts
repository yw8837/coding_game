import test from 'node:test';
import assert from 'node:assert/strict';
import {assist} from './assisted.ts';
import {act,calculateTotal,createGame,runCodeChecks} from './engine.ts';
import {lessonFacts} from './lesson.ts';
import {MISSIONS} from './content.ts';
import {readSave} from './save.ts';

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
