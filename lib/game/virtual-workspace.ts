import type {Machine} from './engine.ts';

type LocalFiles=Pick<Machine,'files'|'dirs'>&Partial<Pick<Machine,'cwd'|'dependencies'|'pythonDeps'|'frontendRoot'|'backendRoot'>>;
type Host={machines:{local:LocalFiles};repo?:{root:string}|null;notice?:string};
const contains=(path:string,root:string)=>path===root||path.startsWith(root+'/');

/**
 * Make room on the simulated PC only. A player can create files from the
 * terminal before taking a job. Keep them reachable instead of shadowing
 * a file with a directory or overwriting a pre-existing workspace.
 *
 * A new project needs its own clean source set. Reopening/editing an active
 * project must leave ordinary files, including the player's drafts, in place.
 */
export function prepareWorkspace(s:Host,root:string,sourceNames:readonly string[],fresh=false):void{
 const machine=s.machines.local;
 const {files}=machine;
 const saved:string[]=[];
 let occupied:Set<string>|undefined;
 const reserve=()=>{
  if(!occupied){
   occupied=new Set();
   for(const path of [...Object.keys(files),...machine.dirs]){
    const top=path.match(/^\/home\/dev\/([^/]+)/);
    if(top)occupied.add(top[0]);
   }
  }
  let n=saved.length+1;
  while(occupied.has('/home/dev/saved-'+n))n++;
  const path='/home/dev/saved-'+n;
  occupied.add(path);
  saved.push('~/saved-'+n);
  return path;
 };
 const keepFile=(path:string)=>{
  if(!Object.hasOwn(files,path))return;
  files[reserve()]=files[path];
  delete files[path];
 };
 const keepDirectory=(path:string)=>{
  const target=reserve();
  const move=(entry:string)=>contains(entry,path)?target+entry.slice(path.length):entry;
  // A legacy save can also have a file at the directory path. Only move
  // descendants here. keepFile handles the shadowed file separately.
  for(const file of Object.keys(files))if(file.startsWith(path+'/')){
   files[move(file)]=files[file];
   delete files[file];
  }
  machine.dirs=machine.dirs.map(move);
  if(!machine.dirs.includes(target))machine.dirs.push(target);
  if(machine.cwd)machine.cwd=move(machine.cwd);
  if(machine.dependencies)machine.dependencies=machine.dependencies.map(move);
  if(machine.pythonDeps)machine.pythonDeps=machine.pythonDeps.map(move);
  if(machine.frontendRoot)machine.frontendRoot=move(machine.frontendRoot);
  if(machine.backendRoot)machine.backendRoot=move(machine.backendRoot);
  if(s.repo)s.repo.root=move(s.repo.root);
 };

 const parent=root.slice(0,root.lastIndexOf('/'));
 keepFile(parent);
 keepFile(root);
 const prefix=root+'/';
 if(fresh&&(machine.dirs.some(path=>path.startsWith(prefix))||Object.keys(files).some(path=>path.startsWith(prefix)))){
  keepDirectory(root);
 }
 for(const folder of [parent,root])if(!machine.dirs.includes(folder))machine.dirs.push(folder);
 for(const file of sourceNames){
  const path=root+'/'+file;
  if(machine.dirs.includes(path))keepDirectory(path);
 }
 if(saved.length)s.notice='먼저 만든 파일과 폴더를 보관했어요. '+saved.join(', ');
}
