'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const {CSP, ENTRY, ORIGIN, audioResponse, resolveAsset, isAppURL, isTrustedSender} = require('../security.cjs');

test('offline records support initial loads, end probes and loop seeks without widening CSP', async () => {
 const content = Buffer.from('OggSabcdef');
 for (const [range, body, part] of [
   [null, 'OggSabcdef', null],
   ['bytes=0-', 'OggSabcdef', 'bytes 0-9/10'],
   ['bytes=-2', 'ef', 'bytes 8-9/10'],
   ['bytes=4-6', 'abc', 'bytes 4-6/10'],
   ['bytes=8-80', 'ef', 'bytes 8-9/10'],
 ]) {
   const response = audioResponse(content, range);
   assert.equal(response.status, part ? 206 : 200);
   assert.equal(response.headers.get('content-type'), 'audio/ogg');
   assert.equal(response.headers.get('content-security-policy'), CSP);
   assert.equal(response.headers.get('content-range'), part);
   assert.equal(response.headers.get('content-length'), String(body.length));
   assert.equal(await response.text(), body);
 }
 for (const range of ['bytes=-', 'bytes=10-', 'bytes=-0', 'bytes=6-4', 'bytes=1-2,4-6']) {
   const response = audioResponse(content, range);
   assert.equal(response.status, 416);
   assert.equal(response.headers.get('content-range'), 'bytes */10');
   assert.equal(await response.text(), '');
 }
});

test('desktop CSP permits only the exact trusted authored preview shell beside packaged scripts', async () => {
 const {createHash} = require('node:crypto');
 const runtime = require('../authored-runtime.json');
 const digest = createHash('sha256').update(runtime.source, 'utf8').digest('base64');
 assert.equal(digest, runtime.sha256);
 // srcdoc inherits Electron's response policy as well as its own meta policy.
 // Hash the full, literal script block including whitespace, not just the
 // exported site's widget code embedded within it.
 const {PREVIEW_SHELL} = await import('../../components/game/project-preview-shell.ts');
 const blocks = Array.from(PREVIEW_SHELL.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi));
 assert.equal(blocks.length, 1);
 const source = blocks[0][1];
 assert.ok(source.includes(runtime.source));
 const previewDigest = createHash('sha256').update(source, 'utf8').digest('base64');
 const scriptPolicy = CSP.split('; ').find(value => value.startsWith('script-src '));
 assert.equal(scriptPolicy, "script-src 'self' 'sha256-" + previewDigest + "'");
 assert.equal(runtime.previewSha256, previewDigest);
 assert.ok(PREVIEW_SHELL.includes("script-src 'sha256-" + previewDigest + "';"));
 assert.equal(PREVIEW_SHELL.includes('nonce='), false);
 assert.equal(scriptPolicy.includes('unsafe-inline'), false);
 assert.equal(scriptPolicy.includes('nonce-'), false);
 assert.ok(CSP.includes("connect-src 'none'"));
 assert.ok(CSP.includes("worker-src 'none'"));
});

test('only packaged origin and files inside renderer root are accepted', () => {
  const root = path.resolve('renderer');
  assert.equal(resolveAsset(root, ENTRY), path.join(root, 'index.html'));
  assert.equal(resolveAsset(root, `${ORIGIN}/assets/game.js`), path.join(root, 'assets', 'game.js'));
  for (const url of ['https://example.com/index.html', 'file:///C:/secret',
    'codeshift://other/index.html', 'codeshift://user@app/index.html',
    'codeshift://app:443/index.html', 'codeshift://app/%2e%2e%2fsecret',
    'codeshift://app/assets%5c..%5csecret', 'codeshift://app/%00']) {
    assert.throws(() => resolveAsset(root, url));
  }
  assert.equal(isAppURL('not a url'), false);
});
test('IPC trusts only the owned main frame at the custom origin', () => {
  const frame = {origin: ORIGIN, url: ENTRY};
  const contents = {mainFrame: frame};
  assert.equal(isTrustedSender({sender: contents, senderFrame: frame}, contents), true);
  assert.equal(isTrustedSender({sender: {}, senderFrame: frame}, contents), false);
  assert.equal(isTrustedSender({sender: contents, senderFrame: {...frame}}, contents), false);
  assert.equal(isTrustedSender({sender: contents, senderFrame: null}, contents), false);
  frame.origin = 'null';
  assert.equal(isTrustedSender({sender: contents, senderFrame: frame}, contents), false);
});
