'use strict';
const path = require('node:path');
const fs = require('node:fs/promises');

// The desktop renderer has no network access. Never accept a file path from it.
async function readCafeRecord(renderer, id, read = fs.readFile) {
  if (id !== 'window-seat' && id !== 'last-stop') throw new Error('Unknown café record');
  const data = await read(path.join(renderer, 'audio', id + '.ogg'));
  return data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
}

module.exports = {readCafeRecord};
