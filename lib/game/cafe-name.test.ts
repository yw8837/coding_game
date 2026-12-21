import test from 'node:test';import assert from 'node:assert/strict';
import {isCafeName} from './cafe-name.ts';
test('the required proper name accepts all supported keyboard languages',()=>{
 for(const name of ['모노 카페','Mono Cafe','モノカフェ','莫诺咖啡馆','Mono Café','MONO CAFÉ!','Mono Cafe\u0301','Ｍｏｎｏ　Ｃａｆｅ','ﾓﾉｶﾌｪ','モノ　カフェ','Welcome to Mono Café','Mono Caféへようこそ'])assert.ok(isCafeName(name),name);
 for(const name of ['다른 카페','Moon bakery','Monopoly Cafe','모노','Cafe','Mono Cafés','Mono Cafeteria','Mono Cafe2','mono café_x','preMono Café','démoMono Cafe'])assert.equal(isCafeName(name),false,name);
});
