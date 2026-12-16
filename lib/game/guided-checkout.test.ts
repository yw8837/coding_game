import {test} from 'node:test';
import assert from 'node:assert/strict';
import {act,createGame,projectFiles} from './engine.ts';
import {assist} from './assisted.ts';
import {coachStage} from './coach.ts';
import {readSave} from './save.ts';
import {cafeCustomerChecks,cafeHandoffTicket,cafeOrderResult,guidedRemainingOrders} from './guided-checkout.ts';

test('the first receipt previews the next checkout without touching the published menu, payout or save',()=>{
 const state=assist(createGame(),'prepare');
 state.completed=[0];
 const snapshot=JSON.stringify(state);
 assert.deepEqual(cafeHandoffTicket(0,state),{kind:'report',total:4503});
 assert.equal(JSON.stringify(state),snapshot);
 const next=act(state,{type:'next-mission'});
 assert.equal(cafeOrderResult(projectFiles(next)['app.js'],4500,3).value,4503);
 assert.equal(cafeOrderResult(state.repo!.deployed.files['app.js'],4500,3).value,13500);
 state.repo!.commits[0].files['app.js']='function calculateTotal(price, quantity) { return price - quantity; }';
 assert.deepEqual(cafeHandoffTicket(0,state),{kind:'report',total:4497});
 assert.equal(cafeOrderResult(projectFiles(act(state,{type:'next-mission'}))['app.js'],4500,3).value,4497);
});

test('the repaired receipt reads the deployed calculation, not a new draft or a constant',()=>{
 const state=checkout();
 const deployed=state.repo!.deployed.files;
 deployed['app.js']=projectFiles(state)['app.js'];
 const draft=act(state,{type:'edit',path:'app.js',content:'function calculateTotal(price, quantity) { return 1; }'});
 assert.deepEqual(cafeHandoffTicket(1,draft),{kind:'checkout',previous:4503,total:13500});
 deployed['app.js']='function calculateTotal(price, quantity) { return 12200; }';
 assert.deepEqual(cafeHandoffTicket(1,state),{kind:'checkout',previous:4503,total:12200});
 delete deployed['app.js'];
 assert.deepEqual(cafeHandoffTicket(1,state),{kind:'checkout',previous:4503,total:null});
});

test('the kitchen slip uses only the latest recorded server order, including custom items',()=>{
 const state=createGame();
 state.localOrders.push({id:1,item:'Local only',quantity:3});
 assert.deepEqual(cafeHandoffTicket(2,state),{kind:'kitchen',order:undefined});
 const order={id:2,item:'Mango tea',quantity:99};
 state.orders.push({id:1,item:'Latte',quantity:1},order);
 assert.deepEqual(cafeHandoffTicket(2,state),{kind:'kitchen',order});
 assert.equal(state.orders.length,2);
});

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
