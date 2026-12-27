import {MAX_SAVE_CHARS} from './save-limits.ts';
import {z} from 'zod/v3';
import type {GameState} from './engine.ts';
import {MISSIONS} from './content.ts';
import {createGameplay} from './gameplay.ts';
import {createPractice,PRACTICE_IDS} from './practice.ts';
import {careerSchema} from './career-save.ts';
import {labSchema,validateLabSave} from './code-lab-save.ts';
import {validateLabWorkspace} from './code-lab-terminal.ts';
import {CAREER_JOBS} from './career-content.ts';
import {careerFiles} from './career.ts';
import {deliveredCareerValid} from './career-legacy-validation.ts';
import {releaseUnlocked,releaseFiles,releaseHash,evaluateRelease,releasePublishedFresh} from './release.ts';
import {validateStudioSave} from './studio.ts';
import {migrateLegacyStudioWorkspace} from './studio-migration.ts';
import {createOps} from './ops.ts';
import {OPS_IDS} from './ops-content.ts';
import {createFinale} from './finale.ts';
import {DEFAULT_LOADOUT} from './progression.ts';
const text=z.string().max(60000);
// An image library can predate the first release. Its archived copy may
// exceed the ordinary file limit. Only the local machine can hold this copy.
const fileMap=(local=false)=>z.record(z.string().max(300),z.string().max(500000)).refine(map=>
 Object.entries(map).every(([path,source])=>source.length<=60000||
  ['/home/dev/studio/launch/assets.json','/home/dev/studio/workbench/assets.json'].includes(path)||
  local&&/^\/home\/dev\/saved-[1-9]\d{0,5}\/assets\.json$/.test(path)));
const files=fileMap();
const snapshot=z.object({id:z.string(),message:z.string(),files,mission:z.number().int().min(0).max(2),hash:z.string()});
const machine=z.object({cwd:z.string(),tools:z.array(z.string()),updated:z.boolean(),files,dirs:z.array(z.string()),dependencies:z.array(z.string()),pythonDeps:z.array(z.string()),processes:z.object({frontend:z.boolean(),backend:z.boolean()}),frontendRoot:z.string().nullable(),backendRoot:z.string().nullable(),backendSource:text.nullable(),cloned:z.boolean()});
const practiceValue=z.union([z.number().finite(),z.string().max(80),z.boolean()]);
const practiceProof=z.object({answer:z.string().max(80),passed:z.boolean(),error:z.enum(['syntax','unknown']).nullable(),cases:z.array(z.object({input:z.record(z.string().max(20),practiceValue),expected:practiceValue,actual:practiceValue,passed:z.boolean()})).max(10)});
const practice=z.object({completed:z.array(z.enum(PRACTICE_IDS)).max(6).default([]),drafts:z.record(z.enum(PRACTICE_IDS),z.string().max(80)).default({}),results:z.record(z.enum(PRACTICE_IDS),practiceProof).default({})}).default(createPractice);
const opsId=z.string().max(40).refine(id=>OPS_IDS.includes(id),'Unknown automation job');
const ops=z.object({accepted:z.array(opsId).max(OPS_IDS.length).default([]),completed:z.array(opsId).max(OPS_IDS.length).default([]),runs:z.record(opsId,z.object({hash:z.string().max(16),passed:z.boolean(),output:z.string().max(4000)})).default({})}).default(createOps);
const finale=z.object({branch:z.enum(['web','webapp']).nullable().default(null),exports:z.array(z.enum(['web','webapp','pwa'])).max(3).default([])}).default(createFinale);
const loadout=z.object({theme:z.string().max(24).default(DEFAULT_LOADOUT.theme),terminal:z.string().max(24).default(DEFAULT_LOADOUT.terminal),keys:z.string().max(24).default(DEFAULT_LOADOUT.keys),bgm:z.string().max(24).default(DEFAULT_LOADOUT.bgm)}).default({...DEFAULT_LOADOUT});
const gameplay=z.object({lab:labSchema,career:careerSchema,practice,inspected:z.array(z.number().int().min(0).max(2)).default([]),servedCustomers:z.number().int().min(0).max(3).default(0),openingCelebrated:z.boolean().default(false),readMessages:z.array(z.string()).default([]),exploration:z.object({pwd:z.boolean().default(false),ls:z.boolean().default(false),readme:z.boolean().default(false)}).default({pwd:false,ls:false,readme:false}),claimedBonuses:z.array(z.string()).default([]),ownedCosmetics:z.array(z.string()).default(['mint']),equippedCosmetic:z.enum(['mint','amber','violet','loft']).default('mint'),designChoice:z.enum(['sunrise','ocean']).nullable().default(null),designEvidence:z.object({hash:z.string(),choice:z.enum(['sunrise','ocean']),passed:z.boolean()}).nullable().default(null),ops,finale,loadout,fileHintSeen:z.boolean().default(false)}).default(()=>({...createGameplay(),career:careerSchema.parse(undefined)}));
const schema=z.object({gameplay,version:z.literal(1),mission:z.number().int().min(0).max(2),accepted:z.boolean(),credits:z.number().finite().nonnegative(),xp:z.number().finite().nonnegative(),completed:z.array(z.number().int().min(0).max(2)),badges:z.array(z.string()),machine:z.enum(['local','server']),machines:z.object({local:machine.extend({files:fileMap(true)}),server:machine}),serverReady:z.boolean(),discovered:z.object({search:z.boolean(),repo:z.boolean(),preview:z.boolean()}),repo:z.object({root:z.string(),staged:z.record(z.string(),text.nullable()),commits:z.array(snapshot).min(1),remote:snapshot,merged:snapshot,deployed:snapshot,pr:z.object({commit:snapshot,status:z.enum(['changes-requested','approved','merged']),feedback:z.string()}).nullable()}).nullable(),tests:z.object({hash:z.string(),mission:z.number().int().min(0).max(2),checks:z.array(z.object({name:z.string(),passed:z.boolean(),detail:z.string().optional()}))}).nullable(),testRequest:z.number().int().nonnegative(),orders:z.array(z.object({id:z.number().int(),item:z.string(),quantity:z.number().int()})),localOrders:z.array(z.object({id:z.number().int(),item:z.string(),quantity:z.number().int()})),apiEvidence:z.object({menu:z.boolean(),order:z.boolean()}),notice:z.string(),logs:z.array(z.string()),history:z.array(z.object({command:z.string(),output:z.string(),error:z.boolean(),machine:z.enum(['local','server']),cwd:z.string(),notice:z.enum(['truncated','full']).optional()}))});
export const SAVE_KEY='codeshift-intro-demo-v1';
// Preserve the former legacy input ceiling, reserving bounded headroom for defaults and migration.
const MAX_LEGACY_SAVE_CHARS=4_000_000;
function validateCareer(state:GameState){validateStudioSave(state);const c=state.gameplay.career;if((c.accepted.length||c.rush)&&(!state.gameplay.openingCelebrated||![0,1,2].every(m=>state.completed.includes(m))))throw Error('Career requires the cafe opening');for(const id of c.completed){const job=CAREER_JOBS.find(j=>j.id===id)!;const files=careerFiles(state,id);if(Object.keys(job.files).some(p=>typeof files[p]!=='string'||files[p].length>20000)||!deliveredCareerValid(id,files,c.rulesRevision,c.proofs[id]))throw Error('Delivered job files are missing or invalid');}
 const release=c.release;if(!release)return;if(release.started&&!releaseUnlocked(state))throw Error('Release requires cafe OPEN and four deliveries per district');
 const files=releaseFiles(state),hash=releaseHash(files),evaluation=evaluateRelease(files,release.formatRevision===2,release.authoredFormat);
 if(release.proof&&(release.proof.hash!==hash||release.proof.passed!==evaluation.passed))throw Error('Release proof must match current source');
 if(release.build&&(release.build.hash!==hash||!evaluation.passed))throw Error('Release build must match passing current source');
 if(release.published&&!releasePublishedFresh(state))throw Error('Published release source or records are invalid');
}
export function readSave(raw:string):GameState {
 if(raw.length>MAX_SAVE_CHARS)throw new Error('Save too large');
 const data=JSON.parse(raw),legacy=!data?.gameplay?.career||!Object.hasOwn(data.gameplay.career,'studio');
 if(legacy&&raw.length>MAX_LEGACY_SAVE_CHARS)throw new Error('Save too large');
 const state=schema.parse(data) as GameState;
 if(legacy)migrateLegacyStudioWorkspace(state);
 // Old saves keep the original caption as the key for each measured layout check.
 // Rename only those two labels. Never infer a pass from the new wording.
 if(state.tests?.mission===0){
  for(const check of state.tests.checks){
   if(check.name==='360px에서 메뉴를 숨김 없이 표시')check.name=MISSIONS[0].checkNames[1];
   if(check.name==='PC에서도 메뉴 3개 표시')check.name=MISSIONS[0].checkNames[2];
  }
 }
 if(JSON.stringify(state).length>MAX_SAVE_CHARS)throw new Error('Save too large after migration');
 validateCareer(state);validateLabSave(state.gameplay.lab);validateLabWorkspace(state);return state;
}
export function writeSave(storage:Pick<Storage,'setItem'>,state:GameState):void {
 const raw=JSON.stringify(state);
 if(raw.length>MAX_SAVE_CHARS)throw new Error('Save too large');
 const parsed=schema.parse(state) as GameState;
 validateCareer(parsed);
 validateLabSave(parsed.gameplay.lab);
 validateLabWorkspace(parsed);
 const normalized=JSON.stringify(parsed);
 if(normalized.length>MAX_SAVE_CHARS)throw new Error('Save too large after normalization');
 storage.setItem(SAVE_KEY,normalized);
}
