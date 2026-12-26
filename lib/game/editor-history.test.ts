import assert from 'node:assert/strict';
import test from 'node:test';
import {EditorHistory,previousSelection,type Edit} from './editor-history.ts';

const edit=(text:string,start=text.length,end=start):Edit=>({text,start,end});

test('only accepted changes are undoable and each tab has its own history',()=>{
 const history=new EditorHistory();
 assert.deepEqual(history.sync('constructor','a'),{canUndo:false,canRedo:false});
 history.change('constructor',edit('a'),edit('ab'));
 assert.deepEqual(history.sync('constructor','ab'),{canUndo:true,canRedo:false});
 history.change('constructor',edit('ab'),edit('ab'.repeat(10)));
 assert.equal(history.sync('constructor','ab').canUndo,true,'parent rejected an oversize draft');
 assert.equal(history.sync('other','ab').canUndo,false);
 assert.equal(history.move('other',edit('ab'),'undo'),undefined);
 history.sync('constructor','ab');
 assert.deepEqual(history.move('constructor',edit('ab'),'undo'),edit('a'));
 assert.deepEqual(history.sync('constructor','a'),{canUndo:false,canRedo:true});
 assert.deepEqual(history.move('constructor',edit('a'),'redo'),edit('ab'));
 history.sync('constructor','ab');
 assert.equal(history.sync('constructor','new terminal contents').canUndo,false);
 assert.equal(history.move('constructor',edit('new terminal contents'),'undo'),undefined);
 assert.equal(history.sync('constructor','ab').canUndo,false,'old text must not resurrect a stale history');
});

test('a real branch clears redo, but an unchanged restore does not',()=>{
 const history=new EditorHistory();
 history.change('index.html',edit('old',0,3),edit('new'));
 history.sync('index.html','new');
 assert.deepEqual(history.move('index.html',edit('new',2),'undo'),edit('old',0,3));
 history.sync('index.html','old');
 history.change('index.html',edit('old'),edit('old',0));
 assert.equal(history.sync('index.html','old').canRedo,true);
 history.change('index.html',edit('old'),edit('other'));
 assert.equal(history.sync('index.html','other').canRedo,false);
 assert.equal(history.move('index.html',edit('other'),'redo'),undefined);
});

test('one continuous word or IME conversion is a single action, not a long chain of fragments',()=>{
 const history=new EditorHistory(),file='app.js';
 const type=(a:string,b:string,group:string,at:number)=>{
  history.change(file,edit(a),edit(b),{group,at});
  history.sync(file,b);
 };
 type('','h','insertText',0);
 type('h','hi','insertText',75);
 type('hi','hi!','insertText',2500);
 type('hi!','hi!も','ime-1',2600);
 type('hi!も','hi!モノ','ime-1',4000);
 type('hi!モノ','hi!モノ店','ime-2',4030);
 for(const [from,to] of [['hi!モノ店','hi!モノ'],['hi!モノ','hi!'],['hi!','hi'],['hi','']]){
  assert.deepEqual(history.move(file,edit(from),'undo'),edit(to));
  history.sync(file,to);
 }
 assert.equal(history.move(file,edit(''),'undo'),undefined);
 assert.deepEqual(history.move(file,edit(''),'redo'),edit('hi'));
});

test('replacement restores the original selection, caret movement breaks typing, and history is bounded',()=>{
 assert.deepEqual(previousSelection('a猫b','aモノb'),edit('a猫b',1,2));
 assert.deepEqual(previousSelection('abc','ab'),edit('abc',2,3));
 assert.deepEqual(previousSelection('hello','hello!'),edit('hello'));
 const history=new EditorHistory(),file='style.css';
 history.change(file,edit(''),edit('x'),{group:'insertText',at:0});
 history.sync(file,'x');
 history.change(file,edit('x',0),edit('ax',1),{group:'insertText',at:5});
 history.sync(file,'ax');
 assert.deepEqual(history.move(file,edit('ax'),'undo'),edit('x',0));
 history.sync(file,'x');
 for(let n=0;n<100;n++){
  history.change(file,edit('x'+n),edit('x'+(n+1)));
  history.sync(file,'x'+(n+1));
 }
 for(let n=100;n>20;n--){
  assert.deepEqual(history.move(file,edit('x'+n),'undo'),edit('x'+(n-1)));
  history.sync(file,'x'+(n-1));
 }
 assert.equal(history.move(file,edit('x20'),'undo'),undefined);
});
