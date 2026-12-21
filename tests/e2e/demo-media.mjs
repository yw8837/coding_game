// Run from the repository root after pnpm build, before archiving the web demo.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';

function builtAsset(name) {
  const source = readFileSync('public/' + name);
  const built = readFileSync('dist/client/' + name);
  assert.ok(built.length && built.equals(source), name + ' is empty, stale or damaged');
  return built;
}

test('the web demo contains the four distinct localized trailers', () => {
  const digests = new Set();
  for (const language of ['ko', 'en', 'ja', 'zh']) {
    const name = 'media/localhost-hero-' + language + '.mp4';
    const trailer = builtAsset(name);
    assert.equal(trailer.toString('ascii', 4, 8), 'ftyp', name + ' is not an MP4');
    assert.ok(trailer.length < 25_000_000, name + ' exceeds the site media budget');
    const header = trailer.indexOf('moov');
    assert.ok(header > 0 && header < trailer.indexOf('mdat'), name + ' requires downloading the whole file to start');
    digests.add(createHash('sha256').update(trailer).digest('hex'));
  }
  assert.equal(digests.size, 4, 'Two or more languages have the same trailer');
});

test('the receipt poster is a full HD PNG', () => {
  const poster = builtAsset('media/localhost-hero-receipt.png');
  assert.equal(poster.toString('hex', 0, 8), '89504e470d0a1a0a');
  assert.equal(poster.readUInt32BE(16), 1920);
  assert.equal(poster.readUInt32BE(20), 1080);
});

test('the package includes the trailer music credit and license', () => {
  const credits = builtAsset('media/ATTRIBUTION.txt').toString('utf8');
  const current = credits.split('Previous 28-second trailers')[0];
  assert.match(current, /36-second gameplay trailers/);
  assert.match(current, /"Last Stop"/);
  assert.match(current, /ACE-Step v1\.5 XL/);
  assert.ok(current.includes('https://acemusic.ai/terms/'));
  assert.match(credits, /Voxel Revolution/);
  assert.match(credits, /Kevin MacLeod/);
  assert.ok(credits.includes('https://creativecommons.org/licenses/by/4.0/'));
});

test('cached demo links lead to the matching trailer or receipt poster', () => {
  const redirects = builtAsset('_redirects').toString('utf8').split(/\r?\n/);
  for (const language of ['ko', 'en', 'ja']) {
    assert.ok(redirects.includes(`/media/codeshift-${language}.mp4 /media/localhost-hero-${language}.mp4 302`));
  }
  for (const suffix of ['', '-en']) {
    assert.ok(redirects.includes(`/media/first-release-poster${suffix}.jpg /media/localhost-hero-receipt.png 302`));
  }
});
