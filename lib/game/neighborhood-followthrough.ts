import {CAREER_JOBS,type CareerJob} from './career-content.ts';
import {evaluateCareer} from './career-evaluation.ts';
import {tryShop} from './shop-trials.ts';
import {authoredStartFiles,type AuthoredFormat,type AuthoredLanguage} from './release-authored.ts';
import {localizedCopy} from './zh.ts';

type Host={gameplay:{career:{completed:string[]}};machines:{local:{files:Record<string,string>}}};
export type DeliveredWork={job:CareerJob;files:Record<string,string>};
export type CafeReturnKind='bakery-price'|'library-loans';
const escape=(value:string)=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');

/** Read only actual completed jobs whose saved files still satisfy their contract. */
export function deliveredWork(state:Host,ids:readonly string[]=state.gameplay.career.completed):DeliveredWork[]{
 return CAREER_JOBS.filter(job=>ids.includes(job.id)&&state.gameplay.career.completed.includes(job.id)).flatMap(job=>{
  const prefix='/home/dev/jobs/'+job.id+'/',files=Object.fromEntries(Object.entries(state.machines.local.files).filter(([path])=>path.startsWith(prefix)).map(([path,value])=>[path.slice(prefix.length),value]));
  return evaluateCareer(job.id,files).passed?[{job,files}]:[];
 });
}

export function cafeReturns(state:Host):DeliveredWork[]{
 return deliveredWork(state,['bakery-price','library-loans']).sort((a,b)=>state.gameplay.career.completed.indexOf(a.job.id)-state.gameplay.career.completed.indexOf(b.job.id));
}

/** Read a completed client's actual rule with the same interpreter as the shop.
 * No state is written and a new café order can never confer proof or a reward. */
export function runCafeReturn(work:DeliveredWork,amount:number,occupied=2):number|boolean|null{
 if(!Number.isInteger(amount)||amount<1||amount>8||!Number.isInteger(occupied)||occupied<0||occupied>3)return null;
 const id=work.job.id;
 if((id!=='bakery-price'&&id!=='library-loans')||!evaluateCareer(id,work.files).passed)return null;
 const trial=tryShop(id==='bakery-price'?{id,input:{quantity:amount}}:{id,input:{borrowed:occupied,requested:amount,overdueDays:0}},work.files);
 if(!trial)return null;
 if(id==='library-loans')return typeof trial.actual==='boolean'?trial.actual:null;
 return typeof trial.actual==='number'&&Number.isFinite(trial.actual)?trial.actual:null;
}

export const PORTFOLIO_LIMIT=12;

/** Four per district first. If an old save has fewer valid projects, fill the remaining slots. */
export function defaultPortfolioJobs(works:readonly DeliveredWork[]):string[]{
 const preferred=[1,2,3].flatMap(act=>works.filter(({job})=>job.act===act).slice(0,4));
 const picks=new Set(preferred.map(({job})=>job.id));
 for(const {job} of works){
  if(picks.size>=PORTFOLIO_LIMIT)break;
  picks.add(job.id);
 }
 return [...picks];
}

/** At creation only. A stale or forged selection must not partially initialize a project. */
export function deliveredStartFiles(state:Host,format:AuthoredFormat,language:AuthoredLanguage):Record<string,string>;
export function deliveredStartFiles(state:Host,format:AuthoredFormat,language:AuthoredLanguage,selectedJobs:readonly string[]|undefined):Record<string,string>|null;
export function deliveredStartFiles(state:Host,format:AuthoredFormat,language:AuthoredLanguage,selectedJobs?:readonly string[]):Record<string,string>|null{
 const available=deliveredWork(state);
 const ids=selectedJobs===undefined?defaultPortfolioJobs(available):selectedJobs;
 if(!Array.isArray(ids)||ids.length>PORTFOLIO_LIMIT||(!ids.length&&selectedJobs!==undefined)||new Set(ids).size!==ids.length)return null;
 const works:DeliveredWork[]=[];
 for(const id of ids){
  const work=available.find(({job})=>job.id===id);
  if(!work)return null;
  works.push(work);
 }
 const files=authoredStartFiles(format,language);
 if(!works.length)return files;
 const title=localizedCopy('내가 고친 동네','The neighborhood I repaired','私が直したまち','我修好的街区')[language];
 const description=localizedCopy('내가 전달한 작업을 모은 첫 작품입니다. 내용을 내 말로 바꿔 보세요.','My delivered work, gathered into one project. Make these descriptions your own.','提出した仕事を集めた作品です。説明を自分の言葉に変えてみましょう。','把我交付的成果放在一个作品中。请用自己的话改写介绍。')[language];
 const items=works.map(({job,files:source})=>{
  const checks=evaluateCareer(job.id,source).checks.slice(0,2);
  return {name:job.title[language],category:job.client[language].split(' · ')[0].slice(0,32),detail:checks.map(check=>check.name[language]+': '+check.actual).join(' · ').slice(0,160)};
 });
 const project=JSON.parse(files['project.json']);
 files['project.json']=JSON.stringify({...project,kind:'portfolio',description,items},null,2)+'\n';
 const section='    <section>\n      <h2>'+escape(title)+'</h2>\n      <p>'+escape(description)+'</p>\n'+
  (format==='website'?'      <section data-app="catalog"></section>\n':'')+'    </section>\n';
 files['index.html']=files['index.html'].replace('  </main>',section+'  </main>');
 return files;
}
