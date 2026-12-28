import assert from 'node:assert/strict';
import test from 'node:test';
import { documentLanguage, withDocumentLanguage } from './document-language.ts';

test('first document language follows the demo link or browser, and about pages choose their own language', async () => {
  const responses = await Promise.all([
    ['/?lang=ja&lang=en', 'ko-KR', 'ja'],
    ['/', 'fr-FR,ko;q=0.1,zh-CN;q=0.8', 'zh'],
    ['/?lang=invalid', 'en-GB', 'en'],
    ['/about?lang=ja', 'zh-CN', 'ko'],
    ['/about/en', 'ko-KR', 'en'],
    ['/about/ja/', 'en-GB', 'ja'],
    ['/about/zh', 'ja-JP', 'zh'],
    ['/admin?lang=en', 'ja-JP', 'ko'],
  ].map(([path, browser, expected]) => withDocumentLanguage(new URL(path, 'https://example.test'), browser, async () => {
    await Promise.resolve();
    assert.equal(documentLanguage(), expected);
    return documentLanguage();
  })));
  assert.deepEqual(responses, ['ja', 'zh', 'en', 'ko', 'en', 'ja', 'zh', 'ko']);
  assert.equal(documentLanguage(), 'ko');
});
