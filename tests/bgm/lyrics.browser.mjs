// Run with node tests/bgm/lyrics.browser.mjs. Browser DOMParser, synthetic text, no network.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
import { chromium } from '@playwright/test';

const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage();
  await page.route('**/*', (route) => route.abort());
  const source = stripTypeScriptTypes(await readFile('src/lib/lyrics/ttml.ts', 'utf8'));
  await page.addScriptTag({ type: 'module', content: `${source}\nwindow.readTtml = readTtml;` });
  await page.waitForFunction(() => typeof window.readTtml === 'function');
  const parse = (input) => page.evaluate((xml) => window.readTtml(xml), input);
  const lines = await parse(`<?xml version="1.0"?>
    <tt xmlns="http://www.w3.org/ns/ttml" xmlns:ttm="http://www.w3.org/ns/ttml#metadata"
        xmlns:itunes="http://itunes.apple.com/lyric-ttml-extensions">
      <head><metadata><translations><translation xml:lang="zh"><text for="L1">第一行</text></translation></translations></metadata></head>
      <body><div>
        <p itunes:key="L1" begin="00:01" end="00:03">
          <span begin="1s" dur="500ms">Test</span> <span begin="1.75" end="3">line</span>
          <span ttm:role="x-bg">background</span>
        </p>
        <p><span begin="4" end="5">甲</span><span begin="5" end="6">乙</span><span ttm:role="x-translation">A &amp; B</span></p>
        <p begin="7" dur="2s">Plain<br/>line<span ttm:role="x-roman">reading</span></p>
      </div></body>
    </tt>`);
  assert.deepEqual(lines[0], {
    text: 'Test line',
    time: 1,
    end: 3,
    translation: '第一行',
    words: [
      { text: 'Test ', start: 1, end: 1.5 },
      { text: 'line', start: 1.75, end: 3 },
    ],
  });
  assert.equal(lines[1].text, '甲乙');
  assert.equal(lines[1].time, 4);
  assert.equal(lines[1].translation, 'A & B');
  assert.deepEqual(lines[2], { text: 'Plain\nline', time: 7, end: 9 });
  for (const input of ['<tt><p>', '<!DOCTYPE tt><tt><p begin="0">text</p></tt>', '<html><p begin="1">error</p></html>']) {
    assert.deepEqual(await parse(input), []);
  }
  console.log('PASS TTML timing, translations, whitespace and invalid documents');
} finally {
  await browser.close();
}
