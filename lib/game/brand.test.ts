import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {GAME_VERSION_LABEL} from './brand.ts';

const manifest=(path:string)=>JSON.parse(readFileSync(new URL('../../'+path,import.meta.url),'utf8'));

test('The version in settings and exported pages matches both builds and the desktop lockfile',()=>{
 const release=manifest('package.json').version;
 const lock=manifest('desktop/package-lock.json');
 assert.equal(GAME_VERSION_LABEL,release);
 assert.equal(manifest('desktop/package.json').version,release);
 assert.equal(lock.version,release);
 assert.equal(lock.packages[''].version,release);
});
