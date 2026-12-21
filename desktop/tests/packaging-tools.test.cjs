'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFile} = require('node:fs/promises');
const path = require('node:path');

test('all three Electron build tools load with the patched plist package', async () => {
  const tools = await import('../scripts/electron-tools.mjs');
  for (const key of ['packager', 'makeUniversalApp', 'sign']) assert.equal(typeof tools[key], 'function');
  const {default: adapter} = await import('../scripts/electron-plist.mjs');
  const plist = await import('plist');
  assert.equal(adapter.parse, plist.parse);
  assert.equal(adapter.build, plist.build);
  const xml = await readFile(path.join(__dirname, '../macos-steam-entitlements.plist'), 'utf8');
  const entitlements = adapter.parse(xml);
  assert.ok(Object.keys(entitlements).length);
  const metadata = {CFBundleDisplayName: 'Localhost Hero', entitlements, icons: ['A & B', '카페']};
  assert.deepEqual(adapter.parse(adapter.build(metadata)), metadata);
});
