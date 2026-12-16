import assert from 'node:assert/strict';
import test from 'node:test';
import { gzipSync } from 'node:zlib';
import { setImmediate } from 'node:timers/promises';
import { createSoundtrack } from '../lib/soundtrack.ts';

function mockAudio(t) {
  const decoding = Promise.withResolvers();
  const decoded = Promise.withResolvers();
  const levels = [];
  const events = [];
  const buffer = {
    numberOfChannels: 2, sampleRate: 48000, length: 96000,
    getChannelData(channel) {
      const samples = new Float32Array(this.length);
      samples[channel ? 43200 : 48000] = .03;
      return samples;
    },
  };
  const source = { start(time, offset) { events.push('start'); this.offset = offset; }, connect() {} };
  const original = Object.getOwnPropertyDescriptor(globalThis, 'AudioContext');
  globalThis.AudioContext = class {
    createGain() {
      return { gain: {
        setTargetAtTime(value) { levels.push(value); },
        setValueAtTime(value) { levels.push(value); },
        cancelScheduledValues() {},
      }, connect() {} };
    }
    async decodeAudioData(bytes) { decoding.resolve([...new Uint8Array(bytes)]); return decoded.promise; }
    createBufferSource() { return source; }
    async resume() { events.push('resume'); }
    async suspend() { events.push('suspend'); }
    async close() { events.push('close'); }
  };
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'AudioContext', original);
    else delete globalThis.AudioContext;
  });
  t.mock.timers.enable({ apis: ['setTimeout'] });
  t.mock.method(globalThis, 'fetch', async () => new Response(gzipSync(Buffer.from([1, 2, 3]))));
  const player = createSoundtrack(assert.fail);
  return { player, events, levels, buffer, decoding, decoded, source };
}

test('preloading stays silent until the entry click starts the first note at the chosen volume', async t => {
  const { player, events, levels, buffer, decoding, decoded, source } = mockAudio(t);
  await decoding.promise;
  decoded.resolve(buffer);
  await setImmediate();
  assert.deepEqual(events, []);
  player.update(true, .26, false);
  assert.deepEqual(events, ['resume', 'start']);
  assert.equal(source.offset, .88);
  assert.deepEqual(levels, [.26]);
  player.dispose();
});

test('a click during preload starts once as soon as decoding finishes', async t => {
  const { player, events, levels, buffer, decoding, decoded, source } = mockAudio(t);
  player.update(true, .32, false);
  await decoding.promise;
  buffer.getChannelData = () => new Float32Array([.1]);
  decoded.resolve(buffer);
  await setImmediate();
  assert.deepEqual(events, ['resume', 'start']);
  assert.equal(source.offset, 0);
  assert.deepEqual(levels, [.32]);
  player.dispose();
});

test('pausing during decode stays silent, then one looping source follows the reader', async t => {
  const { player, events, levels, buffer, decoding, decoded, source } = mockAudio(t);
  player.update(true, .5, false);
  assert.deepEqual(events, ['resume']);
  assert.deepEqual(await decoding.promise, [1, 2, 3]);
  player.update(false, .5, false);
  t.mock.timers.tick(300);
  decoded.resolve(buffer);
  await setImmediate();
  assert.deepEqual(levels, [0]);
  assert.deepEqual(events, ['resume', 'suspend']);
  assert.equal(source.buffer, buffer);
  assert.equal(source.loop, true);
  player.update(true, .5, true);
  player.update(true, .5, false);
  assert.deepEqual(levels.slice(-2), [.21, .5]);
  player.update(false, .5, false);
  player.update(true, .5, false);
  t.mock.timers.tick(300);
  player.dispose();
  assert.deepEqual(events, ['resume', 'suspend', 'resume', 'start', 'resume', 'close']);
});
