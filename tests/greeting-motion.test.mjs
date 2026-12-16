import assert from 'node:assert/strict';
import test from 'node:test';
import { strokes, writeGreeting } from '../lib/greeting-motion.ts';

test('each pen stroke has one starting point and its own writing time', () => {
  for (const [d, duration, lift] of strokes) {
    assert.equal(d.match(/m/gi).length, 1);
    assert.ok(duration > 0 && lift >= 0);
  }
});

test('the pen moves along one path at a time, lifts and catches up after dropped frames', t => {
  let next;
  globalThis.requestAnimationFrame = fn => { next = fn; return 1; };
  globalThis.cancelAnimationFrame = () => { next = undefined; };
  t.after(() => {
    delete globalThis.requestAnimationFrame;
    delete globalThis.cancelAnimationFrame;
  });
  t.mock.method(performance, 'now', () => 1000);
  const paths = strokes.map(() => ({ style: {} }));
  let completed = 0;
  const finish = () => { completed++; };
  const clean = () => paths.every(({ style }) => !style.visibility && !style.strokeDasharray && !style.strokeDashoffset);
  const cancel = writeGreeting(paths, finish);
  assert.ok(paths.every(p => p.style.visibility === 'hidden'));
  next(1050);
  const offset = Number(paths[0].style.strokeDashoffset);
  assert.ok(offset > 0 && offset < 1);
  assert.equal(paths[1].style.visibility, 'hidden');
  next(1110);
  assert.equal(paths[0].style.strokeDashoffset, '');
  assert.equal(paths[1].style.visibility, 'hidden');
  next(1160);
  assert.equal(paths[1].style.visibility, '');
  assert.equal(paths[2].style.visibility, 'hidden');
  cancel();
  assert.equal(next, undefined);
  assert.equal(completed, 0);
  assert.ok(clean());

  writeGreeting(paths, finish);
  const end = strokes.reduce((sum, [, duration, lift]) => sum + duration + lift, 1000);
  next(end - 20);
  assert.ok(Number(paths.at(-1).style.strokeDashoffset) > 0);
  assert.equal(completed, 0);
  next(end);
  assert.equal(completed, 1);
  assert.ok(clean());
});
