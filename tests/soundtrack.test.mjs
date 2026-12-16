import assert from 'node:assert/strict';
import test from 'node:test';
import { setImmediate } from 'node:timers/promises';
import { createSoundtrack } from '../lib/soundtrack.ts';

function mockAudio(t) {
  const calls = [];
  const failures = [];
  const audio = {
    play() {
      const pending = Promise.withResolvers();
      calls.push(pending);
      return pending.promise;
    },
    pause() { calls.push('pause'); },
    removeAttribute(key) { delete this[key]; },
    load() { calls.push('load'); },
  };
  const original = globalThis.Audio;
  globalThis.Audio = class { constructor() { return audio; } };
  t.after(() => {
    if (original) globalThis.Audio = original;
    else delete globalThis.Audio;
  });
  const player = createSoundtrack(() => failures.push('failed'));
  return { player, calls, failures, audio };
}

test('the public track buffers silently and plays directly in the entry gesture', t => {
  const { player, calls, audio } = mockAudio(t);
  assert.equal(audio.src, '/audio/just-a-little.mp3');
  assert.equal(audio.preload, 'auto');
  assert.equal(audio.loop, true);
  assert.equal(calls.length, 0);
  player.update(true, .26, false);
  assert.equal(calls.length, 1);
  assert.equal(audio.volume, .26);
  player.update(true, .5, true);
  assert.equal(audio.volume, .21);
  assert.equal(calls.length, 1);
  player.update(false, .5, false);
  assert.equal(calls[1], 'pause');
  player.update(true, .5, false);
  assert.equal(audio.volume, .5);
  assert.equal(calls.length, 3);
  player.dispose();
  assert.equal(audio.src, undefined);
  assert.deepEqual(calls.slice(-2), ['pause', 'load']);
});

test('only active playback errors reach the retry control', async t => {
  const { player, calls, failures } = mockAudio(t);
  player.update(true, .5, false);
  player.update(false, .5, false);
  player.update(true, .5, false);
  calls[0].reject(new Error('interrupted by pause'));
  await setImmediate();
  assert.deepEqual(failures, []);
  calls[2].reject(new Error('blocked'));
  await setImmediate();
  assert.deepEqual(failures, ['failed']);
  player.dispose();
});

test('disposing during preload cancels late errors', async t => {
  const { player, calls, failures, audio } = mockAudio(t);
  player.update(true, .5, false);
  player.dispose();
  assert.equal(audio.onerror, null);
  calls[0].reject(new Error('cancelled'));
  await setImmediate();
  assert.deepEqual(failures, []);
});
