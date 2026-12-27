import test from 'node:test';
import assert from 'node:assert/strict';
import {codeCompletions} from './input-tools.ts';
test('function editor completes in-file properties and supported chained methods at the cursor',()=>{
 const source='function solve(input) { const rows = input.items; return input.it';
 const property=codeCompletions('catalog.js',source,source.length).find(x=>x.text==='input.items')!;
 assert.ok(property);assert.equal(source.slice(0,property.start)+property.text+source.slice(property.end),source.slice(0,-8)+'input.items');
 const chained='return input.items.fi';
 assert.equal(codeCompletions('catalog.js',chained,chained.length)[0]?.text,'input.items.filter');
 assert.equal(codeCompletions('dedupe.js','name.toL',8)[0]?.text,'name.toLowerCase');
 assert.equal(codeCompletions('receipt.js','ret',3)[0]?.text,'return');
});

test('Python job completion knows CSV and local identifiers without borrowing the café server',()=>{
 const options=(text:string)=>codeCompletions('/home/dev/automation/bakery-receipts/receipt.py',text,text.length);
 assert.equal(options('for x in csv.Di')[0].text,'csv.DictReader');
 assert.equal(options('pri')[0].text,'print');
 const line='subtotal = 3\namount-subt';
 const item=options(line).find(x=>x.text==='subtotal')!;
 assert.equal(line.slice(0,item.start)+item.text+line.slice(item.end),'subtotal = 3\namount-subtotal');
 assert.deepEqual(options('MENU_'),[]);
 assert.equal(codeCompletions('server.py','MENU_',5)[0]?.text,'MENU_PATH');
 assert.ok(options('').length>0);
 assert.deepEqual(options('# csv.Di'),[]);
 assert.deepEqual(options('print("pri'),[]);
 assert.deepEqual(options('print("it\\\"s #") # csv.Di'),[]);
});
test('SQL suggestions ignore letter case, never inject a clause, and leave literals and suffixes alone',()=>{
 const suggest=(s:string,at=s.length)=>codeCompletions('query.sql',s,at);
 assert.equal(suggest('sel')[0].text,'SELECT');
 assert.equal(suggest('SELECT name Fr')[0].text,'FROM');
 assert.deepEqual(suggest('SELECT available, ava').map(x=>x.text),['available']);
 assert.equal(suggest('SELECT name FROM menu wh')[0].text,'WHERE');
 assert.ok(suggest('SELECT name ').every(x=>/^[A-Z]+$/.test(x.text)));
 assert.ok(suggest('').length>0&&suggest('').length<=12);
 assert.deepEqual(suggest("WHERE item='wh"),[]);
 assert.deepEqual(suggest('SELECT 1 -- wh'),[]);
 assert.deepEqual(suggest('SELECT',3),[]);
 assert.deepEqual(suggest('SELECT 12.'),[]);
 assert.deepEqual(suggest('SELECT unknownColXX FROM menu WHERE pri'),[]);
});
