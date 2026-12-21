const messages: Record<string, string> = {
  "assets.json must fit within 500,000 characters.": "assets.json 不能超过 500,000 个字符。",
  "assets.json must contain an image map.": "assets.json 必须包含图片映射表。",
  "Import at most three images.": "最多可以导入三张图片。",
  "Each image needs a short asset id and bounded name/alt text.": "每张图片都需要简短的资源 ID；名称和替代文字也有长度限制。",
  "Images must be embedded PNG, JPEG or WebP data.": "图片须以内嵌的 PNG、JPEG 或 WebP 数据提供。",
  "The image data is incomplete.": "图片数据不完整。",
  "Image bytes do not match the declared image type.": "图片数据与声明的图片格式不符。",
  "Image dimensions must be between 1 and 4096 pixels.": "图片宽高均须在 1 至 4096 像素之间。",
  "The combined image data is too large.": "图片数据总量过大。",
  "index.html must fit within 20,000 characters.": "index.html 不能超过 20,000 个字符。",
  "Close the HTML comment with -->.": "请用 --> 结束 HTML 注释。",
  "Place the HTML doctype at the start.": "请把 HTML 文档类型声明放在开头。",
  "Use ordinary HTML tags; escape a literal < as &lt;.": "请使用标准 HTML 标签。要显示 < 字符，请写成 &lt;。",
  "Separate HTML attributes with spaces.": "请用空格分隔 HTML 属性。",
  "Use quoted HTML attribute values.": "请用引号括起 HTML 属性值。",
  "Close the HTML tag with >.": "请用 > 结束 HTML 标签。",
  "The id authored-app-data is reserved for the game-provided app runtime.": "authored-app-data 是游戏保留的 ID，请换一个。",
  "Put head before body.": "请把 head 放在 body 前面。",
  "Use one body inside html.": "html 中只能有一个 body。",
  "Put content inside body.": "请把页面内容放在 body 中。",
  "Put title, meta and link inside head.": "请把 title、meta 和 link 放在 head 中。",
  "Only passive metadata belongs in head.": "head 中只能添加静态元数据。",
  "Use one section per data-app value (items, inquiry or catalog).": "data-app 的每个值（items、inquiry 或 catalog）只能使用一个 section。",
  "No items match these list rules.": "没有符合规则的项目。请更换分类或移除筛选条件。",
  "Add a catalog section or remove listRules.": "请在网页中添加 catalog 区块，或者删除 listRules。",
  "Use the items section in a web app instead of catalog.": "网页应用请使用 items 区块，移除 catalog。",
  "Links may point to a local section (#id), or the style.css stylesheet.": "链接只能指向本页的区块（#id）或 style.css 样式表。",
  "Use only <link rel=\"stylesheet\" href=\"style.css\">.": "请使用 <link rel=\"stylesheet\" href=\"style.css\"> 引入样式表。",
  "Only UTF-8, viewport and description metadata are supported.": "仅支持 UTF-8、viewport 和 description 元数据。",
  "Images use src=\"asset:image-id\" from assets.json.": "图片的 src 应写成 asset:图片ID，对应 assets.json 中的条目。",
  "Give the image an asset: source.": "请为图片设置以 asset: 开头的 src。",
  "Image width and height must be positive pixels.": "图片宽高必须是大于零的像素数。",
  "HTML nesting is too deep.": "HTML 标签嵌套层数过多。",
  "The rendered images and HTML are too large. Use each photo once, or import smaller images.": "图片和 HTML 总量过大。请减少重复使用的照片，或导入较小的图片。",
  "Close every HTML tag.": "请检查标签是否全部闭合。",
  "Add an <h1> with your own project title.": "请添加一个 <h1>，写上自己的作品名称。",
  "Use a project title of 1–120 characters.": "作品名称应为 1 至 120 个字符。",
  "style.css must fit within 20,000 characters.": "style.css 不能超过 20,000 个字符。",
  "Add CSS for your page.": "请为页面添加 CSS 样式。",
  "Check CSS rules.": "请检查 CSS 规则。",
  "Use at most three nested media queries.": "媒体查询最多可嵌套三层。",
  "Each CSS selector needs { declarations }.": "每个 CSS 选择器后都需要用大括号括起样式声明。",
  "Close each CSS rule with }.": "请用 } 结束每条 CSS 规则。",
  "Media queries support (min-width: Npx) or (max-width: Npx).": "媒体查询可使用 (min-width: Npx) 或 (max-width: Npx)。",
  "Use simple HTML, class or id CSS selectors.": "请使用简单的标签、类或 ID 选择器。",
  "Only data-app attribute selectors for items, inquiry or catalog are supported.": "属性选择器仅支持 data-app 的 items、inquiry 或 catalog。",
  "Nested CSS belongs inside an @media query.": "嵌套的 CSS 规则须放在 @media 查询中。",
  "Quoted strings are only supported in font-family.": "只有 font-family 支持带引号的字符串。",
  "Balance CSS parentheses.": "请检查 CSS 圆括号是否成对。",
  "Use at most 100 CSS rules.": "最多可使用 100 条 CSS 规则。",
  "Use responsive widths (100%, auto, max-width) so narrow screens can fit the page.": "可使用 100%、auto 或 max-width 设置灵活的宽度，让窄屏也能显示完整页面。",
  "The HTML, CSS and photos exceed the portable export limit. Import smaller images or use fewer repeated photos.": "HTML、CSS 和照片的总量超出导出上限。请缩小图片或减少重复使用。",
  "project.json needs version 1, format, language and the supported project fields.": "请在 project.json 中把 version 设为 1，并填写 format、language 和受支持的作品字段。",
  "Write your own title and some body content, or add your own photo.": "请给作品起名，并写一段正文或添加自己的照片。",
  "Web apps need authored items and sections with data-app=\"items\" and data-app=\"inquiry\".": "网页应用需要你自己填写列表条目，并提供 data-app=\"items\" 和 data-app=\"inquiry\" 两个区块。",
  "Missing heading": "缺少标题",
  "Check HTML": "请检查 HTML",
  "Check your HTML.": "请检查 HTML。",
  "Add your items and data-app sections": "请添加自己的列表条目及相应的 data-app 区块。",
  "Enable inquiry storage": "请启用咨询记录保存功能。",
};

const details: readonly [string, string][] = [
  ["Close HTML tags in order: ","请按嵌套顺序关闭标签："],
  ["Unsupported passive HTML tag: ","不支持此 HTML 标签："],
  ["Use a closing tag for ","请补上结束标签："],
  ["Unsupported or duplicate HTML attribute: ","HTML 属性不受支持或重复："],
  ["Image asset not found: ","找不到图片资源："],
  ["Unsupported CSS property: ","不支持此 CSS 属性："],
  ["Use plain colors, sizes and layout values for ","请使用简单的颜色、尺寸或布局值。需要检查的属性："],
  ["Unsupported CSS function in ","此属性使用了不支持的 CSS 函数："],
];

/** Only call on diagnostics produced by the project validator. */
export function authoredDiagnostic(message: string, language: string): string {
  if (language !== 'zh') return message;
  return message.split(' · ').map(part => {
    if (Object.hasOwn(messages, part)) return messages[part];
    for (const [prefix, translation] of details) {
      if (part.startsWith(prefix) && part.endsWith('.')) return translation + part.slice(prefix.length, -1);
    }
    return part;
  }).join(' · ');
}
