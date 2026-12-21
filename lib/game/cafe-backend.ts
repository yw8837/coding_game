import {starterFiles} from './starter-files.ts';

/** This exercise recognises a bounded set of edits to the café server.
 * No Python or user-provided expression is evaluated on the host. */
export type CafeService={route:string;save:boolean;drink:string};
export type KitchenPreview=
 |{kind:'broken';reason:'syntax'|'slash'|'template'}
 |{kind:'ready';route:string;get:200|404;post:201;stored:boolean;drink:string};

const badSettings='SyntaxError: MENU_PATH 문자열과 SAVE_ORDERS의 True/False 값을 확인하세요.';
const badRoute='ValueError: URL rule must start with a slash.';
const unsupported='카페 서버는 메뉴 경로와 주문 저장 방식만 바꿀 수 있어요. 나머지 코드는 원본과 비교해 보세요.';
const compact=(text:string)=>text.replace(/\s+/g,' ').trim();
const linesOf=(text:string)=>text.split(/\r?\n/).map(line=>line.replace(/#.*/,'').trimEnd()).filter(Boolean);
const settings=/^(?:MENU_PATH|SAVE_ORDERS)\s*=/;
const get=/^@app\.(get|route)\(\s*(MENU_PATH|(["'])([^"'\\]+)\3)\s*(,\s*methods\s*=\s*\[\s*(?:"GET"|'GET')\s*\])?\s*\)$/;
const append=/^(\s+)orders\.append\(\s*order\s*\)$/;
const ifSave=/^(\s+)if\s+(SAVE_ORDERS|True|False)(?:\s*(?:==|\bis\b)\s*True)?\s*:$/;
const variants=(['ko','en','ja','zh'] as const).map(language=>{
 const template=starterFiles(language)['server.py'];
 const drink=template.match(/"name":\s*"([^"]+)"/)![1];
 const shape=linesOf(template).filter(line=>!settings.test(line)&&!ifSave.test(line));
 return {drink,signature:compact(shape.join('\n'))};
});

export function cafeService(source:string):CafeService{
 const lines=linesOf(source);
 let path:string|undefined,enabled:boolean|undefined;
 // The two settings can be removed if the corresponding behavior is inlined.
 const index=lines.findIndex(line=>/^orders\s+=\s+\[\]$/.test(line))+1;
 for(let count=0;count<2&&settings.test(lines[index]??'');count++){
  const line=lines.splice(index,1)[0];
  const pathValue=/^MENU_PATH\s*=\s*(["'])([^"'\\]+)\1$/.exec(line);
  const saveValue=/^SAVE_ORDERS\s*=\s*(True|False)$/.exec(line);
  if(pathValue&&path===undefined)path=pathValue[2];
  else if(saveValue&&enabled===undefined)enabled=saveValue[1]==='True';
  else throw Error(badSettings);
 }
 const routeAt=lines.findIndex(line=>get.test(line));
 const routeMatch=get.exec(lines[routeAt]??'');
 if(!routeMatch||routeMatch[1]==='get'&&routeMatch[5])throw Error(unsupported);
 const route=routeMatch[2]==='MENU_PATH'?path:routeMatch[4];
 if(!route)throw Error(badSettings);
 if(!route.startsWith('/'))throw Error(badRoute);
 lines[routeAt]='@app.get(MENU_PATH)';

 const appendAt=lines.findIndex(line=>append.test(line));
 const guard=ifSave.exec(lines[appendAt-1]??'');
 const save=guard?(guard[2]==='SAVE_ORDERS'?enabled:guard[2]==='True'):true;
 if(save===undefined)throw Error(badSettings);
 const orderLine=lines[appendAt-(guard?2:1)]??'';
 const indent=orderLine.match(/^\s+/)?.[0];
 const appendIndent=append.exec(lines[appendAt]??'')?.[1];
 if(!indent||!appendIndent||(guard
   ?guard[1]!==indent||!appendIndent.startsWith(indent)||appendIndent===indent
   :appendIndent!==indent))throw Error(unsupported);
 lines[appendAt]='orders.append(order)';
 if(guard)lines.splice(appendAt-1,1);
 const signature=compact(lines.join('\n'));
 const match=variants.find(row=>row.signature===signature);
 if(!match)throw Error(unsupported);
 return {route,save,drink:match.drink};
}

/** Only active inline literals take priority over settings in the editor. */
export function inlineBackendTarget(stage:string|undefined,source:string){
 const inline=stage==='route'?/^(@app\.(?:get|route)\(\s*)(["'][^"'\r\n]*["'])/m
  :stage==='keep'?/^([ \t]+if\s+)(True|False)\b/m:null;
 return inline?.exec(source);
}

/** Keep the original public contract for save validation and the terminal. */
export function parseBackend(source:string):Pick<CafeService,'route'|'save'>{
 const {route,save}=cafeService(source);
 return {route,save};
}

/** Independent dry run. Neither the live request proof nor the order ledger can change here. */
export function kitchenPreview(source:string):KitchenPreview{
 try{
  const {route,save,drink}=cafeService(source);
  return {kind:'ready',route,get:route==='/api/menu'?200:404,post:201,stored:save,drink};
 }catch(error){
  const message=error instanceof Error?error.message:'';
  return {kind:'broken',reason:message===badSettings?'syntax':message===badRoute?'slash':'template'};
 }
}
