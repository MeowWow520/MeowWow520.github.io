import assert from 'node:assert/strict';
import test from 'node:test';
import { getArticleLanguageLinks, indexPostVersions } from './post-versions';

const entry = (slug: string, language: string, primaryLanguage?: string) => ({
  post: { id: `${language}/${slug}` },
  slug,
  language,
  primaryLanguage,
});

test('one primary per work in date order, even when the translation is newer', () => {
  const en = entry('notes/intro', 'en', 'zh');
  const ja = entry('another', 'ja');
  const zh = entry('notes/intro', 'zh');
  const index = indexPostVersions([en, ja, zh], 'en');
  assert.deepEqual(index.primaryPosts, [ja.post, zh.post]);
  assert.equal(index.routes.get('notes/intro'), zh.post);
  assert.equal(index.routes.get('notes/intro/en'), en.post);
  assert.equal(index.routes.has('notes/intro/zh'), false);
  assert.deepEqual(
    index.bySlug.get('notes/intro')?.map((v) => v.language),
    ['zh', 'en'],
  );
  assert.equal(index.bySlug.get('another')?.length, 1);
});

test('undeclared primary prefers the default language, then a stable language code', () => {
  const zh = entry('a', 'zh');
  const ja = entry('a', 'ja');
  assert.deepEqual(indexPostVersions([ja, zh], 'zh').primaryPosts, [zh.post]);
  for (const entries of [
    [zh, ja],
    [ja, zh],
  ]) {
    assert.deepEqual(indexPostVersions(entries, 'en').primaryPosts, [ja.post]);
  }
  assert.deepEqual(indexPostVersions([], 'en').primaryPosts, []);
});

test('reject inconsistent primary declarations, duplicate versions and nested path collisions', () => {
  const zh = entry('a', 'zh', 'zh');
  const en = entry('a', 'en', 'zh');
  assert.throws(() => indexPostVersions([en], 'en'), /Missing primary/);
  assert.throws(() => indexPostVersions([zh, entry('a', 'en', 'en')], 'en'), /Conflicting/);
  assert.throws(() => indexPostVersions([zh, zh], 'en'), /Duplicate language/);
  assert.throws(() => indexPostVersions([zh, en, entry('a/en', 'ja')], 'en'), /Duplicate post route/);
});

test('a trilingual original lists both translations, each translation only offers the original', () => {
  const entries = ['ja', 'zh', 'en'].map((language) => entry('notes/intro', language, 'zh'));
  const versions = indexPostVersions(entries, 'en').bySlug.get('notes/intro');
  assert.ok(versions);
  const [original, ...translations] = versions;
  assert.deepEqual(getArticleLanguageLinks(versions, original), [
    { language: 'en', route: 'notes/intro/en', isPrimary: false },
    { language: 'ja', route: 'notes/intro/ja', isPrimary: false },
  ]);
  for (const translation of translations) {
    assert.deepEqual(getArticleLanguageLinks(versions, translation), [
      { language: 'zh', route: 'notes/intro', isPrimary: true },
    ]);
  }
  assert.deepEqual(getArticleLanguageLinks([original], original), []);
});
