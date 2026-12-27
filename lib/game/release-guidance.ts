import type {ReleaseEvaluation,releaseReadiness} from './release.ts';
import type {SourceSpan} from './authored-css-layout.ts';
import {localizedCopy as l} from './zh.ts';

type FileTarget='index.html'|'style.css'|'project.json'|'server.json'|'assets.json';

/** Resolve a check to the file that actually needs attention. In a web app
 * the list check can fail in either the content file or the page markup. */
export function authoredRepairFile(evaluation:ReleaseEvaluation,id:string):FileTarget{
 const page=evaluation.preview.authored;
 if(id==='title'&&page?.listIssue)return page.listIssue==='empty'?'project.json':'index.html';
 if(id==='title'&&(!page?.projectValid||page.storyIssue==='description'))return 'project.json';
 if(id==='width')return 'style.css';
 if(id==='assets')return 'assets.json';
 if(id==='items'&&(!page?.projectValid||!page.product.description||!page.product.items.length))return 'project.json';
 if(id==='route'||id==='storage')return 'server.json';
 return 'index.html';
}

type RepairTarget = SourceSpan & {file:FileTarget;line?:number};

/** Locate the failing source, without applying the fix or reading the translated message.
 * Imported files may use CRLF. textarea selections count LF-normalized UTF-16 offsets. */
export function authoredRepairTarget(evaluation:ReleaseEvaluation,files:Record<string,string>,id:string):RepairTarget{
 const file=authoredRepairFile(evaluation,id);
 const page=evaluation.preview.authored;
 const source=files[file]??'';
 const at=(span?:SourceSpan):RepairTarget=>{
  if(!span)return {file,start:0,end:0};
  const before=source.slice(0,span.start).replace(/\r\n?/g,'\n');
  const selection=source.slice(span.start,span.end).replace(/\r\n?/g,'\n');
  return {file,start:before.length,end:before.length+selection.length,line:before.split('\n').length};
 };
 const anchor=(pattern:RegExp,after=false,search=source)=>{
  const match=pattern.exec(search);
  if(!match)return at();
  const start=match.index+(after?match[0].length:0);
  return at({start,end:start});
 };
 if(!page||file==='assets.json')return at();
 if(file==='style.css')return at(page.sourceIssues.width);
 if(file==='server.json')return anchor(id==='route'?/"route"\s*:\s*/:/"saveRequests"\s*:\s*/,true);
 if(file==='project.json'){
  if(page.listIssue==='empty')return anchor(/"listRules"\s*:/);
  if(!page.projectValid)return at();
  return anchor(!page.product.description?/"description"\s*:\s*"/:/"items"\s*:\s*\[/,true);
 }
 if(page.sourceIssues.html)return at(page.sourceIssues.html);
 const html=source.replace(/<!--[\s\S]*?-->/g,comment=>' '.repeat(comment.length));
 if(page.listIssue==='extraSlot')return anchor(/data-app\s*=\s*["']?catalog\b/i,false,html);
 if(page.listIssue==='missingSlot'||id==='items')return anchor(/<\/main\s*>|<\/body\s*>/i,false,html);
 // Only select plain text. Never overwrite a player's nested tags when typing.
 const body=page.storyIssue==='body';
 const match=(body?/<p\b[^>]*>/i:/<h1\b[^>]*>/i).exec(html);
 if(!match)return anchor(body?/<\/h1\s*>/i:/<main\b[^>]*>|<body\b[^>]*>/i,true,html);
 const start=match.index+match[0].length;
 const next=source.indexOf('<',start);
 const direct=next>=0&&(body?/^<\/p\s*>/i:/^<\/h1\s*>/i).test(source.slice(next));
 return at({start,end:direct&&id==='title'&&page.storyIssue?next:start});
}

type Status=ReturnType<typeof releaseReadiness>;

export function failedProjectHint({evaluation}:Status){
 if(!evaluation?.preview.authored||evaluation.passed)return null;
 // A malformed document or missing image map also blocks the title check.
 // Start with the prerequisite, so a player with a good title keeps it.
 const errors=evaluation.checks.filter(row=>!row.passed);
 const issue=errors.find(row=>row.id==='assets')??errors.find(row=>row.id==='html')??errors[0];
 if(!issue)return null;
 const file=authoredRepairFile(evaluation,issue.id);
 const name=issue.title;
 return l(
  `${file} · ${name.ko} 확인이 필요해요. 검사 결과에서 파일을 열어 보세요.`,
  `${file} · ${name.en} needs work. Open the file from the check results.`,
  `${file}・「${name.ja}」を見直そう。検査結果からファイルを開けます。`,
  `${file} · 请检查「${name.zh}」，可从检查结果直接打开文件。`,
 );
}

export function projectGoal(status:Status){
 const hint=failedProjectHint(status);
 if(hint)return hint;
 if(status.format==='website')return l(
  'index.html에 제목과 소개나 사진을 담으세요. style.css로 작은 화면도 맞춘 뒤 현재 파일을 검사하세요.',
  'Give index.html your own title and text or photo. Try your style.css on a small screen, then check the files.',
  'index.htmlに自分の題名と紹介文か写真を入れよう。style.cssを小さな画面でも試し、ファイルを検査しよう。',
  '在 index.html 写自己的标题，添加介绍或照片。用小屏幕预览 style.css 后检查当前文件。',
 );
 if(status.format==='webapp')return l(
  'index.html에 내 제목을 쓰고 project.json에 소개와 항목을 추가하세요. 미리보기에서 검색과 문의를 시험한 뒤 검사하세요.',
  'Title your app in index.html. Add a description and an item to project.json. Try search and the inquiry form before checking.',
  'index.htmlに題名を、project.jsonに紹介と項目を書こう。検索と問い合わせを試してから検査しよう。',
  '在 index.html 写标题，在 project.json 添加介绍和条目。先试用搜索和咨询表单，再检查文件。',
 );
 return l(
  '제목, 화면 폭, 연결 주소, 문의 보관을 확인하세요. 직접 써 본 뒤 현재 파일 검사를 누르세요.',
  'Check the title, page width, connection address and inquiry storage. Try the preview, then check current files.',
  'タイトル、画面幅、接続先、問い合わせ保存を確認。試してから現在のファイルを検査します。',
  '检查标题、页面宽度、连接地址和咨询保存。预览后检查当前文件。',
 );
}

export function projectBuildGoal({checks}:Status){
 const count=checks?`${checks.passed}/${checks.total}`:'';
 return l(
  `검사 ${count} 통과. 작품 아래에서 1.0.0 버전을 기록하세요.`,
  `${count} checks passed. Choose Build version 1.0.0 below your project.`,
  `${count}項目に合格。作品の下で1.0.0を記録しよう。`,
  `已通过 ${count} 项检查，请在作品下方构建 1.0.0 版本。`,
 );
}
