import assert from 'node:assert/strict';
import test from 'node:test';
import { preprocessShokaSyntax } from './shoka-preprocessor';

test('Shoka audio keeps direct track fields, groups and inline LRC in an escaped data attribute', () => {
  const html = preprocessShokaSyntax(
    [
      '{% media audio %}',
      '- name: A <B> & C',
      '  url: /track.wav',
      '  artist: Artist',
      '  cover: /cover.webp',
      '  lrc: |',
      '    [00:00]First',
      '    [00:01]Second',
      '- /next.wav',
      '- title: Demo',
      '  list:',
      '    - url: https://media.example/test.mp3',
      '      lrc: https://media.example/test.lrc',
      '{% endmedia %}',
    ].join('\n'),
  );
  assert.match(html, /A &lt;B&gt; &amp; C/);
  const data = html.match(/data-src="([^"]+)"/)?.[1] ?? '';
  const groups = JSON.parse(data.replaceAll('&quot;', '"'));
  assert.equal(groups.length, 2);
  assert.equal(groups[0].list[0].artist, 'Artist');
  assert.equal(groups[0].list[0].cover, '/cover.webp');
  assert.equal(groups[0].list[0].lrc.trim(), '[00:00]First\n[00:01]Second');
  assert.equal(groups[0].list[1], '/next.wav');
  assert.equal(groups[1].list[0].lrc, 'https://media.example/test.lrc');
});

test('inline timed words survive the Markdown to player data boundary', () => {
  const lyrics = '[00:00]<00:00>First <00:01>second<00:02>';
  const html = preprocessShokaSyntax(
    ['{% media audio %}', '- url: /example.wav', '  lrc: |', `    ${lyrics}`, '{% endmedia %}'].join('\n'),
  );
  assert.doesNotMatch(html, /<00:/);
  assert.match(html, /&lt;00:01&gt;second/);
});
