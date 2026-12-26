import {isCafeName} from './cafe-name.ts';
import {checkoutWorks,parseBackend,projectFiles,sourceHash,type GameState} from './engine.ts';
import {INITIAL_FILES,MISSIONS} from './content.ts';

export type LessonStep='sign'|'size'|'rule'|'serve'|'route'|'keep'|'trial'|'deliver';
export const LESSON_STEPS:LessonStep[][]=[['sign','size','trial','deliver'],['rule','serve','trial','deliver'],['route','keep','trial','deliver']];

// Only fast-forward the known starter edit. A custom stylesheet or cascade
// needs the actual phone and desktop checks, which can accept any working CSS.
function normalizeStarterCss(css:string){
 return css.replace(/\/\*[\s\S]*?\*\//g,' ').replace(/\r\n/g,'\n')
  .replace(/\bwidth\s*:\s*100%\s*;/gi,'width: 100%;').trim();
}
const fittedStarter=normalizeStarterCss(INITIAL_FILES['style.css'].replace('width: 960px;','width: 100%;'));

export function lessonFacts(s:GameState){
 const fs=projectFiles(s),rule=checkoutWorks(fs['app.js']??'');
 let route=false,keep=false;
 try{const b=parseBackend(fs['server.py']??'');route=b.route==='/api/menu';keep=b.save;}catch{}
 const fresh=s.tests?.mission===s.mission&&s.tests.hash===sourceHash(fs);
 const trial=!!fresh&&s.tests!.checks.length===MISSIONS[s.mission].checkNames.length&&s.tests!.checks.every(c=>c.passed);
 // Measured proof can accept equivalent markup and CSS that the introductory token patterns cannot describe.
 const cafeChecks=fresh&&s.mission===0?s.tests!.checks:[];
 const measured=(index:number)=>cafeChecks.find(check=>check.name===MISSIONS[0].checkNames[index])?.passed;
 const phone=measured(1),desktop=measured(2);
 const sign=measured(0)??isCafeName(/<h1\b[^>]*>([^<]*)<\/h1>/i.exec(fs['index.html']??'')?.[1]??'');
 const size=phone!==undefined&&desktop!==undefined?phone&&desktop:normalizeStarterCss(fs['style.css']??'')===fittedStarter;
 return {sign:sign||(s.mission===0&&trial),size:size||(s.mission===0&&trial),rule,serve:rule&&s.gameplay.servedCustomers===3,route,keep,trial,deliver:s.completed.includes(s.mission),fresh:!!fresh};
}
export function resumeLesson(s:GameState):LessonStep{
 const facts=lessonFacts(s);
 return LESSON_STEPS[s.mission].find(step=>!facts[step])??'deliver';
}
