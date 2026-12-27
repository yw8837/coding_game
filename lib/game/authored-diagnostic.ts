type Translation = {ko: string; ja: string; zh: string};

const messages: Record<string, Translation> = {
  "assets.json must fit within 500,000 characters.": {"ko":"assets.json을 50만 자 이내로 줄여 주세요.","ja":"assets.json は50万文字以内に収めましょう。","zh":"assets.json 不能超过 500,000 个字符。"},
  "assets.json must contain an image map.": {"ko":"assets.json에 이미지 ID와 데이터를 짝지어 적어 주세요.","ja":"assets.json に画像の ID とデータの組を記入してください。","zh":"assets.json 必须包含图片映射表。"},
  "Import at most three images.": {"ko":"이미지는 최대 3장까지 넣을 수 있어요.","ja":"画像は3枚まで追加できます。","zh":"最多可以导入三张图片。"},
  "Each image needs a short asset id and bounded name/alt text.": {"ko":"이미지 ID와 파일 이름, 대체 텍스트를 짧게 적어 주세요.","ja":"画像の ID、ファイル名、代替テキストを短くしてください。","zh":"每张图片都需要简短的资源 ID；名称和替代文字也有长度限制。"},
  "Images must be embedded PNG, JPEG or WebP data.": {"ko":"PNG, JPEG, WebP 형식의 이미지를 파일에 포함해 주세요.","ja":"PNG、JPEG、WebP のいずれかの画像を埋め込んでください。","zh":"图片须以内嵌的 PNG、JPEG 或 WebP 数据提供。"},
  "The image data is incomplete.": {"ko":"이미지 데이터가 일부 빠졌어요. 사진을 다시 불러오세요.","ja":"画像データが欠けています。画像をもう一度読み込んでください。","zh":"图片数据不完整。"},
  "Image bytes do not match the declared image type.": {"ko":"이미지의 실제 형식이 지정한 형식과 달라요.","ja":"指定した形式と実際の画像形式が異なります。","zh":"图片数据与声明的图片格式不符。"},
  "Image dimensions must be between 1 and 4096 pixels.": {"ko":"이미지의 가로와 세로는 각각 1~4,096픽셀이어야 해요.","ja":"画像の幅と高さはそれぞれ1～4,096ピクセルにしてください。","zh":"图片宽高均须在 1 至 4096 像素之间。"},
  "The combined image data is too large.": {"ko":"이미지 용량을 합치면 한도를 넘어요. 사진을 줄여 보세요.","ja":"画像の合計サイズが上限を超えています。画像を小さくしてみましょう。","zh":"图片数据总量过大。"},
  "index.html must fit within 20,000 characters.": {"ko":"index.html을 2만 자 이내로 줄여 주세요.","ja":"index.html は2万文字以内に収めましょう。","zh":"index.html 不能超过 20,000 个字符。"},
  "Close the HTML comment with -->.": {"ko":"HTML 주석 끝에 -->를 붙여 주세요.","ja":"HTML のコメントを --> で閉じてください。","zh":"请用 --> 结束 HTML 注释。"},
  "Place the HTML doctype at the start.": {"ko":"HTML 문서 맨 앞에 doctype을 적어 주세요.","ja":"HTML 文書の先頭に doctype を置いてください。","zh":"请把 HTML 文档类型声明放在开头。"},
  "Use ordinary HTML tags; escape a literal < as &lt;.": {"ko":"기본 HTML 태그를 사용하세요. 본문에 <를 표시하려면 &lt;로 적어요.","ja":"通常の HTML タグを使いましょう。本文に < を表示するには &lt; と書きます。","zh":"请使用标准 HTML 标签。要显示 < 字符，请写成 &lt;。"},
  "Separate HTML attributes with spaces.": {"ko":"HTML 속성과 속성 사이를 한 칸 띄워 주세요.","ja":"HTML の属性同士はスペースで区切ってください。","zh":"请用空格分隔 HTML 属性。"},
  "Use quoted HTML attribute values.": {"ko":"HTML 속성값을 따옴표로 감싸 주세요.","ja":"HTML の属性値を引用符で囲んでください。","zh":"请用引号括起 HTML 属性值。"},
  "Close the HTML tag with >.": {"ko":"HTML 태그를 >로 닫아 주세요.","ja":"HTML タグを > で閉じてください。","zh":"请用 > 结束 HTML 标签。"},
  "The id authored-app-data is reserved for the game-provided app runtime.": {"ko":"authored-app-data는 게임에서 쓰는 ID예요. 다른 이름을 골라 주세요.","ja":"authored-app-data はゲームで使う ID です。別の名前にしてください。","zh":"authored-app-data 是游戏保留的 ID，请换一个。"},
  "Put head before body.": {"ko":"head를 body 앞에 놓아 주세요.","ja":"head を body の前に置いてください。","zh":"请把 head 放在 body 前面。"},
  "Use one body inside html.": {"ko":"html 안에 body를 하나만 넣어 주세요.","ja":"html の中に body を1つだけ置いてください。","zh":"html 中只能有一个 body。"},
  "Put content inside body.": {"ko":"화면에 보여 줄 내용은 body 안에 넣어 주세요.","ja":"画面に表示する内容は body の中に置いてください。","zh":"请把页面内容放在 body 中。"},
  "Put title, meta and link inside head.": {"ko":"title, meta, link는 head 안에 넣어 주세요.","ja":"title、meta、link は head の中に置いてください。","zh":"请把 title、meta 和 link 放在 head 中。"},
  "Only passive metadata belongs in head.": {"ko":"head에는 title, meta, link만 넣을 수 있어요.","ja":"head には title、meta、link だけを置けます。","zh":"head 中只能添加静态元数据。"},
  "Use one section per data-app value (intro, items, inquiry or catalog).": {"ko":"data-app의 intro, items, inquiry, catalog는 각각 section 한 곳에만 쓸 수 있어요.","ja":"data-app の intro、items、inquiry、catalog はそれぞれ1つの section だけに指定できます。","zh":"data-app 的每个值（intro、items、inquiry 或 catalog）只能使用一个 section。"},
  "No items match these list rules.": {"ko":"목록 조건에 맞는 항목이 없어요. 분류를 바꾸거나 필터를 지워 보세요.","ja":"条件に合う項目がありません。分類を変えるか、絞り込みを外してみましょう。","zh":"没有符合规则的项目。请更换分类或移除筛选条件。"},
  "Add a catalog section or remove listRules.": {"ko":"웹사이트에 catalog 영역을 넣거나 listRules를 지워 주세요.","ja":"サイトに catalog の区画を追加するか、listRules を削除してください。","zh":"请在网页中添加 catalog 区块，或者删除 listRules。"},
  "Use the items section in a web app instead of catalog.": {"ko":"웹앱에서는 catalog를 지우고 items 영역에 목록을 표시하세요.","ja":"ウェブアプリでは catalog を外し、items の区画に一覧を表示してください。","zh":"网页应用请使用 items 区块，移除 catalog。"},
  "Links may point to a local section (#id), or the style.css stylesheet.": {"ko":"링크는 이 페이지 안의 위치(#id) 또는 style.css로 연결할 수 있어요.","ja":"リンク先はページ内の場所（#id）か style.css にしてください。","zh":"链接只能指向本页的区块（#id）或 style.css 样式表。"},
  "Use only <link rel=\"stylesheet\" href=\"style.css\">.": {"ko":"스타일 연결은 <link rel=\"stylesheet\" href=\"style.css\">로 적어 주세요.","ja":"スタイルは <link rel=\"stylesheet\" href=\"style.css\"> で読み込んでください。","zh":"请使用 <link rel=\"stylesheet\" href=\"style.css\"> 引入样式表。"},
  "Only UTF-8, viewport and description metadata are supported.": {"ko":"meta에는 UTF-8, viewport, description만 쓸 수 있어요.","ja":"meta で指定できるのは UTF-8、viewport、description だけです。","zh":"仅支持 UTF-8、viewport 和 description 元数据。"},
  "Images use src=\"asset:image-id\" from assets.json.": {"ko":"이미지는 assets.json의 ID를 써서 src=\"asset:이미지ID\"로 연결하세요.","ja":"assets.json の ID を使い、画像を src=\"asset:画像ID\" で指定してください。","zh":"图片的 src 应写成 asset:图片ID，对应 assets.json 中的条目。"},
  "Give the image an asset: source.": {"ko":"이미지의 src를 asset:으로 시작해 주세요.","ja":"画像の src は asset: から始めてください。","zh":"请为图片设置以 asset: 开头的 src。"},
  "Image width and height must be positive pixels.": {"ko":"이미지 너비와 높이를 0보다 큰 픽셀 수로 적어 주세요.","ja":"画像の幅と高さは0より大きいピクセル数で指定してください。","zh":"图片宽高必须是大于零的像素数。"},
  "HTML nesting is too deep.": {"ko":"HTML 태그 안에 태그가 너무 많이 겹쳐 있어요. 구조를 간단히 해 보세요.","ja":"HTML タグの入れ子が深すぎます。階層を減らしてみましょう。","zh":"HTML 标签嵌套层数过多。"},
  "The rendered images and HTML are too large. Use each photo once, or import smaller images.": {"ko":"사진과 HTML 용량이 너무 커요. 사진을 한 번씩만 쓰거나 더 작은 파일을 불러오세요.","ja":"画像と HTML の容量が大きすぎます。画像の重複を減らすか、小さい画像を読み込んでください。","zh":"图片和 HTML 总量过大。请减少重复使用的照片，或导入较小的图片。"},
  "Close every HTML tag.": {"ko":"닫히지 않은 HTML 태그가 있어요. 여는 태그와 닫는 태그의 짝을 확인하세요.","ja":"閉じていない HTML タグがあります。開始タグと終了タグの組を確認しましょう。","zh":"请检查标签是否全部闭合。"},
  "Add an <h1> with your own project title.": {"ko":"<h1> 안에 직접 지은 작품 제목을 적어 주세요.","ja":"<h1> の中に自分で考えた作品のタイトルを書いてください。","zh":"请添加一个 <h1>，写上自己的作品名称。"},
  "Use a project title of 1–120 characters.": {"ko":"작품 제목은 1~120자로 적어 주세요.","ja":"作品のタイトルは1～120文字にしてください。","zh":"作品名称应为 1 至 120 个字符。"},
  "style.css must fit within 20,000 characters.": {"ko":"style.css를 2만 자 이내로 줄여 주세요.","ja":"style.css は2万文字以内に収めましょう。","zh":"style.css 不能超过 20,000 个字符。"},
  "Add CSS for your page.": {"ko":"화면을 꾸밀 CSS를 적어 주세요.","ja":"ページを整える CSS を書いてみましょう。","zh":"请为页面添加 CSS 样式。"},
  "Check CSS rules.": {"ko":"CSS 규칙의 문법을 확인해 주세요.","ja":"CSS の書き方を確認してください。","zh":"请检查 CSS 规则。"},
  "Use at most three nested media queries.": {"ko":"미디어 쿼리는 세 단계까지만 겹쳐 쓸 수 있어요.","ja":"メディアクエリの入れ子は3段までです。","zh":"媒体查询最多可嵌套三层。"},
  "Each CSS selector needs { declarations }.": {"ko":"CSS 선택자 뒤에 { }를 넣고 그 안에 스타일을 적어 주세요.","ja":"CSS セレクターの後に { } を置き、その中にスタイルを書いてください。","zh":"每个 CSS 选择器后都需要用大括号括起样式声明。"},
  "Close each CSS rule with }.": {"ko":"각 CSS 규칙 끝에 }를 넣어 주세요.","ja":"CSS の各ルールを } で閉じてください。","zh":"请用 } 结束每条 CSS 规则。"},
  "Media queries support (min-width: Npx) or (max-width: Npx).": {"ko":"미디어 쿼리는 (min-width: Npx) 또는 (max-width: Npx)로 적어 주세요.","ja":"メディアクエリは (min-width: Npx) か (max-width: Npx) で指定してください。","zh":"媒体查询可使用 (min-width: Npx) 或 (max-width: Npx)。"},
  "Use simple HTML, class or id CSS selectors.": {"ko":"HTML 태그, 클래스, ID로 간단한 CSS 선택자를 만들어 주세요.","ja":"HTML タグ、クラス、ID を使った簡単な CSS セレクターにしてください。","zh":"请使用简单的标签、类或 ID 选择器。"},
  "Only data-app attribute selectors for intro, items, inquiry or catalog are supported.": {"ko":"속성 선택자는 data-app의 intro, items, inquiry, catalog만 지원해요.","ja":"属性セレクターで使えるのは data-app の intro、items、inquiry、catalog だけです。","zh":"属性选择器仅支持 data-app 的 intro、items、inquiry 或 catalog。"},
  "Nested CSS belongs inside an @media query.": {"ko":"다른 CSS 규칙을 감싸려면 @media 안에 넣어 주세요.","ja":"CSS ルールを入れ子にする場合は @media の中に置いてください。","zh":"嵌套的 CSS 规则须放在 @media 查询中。"},
  "Quoted strings are only supported in font-family.": {"ko":"따옴표로 감싼 값은 font-family에서만 쓸 수 있어요.","ja":"引用符で囲んだ値は font-family だけで使えます。","zh":"只有 font-family 支持带引号的字符串。"},
  "Balance CSS parentheses.": {"ko":"CSS에서 여는 소괄호와 닫는 소괄호의 짝을 확인해 주세요.","ja":"CSS の丸括弧がきちんと閉じているか確認してください。","zh":"请检查 CSS 圆括号是否成对。"},
  "Use at most 100 CSS rules.": {"ko":"CSS 규칙은 100개까지 쓸 수 있어요.","ja":"CSS ルールは100個まで使えます。","zh":"最多可使用 100 条 CSS 规则。"},
  "Use responsive widths (100%, auto, max-width) so narrow screens can fit the page.": {"ko":"좁은 화면에도 맞도록 100%, auto, max-width 등으로 너비를 조정하세요.","ja":"狭い画面にも収まるように、100%、auto、max-width などで幅を調整しましょう。","zh":"可使用 100%、auto 或 max-width 设置灵活的宽度，让窄屏也能显示完整页面。"},
  "The HTML, CSS and photos exceed the portable export limit. Import smaller images or use fewer repeated photos.": {"ko":"HTML, CSS, 사진의 용량이 내보내기 한도를 넘어요. 작은 사진을 쓰거나 반복한 사진을 줄이세요.","ja":"HTML、CSS、写真の合計が書き出し上限を超えています。写真を小さくするか、重複を減らしてください。","zh":"HTML、CSS 和照片的总量超出导出上限。请缩小图片或减少重复使用。"},
  "project.json needs version 1, format, language and the supported project fields.": {"ko":"project.json에서 version을 1로 두고 format, language와 나머지 항목을 확인하세요.","ja":"project.json の version を 1 にし、format、language とほかの項目を確認してください。","zh":"请在 project.json 中把 version 设为 1，并填写 format、language 和受支持的作品字段。"},
  "Write your own title and some body content, or add your own photo.": {"ko":"작품 제목을 지어 주세요. 본문을 직접 쓰거나 사진을 넣으면 돼요.","ja":"自分のタイトルを付け、本文を書くか写真を追加してください。","zh":"请给作品起名，并写一段正文或添加自己的照片。"},
  "Web apps need authored items and sections with data-app=\"items\" and data-app=\"inquiry\".": {"ko":"웹앱에는 직접 쓴 항목과 data-app=\"items\", data-app=\"inquiry\" 두 영역이 필요해요.","ja":"ウェブアプリには自分で書いた項目と、data-app=\"items\"、data-app=\"inquiry\" の2つの区画が必要です。","zh":"网页应用需要你自己填写列表条目，并提供 data-app=\"items\" 和 data-app=\"inquiry\" 两个区块。"},
  "Check image data.": {ko:"이미지 데이터를 확인해 주세요.",ja:"画像データを確認してください。",zh:"请检查图片数据。"},
  "Missing heading": {"ko":"큰 제목이 없어요.","ja":"見出しがありません。","zh":"缺少标题"},
  "Check HTML": {"ko":"HTML을 확인하세요.","ja":"HTML を確認してください。","zh":"请检查 HTML"},
  "Check your HTML.": {"ko":"HTML을 확인해 주세요.","ja":"HTML を確認しましょう。","zh":"请检查 HTML。"},
  "Add your items and data-app sections": {"ko":"목록 항목과 data-app 영역을 추가하세요.","ja":"一覧の項目と data-app の区画を追加してください。","zh":"请添加自己的列表条目及相应的 data-app 区块。"},
  "Enable inquiry storage": {"ko":"문의를 저장할 수 있게 설정하세요.","ja":"問い合わせを保存できるように設定してください。","zh":"请启用咨询记录保存功能。"},
};

const details: readonly [string, Translation][] = [
  ["No opening tag for ", {"ko":"여는 태그가 없는 닫는 태그예요 — ","ja":"対応する開始タグがありません — ","zh":"找不到与它对应的开始标签 — "}],
  ["Unsupported passive HTML tag: ", {"ko":"이 작품에서 쓸 수 없는 HTML 태그예요 — ","ja":"この作品では使えない HTML タグです：","zh":"不支持此 HTML 标签："}],
  ["Use a closing tag for ", {"ko":"닫는 태그가 필요해요 — ","ja":"終了タグを追加してください：","zh":"请补上结束标签："}],
  ["Unsupported or duplicate HTML attribute: ", {"ko":"지원하지 않거나 두 번 쓴 HTML 속성이에요 — ","ja":"使えないか、重複している HTML 属性です：","zh":"HTML 属性不受支持或重复："}],
  ["Image asset not found: ", {"ko":"이 이미지 ID가 assets.json에 없어요 — ","ja":"この画像 ID が assets.json にありません：","zh":"找不到图片资源："}],
  ["Unsupported CSS property: ", {"ko":"지원하지 않는 CSS 속성이에요 — ","ja":"この CSS プロパティには対応していません：","zh":"不支持此 CSS 属性："}],
  ["Use plain colors, sizes and layout values for ", {"ko":"색상, 크기, 배치 값을 간단히 적어 보세요. 확인할 속성 — ","ja":"色、サイズ、配置の値を簡単にしてください。確認するプロパティ：","zh":"请使用简单的颜色、尺寸或布局值。需要检查的属性："}],
  ["Unsupported CSS function in ", {"ko":"지원하지 않는 함수를 썼어요. 확인할 CSS 속성 — ","ja":"使えない関数があります。確認する CSS プロパティ：","zh":"此属性使用了不支持的 CSS 函数："}],
];

/** Only call on diagnostics produced by the project validator. */
export function authoredDiagnostic(message: string, language: string): string {
  if (language !== 'ko' && language !== 'ja' && language !== 'zh') return message;
  return message.split(' · ').map(part => {
    if (Object.hasOwn(messages, part)) return messages[part][language];
    const pair=/^Found (<\/[a-z][a-z0-9]*>) while (<[a-z][a-z0-9]*>) is still open\.$/.exec(part);
    if (pair) {
      const [, closing, open]=pair;
      if (language==='ko') return open+' 태그가 아직 열려 있는데 '+closing+'가 먼저 나왔어요.';
      if (language==='ja') return open+' を閉じる前に '+closing+' が出てきました。';
      return open+' 尚未闭合，就遇到了 '+closing+'。';
    }
    for (const [prefix, translation] of details) {
      if (part.startsWith(prefix) && part.endsWith('.')) return translation[language] + part.slice(prefix.length, -1);
    }
    return part;
  }).join(' · ');
}
