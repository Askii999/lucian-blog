import assert from 'node:assert/strict';
import test from 'node:test';
import { mountLake } from '../lib/lake.ts';
import { landscapeFrame } from '../lib/landscape.ts';

test('scene crops stay registered with CSS cover, including narrow and ultrawide screens', () => {
  const sizes = [1, 320, 390, 720, 844, 1080, 1440, 2560, 3840, 7680];
  for (const w of sizes) for (const h of sizes) for (const dpr of [.8, 1, 2, 4]) {
    for (const [x, y] of [[.5, .36], [.65, .5], [.5, .3], [.65, 0]]) {
      const aspect = 1672 / 941;
      const { width, height, crop: [left, top, u, v] } = landscapeFrame(w, h, aspect, x, y, dpr);
      assert.ok(width >= 1 && height >= 1 && width * height <= 1_400_000);
      assert.ok(Math.max(width, height) <= 2048);
      assert.ok(left >= 0 && top >= 0 && left + u <= 1 && top + v <= 1);
      assert.equal(Math.max(u, v), 1);
      const scale = Math.max(w / 1672, h / 941);
      for (const [px, py] of [[0, 0], [.705, .25], [.75, .681], [1, 1]]) {
        const screenX = px * 1672 * scale + (w - 1672 * scale) * x;
        const screenY = py * 941 * scale + (h - 941 * scale) * y;
        assert.ok(Math.abs(left + screenX / w * u - px) < 1e-9);
        assert.ok(Math.abs(top + screenY / h * v - py) < 1e-9);
      }
    }
  }
});

test('a late theme image cannot replace the current one or restart a stopped landscape', async t => {
  const frames = new Map();
  const photos = [];
  const uploads = [];
  let counter = 0;
  let changeTheme;
  let draws = 0;
  const gl = new Proxy({
    getExtension() { return null; },
    texImage2D(...args) { uploads.push(args.at(-1).src); },
    drawArrays() { draws++; },
  }, { get: (target, key) => target[key] ?? (() => ({})) });
  const canvas = Object.assign(new EventTarget(), { getContext: () => gl, style: {}, remove() {} });
  const document = Object.assign(new EventTarget(), {
    createElement: () => canvas, documentElement: { dataset: { theme: 'light' } }, hidden: false,
  });
  class Observer {
    observe() {}
    disconnect() {}
  }
  const globals = {
    document, window: { devicePixelRatio: 1 },
    Image: class {
      naturalWidth = 1672;
      naturalHeight = 941;
      decode() { return new Promise(resolve => photos.push(resolve)); }
    },
    ResizeObserver: Observer,
    MutationObserver: class extends Observer {
      constructor(action) { super(); changeTheme = action; }
    },
    getComputedStyle: () => ({ getPropertyValue: () => '50%' }),
    requestAnimationFrame(callback) { frames.set(++counter, callback); return counter; },
    cancelAnimationFrame(id) { frames.delete(id); },
  };
  for (const [name, value] of Object.entries(globals)) {
    const original = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { configurable: true, value });
    t.after(() => {
      if (original) Object.defineProperty(globalThis, name, original);
      else delete globalThis[name];
    });
  }
  const host = { clientWidth: 900, clientHeight: 600, append() {} };
  const scene = mountLake(host, assert.fail);
  document.documentElement.dataset.theme = 'dark';
  const loading = changeTheme();
  photos[1]();
  await loading;
  photos[0]();
  await Promise.resolve();
  assert.equal(uploads.length, 1);
  assert.match(uploads[0], /wallpaper\.webp/);
  assert.equal(frames.size, 1);
  const start = performance.now();
  for (let tick = 1; tick <= 120; tick++) {
    const [[id, run]] = frames;
    frames.delete(id);
    run(start + tick * 1000 / 120);
    assert.equal(frames.size, 1);
  }
  assert.ok(draws >= 24 && draws <= 26);
  scene.setPaused(true);
  assert.equal(frames.size, 0);
  document.hidden = true;
  document.dispatchEvent(new Event('visibilitychange'));
  scene.setPaused(false);
  assert.equal(frames.size, 0);
  document.hidden = false;
  document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(frames.size, 1);
  const late = changeTheme();
  scene.dispose();
  photos[2]();
  await late;
  assert.equal(uploads.length, 1);
  assert.equal(frames.size, 0);
});
