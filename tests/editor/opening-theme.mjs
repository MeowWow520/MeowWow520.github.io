// Exercise the theme's Markdown transforms directly, without starting Astro or requesting remote metadata.
import assert from 'node:assert/strict';
import { createMarkdownProcessor } from '@astrojs/markdown-remark';
import rehypeKatex from 'rehype-katex';
import remarkMath from 'remark-math';
import { renderEditorMarkdown } from '../../src/features/editor/render.ts';
import { renderCodePenEmbed, renderLinkPreview } from '../../src/lib/markdown/link-card-template.ts';
import { rehypeImagePlaceholder } from '../../src/lib/markdown/rehype-image-placeholder.ts';
import { rehypeShokaAttrs } from '../../src/lib/markdown/rehype-shoka-attrs.ts';
import { remarkShokaPreprocess } from '../../src/lib/markdown/remark-shoka-preprocess.ts';
import { remarkShokaSpoiler } from '../../src/lib/markdown/remark-shoka-spoiler.ts';

const blocks = [
  ':::info\n提醒内容。\n:::',
  '+++primary 展开\n折叠内容。\n+++',
  ';;;tab1 标签页\n面板内容。\n;;;',
  '- 请选择。{.quiz}\n  - 甲{.correct}\n  - 乙{.options}',
  '> 引用中的文字。',
  '![插图](/sample.png)',
  '[![徽章](/badge.png)](/link)',
  '{% links %}\n- site: 站点\n  url: https://example.org\n{% endlinks %}',
  '{% media audio %}\n- name: 录音\n  url: /sample.mp3\n{% endmedia %}',
  '{% media video %}\n- name: 短片\n  url: /sample.mp4\n{% endmedia %}',
  '```text\nconst example = 1;\n```',
  '`inline()`',
  '$E=mc^2$',
  '[通知]{.label .primary} [提示]{.label .blue}',
  '[Ctrl]{.kbd} + [S]{.kbd}',
  '[渐变]{.rainbow}',
  '!!尚未揭晓!!',
  '!!隐藏文字!!{.blur}',
  '自定义排版。\n\n{.text-center}',
  'https://example.org/',
].join('\n\n');

export async function checkThemeBlocks(page, tail) {
  const processor = await createMarkdownProcessor({
    syntaxHighlight: false,
    smartypants: false,
    remarkPlugins: [remarkShokaPreprocess, remarkMath, remarkShokaSpoiler],
    rehypePlugins: [rehypeShokaAttrs, rehypeImagePlaceholder, rehypeKatex],
  });
  const source = `${blocks}\n\n《正文》从这里开始。${tail}\n\n最后一段。`;
  const url = 'https://example.org/';
  const card = renderLinkPreview({ url, originUrl: url, title: '链接', description: '卡片说明' });
  const embed = renderCodePenEmbed('sample', 'demo', 'https://codepen.io/sample/pen/demo');
  const { html } = await renderEditorMarkdown(`:::encrypted{password="sample"}\n区块内部文字\n:::\n\n${source}`, {
    contentConfig: { enableEncryptedBlock: true, enableLinkEmbed: false },
  });
  const article = (await processor.render(source)).code;
  const literal = await renderEditorMarkdown(
    `:::info\n提示文字\n:::\n\n[编辑]{.label}\n\n{星^ほし}\n\n{% media audio %}\n{% endmedia %}\n\n正文。${tail}`,
    {
      contentConfig: {
        enableShokaContainers: false,
        enableShokaAttrs: false,
        enableShokaRuby: false,
        enableShokaHexoTags: false,
      },
    },
  );
  const fallback = await page.evaluate((markup) => {
    window.stopOpening?.();
    const root = document.createElement('div');
    root.className = 'custom-content';
    root.dataset.opening = 'drop';
    root.innerHTML = markup;
    document.querySelector('main').replaceChildren(root);
    const before = root.textContent;
    const stop = window.decorate(root);
    const result = [
      root.querySelectorAll('[data-opening-paragraph]').length,
      root.querySelector('[data-initial]')?.textContent,
      before === root.textContent,
    ];
    stop?.();
    return result;
  }, literal.html);
  assert.deepEqual(fallback, [1, '正', true]);
  for (const [renderer, content] of [
    ['editor', html],
    ['article', article],
  ]) {
    for (const mode of ['drop', 'indent']) {
      const result = await page.evaluate(
        ({ markup, mode }) => {
          window.stopOpening?.();
          const root = document.createElement('div');
          root.className = 'custom-content';
          root.dataset.opening = mode;
          root.innerHTML = markup;
          document.querySelector('main').replaceChildren(root);
          const original = root.innerHTML;
          const text = root.textContent;
          const children = Array.from(root.children);
          const before = children.map((el) => el.outerHTML);
          const stop = window.decorate(root);
          const changed = children.filter((el, i) => el.outerHTML !== before[i]).map((el) => el.textContent.slice(0, 10));
          const initial = root.querySelector('[data-initial]')?.textContent;
          const sameText = text === root.textContent;
          stop?.();
          return { changed, initial, sameText, restored: original === root.innerHTML };
        },
        { markup: card + embed + content, mode },
      );
      assert.deepEqual(result.changed, ['《正文》从这里开始。', '最后一段。'], renderer);
      assert.equal(result.initial, mode === 'drop' ? '《' : undefined);
      assert.ok(result.sameText && result.restored);
      for (const selector of [
        '.note-block p',
        '.collapse-content p',
        '.tab-panel p',
        'li.quiz',
        'figure',
        'blockquote p',
        'pre code',
        '.friend-links-grid',
        '[data-audio-player]',
        '[data-video-player]',
        '.katex',
        '.label',
        '.kbd',
        '.rainbow',
        'spoiler-span',
        '.spoiler.blur',
        'p.text-center',
        '.link-preview-block p',
        'p.codepen-later',
      ]) {
        assert.ok(await page.locator(selector).count(), `${renderer}: ${selector}`);
      }
      if (renderer === 'editor') assert.equal(await page.locator('.encrypted-block[data-cipher]').count(), 1);
      assert.doesNotMatch(await page.locator('main').textContent(), /:::|;;;|\+\+\+|\{%|\{\.|区块内部文字/u);
    }
  }
}
