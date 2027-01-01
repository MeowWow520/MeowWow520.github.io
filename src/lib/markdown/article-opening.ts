interface ArticleOpening {
  indent: boolean;
  dropCap: boolean;
}

export function readOpening(value: unknown): ArticleOpening {
  const options = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  return {
    indent: 'indent' in options && options.indent === true,
    dropCap: 'dropCap' in options && options.dropCap === true,
  };
}

export function openingMode(value: unknown) {
  const { indent, dropCap } = readOpening(value);
  return dropCap ? 'drop' : indent ? 'indent' : undefined;
}

const excluded = [
  '.not-prose, .hidden, .sr-only, [hidden], [aria-hidden="true"], [role], [inert]',
  'spoiler-span, [data-static-spoiler], .spoiler, .label, .rainbow, .kbd, kbd',
  'code, .katex, .katex-display, [data-audio-player], [data-video-player]',
].join(', ');
const media = 'audio, video, picture, img, iframe, svg, button, input, [data-audio-player], [data-video-player]';
// When a syntax plugin is disabled, leave its literal input alone (especially the leading '[').
const directive = /^(:{3}|\+{3}|;{3}|\{[%#.]|\{[^{}\n]+\^|\[[^\n]*\]\{[.#])/u;
const inline = 'a[href], span, strong, b, i, em, abbr';
const rawLink = /^(?:https?:\/\/|www\.|mailto:|[^\s@]+@[^\s@]+\.)/i;
const letter = /^[\p{L}\p{Nd}]/u;
const eastAsian = /^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;

function firstContent(parent: Element): ChildNode | undefined {
  let node = parent.firstChild;
  while (node) {
    if (node.nodeType === 1 || (node.nodeType === 3 && node.textContent?.trim())) return node;
    node = node.nextSibling;
  }
}

const bracket = /^[《〈【（〔〖〘〚「『]/u;
const quote = /^[“‘("'«‹[]/u;

/** Only the first grapheme drops, including when that grapheme is the opening punctuation. */
export function initialText(text: string) {
  if (bracket.test(text) || quote.test(text)) {
    if (!/^[\p{Ps}\p{Pi}"']{1,2}[\p{L}\p{Nd}]/u.test(text)) return;
    return { value: text[0], script: bracket.test(text) ? 'bracket' : 'quote' };
  }
  if (!letter.test(text) || rawLink.test(text) || typeof Intl.Segmenter !== 'function') return;
  const first = new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text).containing(0)?.segment;
  if (!first || /[\u20e3\ufe0f]/u.test(first)) return;
  return { value: first, script: eastAsian.test(first) ? 'cjk' : 'latin' };
}

function wrapInitial(node: Node, kind: string) {
  const wrapper = node.ownerDocument?.createElement('span');
  if (!wrapper || !node.parentNode) return;
  wrapper.dataset.initial = kind;
  node.parentNode.insertBefore(wrapper, node);
  wrapper.append(node);
  return wrapper;
}

/** Shoka ruby has a single base followed by rp/rt/rp. Keep shared readings attached to their entire base. */
function decorateRuby(ruby: Element) {
  const base = ruby.firstChild;
  const readings = ruby.querySelectorAll('rt');
  if (ruby.querySelector('rt > *, rp > *')) return;
  if (base?.nodeType !== 3 || readings.length !== 1 || !readings[0].textContent?.trim()) return;
  if (
    Array.from(ruby.childNodes)
      .slice(1)
      .some((node) => !['RT', 'RP'].includes(node.nodeName))
  )
    return;
  const text = base.textContent ?? '';
  if (!letter.test(text)) return;
  const initial = initialText(text);
  if (!initial) return;
  const length = Array.from(readings[0].textContent).length;
  if (initial.value === text && length <= 5) return wrapInitial(ruby, 'ruby');
}

/** Descend only through ordinary inline formatting. Keep the link and ruby boundaries intact. */
function leadingNode(node: ChildNode | undefined): Text | Element | undefined {
  while (node?.nodeType === 1) {
    const element = node as Element;
    if (element.matches(excluded) || element.hasAttribute('style')) return;
    if (element.matches('ruby')) return element;
    if (!element.matches(inline)) return;
    if (element.matches('a') && rawLink.test(element.textContent?.trim() ?? '')) return;
    node = firstContent(element);
  }
  if (node?.nodeType === 3) return node as Text;
}

function decorateInitial(paragraph: HTMLElement) {
  const first = leadingNode(firstContent(paragraph));
  if (!first) return;
  if (first.nodeType === 1) return decorateRuby(first as Element);
  const text = first as Text;
  const content = text.data.trimStart();
  // The opening mark may be outside a link, ruby or emphasis. Inspect the adjacent
  // text without moving the punctuation into the link or changing the reading.
  const initial = initialText(
    bracket.test(content) || quote.test(content) ? (paragraph.textContent?.trimStart() ?? '') : content,
  );
  if (!initial) return;
  const start = text.length - content.length;
  const cap = start ? text.splitText(start) : text;
  if (cap.length > initial.value.length) cap.splitText(initial.value.length);
  return wrapInitial(cap, initial.script);
}

/** A row of badges or keycaps can be a plain Markdown paragraph, even with separators between items. */
function hasProse(node: Node): boolean {
  if (node.nodeType === 3) return /[^\s+|/·,，、]/u.test(node.textContent ?? '');
  if (!(node instanceof Element) || node.matches(excluded)) return false;
  if (!node.matches(`${inline}, ruby, mark, ins, del, s, u, small, q, cite, time, bdi, bdo`)) return false;
  if (node.matches('a') && rawLink.test(node.textContent?.trim() ?? '')) return false;
  return Array.from(node.childNodes).some(hasProse);
}

/** Leave block-level formatting and component markup to their owners. */
function isProse(paragraph: HTMLElement) {
  if (paragraph.matches('[class], [style], [hidden], [aria-hidden="true"], [role], [inert]')) return false;
  const first = firstContent(paragraph);
  if (!first) return false;
  if (first instanceof Element && (first.matches(media) || first.querySelector('img, picture, audio, video, iframe')))
    return false;
  if (first.nodeType === 3 && directive.test(first.textContent?.trimStart() ?? '')) return false;
  return Array.from(paragraph.childNodes).some(hasProse);
}

/** Count occupied text lines, not DOM fragments, ruby readings or the height of inline objects. */
function hasFourthLine(paragraph: HTMLElement) {
  const range = document.createRange();
  const walker = document.createTreeWalker(paragraph, NodeFilter.SHOW_TEXT);
  const style = getComputedStyle(paragraph);
  const lineHeight = Number.parseFloat(style.lineHeight) || Number.parseFloat(style.fontSize) * 1.2;
  let last = -Infinity;
  let lines = 0;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.textContent?.trim() || node.parentElement?.closest('rt, rp, sup, sub, [aria-hidden="true"], math, svg')) continue;
    range.selectNodeContents(node);
    for (const rect of range.getClientRects()) {
      if (!rect.width || !rect.height) continue;
      const center = rect.top + rect.height / 2;
      if (center - last < lineHeight * 0.65) continue;
      last = center;
      if (++lines === 4) return true;
    }
  }
  return false;
}

function watchDropCap(paragraph: HTMLElement) {
  let cap: HTMLElement | undefined;
  const restore = () => {
    if (!cap) return;
    const initial = cap.firstChild;
    cap.replaceWith(...cap.childNodes);
    // Rejoin the split text before measuring, without normalizing unrelated component subtrees.
    if (initial instanceof Text && initial.nextSibling instanceof Text) {
      initial.appendData(initial.nextSibling.data);
      initial.nextSibling.remove();
    }
    cap = undefined;
  };
  const measure = () => {
    restore();
    // Neither the fallback indent nor the initial may create the fourth line.
    delete paragraph.dataset.openingParagraph;
    if (hasFourthLine(paragraph)) cap = decorateInitial(paragraph);
    paragraph.dataset.openingParagraph = cap ? 'drop' : 'indent';
  };
  // Ignore notifications caused by our own float changing the paragraph height,
  // and unrelated root changes such as a theme switch or scroll locking.
  const layoutKey = () => {
    const style = getComputedStyle(paragraph);
    return [
      style.width,
      style.fontFamily,
      style.fontSize,
      style.fontWeight,
      style.lineHeight,
      style.letterSpacing,
      style.wordSpacing,
      style.textAlign,
      style.wordBreak,
      style.lineBreak,
    ].join('|');
  };
  let layout = layoutKey();
  const refresh = () => {
    const next = layoutKey();
    if (layout === next) return;
    layout = next;
    measure();
  };
  measure();
  const resize = new ResizeObserver(refresh);
  resize.observe(paragraph);
  const preferences = new MutationObserver(refresh);
  preferences.observe(document.documentElement, {
    attributeFilter: ['data-reader-font', 'data-font-preset', 'style', 'class'],
  });
  document.fonts.addEventListener('loadingdone', measure);
  return () => {
    resize.disconnect();
    preferences.disconnect();
    document.fonts.removeEventListener('loadingdone', measure);
    restore();
  };
}

const activeOpenings = new WeakMap<HTMLElement, () => void>();

/** Indent every top-level prose paragraph. Only the opening paragraph can replace its indent with a drop cap. */
export function applyArticleOpening(root: HTMLElement) {
  const mode = root.dataset.opening;
  if (mode !== 'drop' && mode !== 'indent') return;
  const existing = activeOpenings.get(root);
  if (existing) return existing;
  const content = root.querySelector<HTMLElement>(':scope > [data-decrypted-post]') ?? root;
  const paragraphs = Array.from(content.querySelectorAll<HTMLElement>(':scope > p')).filter(isProse);
  if (!paragraphs.length) return;
  for (const paragraph of paragraphs) paragraph.dataset.openingParagraph = 'indent';
  const stop = mode === 'drop' && CSS.supports('font-size', '1lh') ? watchDropCap(paragraphs[0]) : undefined;
  const cleanup = () => {
    activeOpenings.delete(root);
    stop?.();
    for (const paragraph of paragraphs) delete paragraph.dataset.openingParagraph;
  };
  activeOpenings.set(root, cleanup);
  return cleanup;
}
