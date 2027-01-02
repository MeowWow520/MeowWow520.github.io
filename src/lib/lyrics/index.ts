import { readLrc } from './lrc';
import { type LyricLine, normalizeLines } from './timeline';
import { readTtml } from './ttml';

export type { LyricLine, LyricWord } from './timeline';
export { findLyricIndex, wordProgress } from './timeline';

/** Detect by contents so inline lyrics, extensionless endpoints and static files behave alike. */
export function parseLyrics(source: string): LyricLine[] {
  const text = source.trim();
  if (!text) return [];
  return normalizeLines(/^<(?!\d+:)/.test(text) ? readTtml(text) : readLrc(text));
}
