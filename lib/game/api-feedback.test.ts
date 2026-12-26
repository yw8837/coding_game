import test from 'node:test';
import assert from 'node:assert/strict';
import {apiRequest,createGame,runCommand,type GameState} from './engine.ts';
import {apiEndpoint,MENU_ADDRESS,ORDER_ADDRESS} from './api-address.ts';
import {apiReceipt,exampleOrder,isPreviousRequest,serviceLog} from './api-feedback.ts';
import {starterFiles} from './starter-files.ts';
import type {Language} from './translations.ts';

const languages=['ko','en','ja','zh'] as const;
function kitchen(lang:Language='ko',fixRoute=true,store=true){
 const s=createGame();
 const initial=starterFiles(lang)['server.py'];
 const source=fixRoute?initial.replace('"/menu"','"/api/menu"'):initial;
 for(const machine of Object.values(s.machines)){
  machine.processes.backend=true;
  machine.backendSource=store?source.replace('False','True'):source;
 }
 return s;
}

function request(state:GameState,method:string,url:string,body=''){
 const {state:next,status,data}=apiRequest(state,method,url,body);
 return {next,result:{method,url,body,status,data}};
}

for(const lang of languages){
 test(`API practice in ${lang} separates a server reply from an order arriving in the kitchen`,()=>{
  const example=exampleOrder(lang);
  const menu=request(kitchen(lang),'GET',MENU_ADDRESS);
  const item=({ko:'아메리카노',en:'Americano',ja:'アメリカーノ',zh:'美式咖啡'})[lang];
  assert.deepEqual(JSON.parse(example),{item,quantity:2});
  assert.deepEqual(menu.result.data,[{id:1,name:item,price:4500}]);
  assert.equal(apiReceipt(menu.next,menu.result,lang).kind,'menu');
  const wrong=request(kitchen(lang,false),'GET','/menu');
  assert.equal(wrong.result.status,200);
  assert.equal(apiReceipt(wrong.next,wrong.result,lang).kind,'wrong-path');
  assert.equal(wrong.next.apiEvidence.menu,false);
  const reply=request(kitchen(lang,true,false),'POST',ORDER_ADDRESS,example);
  assert.equal(reply.result.status,201);
  assert.equal(apiReceipt(reply.next,reply.result,lang).kind,'unsaved');
  assert.equal(reply.next.orders.length,0);
  assert.equal(reply.next.apiEvidence.order,false);
  const body=JSON.stringify({item:'메뉴 ☕',quantity:9});
  const sent=request(menu.next,'POST',ORDER_ADDRESS,body);
  const ticket=apiReceipt(sent.next,sent.result,lang);
  assert.equal(sent.result.status,201);
  assert.equal(ticket.kind,'stored');
  assert.equal(ticket.item,'메뉴 ☕');
  assert.equal(ticket.quantity,9);
  assert.equal(ticket.id,1);
  assert.deepEqual(sent.next.apiEvidence,{menu:true,order:true});
  assert.equal(menu.next.orders.length,0);
  const stale={...sent.next,orders:[{id:1,item:'tea',quantity:9}]};
  assert.equal(apiReceipt(stale,sent.result,lang).kind,'cleared');
  sent.next.machine='server';
  const stopped=runCommand(sent.next,'pkill python3','full',lang);
  assert.equal(stopped.error,false);
  assert.deepEqual(stopped.state.apiEvidence,{menu:false,order:false});
  assert.equal(apiReceipt(stopped.state,sent.result,lang).kind,'cleared');
  assert.equal(apiReceipt(stopped.state,menu.result,lang).kind,'cleared');
  if(lang!=='ko')for(const pair of [reply,menu,wrong,sent]){
   assert.doesNotMatch(apiReceipt(pair.next,pair.result,lang).text,/[가-힣]/);
  }
 });
}

test('two local host names reach the same sandbox without completing customer checks',()=>{
 for(const host of ['localhost','127.0.0.1']){
  const menu=request(kitchen(),'GET','http://'+host+':8000/api/menu');
  const ticket=request(menu.next,'POST','http://'+host+':8000/api/orders',exampleOrder('en'));
  assert.equal(apiReceipt(menu.next,menu.result,'ja').kind,'local-menu');
  assert.equal(apiReceipt(ticket.next,ticket.result,'zh').kind,'local-order');
  assert.equal(ticket.next.localOrders.length,1);
  assert.equal(ticket.next.orders.length,0);
  assert.deepEqual(ticket.next.apiEvidence,{menu:false,order:false});
  assert.equal(apiReceipt({...ticket.next,localOrders:[]},ticket.result,'en').kind,'cleared');
 }
 assert.deepEqual(apiEndpoint(' /api/menu?day=2 '),{machine:'server',path:'/api/menu'});
});

test('different request errors have actionable localized feedback with no false ticket',()=>{
 const s=kitchen();
 const attempts:[GameState,string,string,string,number,string][]=[
  [s,'GET','bad address','',0,'INVALID_URL'],
  [s,'GET','http://cafe:8000/api/menu','',0,'INVALID_HOST'],
  [s,'GET','http://mono-server:5173/api/menu','',0,'INVALID_PORT'],
  [s,'GET','https://mono-server:8000/api/menu','',0,'INVALID_SCHEME'],
  [createGame(),'GET',MENU_ADDRESS,'',0,'ERR_CONNECTION_REFUSED'],
  [s,'POST',ORDER_ADDRESS,'{"item":}',400,'INVALID_JSON'],
  [s,'GET','/api/order','',404,'Not Found'],
  [s,'GET',ORDER_ADDRESS,'',405,'Method Not Allowed'],
  [s,'POST',ORDER_ADDRESS,'{"item":"  ","quantity":1}',422,'INVALID_ITEM'],
  [s,'POST',ORDER_ADDRESS,'{"item":"tea","quantity":"2"}',422,'INVALID_QUANTITY'],
 ];
 for(const [state,method,url,body,status,error] of attempts){
  const {next,result}=request(state,method,url,body);
  assert.equal(result.status,status);
  assert.equal((result.data as {error:string}).error,error);
  assert.equal(next.orders.length,0);
  assert.equal(next.localOrders.length,0);
  assert.deepEqual(next.apiEvidence,{menu:false,order:false});
  for(const lang of languages){
   const feedback=apiReceipt(next,result,lang);
   assert.equal(feedback.kind,'error');
   if(lang!=='ko')assert.doesNotMatch(feedback.text+JSON.stringify(result.data),/[가-힣]/);
   if(error==='INVALID_QUANTITY')assert.match(feedback.text,/quantity/);
   if(error==='INVALID_ITEM')assert.match(feedback.text,/item/);
  }
  if(status>=400)assert.match(next.logs.at(-1)!,new RegExp(' '+status+'$'));
 }
 for(const quantity of [-1,0,1,1.5,99,100]){
  const sent=request(s,'POST',ORDER_ADDRESS,JSON.stringify({item:'coffee',quantity}));
  assert.equal(sent.result.status,quantity===1||quantity===99?201:422);
 }
});

test('request snapshots stay attached to the body that actually ran',()=>{
 const post=request(kitchen(),'POST',ORDER_ADDRESS,exampleOrder('en')).result;
 assert.equal(isPreviousRequest(post,'POST',ORDER_ADDRESS,exampleOrder('en')),false);
 assert.equal(isPreviousRequest(post,'GET',ORDER_ADDRESS,exampleOrder('en')),true);
 assert.equal(isPreviousRequest(post,'POST',MENU_ADDRESS,exampleOrder('en')),true);
 assert.equal(isPreviousRequest(post,'POST',ORDER_ADDRESS,exampleOrder('ja')),true);
 const get=request(kitchen(),'GET',MENU_ADDRESS).result;
 assert.equal(isPreviousRequest(get,'GET',MENU_ADDRESS,'hidden post body'),false);
});

test('an order exceeding save capacity cannot create a receipt or server evidence',()=>{
 const s=kitchen();
 const before=structuredClone(s);
 const {next,result}=request(s,'POST',ORDER_ADDRESS,JSON.stringify({item:'a'.repeat(4_100_000),quantity:1}));
 assert.equal(result.status,507);
 assert.deepEqual(next,before);
 assert.deepEqual(s,before);
 assert.equal(apiReceipt(next,result,'en').kind,'error');
});

test('localize old OS entries without rewriting typed drink names, paths or notes',()=>{
 for(const lang of languages){
  for(const entry of ['[system] 워크스테이션이 시작되었습니다.','[mono-server] Ubuntu 24.04 설치 완료 · 가상 서버',
   '[local:5173] Vite 개발 서버 시작','[server:8000] Python API 시작','[local:8000] Python API 시작',
   '[release] v1.2.0 · c123 배포 완료']){
   const line=serviceLog(entry,lang);
   if(lang==='ko')assert.equal(line,entry);
   else assert.doesNotMatch(line,/[가-힣]/);
  }
  for(const entry of ['[server:8000] GET /테스트 404','[local] 메뉴','메뉴 시작','[release] 판매 시작']){
   assert.equal(serviceLog(entry,lang),entry);
  }
 }
});
