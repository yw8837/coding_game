/** Locate only the value in the café starter. Preserve source offsets (including
 * CRLFs and surrogate pairs). A blank declaration still has an insertion point. */
export function menuSelection(kind:'heading'|'width',source:string):[number,number]|null {
 const hide=(text:string)=>text.replace(/[^\r\n]/g,' ');
 if(kind==='heading'){
  const html=source.replace(/<!--[\s\S]*?(?:-->|$)/g,hide);
  const match=/(<h1(?=[\s>])[^>]*>)([^<]*)<\/h1>/i.exec(html);
  if(!match)return null;
  const at=match.index+match[1].length;
  return [at,at+match[2].length];
 }
 const css=source.replace(/\/\*[\s\S]*?(?:\*\/|$)|"(?:\\.|[^"\\\r\n])*"|'(?:\\.|[^'\\\r\n])*'/g,hide);
 for(const block of css.matchAll(/\.menu-grid\s*\{([^{}]*)/gi)){
  // Match "width" as a property. max-width, --width and quoted text can be adjacent.
  const pair=/((?:^|;)\s*width\s*:[ \t]*)([^;{}\r\n]*)/i.exec(block[1]);
  if(!pair)continue;
  const offset=block.index+block[0].length-block[1].length+pair.index+pair[1].length;
  const value=pair[2].replace(/\s*!\s*important\s*$/i,'').trimEnd();
  return [offset,offset+value.length];
 }
 return null;
}
