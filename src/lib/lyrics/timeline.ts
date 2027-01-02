/** Absolute media times in seconds, including the file's offset. */
export interface LyricWord {
  text: string;
  start: number;
  end?: number;
}

export interface LyricLine {
  time: number;
  text: string;
  end?: number;
  words?: LyricWord[];
  translation?: string;
}

/** Group simultaneous captions so the translation never displaces the timed original. */
export function normalizeLines(lines: LyricLine[]): LyricLine[] {
  const result: LyricLine[] = [];
  for (const line of lines.filter((line) => Number.isFinite(line.time)).sort((a, b) => a.time - b.time)) {
    const previous = result.at(-1);
    if (!previous || previous.time !== line.time) {
      result.push(line);
      continue;
    }
    const [main, extra] = !previous.text || (!previous.words && line.words) ? [line, previous] : [previous, line];
    const captions = new Set([main.translation, extra.text, extra.translation]);
    captions.delete(main.text);
    const translation = [...captions].filter(Boolean).join('\n');
    result[result.length - 1] = translation ? { ...main, translation } : main;
  }
  return result.map((line, index) => {
    if (!line.words?.length) return line;
    const { words, ...plain } = line;
    const limit = line.end ?? result[index + 1]?.time;
    // Broken timing must not turn into backwards sweeps or expose raw timing tags.
    if (
      words.some(
        ({ start, end }, i) =>
          !Number.isFinite(start) ||
          start < (words[i - 1]?.start ?? line.time) ||
          (end != null && (!Number.isFinite(end) || end < start)) ||
          (limit != null && start > limit),
      )
    ) {
      return plain;
    }
    return {
      ...line,
      words: words.map((word, i) => ({
        ...word,
        end: word.end ?? words[i + 1]?.start ?? limit ?? word.start,
      })),
    };
  });
}

export function wordProgress(word: LyricWord, time: number): number {
  if (time < word.start) return 0;
  if (word.end == null || time >= word.end) return 1;
  return (time - word.start) / (word.end - word.start);
}

/** Binary search for the current lyric line index. */
export function findLyricIndex(lines: LyricLine[], time: number): number {
  let lo = 0;
  let hi = lines.length - 1;
  let result = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >>> 1;
    if (lines[mid].time <= time) {
      result = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return result;
}
