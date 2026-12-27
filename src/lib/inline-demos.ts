import { isMotionDisabled, subscribeMotionLevel } from './motion-level';

/** Treat silent demos like GIFs while visible, respecting manual pauses and reduced motion. */
export function observeInlineDemos(root: Element) {
  const videos = root.querySelectorAll<HTMLVideoElement>('video[data-inline-demo][muted]');
  if (!videos.length || typeof IntersectionObserver === 'undefined') return;

  const pausedByReader = new Set<HTMLVideoElement>();
  const visible = new Set<HTMLVideoElement>();
  const events = new AbortController();

  function sync(video: HTMLVideoElement) {
    if (!visible.has(video) || isMotionDisabled()) {
      video.pause();
    } else if (!pausedByReader.has(video)) {
      // Autoplay can be blocked. Native controls remain available.
      video.play().catch(() => {});
    }
  }

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const video = entry.target as HTMLVideoElement;
      if (entry.isIntersecting) visible.add(video);
      else visible.delete(video);
      sync(video);
    }
  });

  for (const video of videos) {
    video.addEventListener(
      'pause',
      () => {
        if (visible.has(video) && !isMotionDisabled()) pausedByReader.add(video);
      },
      { signal: events.signal },
    );
    video.addEventListener('play', () => pausedByReader.delete(video), { signal: events.signal });
    observer.observe(video);
  }
  const unsubscribe = subscribeMotionLevel(() => visible.forEach(sync));
  return () => {
    events.abort();
    observer.disconnect();
    unsubscribe();
    for (const video of videos) video.pause();
  };
}
