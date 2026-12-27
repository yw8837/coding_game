import {resolvePath,type GameState} from './engine.ts';
import {terminalPathArgument} from './terminal-shell.ts';
export function commandCompletions(s:GameState,input:string):string[]{
 const fixed=['help','pwd','ls','cd ~','cd ~/menu-site','cat README.md','sudo apt update','sudo apt install nodejs npm','sudo apt install git python3 python3-pip','npm install','npm run dev','npm test','npm run build','git clone https://cathub.dev/mono/menu-site.git','git status','git diff','git add .','git commit -m "Fix cafe"','git push','git pull','git log','ssh dev@mono-server','exit','pip install -r requirements.txt','python3 server.py','curl http://mono-server:8000/api/menu','ps','pkill node','pkill python3','clear'];
 const candidates=fixed.filter(c=>c.startsWith(input)&&c!==input);
 const match=input.match(/^(cd|cat|ls|git add|python3|pip install -r)\s+([^\n]*)$/);
 if(match){const [,cmd,partial]=match,token=partial.replace(/^"/,''),slash=token.lastIndexOf('/'),base=slash<0?'':token.slice(0,slash+1),fragment=token.slice(slash+1),machine=s.machines[s.machine],folder=resolvePath(machine.cwd,base||'.'),prefix=folder==='/'?'/':folder+'/';
  const paths=[...machine.dirs,...(cmd==='cd'?[]:Object.keys(machine.files))];
  for(const path of paths){if(!path.startsWith(prefix)||path===folder)continue;const rest=path.slice(prefix.length);if(rest.includes('/')||!rest.startsWith(fragment))continue;const value=base+rest+(machine.dirs.includes(path)?'/':'');candidates.push(cmd+' '+terminalPathArgument(value));}
 }
 return [...new Set(candidates)].slice(0,12);
}
export type Completion={label:string;text:string;start:number;end:number};
const pythonWords=['print','import','csv','csv.DictReader','csv.reader','with','open','as','for','in','if','else','elif','return','continue','break','and','or','not','def','True','False','None','int','str','float','range','len','enumerate','sorted','sum','min','max','list','dict','set','round','abs'];
const sqlWords=['SELECT','FROM','WHERE','ORDER','BY','ASC','DESC','AS','AND','OR','NOT','IS','NULL','DISTINCT','GROUP','HAVING','COUNT','SUM','MIN','MAX','AVG','LIMIT','OFFSET','JOIN','ON','LIKE','IN','BETWEEN','CASE','WHEN','THEN','ELSE','END'];

/** Offer single tokens from the player's own file and the supported vocabulary.
 * Do not pull an answer, column name or value from the job's reference data. */
function scriptCompletions(text:string,position:number,sql:boolean):Completion[]{
 if(position<0||position>text.length||/[\w.]/.test(text[position]??''))return [];
 const before=text.slice(0,position),line=before.slice(before.lastIndexOf('\n')+1);
 let quote='';
 for(let i=0;i<line.length;i++){
  const c=line[i];
  if(quote){
   if(!sql&&c==='\\')i++;
   else if(c===quote)quote='';
  }else if(c==="'"||c==='"')quote=c;
  else if(sql?c==='-'&&line[i+1]==='-':c==='#')return [];
 }
 if(quote)return [];
 const prefix=before.match(/[\w.]+$/)?.[0]??'';
 if(!prefix&&!/\s$/.test(before)&&before)return [];
 if(prefix&&!/^[A-Za-z_]/.test(prefix))return [];
 const canonical=(name:string)=>sql?name.toUpperCase():name;
 const lookup=canonical(prefix),matches=new Map<string,Completion>();
 function offer(name:string){
  const key=canonical(name);
  if(key===lookup||!key.startsWith(lookup)||matches.has(key))return;
  matches.set(key,{label:name,text:name,start:position-prefix.length,end:position});
 }
 for(const name of sql?sqlWords:pythonWords)offer(name);
 if(prefix&&matches.size<12){
  for(const word of text.matchAll(/\b[A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*/g)){
   offer(word[0]);
   if(matches.size>=12)break;
  }
 }
 return [...matches.values()].slice(0,12);
}
export function codeCompletions(file:string,text:string,position:number):Completion[]{
 if(file.endsWith('.sql'))return scriptCompletions(text,position,true);
 if(file.endsWith('.py')&&!/(?:^|\/)server\.py$/.test(file))return scriptCompletions(text,position,false);
 const prefix=text.slice(0,position).match(/[\w.-]+$/)?.[0]??'';
 if(!prefix)return [];
 if(file.endsWith('.json')){
  const before=text.slice(0,position-prefix.length),insideKey=/[\{,]\s*"$/.test(before);
  const candidates=insideKey?[...new Set([...text.matchAll(/"([\w.-]+)"\s*:/g)].map(match=>match[1]))]:['true','false','null'];
  return candidates.filter(x=>x.startsWith(prefix)&&x!==prefix).slice(0,12).map(x=>({label:x,text:x,start:position-prefix.length,end:position}));
 }
 if(file.endsWith('.js')){
  const words=[...text.matchAll(/\b[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*/g)].map(match=>match[0]);
  const dot=prefix.lastIndexOf('.'),receiver=dot>=0?prefix.slice(0,dot+1):'';
  const methods=['length','map','filter','reduce','includes','push','trim','toLowerCase','split'];
  const candidates=[...new Set([...words,...(receiver?methods.map(name=>receiver+name):['function','solve','input','calculateTotal','price','quantity','return','const','let','if','else','for','while','true','false','null'])])];
  return candidates.filter(name=>name.startsWith(prefix)&&name!==prefix).slice(0,12).map(name=>({label:name,text:name,start:position-prefix.length,end:position}));
 }
 const list=file.endsWith('.css')?['width: 100%;','background: #3678a8;','display: grid;','grid-template-columns: repeat(3, minmax(0, 1fr));','padding: 24px;','margin: 0;','color: #273b31;','border-radius: 12px;']:file.endsWith('.py')?['MENU_PATH','SAVE_ORDERS','True','False','return','request','jsonify']:file.endsWith('.html')?['h1','class','section','button','article','footer']:[];
 return list.filter(x=>x.startsWith(prefix)&&x!==prefix).map(x=>({label:x,text:x,start:position-prefix.length,end:position}));
}
export function indentSelection(text:string,start:number,end:number,outdent=false):{text:string;start:number;end:number}{
 const lineStart=text.lastIndexOf('\n',start-1)+1;
 if(start===end&&!outdent)return {text:text.slice(0,start)+'  '+text.slice(end),start:start+2,end:start+2};
 const block=text.slice(lineStart,end),lines=block.split('\n');
 const transformed=lines.map(l=>outdent?l.replace(/^( {1,2}|\t)/,''):'  '+l);
 const firstDelta=transformed[0].length-lines[0].length,total=transformed.join('\n');
 return {text:text.slice(0,lineStart)+total+text.slice(end),start:Math.max(lineStart,start+firstDelta),end:Math.max(lineStart,end+total.length-block.length)};
}
