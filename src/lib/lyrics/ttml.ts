import type { LyricLine, LyricWord } from './timeline';

/** Apple Music lyrics use absolute clock times, decimal seconds, or millisecond offsets. */
export function parseClock(value: string | null): number | undefined {
  if (!value) return;
  const clock = value.trim();
  if (!/^(?:(?:\d+:){1,2}\d+(?:\.\d+)?|\d+(?:\.\d+)?(?:ms|s)?)$/.test(clock)) return;
  const seconds = clock
    .replace(/m?s$/, '')
    .split(':')
    .reduce((sum, part) => sum * 60 + Number(part), 0);
  if (Number.isFinite(seconds)) return clock.endsWith('ms') ? seconds / 1000 : seconds;
}

function attr(element: Element, name: string) {
  return Array.from(element.attributes).find((attribute) => attribute.localName === name)?.value;
}

function endTime(element: Element, start: number) {
  const duration = parseClock(element.getAttribute('dur'));
  return parseClock(element.getAttribute('end')) ?? (duration == null ? undefined : start + duration);
}

function caption(element: Element) {
  return element.textContent?.replace(/\s+/g, ' ').trim() || '';
}

function paragraph(p: Element, translations: Map<string, string>): LyricLine | undefined {
  const words: LyricWord[] = [];
  const begin = parseClock(p.getAttribute('begin'));
  let translation = translations.get(attr(p, 'key') ?? '');
  let pending = '';

  // Preserve spaces between English spans, but ignore indentation in pretty-printed XML.
  function collect(node: Element, depth = 0) {
    if (depth > 64) return;
    for (const child of node.childNodes) {
      if (child.nodeType === Node.TEXT_NODE || child.nodeType === Node.CDATA_SECTION_NODE) {
        const raw = child.textContent ?? '';
        if (!raw.trim() && /[\r\n]/.test(raw)) continue;
        const text = raw.replace(/\s+/g, ' ');
        const target = words.at(-1);
        if (target) target.text += text;
        else pending += text;
      } else if (child instanceof Element) {
        const role = attr(child, 'role');
        if (role === 'x-translation') {
          translation = caption(child) || translation;
          continue;
        }
        if (role === 'x-roman' || role === 'x-bg' || attr(child, 'ruby') === 'text') continue;
        if (child.localName === 'br') {
          if (words.length) words[words.length - 1].text += '\n';
          else pending += '\n';
          continue;
        }
        if (child.localName !== 'span') continue;
        const start = parseClock(child.getAttribute('begin'));
        if (start == null) {
          collect(child, depth + 1);
          continue;
        }
        const word = { text: pending, start, end: endTime(child, start) };
        pending = '';
        words.push(word);
        collect(child, depth + 1);
      }
    }
  }

  collect(p);
  const segments = words.filter((word) => word.text);
  const time = begin ?? segments[0]?.start;
  if (time == null) return;
  const text = (segments.map((word) => word.text).join('') + pending).trim();
  if (!text) return;
  const end = endTime(p, time);
  return {
    time,
    text,
    ...(end != null && end > time && { end }),
    ...(segments.length > 0 && { words: segments }),
    ...(translation && translation !== text && { translation }),
  };
}

/** Read only caption text and timing attributes. Never mount markup from a remote lyric file. */
export function readTtml(source: string): LyricLine[] {
  if (typeof DOMParser === 'undefined' || /<!DOCTYPE/i.test(source)) return [];
  const doc = new DOMParser().parseFromString(source, 'application/xml');
  if (doc.documentElement.localName !== 'tt' || doc.getElementsByTagNameNS('*', 'parsererror').length) return [];
  const translations = new Map<string, string>();
  for (const group of doc.getElementsByTagNameNS('*', 'translation')) {
    for (const text of group.getElementsByTagNameNS('*', 'text')) {
      const key = text.getAttribute('for');
      if (key && !translations.has(key)) translations.set(key, caption(text));
    }
  }
  const lines: LyricLine[] = [];
  for (const p of doc.getElementsByTagNameNS('*', 'p')) {
    const line = paragraph(p, translations);
    if (line) lines.push(line);
  }
  return lines;
}
