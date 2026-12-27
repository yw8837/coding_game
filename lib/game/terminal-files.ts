import type {Files,Machine} from './engine.ts';

type Resolve=(name:string)=>string;
type Protect=(path:string)=>void;
type CheckFile=(path:string,contents:string)=>void;

const parentOf=(path:string)=>path.slice(0,path.lastIndexOf('/'))||'/';
const isFile=(m:Machine,path:string)=>Object.hasOwn(m.files,path);

/** All paths are absolute paths in the simulated machine. No host I/O. */
function parents(path:string):string[]{
 const result:string[]=[];
 for(let current=parentOf(path);current!=='/';current=parentOf(current))result.unshift(current);
 return result;
}

export function createFolders(m:Machine,args:string[],resolve:Resolve,protect:Protect){
 const recursive=args.includes('-p');
 const names=args.filter(name=>name!=='-p');
 if(!names.length)throw Error('mkdir: missing operand');
 const additions=new Set<string>();
 for(const name of names){
  const path=resolve(name);
  protect(path);
  const message=`mkdir: cannot create directory '${name}': `;
  if(isFile(m,path))throw Error(message+'File exists');
  if(m.dirs.includes(path)||additions.has(path)){
   if(recursive)continue;
   throw Error(message+'File exists');
  }
  for(const ancestor of parents(path)){
   if(isFile(m,ancestor))throw Error(message+'Not a directory');
   if(!m.dirs.includes(ancestor)&&!additions.has(ancestor)){
    if(!recursive)throw Error(message+'No such file or directory');
    protect(ancestor);
    additions.add(ancestor);
   }
  }
  additions.add(path);
 }
 m.dirs.push(...additions);
}

export function touchFile(m:Machine,name:string,resolve:Resolve,protect:Protect,checkFile:CheckFile){
 if(!name)throw Error('touch: missing file operand');
 const path=resolve(name);
 protect(path);
 // The sim does not store timestamps. Touching a directory never creates a file.
 if(m.dirs.includes(path))return;
 const message=`touch: cannot touch '${name}': `;
 if(parents(path).some(p=>isFile(m,p))||name.endsWith('/')&&isFile(m,path))throw Error(message+'Not a directory');
 if(name.endsWith('/')||!m.dirs.includes(parentOf(path)))throw Error(message+'No such file or directory');
 checkFile(path,m.files[path]??'');
 m.files[path]??='';
}

export function transferFile(m:Machine,command:'cp'|'mv',args:string[],resolve:Resolve,protect:Protect,checkFile:CheckFile){
 if(args.length!==2)throw Error(`사용법: ${command} <원본 파일> <대상 파일>`);
 const [source,destination]=args;
 const from=resolve(source);
 let to=resolve(destination);
 if(m.dirs.includes(from))throw Error(`${command}: '${source}': Is a directory`);
 if(!isFile(m,from))throw Error(`${command}: cannot stat '${source}': No such file or directory`);
 if(source.endsWith('/'))throw Error(`${command}: cannot stat '${source}': Not a directory`);
 if(m.dirs.includes(to))to=resolve(to+'/'+from.split('/').at(-1));
 else if(destination.endsWith('/'))throw Error(`${command}: '${destination}': Not a directory`);
 protect(to);
 if(command==='mv')protect(from);
 if(from===to)throw Error(`${command}: '${source}' and '${destination}' are the same file`);
 if(m.dirs.includes(to))throw Error(`${command}: '${to}': Is a directory`);
 if(parents(to).some(p=>isFile(m,p)))throw Error(`${command}: '${destination}': Not a directory`);
 if(!m.dirs.includes(parentOf(to)))throw Error(`${command}: target directory does not exist`);
 checkFile(to,m.files[from]);
 m.files[to]=m.files[from];
 if(command==='mv')delete m.files[from];
}

/** As in git clone, an existing destination is usable only when empty. */
export function cloneDestinationTaken(m:Machine,path:string):boolean{
 const prefix=path==='/'?'/':path+'/';
 return path==='/'||isFile(m,path)||m.dirs.some(dir=>dir.startsWith(prefix))||Object.keys(m.files).some(file=>file.startsWith(prefix));
}

/** A nested checkout must be reachable via cd .., including on the virtual server. */
export function putProjectFiles(m:Machine,root:string,files:Files){
 const folders=new Set(m.dirs);
 const paths=Object.keys(files).map(file=>root+'/'+file);
 const incoming=new Set(paths);
 for(const path of [root,...paths]){
  for(const folder of parents(path)){
   if(isFile(m,folder)||incoming.has(folder))throw Error(`fatal: '${folder}': Not a directory`);
   folders.add(folder);
  }
 }
 folders.add(root);
 for(const path of paths)if(folders.has(path))throw Error(`fatal: '${path}': Is a directory`);
 m.dirs=[...folders];
 for(const [path,contents] of Object.entries(files))m.files[root+'/'+path]=contents;
}
