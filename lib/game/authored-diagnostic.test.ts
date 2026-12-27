import assert from 'node:assert/strict';
import test from 'node:test';
import {authoredDiagnostic} from './authored-diagnostic.ts';
import {authoredStartFiles, buildAuthoredHtml} from './release-authored.ts';
import {evaluateRelease} from './release.ts';

const scripts = {ko:/[가-힣]/u, ja:/[ぁ-んァ-ヶ]/u, zh:/[一-龥]/u};

test('each project check shows the reason for that check, even with three simultaneous mistakes', () => {
  const files = authoredStartFiles('website','ja');
  const project = JSON.parse(files['project.json']);
  project.items = [{name:'Mugi',detail:'Bread',category:'Food'}];
  project.listRules = {onlyCategory:'Walks'};
  files['project.json'] = JSON.stringify(project);
  files['index.html'] = '<main><h1>Hanabi</h1><p>At sunset</p><section data-app="catalog"></section></main>';
  files['style.css'] = 'body { mistaken-tone: red; }';
  files['assets.json'] = '{';
  const result = evaluateRelease(files,true);
  assert.equal(result.passed,false);
  const errors = Object.fromEntries(result.checks.filter(c=>!c.passed).map(c=>[c.id,c.actual]));
  assert.deepEqual(errors, {
    title:'No items match these list rules.',
    width:'Unsupported CSS property: mistaken-tone.',
    assets:'assets.json must contain an image map.',
  });
  for (const [lang,script] of Object.entries(scripts)) {
    for (const error of Object.values(errors)) assert.match(authoredDiagnostic(error,lang),script);
    assert.match(authoredDiagnostic(errors.width,lang),/mistaken-tone/);
  }
});

test('project diagnostics keep identifiers, source syntax, authored text and unknown language fallbacks intact', () => {
  const sample = 'Unsupported CSS property: accent-mine. · Close the HTML comment with -->.';
  for (const [lang,script] of Object.entries(scripts)) {
    const parts = authoredDiagnostic(sample,lang).split(' · ');
    assert.equal(parts.length,2);
    assert.ok(parts.every(part=>script.test(part)));
    assert.match(parts[0],/accent-mine/);
    assert.match(parts[1],/-->/);
    for (const raw of ['__proto__', 'constructor', 'Night Café 7', 'A · B', '<h1>Hello</h1>']) {
      assert.equal(authoredDiagnostic(raw,lang),raw);
    }
  }
  assert.equal(authoredDiagnostic(sample,'en'),sample);
  assert.equal(authoredDiagnostic(sample,'fr'),sample);
});

test('malformed HTML gets a localized placeholder even alongside a CSS issue', () => {
  for (const [lang,script] of Object.entries(scripts)) {
    const files = authoredStartFiles('website',lang as keyof typeof scripts);
    files['index.html'] = '<main><h1>Never closed';
    files['style.css'] = 'h1 { color: red;';
    const result = evaluateRelease(files,true);
    const html = result.checks.find(c=>c.id==='html')!;
    assert.equal(html.actual,'Close every HTML tag.');
    const preview = buildAuthoredHtml(files,lang as keyof typeof scripts,undefined,undefined,{draft:true});
    assert.ok(preview.includes(authoredDiagnostic(html.actual,lang)),lang);
    assert.match(authoredDiagnostic(html.actual,lang),script);
    assert.equal(result.checks.find(c=>c.id==='width')?.actual,'Close each CSS rule with }.');
  }
});

test('draft notices isolate the explanation from project styles and report the broken line in each language', () => {
  const locations = {en:'Line 3',ko:'3행',ja:'3行目',zh:'第 3 行'};
  for (const lang of ['en','ko','ja','zh'] as const) {
    const files = authoredStartFiles('website',lang);
    files['index.html'] = '<main>\n<h1>Riverside</h1>\n<p>Evening walk</article>\n</main>';
    files['style.css'] = 'p { display: none; }';
    const page = buildAuthoredHtml(files,lang,undefined,undefined,{draft:true,srcDoc:true});
    assert.ok(page.includes('index.html · '+locations[lang]),lang);
    assert.match(page,/role="status"/);
    assert.match(page,/&lt;\/article&gt;/);
    assert.doesNotMatch(page,/display:\s*none|<script|<\/article>|Evening walk/);
    assert.throws(()=>buildAuthoredHtml(files,lang));
    files['index.html'] = files['index.html'].replace('</article>','</p>');
    const repaired = buildAuthoredHtml(files,lang,undefined,undefined,{draft:true,srcDoc:true});
    assert.match(repaired,/<p>Evening walk<\/p>/);
    assert.doesNotMatch(repaired,/role="status"/);
  }
});
