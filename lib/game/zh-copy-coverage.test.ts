import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync, readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import ts from 'typescript';
import {translateZh} from './zh.ts';
import {authoredDiagnostic} from './authored-diagnostic.ts';

test('authored UI copy has a Chinese translation when a fourth locale is omitted', () => {
  const missing: string[] = [];
  for (const dir of ['components', 'lib/game', 'app']) {
    const root = fileURLToPath(new URL('../../' + dir + '/', import.meta.url));
    for (const name of readdirSync(root, {recursive: true, encoding: 'utf8'})) {
      if (!/\.tsx?$/.test(name) || /\.test\.ts$/.test(name)) continue;
      const file = ts.createSourceFile(name, readFileSync(join(root,name),'utf8'), ts.ScriptTarget.Latest, false, name.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
      function visit(node: ts.Node) {
        if (ts.isCallExpression(node) && node.arguments.length === 3) {
          const [ko, en, ja] = node.arguments;
          if (ts.isStringLiteralLike(ko) && ts.isStringLiteralLike(en) && ts.isStringLiteralLike(ja) &&
              /[가-힣]/u.test(ko.text) && /[A-Za-z]/.test(en.text) &&
              (/[ぁ-ヾ一-龯]/u.test(ja.text) || (ts.isIdentifier(node.expression) && ['tr','l','L','localizedCopy'].includes(node.expression.text))) &&
              translateZh(ko.text, '') === '') {
            missing.push(dir + '/' + name + ' — ' + ko.text);
          }
        }
        ts.forEachChild(node, visit);
      }
      visit(file);
    }
  }
  assert.deepEqual(missing, []);
});

test('Chinese project diagnostics preserve authored identifiers and CSS syntax', () => {
  assert.equal(authoredDiagnostic('Unsupported CSS property: my-grid.', 'zh'), '不支持此 CSS 属性：my-grid');
  assert.equal(authoredDiagnostic('Close the HTML comment with -->.', 'zh'), '请用 --> 结束 HTML 注释。');
  assert.equal(authoredDiagnostic('Missing heading · Check HTML', 'zh'), '缺少标题 · 请检查 HTML');
  assert.equal(authoredDiagnostic('Unsupported CSS property: my-grid.', 'en'), 'Unsupported CSS property: my-grid.');
});
