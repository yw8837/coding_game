import type {Language} from './translations.ts';

export type TerminalNotice='truncated'|'full';

const truncated={
 ko:'출력 일부 생략 · 원본 파일은 그대로입니다.',
 en:'Output truncated. The original file is unchanged.',
 ja:'出力の一部を省略しました。元のファイルはそのままです。',
 zh:'已省略部分输出。原文件未改动。',
};
const full={
 ko:'저장 용량이 부족해 명령을 적용하지 않았습니다. 사진 크기를 줄여 주세요.',
 en:'Command was not applied because save capacity is full. Import smaller images.',
 ja:'保存容量が不足しているためコマンドを適用しませんでした。小さい画像を読み込んでください。',
 zh:'存档空间不足，未执行该命令。请缩小导入的图片。',
};

// Keep the multilingual text in exported diagnostics. Only the marked
// system notice is localized on screen, never identical text in a file.
export const TERMINAL_TRUNCATED='\n['+Object.values(truncated).join(' / ')+']';
export const TERMINAL_FULL=Object.values(full).join(' / ');

export function terminalNotice(output:string,kind:TerminalNotice,language:Language):string{
 if(kind==='full'&&output===TERMINAL_FULL)return full[language];
 if(kind==='truncated'&&output.endsWith(TERMINAL_TRUNCATED)){
  return output.slice(0,-TERMINAL_TRUNCATED.length)+'\n['+truncated[language]+']';
 }
 return output;
}
