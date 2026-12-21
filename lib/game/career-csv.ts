export type Row=Record<string,string>;
export function csvNumber(value:string):number {if(!/^\d+(?:\.\d+)?$/.test(value))throw new Error('invalid numeric cell');const n=Number(value);if(!Number.isFinite(n)||n>10000000)throw new Error('invalid number');return n;}
/** Bounded CSV: quoted commas and doubled quotes are supported; multiline cells are not. */
export function readCareerCsv(source:string,required:string[]):Row[] {
 const lines=source.split(/\r?\n/);while(lines.at(-1)==='')lines.pop();if(lines.length<2||lines.length>101)throw new Error('CSV needs 1–100 rows');
 const cells=(line:string):string[]=>{
  const output:string[]=[];let cell='',quoted=false,closed=false;
  for(let i=0;i<line.length;i++){
   const ch=line[i];
   if(quoted){if(ch==='"'){if(line[i+1]==='"'){cell+='"';i++;}else{quoted=false;closed=true;}}else cell+=ch;}
   else if(ch===','){output.push(cell);cell='';closed=false;}
   else if(ch==='"'){if(cell||closed)throw new Error('misplaced quote');quoted=true;}
   else{if(closed&&ch.trim())throw new Error('text after quote');if(!closed)cell+=ch;}
  }
  if(quoted)throw new Error('unclosed quote');output.push(cell);return output;
 };
 const headers=cells(lines[0]);if(new Set(headers).size!==headers.length||!headers.every(h=>/^[A-Za-z][A-Za-z0-9]*$/.test(h))||!required.every(h=>headers.includes(h)))throw new Error('missing CSV columns');
 return lines.slice(1).map(line=>{const values=cells(line);if(values.length!==headers.length)throw new Error('CSV column count');return Object.fromEntries(headers.map((h,i)=>[h,values[i]]));});
}
export function sameRecords(actual:Row[],expected:Row[],columns:string[],numbers:string[]=[]):boolean {
 const signature=(rows:Row[])=>JSON.stringify(rows.map(r=>JSON.stringify(columns.map(column=>numbers.includes(column)?csvNumber(r[column]):r[column]))).sort());
 return signature(actual)===signature(expected);
}
