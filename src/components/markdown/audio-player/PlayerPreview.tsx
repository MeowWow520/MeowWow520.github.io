/**
 * PlayerPreview — vinyl disc with tonearm (left) + song info + centered lyrics (right).
 */

import { parseLyrics } from '@lib/lyrics';
import type { MetingSong } from '@lib/meting';
import { resolveMusicCover } from '@lib/music-cover';
import type { PlaybackTimeStore } from '@lib/playback-time-store';
import { cn } from '@lib/utils';
import { memo, useEffect, useMemo, useState } from 'react';
import { PlayerLyrics } from './PlayerLyrics';

interface PlayerPreviewProps {
  track: MetingSong | null;
  playing: boolean;
  timeStore: PlaybackTimeStore;
  /** Keep the lyrics slot while fetching, so floating players don't shift their controls. */
  reserveLyrics?: boolean;
}

/** Resolve lyrics: if it's a URL, fetch it; otherwise use as-is. */
function useLyricText(lyricSource: string | undefined): string {
  const [loaded, setLoaded] = useState({ url: '', text: '' });
  const source = typeof lyricSource === 'string' ? lyricSource.trim() : '';
  const url = /^(https?:\/\/|\/(?!\/))/i.test(source) ? source : '';

  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    const { signal } = controller;
    fetch(url, { signal, credentials: 'omit' })
      .then((response) => (response.ok ? response.text() : ''))
      .catch(() => '')
      .then((text) => {
        if (!signal.aborted) setLoaded({ url, text });
      });
    return () => controller.abort();
  }, [url]);

  if (!url) return source;
  return loaded.url === url ? loaded.text : '';
}

export const PlayerPreview = memo(function PlayerPreview({
  track,
  playing,
  timeStore,
  reserveLyrics = false,
}: PlayerPreviewProps) {
  const source = track?.pic ?? '';
  const [cover, setCover] = useState({ source: '', url: '' });
  useEffect(() => {
    if (!source) return;
    const controller = new AbortController();
    void resolveMusicCover(source, controller.signal).then((url) => {
      if (!controller.signal.aborted) setCover({ source, url });
    });
    return () => controller.abort();
  }, [source]);
  const lyricText = useLyricText(track?.lrc);
  const lines = useMemo(() => parseLyrics(lyricText), [lyricText]);

  return (
    <div className="audio-player-preview">
      {/* Disc wrapper: vinyl disc + tonearm */}
      <div className="audio-player-disc-wrapper">
        <div className={cn('audio-player-disc', playing && 'spinning')}>
          {cover.source === source && cover.url ? (
            <img
              src={cover.url}
              alt={track?.name || ''}
              width={200}
              height={200}
              className="audio-player-cover"
              loading="lazy"
              decoding="async"
              draggable={false}
            />
          ) : (
            <div className="audio-player-cover audio-player-cover-placeholder" />
          )}
        </div>
        <div className={cn('audio-player-needle', playing && 'playing')}>
          <div className="audio-player-needle-arm">
            <div className="audio-player-needle-head" />
          </div>
        </div>
      </div>

      {/* Song info + lyrics */}
      <div className="audio-player-info">
        <div className="audio-player-song-name" title={track?.name}>
          {track?.name || 'No track'}
        </div>
        <div className="audio-player-artist" title={track?.artist}>
          {track?.artist || ''}
        </div>

        {(reserveLyrics || lines.length > 0) && <PlayerLyrics lines={lines} playing={playing} timeStore={timeStore} />}
      </div>
    </div>
  );
});
