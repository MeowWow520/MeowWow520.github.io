import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import { parseLrc } from '../components/markdown/audio-player/LrcParser';
import { fetchMeting, type MetingSong, resolvePlaylist } from './meting';

const song: MetingSong = {
  name: 'Test song',
  artist: 'Test artist',
  url: 'http://163.hyc.moe?server=netease&type=url&id=42',
  pic: 'http://163.hyc.moe?server=netease&type=pic&id=42',
  lrc: 'http://163.hyc.moe?server=netease&type=lrc&id=42&format=lrc',
};

function mockMeting(t: TestContext, songs: MetingSong[]) {
  const originalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const storage = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
    },
  });
  t.after(() => {
    if (originalStorage) Object.defineProperty(globalThis, 'localStorage', originalStorage);
    else Reflect.deleteProperty(globalThis, 'localStorage');
  });
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json(songs));
  return { storage, fetch };
}

test('HTTPS Meting responses use HTTPS for lyrics and media on the API host', async (t) => {
  mockMeting(t, [song]);
  const [resolved] = await fetchMeting('netease', 'playlist', '42');
  for (const field of ['url', 'pic', 'lrc'] as const) {
    const expected = new URL(song[field]);
    expected.protocol = 'https:';
    assert.equal(resolved[field], expected.href);
  }
});

test('old cached HTTP lyric addresses are repaired without refetching the playlist', async (t) => {
  const { storage, fetch } = mockMeting(t, []);
  storage.set('meting:netease:playlist:42', JSON.stringify({ data: [song], timestamp: Date.now() }));
  const [resolved] = await fetchMeting('netease', 'playlist', '42');
  assert.equal(new URL(resolved.lrc).protocol, 'https:');
  assert.equal(fetch.mock.callCount(), 0);
});

test('custom HTTPS APIs upgrade their own lyric URLs and preserve other hosts and ports', async (t) => {
  mockMeting(t, [
    {
      ...song,
      lrc: 'http://music.example/api/?type=lrc&id=42',
      url: 'http://cdn.example/song.mp3',
      pic: 'http://music.example:8080/cover.jpg',
    },
  ]);
  const [resolved] = await fetchMeting('netease', 'playlist', '42', 'https://music.example/api/');
  assert.equal(resolved.lrc, 'https://music.example/api/?type=lrc&id=42');
  assert.equal(resolved.url, 'http://cdn.example/song.mp3');
  assert.equal(resolved.pic, 'http://music.example:8080/cover.jpg');
});

test('an explicitly configured HTTP API keeps its HTTP resource URLs', async (t) => {
  mockMeting(t, [song]);
  const [resolved] = await fetchMeting('netease', 'playlist', '42', 'http://163.hyc.moe/');
  assert.deepEqual(resolved, song);
});

test('inline lyrics, relative assets, and absent lyrics remain unchanged', async (t) => {
  const inline = { ...song, lrc: '[00:00.00]Inline lyrics', pic: '/cover.jpg', url: 'https://163.hyc.moe/song.mp3' };
  const noLyrics = { ...song, lrc: '', pic: '', url: '/song.mp3' };
  mockMeting(t, [inline, noLyrics]);
  const resolved = await fetchMeting('netease', 'playlist', '42');
  assert.deepEqual(resolved, [inline, noLyrics]);
});

test('R2 URLs and local files keep their metadata and do not contact Meting', async (t) => {
  const { fetch } = mockMeting(t, []);
  const url = 'https://cdn.example/music.163.com/song?id=17&key=a%2Fb';
  const lrc = '[00:00]One\n[00:01]Two';
  const tracks = await resolvePlaylist([
    { url, name: 'Test', artist: 'Artist', cover: '/image.png', lrc },
    'https://media.example/%E8%AF%95%20A.mp3?q=x',
    { url: '/music/b.ogg', pic: '/b.jpg', lrc: '/b.lrc' },
  ]);
  assert.deepEqual(tracks, [
    { url, name: 'Test', artist: 'Artist', pic: '/image.png', lrc },
    { url: 'https://media.example/%E8%AF%95%20A.mp3?q=x', name: '试 A', artist: '', pic: '', lrc: '' },
    { url: '/music/b.ogg', name: 'b', artist: '', pic: '/b.jpg', lrc: '/b.lrc' },
  ]);
  assert.equal(fetch.mock.callCount(), 0);
});

test('mixed lists preserve order and skip invalid entries without dropping direct tracks', async (t) => {
  const { fetch } = mockMeting(t, [song]);
  const tracks = await resolvePlaylist([
    'https://music.163.com/#/playlist?id=42',
    '',
    'javascript:alert(1)',
    'https://user:password@example.org/song',
    '//example.org/song',
    'bad',
    'https://music.163.com/',
    { url: '/test.wav', cover: 'data:text/html,invalid', lrc: 'https://media.example/test.lrc' },
    'https://y.qq.com/n/ryqq/song/123',
  ]);
  assert.deepEqual(
    tracks.map((track) => track.name),
    [song.name, 'test', song.name],
  );
  assert.equal(tracks[1].pic, '');
  assert.equal(tracks[1].lrc, 'https://media.example/test.lrc');
  assert.equal(fetch.mock.callCount(), 2);
});

test('LRC handles repeated timestamps, offsets, BOM, fractions and line breaks', () => {
  assert.deepEqual(parseLrc('\uFEFF[ar:Test]\r\n[00:03.2500][00:01.5]Cue\r\n[offset:+250]\n[00:02.25]'), [
    { time: 1.25, text: 'Cue' },
    { time: 2, text: '' },
    { time: 3, text: 'Cue' },
  ]);
  assert.deepEqual(parseLrc('[offset:-1000]\n[01:00]Start'), [{ time: 61, text: 'Start' }]);
  assert.deepEqual(parseLrc('invalid'), []);
});

test('an unavailable platform cannot discard a working direct track', async (t) => {
  const { fetch } = mockMeting(t, []);
  fetch.mock.mockImplementation(async () => new Response(null, { status: 503 }));
  const tracks = await resolvePlaylist(['https://music.163.com/playlist?id=123', '/track.wav']);
  assert.deepEqual(
    tracks.map((track) => track.url),
    ['/track.wav'],
  );
});
