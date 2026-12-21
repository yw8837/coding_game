import {test} from 'node:test';
import assert from 'node:assert/strict';
import {starterFiles} from './starter-files.ts';
import {openingReceipt} from './opening-receipt.ts';

function shop(lang:'ko'|'en'|'ja'|'zh'='en'){
 const files=starterFiles(lang);
 files['server.py']=files['server.py'].replace('"/menu"','"/api/menu"').replace('False','True');
 files['app.js']='function calculateTotal(price, quantity) { return quantity * price; }';
 return files;
}

test('opening tells the first customer what the shipped till and kitchen actually return',()=>{
 for(const [lang,drink] of [['ko','아메리카노'],['en','Americano'],['ja','アメリカーノ'],['zh','美式咖啡']] as const){
  const files=Object.freeze(shop(lang));
  assert.deepEqual(openingReceipt(files),{drink,quantity:2,total:9000});
 }
});

test('opening never invents a successful sale for incomplete, outdated or broken files',()=>{
 const files=shop();
 assert.equal(openingReceipt(null),null);
 assert.equal(openingReceipt({}),null);
 assert.equal(openingReceipt(starterFiles('ko')),null);
 for(const formula of ['price + quantity','13500','(']){
  assert.equal(openingReceipt({...files,'app.js':'function calculateTotal(price, quantity) { return '+formula+'; }'}),null);
 }
 for(const server of ['','broken',files['server.py'].replace('True','False'),files['server.py'].replace('"/api/menu"','"/menu"')]){
  assert.equal(openingReceipt({...files,'server.py':server}),null);
 }
});
