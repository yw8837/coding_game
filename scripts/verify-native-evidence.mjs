import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

// Exit codes alone cannot prove an asynchronous test reached its final assertion.
const read = async file => JSON.parse(await readFile(new URL('../output/' + file, import.meta.url), 'utf8'));
const fullscreen = await read('full-version-quality/fullscreen-native.json');
assert.equal(fullscreen.passed, true);
assert.deepEqual(fullscreen.errors, []);
for (const name of ['starts-fullscreen', 'F11-roundtrip', 'Escape-keeps-native-fullscreen', 'settings-and-keyboard-stay-synchronized', 'rejects-invalid-mode']) {
  assert.ok(fullscreen.checks.includes(name), 'Missing fullscreen evidence: ' + name);
}
const terminal = await read('full-version-quality/terminal-editing-final.json');
assert.equal(terminal.passed, true, 'Terminal suite did not finish successfully');
assert.deepEqual(terminal.errors, []);
for (const language of ['en', 'ko', 'ja', 'zh']) {
  const checks = terminal.checks.filter(check => check.name.startsWith(language + ':'));
  assert.ok(new Set(checks.map(check => check.name)).size >= 12 && checks.every(check => check.passed), language + ' terminal evidence incomplete');
}
const context = await read('context-menu-qa/native-report.json');
assert.equal(context.passed, true);
assert.equal(context.realElectronIPC, true);
assert.equal(context.pasteRequiresEnter, true);
const campaign = await read('steam-qa/native-report.json');
assert.equal(campaign.nativeCafeUI, 3);
assert.equal(campaign.nativeCareerUI, 18);
for (const name of ['nativeFinalRelease', 'mapToLab', 'nativeCodeLab', 'closeSave', 'nativeExport', 'importAndEnding', 'corruptPrimaryRecovered']) {
  assert.equal(campaign[name], true, 'Missing campaign evidence: ' + name);
}
assert.deepEqual(campaign.errors, []);
const records = campaign.rush.records;
assert.deepEqual(records.map(record => record.name), ['window-seat', 'last-stop']);
assert.ok(records[0].resumedAt > 0, 'Record did not resume at its paused position');
assert.equal(new Set(records.map(record => record.sha256)).size, 2);
for (const record of records) {
  assert.match(record.sha256, /^[a-f0-9]{64}$/);
  assert.equal(record.active, 1, 'Overlapping café records');
  assert.equal(record.loop, true);
  assert.ok(record.peak > .001, 'Missing playback signal for ' + record.name);
  assert.ok(record.wrap.frames > 0 && record.wrap.error < .0001 && record.wrap.silenceMs < .5,
    'Record loop does not match its PCM for ' + record.name);
}
const studio = await read('full-version-quality/studio-native-report.json');
assert.equal(studio.passed, true);
assert.deepEqual(studio.errors, []);
const languages = ['en', 'ko', 'ja', 'zh'];
assert.deepEqual(new Set(studio.portableAppLocales), new Set(languages));
for (const language of languages) {
  const viewports = studio.studioViewports.filter(view => view.lang === language);
  assert.deepEqual(viewports.map(view => view.requested), [[960, 640], [1600, 900]], 'Missing studio sizes: ' + language);
}
assert.equal(studio.inertMarkupStorageQuotaAndCorruption, true);
const authored = await read('authored-project-native/report.json');
assert.equal(authored.passed, true);
assert.deepEqual(authored.errors, []);
const projects = languages.flatMap(language => [language + '-website', language + '-webapp']);
assert.equal(authored.cases.length, projects.length);
assert.ok(authored.cases.every(row => row.passed), 'Authored project cases incomplete');
for (const id of projects) {
  const row = authored.cases.find(candidate => candidate.id === id);
  assert.ok(row?.offlineExport, 'Missing authored export: ' + id);
  assert.equal(row.localLinkKeptInExport, true, 'Portable section link failed: ' + id);
  assert.equal(row.optionalStudioRequests?.stamps, 3, 'Missing studio requests: ' + id);
  assert.equal(row.optionalStudioRequests?.actualPreviewActions, true, 'Missing studio interaction: ' + id);
  assert.deepEqual(row.studioFaq?.hits, ['pointerdown', 'pointerup', 'click'], 'Missing first FAQ click: ' + id);
  assert.deepEqual(row.studioFaq.misses, [], 'Misplaced FAQ input: ' + id);
  assert.equal(row.studioFaq.open, true, 'FAQ closed after first click: ' + id);
  const {answer, frame, desk} = row.studioFaq;
  for (const area of [frame, desk]) {
    assert.ok(answer.width > 0 && answer.height > 0 && answer.x >= area.x - 1 && answer.y >= area.y - 1 &&
      answer.x + answer.width <= area.x + area.width + 1 &&
      answer.y + answer.height <= area.y + area.height + 1, 'Clipped FAQ answer: ' + id);
  }
  if (id.endsWith('-webapp')) {
    assert.equal(row.nativeAppSearchCategoryAndTemporaryInquiry, true, 'Missing preview inquiry check: ' + id);
    assert.equal(row.portableAppSearchAndInquiryPersistence, true, 'Missing saved inquiry check: ' + id);
  }
}
console.log('Native evidence verified: terminal locales, clipboard IPC, 3 cafe chapters, both offline records, 18 jobs, final release, save recovery, studio, authored exports.');
