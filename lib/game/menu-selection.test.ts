import {test} from 'node:test';
import assert from 'node:assert/strict';
import {coachRepairSelection} from './coach-edit.ts';
import {taskSelection,type Task} from './workflow.ts';
import {menuSelection} from './menu-selection.ts';

function locate(source:string,find:'heading'|'width',expected:string|null){
 const task:Task={id:'repair',phase:2,app:'editor',title:'',detail:'',find};
 const pos=menuSelection(find,source);
 assert.deepEqual(taskSelection(task,source),pos);
 assert.deepEqual(coachRepairSelection(find==='heading'?'sign':'size',source),pos);
 if(expected===null){assert.equal(pos,null);return;}
 assert.ok(pos);
 assert.equal(source.slice(...pos),expected);
 return pos;
}

test('both editors locate the actual CSS declaration and preserve the rest of the rule',()=>{
 const prefix='/* ☕🍵 .menu-grid { width: 777px; } */\r\n.menu-grid { max-width: 100%;\r\n  --width: 11px; /* width: 2px; */\r\n  width: ';
 const tail=' !important; margin: 3px; }';
 const result=locate(prefix+'360px'+tail,'width','360px');
 assert.deepEqual(result,[prefix.length,prefix.length+5]);
 locate('.menu-grid { max-width: 42px; min-width: 10rem; }','width',null);
 locate('.other { width: 960px; } .menu-grid { --width: 960px; }','width',null);
 locate('.menu-grid { gap: 1rem; } .menu-grid { width: min(100%, 1000px) }','width','min(100%, 1000px)');
 locate('.menu-grid { width:  \n  margin-top: 32px; }','width','');
 locate('.menu-grid { content: "width: 77px;"; width: auto; }','width','auto');
 locate('.menu-grid { width: 72% /* trailing note */; }','width','72%');
});

test('a commented sign or an erased name cannot make the editor select the closing tag',()=>{
 const before='<!-- <h1>old sign</h1> -->\r\n<h1 class="large">';
 for(const name of ['','h1','モノカフェ','☕ 카페']){
  assert.deepEqual(locate(before+name+'</h1>','heading',name),[before.length,before.length+name.length]);
 }
 locate('<div id="h1">sign</div>','heading',null);
});
