// Run with node --import tsx tests/editor/opening-gallery.mjs. Uses the real editor renderer and article CSS.
import assert from 'node:assert/strict';
import { mkdtemp, readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { renderEditorMarkdown } from '../../src/features/editor/render.ts';
import { samples } from './opening-samples.mjs';

const css = await readFile('src/styles/theme/article-opening.css', 'utf8');
const moduleSource = stripTypeScriptTypes(await readFile('src/lib/markdown/article-opening.ts', 'utf8'));
const output = await mkdtemp(join(tmpdir(), 'opening-gallery-'));
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 1192, height: 820 }, deviceScaleFactor: 1.5 });
  await page.route('**/*', (route) => route.abort());
  for (const [lang, s] of Object.entries(samples)) {
    const rows = [
      ['短段 · 链接', s.short, 'indent'],
      ['三行边界', s.start + s.copy, 'indent'],
      ['普通首字 · 后续段落', `${s.start}${s.copy}\n\n${s.next}`, 'drop'],
      ['开标点 · 只放大标点', s.mark + s.copy, 'drop'],
      ['单字注音 · 保留颜色', s.ruby + s.copy, 'drop'],
      ['整词注音 · 保留原字号', s.word + s.copy, 'indent'],
      ['链接开头 · 保留点击', s.link + s.copy, 'drop'],
      ['短段注音 · 保留原字号', s.ruby + s.next, 'indent'],
      ['省略号开头 · 仅缩进', `……${s.start}${s.copy}`, 'indent'],
      ['只开缩进 · 两段正文', `${s.start}${s.copy}\n\n${s.next}`, 'indent'],
    ];
    const html = [];
    for (const [i, [label, source]] of rows.entries()) {
      const result = await renderEditorMarkdown(source, { contentConfig: { enableLinkEmbed: false } });
      html.push(
        `<section><h2><b>${String(i + 1).padStart(2, '0')}</b>${label}<small></small></h2><div class="prose" lang="${lang}"><div class="custom-content" data-opening="${i === 9 ? 'indent' : 'drop'}">${result.html}</div></div></section>`,
      );
    }
    await page.setContent(`<!doctype html><html lang="zh"><meta charset="utf-8"><style>
      *{box-sizing:border-box}body{padding:36px 44px;margin:0;background:#fffefa;color:#202936;font:16px/1.5 sans-serif}
      header,h2{display:flex;align-items:baseline}header{border-bottom:2px solid #284b51;padding:0 0 16px;gap:20px}
      h1{font-size:32px;line-height:1.2;margin:0}header span{font-size:19px;color:#346765}header small{margin-left:auto;font-size:15px}
      article{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:52px}
      section{padding:20px 0 22px;border-bottom:1px solid #d8dfdc}
      h2{font-size:17px;margin:0 0 14px;gap:12px;color:#265c5c}b{font:600 14px monospace;color:#988359}
      h2 small{margin-left:auto;font-size:14px;color:#697774;font-weight:400}
      .prose{font:18px/1.8 sans-serif;line-break:strict;overflow-wrap:anywhere;text-spacing-trim:space-start}
      p{margin:0}p+p{margin-top:.65em}a,.blue{color:#2268a4}a{text-underline-offset:.17em;text-decoration-color:#87b1cf}
      ${css}</style><body><header><h1>${s.title}</h1><span>段落排版样例</span><small>首行缩进 ${s.indent}　 /　首字下沉 2 行</small></header><article>${html.join('')}</article></body></html>`);
    await page.addScriptTag({ type: 'module', content: `${moduleSource}\nwindow.decorate = applyArticleOpening;` });
    await page.waitForFunction(() => typeof window.decorate === 'function');
    const states = await page.evaluate(async () => {
      await document.fonts.ready;
      return Array.from(document.querySelectorAll('section'), (section, i) => {
        const root = section.querySelector('.custom-content');
        const p = root.querySelector('p');
        const lines = () => Math.round(p.offsetHeight / parseFloat(getComputedStyle(p).lineHeight));
        if (i === 1) {
          const parts = p.textContent.split(/(?<=[。.!?])\s*/u);
          p.textContent = parts.shift();
          while (lines() < 3 && parts.length)
            p.textContent += (['en', 'ko'].includes(root.parentElement.lang) ? ' ' : '') + parts.shift();
        }
        const original = lines();
        window.decorate(root);
        const mode = p.dataset.openingParagraph;
        if (mode === 'indent' && p.querySelector('[data-initial]')) throw new Error('Unexpected inline enlargement');
        if (i === 5 && getComputedStyle(p.querySelector('ruby')).fontSize !== getComputedStyle(p).fontSize)
          throw new Error('Shared ruby changed size');
        section.querySelector('small').textContent = `原排 ${original} 行  ·  ${mode === 'drop' ? '下沉' : '缩进'}`;
        return [mode, original, root.scrollWidth <= root.clientWidth];
      });
    });
    console.log(lang, states);
    assert.deepEqual(
      states.map((x) => x[0]),
      rows.map((x) => x[2]),
    );
    assert.equal(states[1][1], 3);
    assert.equal(states[7][1], 2);
    assert.ok(states.every((x) => x[2]));
    await page.screenshot({ path: join(output, `${lang}.png`), fullPage: true, scale: 'css' });
  }
  const theme = await Promise.all(
    ['shoka-containers', 'shoka-effects', 'shoka-tabs'].map((name) => readFile(`src/styles/theme/${name}.css`, 'utf8')),
  );
  const { html } = await renderEditorMarkdown(
    [
      ':::info no-icon\n渡船停靠在东侧码头。\n:::',
      '[航线]{.label .primary} [夜航]{.label .info}',
      '[Ctrl]{.kbd} + [S]{.kbd}',
      ';;;route 去程\n从港口出发，沿着海岸向北。\n;;;',
      ';;;route 返程\n从小岛出发，傍晚回到港口。\n;;;',
      samples.zh.mark + samples.zh.copy,
      samples.zh.next,
      '+++primary 船期说明\n实际时间以码头公告为准。\n+++',
    ].join('\n\n'),
    { contentConfig: { enableLinkEmbed: false } },
  );
  const pair = ['', 'drop'].map(
    (mode) => `<section><h2>${mode ? '开启首字下沉' : '关闭段落排版'}</h2>
      <div class="prose"><div class="custom-content" data-opening="${mode}">${html}</div></div></section>`,
  );
  await page.setContent(`<!doctype html><html lang="zh"><meta charset="utf-8"><style>
    :root{--primary:351 77% 62%;--shoka-default:210 20% 50%;--shoka-info:210 100% 50%;--background:0 0% 100%;
      --border:210 20% 85%;--muted:210 20% 94%;--muted-foreground:210 12% 40%}
    *{box-sizing:border-box}body{margin:0;padding:32px 44px;background:#fffefa;color:#202936;font:18px/1.8 sans-serif}
    h1{margin:0;font-size:28px;border-bottom:2px solid #284b51;padding-bottom:.4em}
    h2{color:#265c5c;font-size:19px;margin:1em 0}article{display:grid;grid-template-columns:1fr 1fr;gap:52px}
    p{margin:.75em 0}.prose{line-break:strict;text-spacing-trim:space-start}
    ${theme.join('\n')}${css}</style><body><h1>主题组件与正文混排</h1><article>${pair.join('')}</article></body></html>`);
  await page.addScriptTag({ type: 'module', content: `${moduleSource}\nwindow.decorate = applyArticleOpening;` });
  await page.waitForFunction(() => typeof window.decorate === 'function');
  const comparison = await page.evaluate(() => {
    const [off, on] = document.querySelectorAll('.custom-content');
    window.decorate(off);
    window.decorate(on);
    return [
      off.querySelectorAll('[data-opening-paragraph]').length,
      on.querySelectorAll('[data-opening-paragraph]').length,
      on.querySelector('[data-initial]')?.textContent,
      off.textContent === on.textContent,
    ];
  });
  assert.deepEqual(comparison, [0, 2, '《', true]);
  await page.screenshot({ path: join(output, 'theme.png'), fullPage: true, scale: 'css' });
} finally {
  console.log(output);
  await browser.close();
}
