import test from 'node:test';
import assert from 'node:assert/strict';
import {apiRequest,createGame,runCodeChecks} from './engine.ts';
import {cafeService,kitchenPreview,parseBackend,traceKitchen} from './cafe-backend.ts';
import {starterFiles} from './starter-files.ts';
import {coachRepairSelection} from './coach-edit.ts';

const original=starterFiles('ko')['server.py'];
const direct=(source:string)=>source
 .replace('@app.get(MENU_PATH)',"@app.get('/api/menu')")
 .replace('    if SAVE_ORDERS:\n        orders.append(order)','    orders.append(order)');
const bare=(source:string)=>direct(source).replace(/^MENU_PATH = .*$/m,'').replace(/^SAVE_ORDERS = .*$/m,'');
const order=JSON.stringify({item:'coffee',quantity:3});

test('the same customer can reach the kitchen through settings or a direct Flask handler in each language',()=>{
 for(const [lang,drink] of [['ko','아메리카노'],['en','Americano'],['ja','アメリカーノ'],['zh','美式咖啡']] as const){
  const initial=starterFiles(lang)['server.py'];
  const standard=initial.replace('"/menu"', "'/api/menu'").replace('False','True');
  for(const source of [standard,direct(initial),bare(initial),bare(initial).replace("@app.get('/api/menu')",'@app.route("/api/menu", methods=["GET"])'),standard.replace('if SAVE_ORDERS:', 'if SAVE_ORDERS is True:')]){
   assert.deepEqual(cafeService(source),{route:'/api/menu',save:true,drink});
   assert.deepEqual(parseBackend(source),{route:'/api/menu',save:true});
   const s=createGame(),server=s.machines.server;
   server.processes.backend=true;server.backendSource=source;
   const menu=apiRequest(s,'GET','/api/menu','');
   assert.deepEqual(menu.data,[{id:1,name:drink,price:4500}]);
   const request=apiRequest(menu.state,'POST','/api/orders',order);
   assert.equal(request.status,201);
   assert.equal(request.state.orders.length,1);
   assert.deepEqual(request.state.apiEvidence,{menu:true,order:true});
   assert.equal(s.orders.length,0);
  }
 }
});

test('an OK response is not a saved ticket and a dry run can never stand in for live evidence',()=>{
 const s=createGame(),server=s.machines.server;
 const routeOnly=original.replace('"/menu"','"/api/menu"');
 assert.deepEqual(kitchenPreview(original),{kind:'ready',route:'/menu',get:404,post:201,stored:false,drink:'아메리카노'});
 assert.deepEqual(kitchenPreview(routeOnly),{kind:'ready',route:'/api/menu',get:200,post:201,stored:false,drink:'아메리카노'});
 server.processes.backend=true;server.backendSource=routeOnly;
 const sent=apiRequest(s,'POST','/api/orders',order);
 assert.equal(sent.status,201);
 assert.equal(sent.state.orders.length,0);
 assert.equal(sent.state.apiEvidence.order,false);
 kitchenPreview(direct(original));
 assert.deepEqual(s.apiEvidence,{menu:false,order:false});
 s.mission=2;
 assert.ok(runCodeChecks(s).every(row=>!row.passed));
});

test('walk the exact same local ticket from request to reply, including inline and skipped writes',()=>{
 for(const lang of ['ko','en','ja','zh'] as const){
  const base=starterFiles(lang)['server.py'];
  for(const [source,stored,conditional] of [
   [base,false,true],[base.replace('False','True'),true,true],
   [base.replace('if SAVE_ORDERS:', 'if True:'),true,true],
   [base.replace('if SAVE_ORDERS:', 'if False == True:'),false,true],
   [bare(base),true,false],[direct(base),true,false],
   ['# old orders.append(order)\n\n'+base.replace('if SAVE_ORDERS:', 'if SAVE_ORDERS: # why?\n        # blank'),false,true],
  ] as const){
   const result=traceKitchen(source);
   assert.equal(result.kind,'ready');
   assert.equal(result.stored,stored);
   const {request,guard,append,reply}=result.trace;
   assert.equal(Boolean(guard),conditional);
   for(const step of [request,guard,append,reply]){
    if(step)assert.ok(source.split('\n')[step.line-1].trim().startsWith(step.code));
   }
   assert.equal(request.code,'order = request.get_json()');
   assert.equal(reply.code,'return jsonify(order), 201');
   assert.equal(append.code,'orders.append(order)');
   assert.ok(request.line<append.line&&append.line<reply.line);
   if(guard)assert.ok(request.line<guard.line&&guard.line<append.line);
   assert.deepEqual(traceKitchen(source),result);
   assert.equal(result.post,201);
  }
 }
});

test('valid block style works but joined statements and a conditional response do not count as valid Python',()=>{
 for(const src of [original.replace(/^(    )/gm,'  '),original.replace('orders = []','orders=[]'),original.replace('"/menu"','"/menu#old"')]){
  assert.equal(traceKitchen(src).kind,'ready');
 }
 for(const src of [
  original.replace('    return jsonify(order)','        return jsonify(order)'),
  original.replace('    return jsonify([','return jsonify(['),
  original.replace('    app.run','app.run'),
  original.replace('def menu():\n    return','def menu():\n    \nreturn'),
  original.replace('from flask import Flask','from flask\nimport Flask'),
  original.replace('return jsonify(order), 201','return\n    jsonify(order), 201'),
  original.replace('    order =','    # skip\norder ='),
 ]){
  assert.equal(traceKitchen(src).kind,'broken');
  assert.throws(()=>parseBackend(src));
 }
});

test('the locator selects the effective literal rather than unused settings',()=>{
 const source=original.replace('@app.get(MENU_PATH)',"@app.get('/off')").replace('if SAVE_ORDERS:', 'if False:');
 assert.deepEqual(parseBackend(source),{route:'/off',save:false});
 for(const [stage,token] of [['route',"'/off'"],['keep','False']] as const){
  const selected=coachRepairSelection(stage,source)!;
  assert.equal(selected[0],source.lastIndexOf(token));
  assert.equal(source.slice(...selected),token);
 }
});

test('invalid routes, wrong indentation and unsupported edits remain visible without running Python',()=>{
 for(const wrong of [
  original.replace('if SAVE_ORDERS:', 'if 1:'),
  original.replace('False','true'),
  original.replace('@app.get(MENU_PATH)','@app.post("/api/menu")'),
  original.replace('"/menu"','"menu"'),
  original.replace('        orders.append','    orders.append'),
  original.replace('orders.append(order)','orders.append(1)'),
  bare(original).replace("get('/api/menu')","get('/api/menu', methods=['GET'])"),
  bare(original).replace("get('/api/menu')","route('/api/menu', methods=['POST'])"),
  bare(original).replace('    orders.append(order)',''),
  bare(original)+'\nprint("unrelated line")\n',
 ]){
  assert.throws(()=>parseBackend(wrong));
  assert.equal(kitchenPreview(wrong).kind,'broken');
 }
 assert.deepEqual(kitchenPreview(original.replace('"/menu"','"menu"')),{kind:'broken',reason:'slash'});
});
