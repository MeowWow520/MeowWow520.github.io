import type { LyricLine, LyricWord } from './timeline';

const lineTag = /^\[(\d+):(\d+(?:[.:]\d+)?)\]/;
const wordTag = /<(\d+):(\d+(?:[.:]\d+)?)>|\[(\d+):(\d+(?:[.:]\d+)?)\]/g;

function stamp(minutes: string, seconds: string) {
  return Number(minutes) * 60 + Number(seconds.replace(':', '.'));
}

/** Enhanced LRC and ESLyric delimit successive words. A final empty tag closes the last word. */
function parseWords(body: string, time: number, shift: number): LyricLine {
  const words: LyricWord[] = [];
  let start = time;
  let cursor = 0;
  for (const match of body.matchAll(wordTag)) {
    const next = stamp(match[1] ?? match[3], match[2] ?? match[4]) + shift;
    const text = body.slice(cursor, match.index);
    if (text) words.push({ text, start, end: next });
    start = next;
    cursor = match.index + match[0].length;
  }
  if (!cursor) return { time, text: body };
  if (cursor < body.length) words.push({ text: body.slice(cursor), start });
  return {
    time,
    text: words.map((word) => word.text).join(''),
    ...(words.length > 0 && { words }),
    ...(cursor === body.length && start > time && { end: start }),
  };
}

/** YRC prefixes a word with its time, while plain QRC places the timestamp after it. */
function parseMilliseconds(match: RegExpMatchArray, offset: number): LyricLine {
  const [, begin, duration, raw] = match;
  const body = raw.trimStart();
  const time = Number(begin) / 1000 - offset;
  const yrc = /^\(\d+,\d+,\d+\)/.test(body);
  const tags = [...body.matchAll(yrc ? /\((\d+),(\d+),\d+\)/g : /\((\d+),(\d+)\)/g)];
  const words = tags.map((tag, i) => {
    const prev = tags[i - 1];
    const text = yrc
      ? body.slice(tag.index + tag[0].length, tags[i + 1]?.index)
      : body.slice(prev ? prev.index + prev[0].length : 0, tag.index);
    const start = Number(tag[1]) / 1000 - offset;
    return { text, start, end: start + Number(tag[2]) / 1000 };
  });
  if (!words.length) return { time, text: body };
  const last = tags[tags.length - 1];
  if (!yrc) words[words.length - 1].text += body.slice(last.index + last[0].length);
  return { time, end: time + Number(duration) / 1000, text: words.map((word) => word.text).join(''), words };
}

export function readLrc(source: string): LyricLine[] {
  const lines: LyricLine[] = [];
  const offset = Number(source.match(/^\s*\[offset:\s*([+-]?\d+)\s*\]/im)?.[1] ?? 0) / 1000;
  for (const raw of source.split(/\r\n?|\n/)) {
    let body = raw.trim();
    const millis = body.match(/^\[(\d+),(\d+)\](.*)$/);
    if (millis) {
      lines.push(parseMilliseconds(millis, offset));
      continue;
    }
    const stamps: number[] = [];
    for (let tag = body.match(lineTag); tag; tag = body.match(lineTag)) {
      stamps.push(stamp(tag[1], tag[2]));
      body = body.slice(tag[0].length).trimStart();
    }
    if (!stamps.length) {
      const first = body.match(/^<(\d+):(\d+(?:[.:]\d+)?)>/);
      if (first) stamps.push(stamp(first[1], first[2]));
    }
    for (const start of stamps) {
      lines.push(parseWords(body, start - offset, start - stamps[0] - offset));
    }
  }
  return lines;
}
