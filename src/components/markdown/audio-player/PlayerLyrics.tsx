import { useMotionLevel } from '@hooks/useMotionLevel';
import { findLyricIndex, type LyricLine, wordProgress } from '@lib/lyrics';
import type { PlaybackTimeStore } from '@lib/playback-time-store';
import { memo, useLayoutEffect, useRef, useState } from 'react';

interface PlayerLyricsProps {
  lines: LyricLine[];
  playing: boolean;
  timeStore: PlaybackTimeStore;
}

/** Only the active line needs word spans. Frame updates never re-render the playlist or controls. */
export const PlayerLyrics = memo(function PlayerLyrics({ lines, playing, timeStore }: PlayerLyricsProps) {
  const viewport = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const previous = useRef<{ lines: LyricLine[]; index: number } | null>(null);
  const reduced = useMotionLevel() === 'reduced';
  const [index, setIndex] = useState(-1);

  useLayoutEffect(() => {
    const box = viewport.current;
    const list = rail.current;
    if (!box || !list || !lines.length) return;
    const last = previous.current;
    previous.current = { lines, index };
    const jump = !last || last.lines !== lines || Math.abs(index - last.index) > 1;
    const line = lines[index];
    const row = list.children[Math.max(0, index)] as HTMLElement | undefined;
    const words = line?.words ?? [];
    const spans = row?.querySelectorAll<HTMLElement>('.lyric-word');
    const progress: number[] = [];
    let focus = -1;
    let previousTime = Number.NaN;

    const center = () => {
      if (!row) return;
      const height = box.clientHeight;
      const target = row.offsetHeight > height * 0.8 ? spans?.[Math.max(0, focus)] : null;
      const middle = target ? row.offsetTop + target.offsetTop + target.offsetHeight / 2 : row.offsetTop + row.offsetHeight / 2;
      list.style.transform = `translateY(${height / 2 - middle}px)`;
    };

    const sync = () => {
      const time = timeStore.getFrameTime();
      if (time === previousTime) return;
      previousTime = time;
      const next = findLyricIndex(lines, time);
      if (next !== index) {
        setIndex(next);
        return;
      }
      if (!line || !row || !spans) return;
      row.classList.toggle('elapsed', line.end != null && time >= line.end);
      let active = -1;
      for (let i = 0; i < words.length; i++) {
        const word = words[i];
        if (time >= word.start) active = i;
        const value = reduced ? Number(time >= word.start) : wordProgress(word, time);
        if (progress[i] === value) continue;
        progress[i] = value;
        const style = spans[i].style;
        style.setProperty('--sweep', `${(value * 120 - 20).toFixed(2)}%`);
        if (word.end != null && word.end - word.start >= 1 && word.text.trim().length <= 7) {
          const strength = value > 0 && value < 1 ? Math.sin(value * Math.PI) : 0;
          style.setProperty('--emphasis', strength.toFixed(3));
        }
      }
      if (focus !== active) {
        focus = active;
        center();
      }
    };

    const resize = new ResizeObserver(center);
    resize.observe(box);
    resize.observe(list);
    if (row) resize.observe(row);
    if (jump) list.style.transition = 'none';
    center();
    sync();
    if (jump) {
      // Commit the new position before restoring normal one-line transitions.
      list.getBoundingClientRect();
      list.style.removeProperty('transition');
    }
    const unsubscribe = timeStore.subscribe(sync);
    let frame = 0;
    const tick = () => {
      sync();
      frame = requestAnimationFrame(tick);
    };
    if (playing && !reduced && (line?.words || lines[index + 1]?.words)) frame = requestAnimationFrame(tick);
    return () => {
      unsubscribe();
      resize.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [lines, index, playing, reduced, timeStore]);

  return (
    <div className="audio-player-lrc" ref={viewport}>
      <div className="audio-player-lrc-inner" ref={rail}>
        {lines.map((line, i) => (
          <p key={line.time} className={i === index ? 'current' : undefined}>
            {i === index && line.words
              ? line.words.map((word, j) => (
                  <span key={`${word.start}-${j}`} className="lyric-word">
                    {word.text}
                  </span>
                ))
              : line.text || '\u00A0'}
            {line.translation && <span className="lyric-translation">{line.translation}</span>}
          </p>
        ))}
      </div>
    </div>
  );
});
