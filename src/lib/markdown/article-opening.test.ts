import assert from 'node:assert/strict';
import test from 'node:test';
import { createMarkdownProcessor } from '@astrojs/markdown-remark';
import { initialText, openingMode, readOpening } from './article-opening';

test('opening is opt-in, accepts only boolean true and gives the drop cap priority', () => {
  for (const value of [undefined, null, [], true, 'drop', { indent: 1, dropCap: 'true' }]) {
    assert.equal(openingMode(value), undefined);
  }
  assert.equal(openingMode({ indent: true }), 'indent');
  assert.equal(openingMode({ dropCap: true }), 'drop');
  const both = { indent: true, dropCap: true };
  assert.equal(openingMode(both), 'drop');
  assert.deepEqual(readOpening(both), both);
});

test('Astro exposes the opening hint in render metadata without a site config change', async () => {
  const processor = await createMarkdownProcessor({ syntaxHighlight: false });
  const { metadata } = await processor.render('Paragraph', { frontmatter: { opening: { dropCap: true } } });
  assert.equal(openingMode(metadata.frontmatter.opening), 'drop');
});

test('opening preserves graphemes, paired opening punctuation and mixed-script initials', () => {
  for (const [text, value] of [
    ['维基', '维'],

    ['𠮷野', '𠮷'],
    ['がく', 'が'],
    ['한글', '한'],
    ['한글', '한'],
  ]) {
    assert.deepEqual(initialText(text), { value, script: 'cjk' });
  }
  for (const [text, value] of [
    ['Curious', 'C'],
    ['Élan', 'É'],
    ['2027', '2'],
  ]) {
    assert.deepEqual(initialText(text), { value, script: 'latin' });
  }
  for (const text of ['', '...', '👨‍👧 Family', '1️⃣', '。', '「', '🙂早安', '……等待', '——题记', '，开头'])
    assert.equal(initialText(text), undefined);
});

test('an opening mark is itself the initial, even for a one-character title', () => {
  for (const title of ['《山海经》', '《春》', '《书》后记'])
    assert.deepEqual(initialText(title), { value: '《', script: 'bracket' });
  assert.deepEqual(initialText('“《小城》”'), { value: '“', script: 'quote' });
  assert.deepEqual(initialText('「がく」'), { value: '「', script: 'bracket' });
  assert.equal(initialText('《》'), undefined);
});
