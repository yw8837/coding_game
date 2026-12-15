import {test} from 'node:test';
import assert from 'node:assert/strict';
import {act,createGame,projectFiles} from './engine.ts';
import {assist} from './assisted.ts';
import {coachStage} from './coach.ts';
import {readSave} from './save.ts';
import {cafeCustomerChecks,cafeOrderResult,guidedRemainingOrders} from './guided-checkout.ts';

function checkout(){
 let state=assist(createGame(),'prepare');state.mission=1;state.completed=[0];state.gameplay.inspected.push(1);
 state=act(state,{type:'edit',path:'app.js',content:'function calculateTotal(price, quantity) { const total = quantity * price; return total; }'});
 return state;
}

test('guided checkout requires one manual order and verifies the other actual receipts without rewarding or delivering',()=>{
 for(const edition of ['full','demo'] as const){
  let state=checkout();const {credits,xp}=state,source=projectFiles(state)['app.js'];
  assert.deepEqual(guidedRemainingOrders(state),[]);
  state=act(state,{type:'serve-customer',customer:0,quantity:1},edition);
  assert.equal(state.gameplay.servedCustomers,0);
  state=act(state,{type:'serve-customer',customer:0,quantity:2},edition);
  assert.equal(state.gameplay.servedCustomers,1);
  assert.equal(coachStage(state),'serve');
  assert.deepEqual(cafeCustomerChecks(source).map(row=>[row.value,row.expected,row.passed]),[[9000,9000,true],[15000,15000,true],[5500,5500,true]]);
  const actions=guidedRemainingOrders(state);assert.equal(actions.length,2);
  for(const action of actions)state=act(state,action,edition);
  assert.equal(state.gameplay.servedCustomers,3);assert.equal(coachStage(state),'trial');
  assert.equal(state.tests,null);assert.equal(state.credits,credits);assert.equal(state.xp,xp);assert.deepEqual(state.completed,[0]);
  assert.equal(projectFiles(state)['app.js'],source);assert.deepEqual(guidedRemainingOrders(state),[]);
 }
});

test('automatic receipts resume from both legacy partial saves and cannot substitute for a valid general rule',()=>{
 for(const served of [1,2]){
  let state=checkout();state.gameplay.servedCustomers=served;
  state=readSave(JSON.stringify(state));
  assert.equal(guidedRemainingOrders(state).length,3-served);
  for(const action of guidedRemainingOrders(state))state=act(state,action);
  assert.equal(state.gameplay.servedCustomers,3);
  assert.equal(coachStage(state),'trial');
 }
 let state=checkout();state.gameplay.servedCustomers=1;
 state=act(state,{type:'edit',path:'app.js',content:'function calculateTotal(price, quantity) { return 9000; }'});
 assert.deepEqual(guidedRemainingOrders(state),[]);assert.equal(coachStage(state),'rule');
 assert.deepEqual(cafeCustomerChecks(projectFiles(state)['app.js']).map(row=>row.passed),[true,false,false]);
 state=act(state,{type:'edit',path:'app.js',content:'function calculateTotal(price, quantity) { return price * quantity + (quantity - 1) * (quantity - 2) * (quantity - 3); }'});
 assert.ok(cafeCustomerChecks(projectFiles(state)['app.js']).every(row=>row.passed));
 assert.deepEqual(guidedRemainingOrders(state),[],'the three visible receipts cannot replace general-rule checks including zero');
 state.mission=0;assert.deepEqual(guidedRemainingOrders(state),[]);
});

test('counter feedback explains common authored errors and permits the zero-cup experiment',()=>{
 const source='function calculateTotal(price, quantity) { return price * quantity; }';
 assert.deepEqual(cafeOrderResult(source,4500,0),{value:0,issue:null});
 assert.equal(cafeOrderResult(source.replace('*','×'),4500,3).issue,'multiply-sign');
 assert.equal(cafeOrderResult(source.replace('return price * quantity;','const amount = price * quantity;'),4500,3).issue,'missing-return');
 assert.equal(cafeOrderResult(source.replace('price * quantity','(price * quantity'),4500,3).issue,'closing-bracket');
 assert.deepEqual(cafeOrderResult(source.replace('return price','return pric'),4500,3),{value:null,issue:'unknown-value',token:'pric'});
 assert.equal(cafeOrderResult(source.replace('price * quantity','price / 0'),4500,3).issue,'invalid-number');
 assert.equal(cafeOrderResult(source.replace('return price * quantity;','return ;'),4500,3).issue,'syntax');
});
