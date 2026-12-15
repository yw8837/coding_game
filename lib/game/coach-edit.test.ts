import {test} from 'node:test';
import assert from 'node:assert/strict';
import {act,createGame,projectFiles,calculateTotal} from './engine.ts';
import {assist} from './assisted.ts';
import {coachEdit,coachEditIssue,coachDraftEdit,coachRepairSelection,type CoachEdit} from './coach-edit.ts';
import {coachStage} from './coach.ts';

test('locating the menu width skips max-width even when it comes first',()=>{
 const css='.menu-grid { max-width: 100%; width: 960px; }';
 const range=coachRepairSelection('size',css);
 assert.ok(range);
 assert.equal(css.slice(...range),'960px');
 assert.equal(coachRepairSelection('size','.menu-grid { max-width: 100%; }'),null);
});

test('locating an erased value returns a caret inside its original heading, declaration or line',()=>{
 const examples=[
  ['sign','<h1 id="cafe">','</h1>'],
  ['size','.menu-grid { width: ','; margin-top: 32px; }'],
  ['size','.menu-grid { width:', ';\n  color: red; }'],
  ['size','.menu-grid { width:','\n  margin-top: 32px;\n}'],
  ['rule','function calculateTotal(price, quantity) {\n  return ',';\n}'],
  ['rule','return ','\n  next();'],
  ['route','MENU_PATH = ','\r\nSAVE_ORDERS = False'],
  ['keep','SAVE_ORDERS = ','\n@app.post("/orders")'],
 ] as const;
 for(const [stage,before,after] of examples){
  assert.deepEqual(coachRepairSelection(stage,before+after),[before.length,before.length],stage);
 }
});

test('replacing a value never selects the closing tag or a neighboring server setting',()=>{
 for(const name of ['1','h1','H1','🍵 모노']){
  const prefix='<main>\n  <h1 class="title">';
  const html=prefix+name+'</h1>\n</main>';
  assert.deepEqual(coachRepairSelection('sign',html),[prefix.length,prefix.length+name.length]);
 }
 const server='MENU_PATH = "/menu"  # public menu\nSAVE_ORDERS = False  # local setting';
 const route=coachRepairSelection('route',server), keep=coachRepairSelection('keep',server);
 assert.ok(route&&keep);
 assert.equal(server.slice(...route),'"/menu"');
 assert.equal(server.slice(...keep),'False');
 const js='function calculateTotal(price, quantity) { return price + quantity; }';
 const formula=coachRepairSelection('rule',js);
 assert.ok(formula);
 assert.equal(js.slice(...formula),'price + quantity');
});

test('novice edits write typed values to actual files without granting completion or replacing other work',()=>{
 let s=assist(createGame(),'prepare');s=act(s,{type:'inspect-preview',mobile:true,quantity:0});
 const edit=(key:CoachEdit,value:string)=>{const a=coachEdit(s,key,value);assert.ok(a);s=act(s,a);};
 s=act(s,{type:'edit',path:'index.html',content:projectFiles(s)['index.html']+'\n<!-- my footer -->'});
 edit('sign','내 작은 카페');assert.match(projectFiles(s)['index.html'],/<h1>내 작은 카페<\/h1>/);assert.equal(coachStage(s),'sign');
 edit('sign','Mono Cafe');assert.equal(coachStage(s),'size');assert.match(projectFiles(s)['index.html'],/<!-- my footer -->$/);
 edit('size','130%');assert.equal(coachStage(s),'size');edit('size','100%');assert.equal(coachStage(s),'trial');
 assert.deepEqual(assist(s,'publish').completed,[]);
 s.mission=1;s.gameplay.inspected.push(1);
 s=act(s,{type:'edit',path:'app.js',content:'// keep this note\nfunction calculateTotal(price, quantity) { return price + quantity; }'});
 edit('rule','-');assert.equal(calculateTotal(projectFiles(s)['app.js'],4500,3),4497);assert.equal(coachStage(s),'rule');
 edit('rule','*');assert.equal(calculateTotal(projectFiles(s)['app.js'],4500,3),13500);assert.equal(coachStage(s),'serve');assert.match(projectFiles(s)['app.js'],/^\/\/ keep this note/);
 assert.equal(s.gameplay.servedCustomers,0);assert.deepEqual(s.completed,[]);
 s.mission=2;
 edit('route','/my-menu');assert.equal(coachStage(s),'route');edit('route','/api/menu');assert.equal(coachStage(s),'keep');
 edit('keep','True');assert.equal(coachStage(s),'connect');assert.equal(s.apiEvidence.order,false);assert.equal(s.orders.length,0);
});

test('blank values, malformed tokens and missing source are rejected while sign markup stays inert',()=>{
 const s=assist(createGame(),'prepare');
 for(const [key,value] of [['sign',''],['sign','line\nbreak'],['size','49%'],['size','181%'],['size','100%;color:red'],['rule','**'],['route','/api/menu"'],['keep','true']] as [CoachEdit,string][])assert.equal(coachEdit(s,key,value),null);
 const action=coachEdit(s,'sign','モノカフェ <img onerror=alert(1)> & $1');assert.ok(action);
 assert.match(action.content,/モノカフェ &lt;img onerror=alert\(1\)&gt; &amp; \$1/);
 assert.equal(coachEdit(createGame(),'sign','Mono Cafe'),null);
});

test('a candidate rejected by the engine preserves the original file and cannot count as a saved edit',()=>{
 let s=assist(createGame(),'prepare');
 const source=projectFiles(s)['index.html'];
 s=act(s,{type:'edit',path:'index.html',content:source+' '.repeat(60000-source.length)});
 const original=projectFiles(s)['index.html'];assert.equal(original.length,60000);
 const candidate=coachEdit(s,'sign','Mono Cafe with a much longer title');assert.ok(candidate);assert.ok(candidate.content.length>60000);
 const next=act(s,candidate);
 assert.equal(projectFiles(next)['index.html'],original);
 assert.notEqual(projectFiles(next)[candidate.path],candidate.content);
 assert.match(next.notice,/60,000/);assert.deepEqual(next.completed,[]);
});

test('math-class multiply signs and a missing leading slash get a named reason but are never auto-corrected',()=>{
 let s=assist(createGame(),'prepare');s.mission=1;
 const app=projectFiles(s)['app.js'];
 for(const sign of ['×','x','X','✕',' x ']){assert.equal(coachEdit(s,'rule',sign),null);assert.equal(coachEditIssue('rule',sign),'multiply-sign');}
 assert.equal(projectFiles(s)['app.js'],app);
 for(const value of ['*','+','-','/','%','÷',''])assert.equal(coachEditIssue('rule',value),null);
 s=assist(createGame(),'prepare');s.mission=2;
 const server=projectFiles(s)['server.py'];
 for(const value of ['api/menu','menu','http://mono-server:8000/api/menu']){assert.equal(coachEdit(s,'route',value),null);assert.equal(coachEditIssue('route',value),'route-slash');}
 assert.equal(projectFiles(s)['server.py'],server);
 for(const value of ['/api/menu','/api menu','',' '])assert.equal(coachEditIssue('route',value),null);
 for(const [key,value] of [['sign','x'],['size','x'],['keep','x']] as [CoachEdit,string][])assert.equal(coachEditIssue(key,value),null);
});

test('repair buttons cannot change a source file until the player authors a different draft',()=>{
 const s=assist(createGame(),'prepare'),before=projectFiles(s);
 for(const stage of ['sign','size','rule','route','keep'] as const){
  const file=stage==='sign'?'index.html':stage==='size'?'style.css':stage==='rule'?'app.js':'server.py';
  assert.equal(coachDraftEdit(s,stage,before[file]),null);
  const selection=coachRepairSelection(stage,before[file]);assert.ok(selection);
  assert.deepEqual(projectFiles(s),before);
 }
 assert.equal(coachDraftEdit(s,'trial','anything'),null);
 assert.equal(coachDraftEdit(createGame(),'sign','anything'),null);
 assert.equal(coachDraftEdit(s,'sign','x'.repeat(60001)),null);
});

test('authored source preserves alternate solutions and uses behavioral checks instead of answer tokens',()=>{
 let s=assist(createGame(),'prepare');s.mission=1;s.gameplay.inspected.push(1);
 s=act(s,{type:'edit',path:'app.js',content:'function calculateTotal(price, quantity) { return price + quantity; }'});
 const source='// a different implementation\nfunction calculateTotal(price, quantity) { const cups = quantity; const amount = cups * price; return amount; }';
 const action=coachDraftEdit(s,'rule',source);assert.ok(action);
 assert.equal(action.content,source);s=act(s,action);
 assert.equal(calculateTotal(projectFiles(s)['app.js'],5000,2),10000);
 assert.equal(calculateTotal(projectFiles(s)['app.js'],4500,0),0);
 assert.equal(coachStage(s),'serve');assert.deepEqual(s.completed,[]);
 assert.equal(coachDraftEdit(s,'rule',source),null);
 const wrong=coachDraftEdit(s,'rule',source.replace('cups * price','cups + price'));assert.ok(wrong);
 s=act(s,wrong);assert.equal(coachStage(s),'rule');
});
