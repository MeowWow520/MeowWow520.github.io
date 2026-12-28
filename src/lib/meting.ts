/**
 * Meting API client — resolves music platform URLs to playable audio streams.
 *
 * Ported from Shoka player.js URL parsing + Meting API integration.
 * Supports NetEase Cloud Music and QQ Music.
 */

import type { AudioTrack } from './config/types';

const DEFAULT_API = 'https://163.hyc.moe/';
const CACHE_TTL = 24 * 60 * 60 * 1000; // 24 hours

export interface MetingSong {
  name: string;
  artist: string;
  url: string;
  pic: string;
  lrc: string;
}

interface ParsedUrl {
  server: string;
  type: string;
  id: string;
}

// URL parsing rules (ported from Shoka player.js:30-47)
const URL_RULES: [RegExp, string, string][] = [
  [/music\.163\.com.*song.*id=(\d+)/, 'netease', 'song'],
  [/music\.163\.com.*album.*id=(\d+)/, 'netease', 'albumlist'],
  [/music\.163\.com.*playlist.*id=(\d+)/, 'netease', 'playlist'],
  [/music\.163\.com.*discover\/toplist.*id=(\d+)/, 'netease', 'playlist'],
  [/y\.qq\.com.*song\/(\w+)/, 'tencent', 'song'],
  [/y\.qq\.com.*album\/(\w+)/, 'tencent', 'albumlist'],
  [/y\.qq\.com.*playsquare\/(\w+)/, 'tencent', 'playlist'],
  [/y\.qq\.com.*playlist\/(\w+)/, 'tencent', 'playlist'],
];

/** Parse a music platform URL into server/type/id triple. */
export function parseMusicUrl(url: string): ParsedUrl | null {
  for (const [regex, server, type] of URL_RULES) {
    const match = url.match(regex);
    if (match?.[1]) {
      return { server, type, id: match[1] };
    }
  }
  return null;
}

interface CacheEntry {
  data: MetingSong[];
  timestamp: number;
}

function getCacheKey(server: string, type: string, id: string): string {
  return `meting:${server}:${type}:${id}`;
}

function getFromCache(key: string): MetingSong[] | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const entry: CacheEntry = JSON.parse(raw);
    if (Date.now() - entry.timestamp > CACHE_TTL) {
      localStorage.removeItem(key);
      return null;
    }
    return entry.data;
  } catch {
    return null;
  }
}

function setCache(key: string, data: MetingSong[]): void {
  try {
    const entry: CacheEntry = { data, timestamp: Date.now() };
    localStorage.setItem(key, JSON.stringify(entry));
  } catch {
    // localStorage full or unavailable — non-critical, skip silently
  }
}

function isMetingSong(obj: unknown): obj is MetingSong {
  if (typeof obj !== 'object' || obj === null) return false;
  const o = obj as Record<string, unknown>;
  return typeof o.name === 'string' && typeof o.artist === 'string' && typeof o.url === 'string';
}

/** Some HTTPS Meting servers return HTTP links whose redirects fail browser CORS checks. */
function normalizeMediaUrls(songs: MetingSong[], apiUrl: URL): MetingSong[] {
  if (apiUrl.protocol !== 'https:') return songs;

  const normalize = (source: string): string => {
    if (!source?.startsWith('http://')) return source;
    try {
      const url = new URL(source);
      if (url.host !== apiUrl.host) return source;
      url.protocol = 'https:';
      return url.href;
    } catch {
      return source;
    }
  };

  return songs.map((song) => ({
    ...song,
    url: normalize(song.url),
    pic: normalize(song.pic),
    lrc: normalize(song.lrc),
  }));
}

/** Fetch songs from Meting API for a single parsed URL. */
export async function fetchMeting(server: string, type: string, id: string, apiUrl?: string): Promise<MetingSong[]> {
  const url = new URL(apiUrl || DEFAULT_API);
  const cacheKey = getCacheKey(server, type, id);
  const cached = getFromCache(cacheKey);
  if (cached) return normalizeMediaUrls(cached, url);

  const params = new URLSearchParams({ server, type, id });
  url.search = params.toString();
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Meting API error: ${response.status}`);

  const data: unknown = await response.json();
  if (!Array.isArray(data)) return [];
  const songs = normalizeMediaUrls(data.filter(isMetingSong), url);
  if (songs.length > 0) setCache(cacheKey, songs);
  return songs;
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

/** Public R2/CDN links and root-relative site assets only. Preserve query strings verbatim. */
function assetUrl(value: unknown): string {
  const source = text(value);
  if (!/^(https?:\/\/|\/(?!\/))/i.test(source) || /[\\\r\n\t]/.test(source)) return '';
  try {
    const parsed = new URL(source, 'https://site.invalid');
    return parsed.username || parsed.password ? '' : source;
  } catch {
    return '';
  }
}

function trackName(pathname: string): string {
  const file = pathname.split('/').pop() || pathname;
  const name = file.replace(/\.[a-z0-9]+$/i, '') || file;
  try {
    return decodeURIComponent(name);
  } catch {
    return name;
  }
}

async function resolveEntry(entry: string | AudioTrack, apiUrl?: string): Promise<MetingSong[]> {
  const track = typeof entry === 'string' ? { url: entry } : entry;
  const url = assetUrl(track?.url);
  if (!url) return [];
  const { hostname, pathname } = new URL(url, 'https://site.invalid');
  if (/(^|\.)(music\.163\.com|y\.qq\.com)$/.test(hostname)) {
    const parsed = parseMusicUrl(url);
    return parsed ? fetchMeting(parsed.server, parsed.type, parsed.id, apiUrl) : [];
  }

  return [
    {
      url,
      name: text(track.name) || trackName(pathname),
      artist: text(track.artist),
      pic: assetUrl(track.cover) || assetUrl(track.pic),
      lrc: text(track.lrc),
    },
  ];
}

/** Expand platform links in place while keeping direct tracks independent of Meting. */
export async function resolvePlaylist(entries: (string | AudioTrack)[], apiUrl?: string): Promise<MetingSong[]> {
  const results = await Promise.allSettled(entries.map((entry) => resolveEntry(entry, apiUrl)));
  return results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
}
