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

// Inspect the muxed tracks as well as the filenames. Our FFmpeg export uses
// regular 32-bit boxes and version-0 media headers for these short files.
// Reading box boundaries avoids matching four-letter strings in compressed data.
function boxes(buffer, type) {
  const matches = [];
  for (let i = 0; i < buffer.length;) {
    const size = buffer.readUInt32BE(i);
    assert.ok(size >= 8 && i + size <= buffer.length, 'Unexpected MP4 box size');
    if (buffer.toString('ascii', i + 4, i + 8) === type) {
      matches.push(buffer.subarray(i + 8, i + size));
    }
    i += size;
  }
  return matches;
}

function box(buffer, type) {
  const matches = boxes(buffer, type);
  assert.equal(matches.length, 1, 'Expected a single ' + type + ' box');
  return matches[0];
}

function checkTracks(file, language) {
  const movie = box(file, 'moov');
  assert.ok(movie.byteOffset < box(file, 'mdat').byteOffset, 'Missing fast start');
  const types = [];
  for (const track of boxes(movie, 'trak')) {
    const media = box(track, 'mdia');
    const type = box(media, 'hdlr').toString('ascii', 8, 12);
    types.push(type);
    const header = box(media, 'mdhd');
    assert.equal(header[0], 0, 'Unexpected media header version');
    const seconds = header.readUInt32BE(16) / header.readUInt32BE(12);
    const packed = header.readUInt16BE(20);
    const tag = [10, 5, 0].map(n => String.fromCharCode(96 + ((packed >> n) & 31))).join('');
    assert.equal(tag, type === 'vide' ? language : 'und', type + ' track language');
    const table = box(box(media, 'minf'), 'stbl');
    const entries = box(table, 'stsd').subarray(8);
    if (type === 'vide') {
      const video = box(entries, 'avc1');
      assert.equal(video.readUInt16BE(24), 1920);
      assert.equal(video.readUInt16BE(26), 1080);
      assert.equal(box(table, 'stsz').readUInt32BE(8), 1080, '36 seconds at 30 fps');
      assert.equal(seconds, 36);
    } else {
      const audio = box(entries, 'mp4a');
      assert.equal(audio.readUInt16BE(16), 2, 'Stereo AAC');
      assert.equal(audio.readUInt16BE(24), 48000, '48 kHz');
      // AAC can include a short encoder delay before the first playable sample.
      assert.ok(Math.abs(seconds - 36) < 0.05, 'Missing or truncated audio');
    }
  }
  assert.deepEqual(types.sort(), ['soun', 'vide']);
}

test('the web demo contains the four distinct localized trailers', () => {
  const digests = new Set();
  for (const language of ['ko', 'en', 'ja', 'zh']) {
    const name = 'media/localhost-hero-' + language + '.mp4';
    const trailer = builtAsset(name);
    assert.equal(trailer.toString('ascii', 4, 8), 'ftyp', name + ' is not an MP4');
    assert.ok(trailer.length < 25_000_000, name + ' exceeds the site media budget');
    checkTracks(trailer, { ko: 'kor', en: 'eng', ja: 'jpn', zh: 'zho' }[language]);
    digests.add(createHash('sha256').update(trailer).digest('hex'));
  }
  assert.equal(digests.size, 4, 'Two or more languages have the same trailer');
});

test('the new night artwork and the previous receipt poster are distinct full HD PNGs', () => {
  const digests = new Set();
  for (const variant of ['night', 'receipt']) {
    const poster = builtAsset('media/localhost-hero-' + variant + '.png');
    assert.equal(poster.toString('hex', 0, 8), '89504e470d0a1a0a');
    assert.equal(poster.readUInt32BE(16), 1920);
    assert.equal(poster.readUInt32BE(20), 1080);
    digests.add(createHash('sha256').update(poster).digest('hex'));
  }
  assert.equal(digests.size, 2);
});

test('the package includes the trailer music credit and license', () => {
  const credits = builtAsset('media/ATTRIBUTION.txt').toString('utf8');
  const current = credits.split('Previous 28-second trailers')[0];
  assert.match(current, /36-second gameplay trailers/);
  assert.match(current, /Korean, English, Japanese and Simplified Chinese/);
  assert.match(current, /"Last Stop"/);
  assert.match(current, /ACE-Step v1\.5 XL/);
  assert.ok(current.includes('https://acemusic.ai/terms/'));
  assert.match(credits, /Voxel Revolution/);
  assert.match(credits, /Kevin MacLeod/);
  assert.ok(credits.includes('https://creativecommons.org/licenses/by/4.0/'));
});

test('cached demo links lead to the matching trailer or night poster', () => {
  const redirects = builtAsset('_redirects').toString('utf8').split(/\r?\n/);
  for (const language of ['ko', 'en', 'ja']) {
    assert.ok(redirects.includes(`/media/codeshift-${language}.mp4 /media/localhost-hero-${language}.mp4 302`));
  }
  for (const suffix of ['', '-en']) {
    assert.ok(redirects.includes(`/media/first-release-poster${suffix}.jpg /media/localhost-hero-night.png 302`));
  }
});
