import type {GameState} from './engine.ts';
import type {Language} from './translations.ts';
import {localizedCopy} from './zh.ts';
import {terminalPathArgument} from './terminal-shell.ts';
import {PROJECT} from './content.ts';

const tips={
 location:localizedCopy(
  'pwd로 현재 위치를 확인하세요. ls에서 이름 끝에 /가 붙으면 폴더예요.',
  'Use pwd to check where you are. In ls, folder names end in /.',
  'pwd で現在地を確認しましょう。ls で末尾に / が付く名前はフォルダーです。',
  '用 pwd 查看当前位置。ls 列出的名称末尾有 / 的是文件夹。'),
 file:localizedCopy(
  'cd로는 폴더에 들어가요. 파일 내용을 보려면 cat 뒤에 파일 이름을 쓰세요.',
  'cd opens a folder. To read a file, type cat followed by its name.',
  'cd はフォルダーに移動するコマンドです。ファイルを読むには cat の後にファイル名を入力します。',
  'cd 用于进入文件夹。要查看文件内容，请在 cat 后输入文件名。'),
 occupied:localizedCopy(
  'ls -l로 확인하세요. 줄 맨 앞이 d면 폴더, -면 파일이에요. 같은 이름을 둘 다 쓸 수는 없어요.',
  'Check ls -l. A row starts with d for a folder or - for a file. They cannot share a name.',
  'ls -l で行頭が d ならフォルダー、- ならファイルです。同じ場所で同じ名前は使えません。',
  '用 ls -l 查看。行首为 d 的是文件夹，为 - 的是文件，两者在同一位置不能重名。'),
 clone:localizedCopy(
  '기존 내용은 그대로예요. 복제 주소 뒤에 공백을 두고 새 폴더 이름을 붙여 보세요.',
  'Your files are safe. Add a space and a new folder name after the clone URL.',
  '元の内容はそのままです。コピー元の URL の後に、空白と新しいフォルダー名を入力しましょう。',
  '原有内容已保留。在克隆地址后加一个空格，再输入新的文件夹名。'),
 contents:localizedCopy(
  'rmdir은 빈 폴더만 지워요. ls -la 뒤에 폴더 이름을 써서 숨은 파일도 확인하세요.',
  'rmdir needs an empty folder. Use ls -la followed by its name to see hidden files too.',
  'rmdir で消せるのは空のフォルダーだけです。ls -la の後にフォルダー名を入力して隠しファイルも確認しましょう。',
  'rmdir 只能删除空文件夹。请在 ls -la 后输入文件夹名，也检查一下隐藏文件。'),
 removal:localizedCopy(
  '빈 폴더에는 rmdir을 써요. rm -r은 안에 있는 파일까지 지우니 먼저 내용을 확인하세요.',
  'Use rmdir for an empty folder. Check inside before using rm -r. It deletes the contents too.',
  '空のフォルダーには rmdir を使います。rm -r は中身も消すので、先に内容を確認しましょう。',
  '空文件夹可用 rmdir。rm -r 会连同里面的文件一起删除，请先查看内容。'),
 protected:localizedCopy(
  'pwd로 위치를 확인하세요. 현재 폴더 안에서는 그 폴더를 지울 수 없고 작업 공간은 보호돼요.',
  'Check your location with pwd. Leave a folder before deleting it. Workspaces stay protected.',
  'pwd で現在地を確認しましょう。今いるフォルダーは外へ出てから削除します。作業領域は保護されています。',
  '用 pwd 查看位置。请先离开要删除的文件夹。工作区会一直受到保护。'),
 transfer:localizedCopy(
  '여기서는 파일을 하나씩 복사하거나 옮겨요. 옮길 곳에 같은 이름의 폴더가 있는지 확인하세요.',
  'This terminal copies or moves one file at a time. Check for a folder with the same name at the destination.',
  'この端末でコピーや移動ができるのはファイル単位です。宛先に同名のフォルダーがないか確認しましょう。',
  '此终端一次只能复制或移动一个文件。请检查目标位置是否有同名文件夹。'),
};

/** Explain only a failed path operation. Never translate, execute or change player text. */
export function terminalPathTip(state:GameState,language:Language):string|null{
 const entry=state.history.at(-1);
 if(!entry?.error||entry.notice||entry.machine!==state.machine)return null;
 const cmd=entry.command.trim().split(/\s+/,1)[0],message=entry.output;
 if(cmd==='git'){
  const machine=state.machines[state.machine];
  const root=state.machine==='local'?state.repo?.root:machine.cloned?PROJECT:null;
  const destination=message.startsWith('fatal: destination path ');
  if(root&&machine.dirs.includes(root)&&(destination||message.startsWith('fatal: not a git repository')||message==='작업 저장소가 이미 있습니다. 기존 프로젝트를 사용하세요.')){
   if(machine.cwd===root)return localizedCopy(
    '이미 프로젝트 폴더에 있어요. git status로 변경 사항을 확인할 수 있어요.',
    'You are already in the project. Use git status to see what changed.',
    'すでにプロジェクト内です。git status で変更点を確認できます。',
    '你已在项目文件夹中。用 git status 查看更改。')[language];
   const command='cd '+terminalPathArgument(root);
   return localizedCopy(
    `복제한 폴더로 돌아가세요. ${command}`,
    `Return to the folder you cloned. ${command}`,
    `コピーしたフォルダーに戻りましょう。 ${command}`,
    `回到已克隆的文件夹。 ${command}`)[language];
  }
  if(destination)return tips.clone[language];
 }
 if(cmd==='cd'&&message.endsWith(': Not a directory'))return tips.file[language];
 if(cmd==='mkdir'&&message.endsWith(': File exists'))return tips.occupied[language];
 if(cmd==='rm'||cmd==='rmdir'){
  if(message.endsWith(': Directory not empty'))return tips.contents[language];
  if(message.includes(': Is a directory. Use rmdir'))return tips.removal[language];
  if(message.includes(': Protected workspace or current directory.'))return tips.protected[language];
 }
 if((cmd==='cp'||cmd==='mv')&&message.endsWith(': Is a directory'))return tips.transfer[language];
 if(!['ls','cd','cat','mkdir','cp','mv','rm','rmdir','touch','git'].includes(cmd))return null;
 if(message.endsWith(': Not a directory'))return tips.occupied[language];
 if(message.endsWith(': No such file or directory')||message.endsWith(': target directory does not exist'))return tips.location[language];
 return null;
}
