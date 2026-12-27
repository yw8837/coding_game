import type {Localized} from './career-content.ts';

const inLanguages = (ko:string,en:string,ja:string,zh:string):Localized => ({ko,en,ja,zh});
const csvQuotes = inLanguages(
  '쉼표가 들어간 칸은 양끝을 큰따옴표로 감싸세요.','Enclose a cell containing commas in double quotes.',
  'カンマを含むセルの両端を二重引用符で囲んでください。','含逗号的单元格要用双引号括起来。');
const form = inLanguages(
  'form 안에 label, input, button을 하나씩 순서대로 넣으세요.','Put one label, input and button in that order inside a form.',
  'form 内に label、input、button をこの順に1つずつ置いてください。','在 form 内按顺序各放一个 label、input 和 button。');
const fallback = inLanguages(
  '파일을 읽을 수 없어요. 바꾼 줄의 형식을 확인하세요.','Cannot read this file. Check the syntax of the lines you edited.',
  'ファイルを読めません。変更した行の書き方を確認してください。','无法读取文件，请检查改动过的行的格式。');

// The evaluator keeps its stable result keys. Only messages from a format check are translated.
const notices = new Map<string,Localized>([
  ['readable supported format',inLanguages('읽을 수 있는 파일','A readable file','読み取れるファイル','可读取的文件')],
  ['valid input',inLanguages('올바른 입력값','Valid input','有効な入力値','有效输入')],
  ['not run',inLanguages('아직 실행하지 않음','Not run','未実行','尚未运行')],
  ['all cases pass',inLanguages('모든 사례 통과','Every case passes','全件合格','所有情境均通过')],
  ['not ready',inLanguages('전달 준비 전','Not ready for delivery','まだ提出できません','尚不能交付')],
  ['missing JSON value',inLanguages(
    '콜론 뒤에 값이 빠졌어요.','A value is missing after the colon.',
    'コロンの後に値がありません。','冒号后缺少一个值。')],
  ['extra JSON comma',inLanguages(
    '마지막 항목 뒤의 쉼표를 지우세요.','Remove the comma after the last item.',
    '最後の項目の後にあるカンマを消してください。','请删除最后一项后的逗号。')],
  ['invalid JSON',inLanguages(
    'JSON의 큰따옴표, 쉼표와 닫는 괄호를 확인하세요.','Check the double quotes, commas and closing brackets in your JSON.',
    'JSON の二重引用符、カンマ、閉じ括弧を確認してください。','请检查 JSON 的双引号、逗号和右括号。')],
  ['object required',inLanguages(
    '속성과 값을 중괄호 안에 적으세요.','Enclose the keys and values in braces.',
    'キーと値を波括弧で囲んでください。','请用花括号括住键和值。')],
  ['invalid number',inLanguages(
    '숫자의 범위와 따옴표를 확인하세요.','Check the number’s range and remove any quotes.',
    '数値の範囲と余分な引用符を確認してください。','请检查数字的范围并去掉多余的引号。')],
  ['whole number required',inLanguages(
    '소수점 아래 숫자가 없는 정수를 쓰세요.','Use a whole number.',
    '小数ではなく整数を入れてください。','请输入整数。')],
  ['unsupported text value',inLanguages(
    '필드 이름과 사용할 수 있는 문자열을 확인하세요.','Check the field name and the text values it accepts.',
    '項目名と指定できる文字列を確認してください。','请检查字段名称和可用的文本值。')],
  ['true or false required',inLanguages(
    'true 또는 false를 따옴표 없이 쓰세요.','Write true or false without quotes.',
    'true または false を引用符なしで書いてください。','请填写 true 或 false，不要加引号。')],
  ['invalid numeric cell',inLanguages(
    '이 열에는 단위를 빼고 양수나 0을 쓰세요.','Use zero or a positive number without units in this column.',
    'この列には単位を外し、0か正の数を入れてください。','这一列请填 0 或正数，不要带单位。')],
  ['CSV needs 1–100 rows',inLanguages(
    'CSV의 첫 줄 아래에 1~100행의 자료가 필요해요.','Put 1–100 data rows below the CSV header.',
    'CSV の見出しの下に1～100行のデータが必要です。','CSV 表头下需要 1 到 100 行数据。')],
  ['misplaced quote',csvQuotes],['text after quote',csvQuotes],
  ['unclosed quote',inLanguages(
    '줄이 끝나기 전에 큰따옴표를 닫으세요.','Close the double quote before the end of the row.',
    '行末までに二重引用符を閉じてください。','请在行末前补上右双引号。')],
  ['missing CSV columns',inLanguages(
    '첫 줄의 열 이름이 빠지거나 중복됐는지 확인하세요.','Check the header for missing or repeated column names.',
    '見出しの列名に抜けや重複がないか確認してください。','请检查表头中是否有缺失或重复的列名。')],
  ['CSV column count',inLanguages(
    '첫 줄과 칸 수가 달라요. 쉼표 개수를 확인하세요.','This row has a different number of cells than the header. Check the commas.',
    '見出しと列数が違います。カンマの数を確認してください。','该行的列数与表头不同，请检查逗号。')],
  ['missing or duplicate record',inLanguages(
    '빠지거나 중복된 행을 원래 표와 비교하세요.','Compare with the original table for missing or duplicate rows.',
    '元の表と比べて行の抜けや重複を探してください。','请对照原表，查看是否有缺失或重复的行。')],
  ['reservation exceeds stock',inLanguages(
    '예약된 수량이 전체 재고보다 많아요.','More units are reserved than are in stock.',
    '予約数が在庫数を超えています。','预订数量超过了库存。')],
  ['HH:MM required',inLanguages(
    '시각을 09:30처럼 두 자리씩 적으세요.','Use two digits each for hours and minutes, as in 09:30.',
    '09:30 のように時と分を2桁ずつ書いてください。','时间的小时和分钟各需两位数字，例如 09:30。')],
  ['invalid opening hours',inLanguages(
    '마감이 개점보다 늦은지, 휴무일 약자가 맞는지 확인하세요.','Check that closing follows opening and that the weekday codes are valid.',
    '閉店が開店より後か、定休日の略称が正しいか確認してください。','请检查打烊时间是否晚于开店时间，休息日的缩写是否正确。')],
  ['end must follow start',inLanguages(
    '끝나는 시각이 시작보다 늦어야 해요.','The end time must be later than the start.',
    '終了時刻は開始時刻より後にしてください。','结束时间必须晚于开始时间。')],
  ['unsupported log line',inLanguages(
    '시각, 단계, 경로, 응답 코드 순서로 적으세요.','Put time, level, path and response code in that order.',
    '時刻、レベル、パス、応答コードの順に書いてください。','请按时间、级别、路径、响应码的顺序填写。')],
  ['log limit',inLanguages('로그 줄 수를 확인하세요.','Check the log line count.','ログの行数を確認してください。','请检查日志行数。')],
  ['missing or oversized file',inLanguages(
    '필요한 파일이 모두 있고 각 파일이 20,000자 이내인지 확인하세요.','Check for missing files and limit each to 20,000 characters.',
    '必要なファイルがそろい、各ファイルが20,000文字以内か確認してください。','请检查文件是否齐全，每个文件不得超过 20,000 字符。')],
  ['one .gallery rule required',inLanguages(
    '.gallery 한 곳에 선언을 모으고 중괄호를 닫으세요.','Keep one .gallery rule and close its braces.',
    '.gallery を1つにまとめ、波括弧を閉じてください。','请只写一条 .gallery 规则并补齐花括号。')],
  ['unsupported CSS declaration',inLanguages(
    'width, max-width, padding, box-sizing의 철자와 구분 기호를 확인하세요.','Check the spelling and punctuation of width, max-width, padding and box-sizing.',
    'width、max-width、padding、box-sizing の綴りと区切り記号を確認してください。','请检查 width、max-width、padding、box-sizing 的拼写和分隔符。')],
  ['invalid gallery width',inLanguages(
    'width의 숫자와 단위를 붙여 쓰세요. px, %와 두 길이의 min()을 쓸 수 있어요.','Keep the unit next to the number. Use px, % or min() with two lengths.',
    '幅の数と単位は続けて書きます。px、%、2つの長さを比べる min() が使えます。','数字和单位之间不要空格。可用 px、% 或比较两个长度的 min()。')],
  ['invalid gallery cap',inLanguages(
    'max-width에 px, % 또는 none을 쓰세요.','Use px, % or none for max-width.',
    'max-width には px、%、none が使えます。','max-width 可使用 px、% 或 none。')],
  ['invalid gallery padding',inLanguages(
    'padding은 px 단위로 한 번만 적으세요.','Use one px length for padding.',
    'padding は px 単位の値を1つ指定してください。','padding 请填一个以 px 为单位的长度。')],
  ['invalid gallery model',inLanguages(
    'box-sizing의 두 선택지는 content-box와 border-box예요.','Check the two box-sizing values, content-box and border-box.',
    'box-sizing では content-box と border-box を比べてください。','请比较 box-sizing 的两个值 content-box 和 border-box。')],
  ['format',form],['supported form requires one label, input and button inside the same form',form],
  ['duplicate HTML attribute',inLanguages(
    '한 태그에 같은 속성이 두 번 있어요. 하나만 남기세요.','This tag has a duplicate attribute. Keep one copy.',
    '同じ属性が2回あります。タグ内に1つだけ残してください。','同一标签内的属性重复了，请只保留一个。')],
  ['inline CSS is outside the supported form grammar',inLanguages(
    '이 예약 폼에서는 style 속성을 빼세요.','Remove the style attribute from this booking form.',
    'この予約フォームから style 属性を外してください。','请移除此预约表单中的 style 属性。')],
  ['active HTML is not supported',inLanguages(
    '이 예약 폼에서는 스크립트와 외부 요소를 제외하세요.','Keep scripts and external content out of this booking form.',
    'この予約フォームにはスクリプトや外部コンテンツを入れないでください。','此预约表单不支持脚本和外部内容。')],
]);

export function formatCheckValue(raw:string,lang:keyof Localized,expected?:string) {
  if (expected === 'readable supported format') return (notices.get(raw) ?? fallback)[lang];
  if (expected === 'valid input' || expected === 'all cases pass') return notices.get(raw)?.[lang];
}
