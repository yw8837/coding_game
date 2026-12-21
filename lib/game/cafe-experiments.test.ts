import test from 'node:test';
import assert from 'node:assert/strict';
import {act,createGame,missionStarter,projectFiles,runCommand,checkoutWorks} from './engine.ts';
import {counterComparison} from './guided-checkout.ts';
import {REPO_URL} from './content.ts';
import {starterFiles} from './starter-files.ts';

for(const lang of ['ko','en','ja','zh'] as const){
 test(`restore brings back the client's broken checkout and original language in ${lang}`,()=>{
  let s=runCommand(createGame(),'git clone '+REPO_URL,'full',lang).state;
  const original=starterFiles(lang);
  assert.equal(missionStarter(s,'style.css'),original['style.css']);
  assert.equal(missionStarter(s,'app.js'),original['app.js']);
  s.completed=[0];
  s=act(s,{type:'next-mission'});
  const broken=projectFiles(s)['app.js'];
  assert.equal(missionStarter(s,'app.js'),broken);
  s=act(s,{type:'edit',path:'app.js',content:'// try again'});
  const reset=missionStarter(s,'app.js')!;
  assert.equal(reset,broken);
  assert.equal(checkoutWorks(reset),false);
  assert.equal(counterComparison(reset,4500,3,'cups')!.charged,4503);
  assert.equal(missionStarter(s,'server.py'),original['server.py']);
  assert.equal(missionStarter(s,'not-a-starter.txt'),undefined);
  assert.equal(missionStarter(s,'constructor'),undefined);
  assert.equal(projectFiles(s)['app.js'],'// try again');
  assert.equal(s.repo!.deployed.files['app.js'],original['app.js']);
 });
}

test('order probes change only one input and expose a lucky constant even on its matching receipt',()=>{
 const code=(expr:string)=>'function calculateTotal(price, quantity){return '+expr+'}';
 const saved=code('price + quantity');
 assert.deepEqual(counterComparison(saved,4500,3,'cups'),{price:4500,cups:4,charged:4503,next:4504,delta:1,expected:4500});
 assert.deepEqual(counterComparison(saved,4500,3,'price'),{price:5000,cups:3,charged:4503,next:5003,delta:500,expected:1500});
 const fixed=code('quantity * price');
 for(const cups of [0,1,2,3,4,5,6])for(const price of [4500,5000,5500])for(const axis of ['cups','price'] as const){
  const pair=counterComparison(fixed,price,cups,axis)!;
  assert.equal(pair.delta,pair.expected);
  assert.equal(pair.cups!==cups,axis==='cups');
  assert.equal(pair.price!==price,axis==='price');
  assert.ok(pair.cups>=0&&pair.cups<=6);
 }
 const lucky=counterComparison(code('13500'),4500,3,'cups')!;
 assert.equal(lucky.charged,13500);
 assert.equal(lucky.delta,0);
 assert.equal(lucky.expected,4500);
 assert.equal(counterComparison(code('qty + price'),4500,3,'cups'),null);
 assert.equal(counterComparison(code('price / (quantity-4)'),4500,5,'cups')?.next,2250);
 assert.equal(counterComparison(code('price / (4-quantity)'),4500,3,'cups'),null);
});
