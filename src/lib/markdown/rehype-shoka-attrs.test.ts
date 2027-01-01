import assert from 'node:assert/strict';
import test from 'node:test';
import { createMarkdownProcessor } from '@astrojs/markdown-remark';
import { rehypeShokaAttrs } from './rehype-shoka-attrs';
import { remarkShokaPreprocess } from './remark-shoka-preprocess';
import { remarkShokaRuby } from './remark-shoka-ruby';

async function render(source: string) {
  const processor = await createMarkdownProcessor({
    smartypants: false,
    syntaxHighlight: false,
    remarkPlugins: [remarkShokaPreprocess, remarkShokaRuby],
    rehypePlugins: [rehypeShokaAttrs],
  });
  return (await processor.render(source)).code;
}

test('inline attributes wrap both ruby annotations and keep surrounding prose outside', async () => {
  const html = await render('前文，[{青空^あおぞら} {光^ひかり}]{.theme-blue} 后文。');
  assert.equal(
    html,
    '<p>前文，<span class="theme-blue"><ruby>青空<rp>(</rp><rt>あおぞら</rt><rp>)</rp></ruby> <ruby>光<rp>(</rp><rt>ひかり</rt><rp>)</rp></ruby></span> 后文。</p>',
  );
});

test('adjacent spans retain nested formatting, attributes and event filtering', async () => {
  const html = await render('[普通]{.red}[**加粗**和[斜体 *字*]{.pink}]{.label .blue #sample onclick=ignored}');
  assert.equal(
    html,
    '<p><span class="red">普通</span><span id="sample" class="label blue"><strong>加粗</strong>和<span class="pink">斜体 <em>字</em></span></span></p>',
  );
});

test('list items distinguish inline attributes from list and block attributes', async () => {
  const html = await render('- [**文字**]{.blue}\n- 答案{.correct}\n\n段落\n\n{.note}');
  assert.match(html, /<li><span class="blue"><strong>文字<\/strong><\/span><\/li>/);
  assert.match(html, /<li class="correct">答案<\/li>/);
  assert.match(html, /<p class="note">段落<\/p>/);
});

test('unmatched brackets, separate paragraphs and code samples stay literal', async () => {
  const source = '[前 **文**\n\n后]{.red}\n\n`[字]{.red}`\n\n```\n[{字^じ}]{.red}\n```';
  const html = await render(source);
  assert.match(html, /<p>\[前 <strong>文<\/strong><\/p>\s*<p>后\]\{\.red\}<\/p>/);
  assert.match(html, /<code>\[字\]\{\.red\}<\/code>/);
  assert.match(html, /<pre><code>\[\{字\^じ\}\]\{\.red\}/);
  assert.doesNotMatch(html, /<span|<ruby/);
});
