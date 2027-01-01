// Run with node --import tsx tests/editor/article-opening.browser.mjs. No server, network or personal browser profile.
import assert from 'node:assert/strict';
import { mkdtemp, readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { renderEditorMarkdown } from '../../src/features/editor/render.ts';
import { checkThemeBlocks } from './opening-theme.mjs';

const moduleSource = stripTypeScriptTypes(await readFile('src/lib/markdown/article-opening.ts', 'utf8'));
const css = await readFile('src/styles/theme/article-opening.css', 'utf8');
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route('**/*', (route) => route.abort());
  await page.setContent('<main class="prose" style="font:16px/1.8 sans-serif;overflow-wrap:anywhere"></main>');
  await page.addStyleTag({ content: await readFile('src/styles/theme/shoka-effects.css', 'utf8') });
  await page.addStyleTag({ content: css });
  await page.addScriptTag({ type: 'module', content: `${moduleSource}\nwindow.decorate = applyArticleOpening;` });
  await page.waitForFunction(() => typeof window.decorate === 'function');
  const longTail = '沿着河岸慢慢走，远处的灯一盏接一盏地亮了起来。'.repeat(12);
  const render = async (source, language = 'zh', mode = 'drop') => {
    const { html } = await renderEditorMarkdown(source, { contentConfig: { enableLinkEmbed: false } });
    return page.evaluate(
      ({ html, language, mode }) => {
        const main = document.querySelector('main');
        window.stopOpening?.();
        main.lang = language;
        const root = document.createElement('div');
        root.className = 'custom-content';
        root.dataset.opening = mode;
        root.innerHTML = html;
        main.replaceChildren(root);
        const text = root.textContent;
        window.stopOpening = window.decorate(root);
        const once = root.innerHTML;
        window.decorate(root);
        if (text !== root.textContent || root.innerHTML !== once) throw new Error('Text changed or initial duplicated');
        const initial = root.querySelector('[data-initial]');
        const first = root.querySelector('[data-opening-paragraph]');
        return {
          value: initial?.textContent,
          kind: initial?.dataset.initial,
          href: initial?.closest('a')?.getAttribute('href'),
          indent: first && getComputedStyle(first).textIndent,
          indents: Array.from(root.querySelectorAll('[data-opening-paragraph]'), (p) => getComputedStyle(p).textIndent),
          overflow: main.scrollWidth > main.clientWidth,
          count: root.querySelectorAll('[data-initial]').length,
          marked: root.querySelectorAll('[data-opening-paragraph]').length,
        };
      },
      { html, language, mode },
    );
  };
  for (const width of [320, 960]) {
    await page.setViewportSize({ width, height: 800 });
    await checkThemeBlocks(page, longTail);
    for (const [language, source, initial, indent] of [
      ['zh', '《山海经》里有奇异的鸟兽。', '《', '32px'],
      ['zh', '春天的第一场雨落在窗台。', '春', '32px'],
      ['ja', 'きょうは晴れています。', 'き', '16px'],
      ['ko', '한강을 따라 걸었다.', '한', '16px'],
      [
        'en',
        'Curious readers open the book.',
        'C',
        await page.evaluate(() => {
          const probe = document.createElement('div');
          probe.style.width = '4ch';
          document.querySelector('main').append(probe);
          return getComputedStyle(probe).width;
        }),
      ],
    ]) {
      const prose = `${source.repeat(30)}\n\nNext paragraph.`;
      const drop = await render(prose, language);
      assert.equal(drop.value, initial);
      assert.equal(drop.count, 1);
      assert.equal(drop.indent, '0px');
      const starts = await page.evaluate(() => {
        const text = document.querySelector('[data-initial]').nextSibling;
        const range = document.createRange();
        range.selectNodeContents(text);
        return Array.from(range.getClientRects(), (rect) => Math.round(rect.left));
      });
      assert.ok(starts[0] === starts[1] && starts[1] > starts[2], JSON.stringify({ language, starts }));
      assert.equal(drop.overflow, false);
      const aligned = await render(prose, language, 'indent');
      assert.equal(aligned.count, 0);
      assert.equal(aligned.marked, 2);
      assert.deepEqual(aligned.indents, [aligned.indent, aligned.indent]);
      assert.deepEqual(drop.indents, ['0px', aligned.indent]);
      assert.ok(Math.abs(Number.parseFloat(aligned.indent) - Number.parseFloat(indent)) < 0.05);
    }
    for (const source of [
      '《山海经》中的故事。',
      '《春》',
      '《[春](/book)》',
      '[《山海经》](/book)',
      '《**春日**》的作者。',
      '《{星^ほし}》',
      '“《山海经》里写过。”',
      '「{星^ほし}の光」',
      '“Hello,” she said.',
      '“啊！”',
    ]) {
      const result = await render(source + longTail);
      assert.equal(result.value, source.startsWith('[') ? '《' : source[0], source);
      assert.equal(result.count, 1);
      assert.equal(result.overflow, false);
      if (source.includes('/book')) {
        assert.equal(result.href, source.startsWith('[') ? '/book' : undefined);
        assert.equal(await page.locator('a').getAttribute('href'), '/book');
      }
      const sizes = await page.locator('[data-initial]').evaluate((cap) => {
        const p = cap.closest('p');
        const range = document.createRange();
        const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
        walker.nextNode();
        const following = walker.nextNode();
        range.selectNodeContents(following);
        return {
          mark: Number.parseFloat(getComputedStyle(cap).fontSize),
          body: Number.parseFloat(getComputedStyle(p).fontSize),
          next: Number.parseFloat(getComputedStyle(following.parentElement).fontSize),
          height: cap.getBoundingClientRect().height,
          line: Number.parseFloat(getComputedStyle(p).lineHeight),
          gap: range.getClientRects()[0].left - p.getBoundingClientRect().left,
        };
      });
      assert.equal(sizes.next, sizes.body);
      if (source === '《山海经》中的故事。') {
        assert.ok(sizes.gap > 0 && sizes.gap < sizes.mark * 0.8, JSON.stringify(sizes));
      }
      assert.ok(sizes.mark > 2 * sizes.body && sizes.height <= 2 * sizes.line, JSON.stringify(sizes));
    }
    for (const source of ['……等一等', '——题记', '，误输入', '《》']) {
      const result = await render(`${source}${longTail}\n\n下一段不应下沉。`);
      assert.equal(result.count, 0, source);
      assert.deepEqual(result.indents, ['32px', '32px']);
    }
    const linked = await render(
      `# 标题\n\n> 引用\n\n- 列表\n\n[![封面](/img)](/pic)\n\n<audio>音频</audio>\n\n[**开头**](/note)的文字。${longTail}`,
    );
    assert.equal(linked.value, '开');
    assert.equal(linked.href, '/note');
    assert.equal(linked.marked, 1);
    const mixed = `首段。\n\n> 引用\n\n- 列表\n\n![图](/image)\n\n## 小节\n\n[文字](/a)链接。\n\n${longTail}`;
    for (const mode of ['indent', 'drop']) {
      const result = await render(mixed, 'zh', mode);
      assert.deepEqual(result.indents, ['32px', '32px', mode === 'drop' ? '0px' : '32px']);
      assert.equal(result.count, mode === 'drop' ? 1 : 0);
      assert.equal(await page.locator('blockquote [data-opening-paragraph], li [data-opening-paragraph]').count(), 0);
    }
    assert.equal((await render(mixed, 'zh', '')).marked, 0);
    const audio = await render(
      `{% media audio %}\n- name: 样例\n  url: https://example.org/audio.mp3\n{% endmedia %}\n\n开头。${longTail}`,
    );
    assert.equal(audio.value, '开');
    assert.equal(await page.locator('[data-audio-player]').count(), 1);
    for (const font of ['16px/1.8 sans-serif', '21px/1.5 serif', '20px/2.2 sans-serif']) {
      await page.locator('main').evaluate((main, font) => {
        main.style.font = font;
      }, font);
      const ruby = await render(`[{星^ほし}]{.blue}${'の下で歩き続けた。'.repeat(30)}`, 'ja');
      assert.equal(ruby.kind, 'ruby');
      assert.equal(ruby.value, '星(ほし)');
      assert.equal(await page.locator('.blue [data-initial] ruby rt').textContent(), 'ほし');
      const rubyLayout = await page.locator('[data-initial]').evaluate((el) => {
        const line = Number.parseFloat(getComputedStyle(el.closest('p')).lineHeight);
        const box = el.getBoundingClientRect();
        const reading = el.querySelector('rt').getBoundingClientRect();
        return { height: box.height, line, top: reading.top - box.top, right: box.right - reading.right };
      });
      assert.ok(
        rubyLayout.height > rubyLayout.line &&
          rubyLayout.height <= 2 * rubyLayout.line &&
          rubyLayout.top >= 0 &&
          rubyLayout.right >= 0,
        JSON.stringify(rubyLayout),
      );
    }
    await page.locator('main').evaluate((main) => {
      main.style.font = '16px/1.8 sans-serif';
    });
    const shared = await render(`{青空^=あおぞら}が広がる。${longTail}`, 'ja');
    assert.equal(shared.count, 0);
    assert.equal(shared.indent, '16px');
    assert.equal(await page.locator('ruby').evaluate((ruby) => getComputedStyle(ruby).fontSize), '16px');
    assert.equal((await render(`{星^とてもながいよみかたです}の下。${longTail}`, 'ja')).count, 0);
    for (const source of ['[Ctrl]{.kbd}', '[通知]{.label .primary}', '[彩色]{.rainbow}', '!!隐去!!{.blur}', '$x^2$']) {
      const mixedInline = await render(`${source}后面是正文。${longTail}\n\n${longTail}`);
      assert.deepEqual(mixedInline.indents, ['32px', '0px'], source);
      assert.equal(mixedInline.value, '沿', source);
      assert.equal(mixedInline.count, 1, source);
      const widgets = page.locator('p > :is(.kbd, .label, .katex)');
      if (await widgets.count()) assert.equal(await widgets.first().evaluate((el) => getComputedStyle(el).textIndent), '0px');
    }
    for (const source of ['!!秘密!!です', '🙂Hello', '`code` first', '{重点^*}です', 'https://example.org/ is a URL']) {
      assert.equal((await render(`${source}${longTail}\n\nNever drop this.`)).count, 0, source);
    }
    assert.equal((await render('Text', 'en', '')).marked, 0);
  }
  for (const lines of [1, 2, 3, 4]) {
    const source = ['《[海边的灯塔](/book)》讲的是一个小岛的故事。', '第二行。', '第三行。', '第四行。']
      .slice(0, lines)
      .join('<br>');
    const result = await render(`${source}\n\n${longTail}`);
    assert.equal(result.count, lines > 3 ? 2 : 1);
    assert.deepEqual(result.indents, [lines > 3 ? '0px' : '32px', '0px']);
  }
  assert.equal((await render('首段。', 'zh', 'indent')).indent, '32px');
  assert.equal((await render('[{星^ほし}]{.blue}の下で**歩く**。<br>次の行。<br>三行目。', 'ja')).count, 0);
  const changeWidth = async (width, expected) => {
    await page.locator('main').evaluate((main, width) => {
      main.style.width = width;
    }, width);
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));

    await page.waitForFunction((count) => document.querySelectorAll('[data-initial]').length === count, expected, {
      timeout: 2000,
    });
  };
  // One article, multiple paragraphs: changes must work in both directions without reloading.
  const copy = ['短段。', `说${'山'.repeat(59)}`, `《春》${'山'.repeat(37)}`, '海'.repeat(100)];
  await render(copy.join('\n\n'));
  for (const [width, initials] of [
    ['30em', ['', '', '', '海']],
    ['20em', ['', '', '', '海']],
    ['19em', ['', '说', '', '海']],
    ['10em', ['', '说', '《', '海']],
    ['30em', ['', '', '', '海']],
  ]) {
    await changeWidth(width, initials.filter(Boolean).length);
    const states = await page
      .locator('p')
      .evaluateAll((ps) => ps.map((p) => [p.querySelector('[data-initial]')?.textContent ?? '', p.textContent]));
    assert.deepEqual(
      states,
      initials.map((initial, i) => [initial, copy[i]]),
    );
  }
  await changeWidth('', 0);
  const colored = await render(
    `短段。\n\n<span style="color: #9ebbe7">蓝色</span>${longTail}\n\nFurthermore, ${'the coast was quiet. '.repeat(35)}`,
  );
  assert.equal(colored.count, 2);
  assert.equal(await page.locator('span[style] [data-initial]').textContent(), '蓝');
  assert.equal(await page.locator('[data-initial]').last().textContent(), 'F');
  const boundary = '山'.repeat(60);
  await render(boundary);
  for (let round = 0; round < 2; round++) {
    await changeWidth('20em', 0);
    await changeWidth('19em', 1);
    await changeWidth('20em', 0);
    assert.equal(await page.locator('p').textContent(), boundary);
    assert.equal(await page.locator('p').evaluate((p) => getComputedStyle(p).textIndent), '32px');
  }
  await changeWidth('320px', 0);
  for (const [size, expected] of [
    [17, 1],
    [16, 0],
  ]) {
    await page.locator('main').evaluate((main, size) => {
      main.style.fontSize = `${size}px`;
    }, size);
    await page.waitForFunction((count) => document.querySelectorAll('[data-initial]').length === count, expected, {
      timeout: 2000,
    });
  }
  await page.evaluate(() => window.stopOpening());
  await changeWidth('15em', 0);
  await changeWidth('', 0);
  await page.setViewportSize({ width: 620, height: 280 });
  const samples = [
    ['zh', '《[海边的灯塔](/book)》讲的是一个小岛的故事。'],
    ['zh', '《山海经》里写过许多奇异的鸟兽。小时候我总把书摊在窗台上，一边读，一边把它们画在本子里。搬家后，画册不见了。'],
    [
      'zh',
      '《春》是我在那本旧书里读到的第一篇散文。多年以后再翻开它，纸页间还夹着一枚干枯的叶子。我把它举到窗前，透过阳光，叶子上细小的脉络依然清晰可见。',
    ],
    [
      'zh',
      '《海边的灯塔》讲的是一个小岛的故事。岛上只有一条窄窄的石板路，从码头一直通向山顶。每天傍晚，守塔人都会沿着这条路上山，赶在天黑之前点亮塔灯。天气晴朗的时候，站在最后一级台阶上，还能看见远处的渔船慢慢转向，一艘接一艘地驶进港湾。',
    ],
  ];
  await page.locator('main').evaluate((main) => {
    main.style.width = '540px';
  });
  const blocks = [];
  for (const [lang, source] of samples) {
    const result = await render(blocks.length === 3 ? `${source}\n\n那天夜里，最后一艘船在熄灯前靠了岸。` : source, lang);
    assert.deepEqual(result.indents, blocks.length === 3 ? ['0px', '32px'] : ['32px']);
    assert.equal(result.count, blocks.length === 3 ? 1 : 0);
    if (blocks.length < 3) {
      const lines = await page
        .locator('p')
        .evaluate((p) => Math.round(p.offsetHeight / Number.parseFloat(getComputedStyle(p).lineHeight)));
      assert.equal(lines, blocks.length + 1);
    }
    blocks.push(await page.locator('main').evaluate((main) => main.outerHTML));
    await page.evaluate(() => window.stopOpening?.());
  }
  await page.setContent(`<style>body{margin:0;padding:12px 36px}.blue{color:#2661a4}</style>${blocks.join('')}`);
  await page.addStyleTag({ content: css });
  const path = join(await mkdtemp(join(tmpdir(), 'article-opening-')), 'preview.png');
  await page.locator('body').screenshot({ path });
  assert.deepEqual(errors, []);
  console.log(path);
  console.log('Article opening browser checks passed at 320 and 960 px.');
} finally {
  await browser.close();
}
