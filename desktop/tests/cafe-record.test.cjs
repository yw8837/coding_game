'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const {readCafeRecord} = require('../cafe-record.cjs');

test('album requests read exactly one of two packaged files and return only its bytes', async () => {
  const root = path.resolve('renderer');
  const reads = [];
  const load = async file => {
    reads.push(file);
    return Buffer.from('xxOggS1234yy').subarray(2, 10);
  };
  for (const id of ['window-seat', 'last-stop']) {
    const data = await readCafeRecord(root, id, load);
    assert.ok(data instanceof ArrayBuffer);
    assert.equal(Buffer.from(data).toString(), 'OggS1234');
    assert.equal(reads.at(-1), path.join(root, 'audio', id + '.ogg'));
  }
  for (const id of [null, undefined, {}, 1, ['window-seat'], 'window-seat.ogg', '../audio/last-stop', 'lofi']) {
    await assert.rejects(readCafeRecord(root, id, load), /Unknown/);
  }
  assert.equal(reads.length, 2);
});
