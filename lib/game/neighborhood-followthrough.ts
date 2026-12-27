import {CAREER_JOBS,type CareerJob} from './career-content.ts';
import {evaluateCareer} from './career-evaluation.ts';
import {customerCaseName,customerOutcome} from './career-display.ts';
import {tryShop} from './shop-trials.ts';
import {authoredStartFiles,type AuthoredFormat,type AuthoredLanguage} from './release-authored.ts';

type Host={gameplay:{career:{completed:string[];choices?:Record<string,string>}};machines:{local:{files:Record<string,string>}}};
export type DeliveredWork={job:CareerJob;files:Record<string,string>};
export type CafeReturnKind='bakery-price'|'library-loans';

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

// A case from the customer receipt, shared by the data and JavaScript paths.
// Avoid a positional fallback: a different check may contain a raw address or log.
const portfolioCase:Record<string,string>={
 'bakery-price':'6 rolls total',
 'library-loans':'2 + 1 books, no overdue',
 'florist-stock':'rose available',
 'bike-hours':'Monday 17:00',
 'contacts-clean':'Recipient count',
 'clinic-form':'Reject empty name',
 'market-filter':'carrot available',
 'school-sort':'Rank 1',
 'workshop-slots':'A/B overlapping minutes',
 'delivery-fees':'10km · order 20,000',
 'museum-layout':'1200px total width',
 'bookstore-invoice':'Final invoice',
 'community-api':'Stored registrations',
 'photo-cache':'Separate users',
 'transit-logs':'Selected outage count',
 'archive-backup':'Keep seven-day copy',
 'tutor-timezone':'UTC 23:00',
 'festival-report':'Total money received',
};

function portfolioItem({job,files}:DeliveredWork,language:AuthoredLanguage,choice?:string){
 const check=evaluateCareer(job.id,files).checks.find(row=>row.name.en===portfolioCase[job.id]);
 const result=check?customerCaseName(check.name,language)+' → '+customerOutcome(job.id,check,check.actual,language):'';
 const reply=job.choices.find(option=>option.id===choice)?.reply[language];
 const quote=reply?(language==='ja'?'「'+reply+'」':'“'+reply+'”'):'';
 // Include only the actual reply. Older saves without a choice get the result alone.
 const detail=[result,quote].filter(Boolean).join(' · ');
 const client=job.client[language];
 const category=Array.from(client).length<=32?client:client.split(' · ')[0];
 return {name:job.title[language],category,detail:Array.from(detail).length<=160?detail:result};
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
 if(!works.length)return authoredStartFiles(format,language);
 // Bring across real results, leaving the player in charge of what this project says.
 const files=authoredStartFiles(format,language,'portfolio');
 const items=works.map(work=>portfolioItem(work,language,state.gameplay.career.choices?.[work.job.id]));
 const project=JSON.parse(files['project.json']);
 files['project.json']=JSON.stringify({...project,kind:'portfolio',items},null,2)+'\n';
 return files;
}
