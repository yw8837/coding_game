export type Edit={text:string;start:number;end:number};
export type EditStatus={canUndo:boolean;canRedo:boolean};
type Typing={group:string;at:number};
type Stack={current:Edit;undo:Edit[];redo:Edit[];typing?:Typing};
const MAX_EDITS=80,MAX_FILES=24;

// Some mobile inputs and paste helpers send input without beforeinput.
export function previousSelection(text:string,next:string):Edit{
 let start=0,end=text.length,tail=next.length;
 while(start<end&&start<tail&&text[start]===next[start])start++;
 while(end>start&&tail>start&&text[end-1]===next[tail-1]){end--;tail--;}
 return {text,start,end};
}

function continues(stack:Stack|undefined,from:Edit,typing?:Typing){
 const previous=stack?.typing;
 if(!stack||!typing||!previous||previous.group!==typing.group)return false;
 // Composition updates can replace the whole candidate after a long pause.
 if(typing.group.startsWith('ime-'))return true;
 return typing.at>=previous.at&&typing.at-previous.at<750&&
  from.start===from.end&&from.start===stack.current.start&&from.end===stack.current.end;
}

/** Each editor owns its own history. A proposal becomes a checkpoint only
 * when its parent accepts that exact value. Terminal edits invalidate that
 * tab without disturbing other open files. No history is written to saves. */
export class EditorHistory{
 private stacks=new Map<string,Stack>();
 private pending?:{file:string;stack:Stack};
 private active?:string;

 private matching(file:string,text:string){
  const stack=this.stacks.get(file);
  return stack?.current.text===text?stack:undefined;
 }

 sync(file:string,text:string):EditStatus{
  const proposal=this.pending;
  this.pending=undefined;
  const accepted=proposal?.file===file&&proposal.stack.current.text===text;
  const stack=accepted?proposal.stack:this.matching(file,text);
  this.stacks.delete(file);
  if(stack){
   if(!accepted&&this.active!==file)stack.typing=undefined;
   this.stacks.set(file,stack);
   if(this.stacks.size>MAX_FILES)this.stacks.delete(this.stacks.keys().next().value!);
  }
  this.active=file;
  return {canUndo:!!stack?.undo.length,canRedo:!!stack?.redo.length};
 }

 change(file:string,from:Edit,to:Edit,typing?:Typing){
  if(from.text===to.text)return;
  const previous=this.matching(file,from.text);
  const undo=previous?.undo??[];
  this.pending={file,stack:{
   current:to,typing,redo:[],
   undo:continues(previous,from,typing)?undo:[...undo,from].slice(-MAX_EDITS),
  }};
 }

 move(file:string,from:Edit,direction:'undo'|'redo'):Edit|undefined{
  const stack=this.matching(file,from.text),target=stack?.[direction].at(-1);
  if(!stack||!target)return;
  this.pending={file,stack:{
   current:target,
   undo:direction==='undo'?stack.undo.slice(0,-1):[...stack.undo,from],
   redo:direction==='redo'?stack.redo.slice(0,-1):[...stack.redo,from],
  }};
  return target;
 }
}
