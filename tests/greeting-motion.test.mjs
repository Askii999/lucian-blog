import assert from 'node:assert/strict';
import test from 'node:test';
import { blurRemaining, revealLetters } from '../lib/greeting-motion.ts';

test('greeting spring resolves without bouncing back into blur', () => {
  assert.equal(blurRemaining(0), 1);
  let previous = 1;
  for (let ms = 1; ms <= 900; ms++) {
    const current = blurRemaining(ms);
    assert.ok(current >= 0 && current <= previous);
    previous = current;
  }
  assert.equal(previous, 0);
});

test('handwriting starts 30ms apart, finishes once and releases all styles on interruption', t => {
  let next;
  globalThis.requestAnimationFrame = fn => { next = fn; return 1; };
  globalThis.cancelAnimationFrame = () => { next = undefined; };
  t.after(() => {
    delete globalThis.requestAnimationFrame;
    delete globalThis.cancelAnimationFrame;
  });
  t.mock.method(performance, 'now', () => 1000);
  const letters = Array.from({ length: 16 }, () => ({ style: {} }));
  let completed = 0;
  const finish = () => { completed++; };
  const clean = () => letters.every(({ style }) => style.opacity === '' && style.filter === '');
  const cancel = revealLetters(letters, finish);
  next(1000);
  assert.equal(letters[0].style.filter, 'blur(8px)');
  next(1025);
  assert.equal(letters[1].style.filter, undefined);
  next(1030);
  assert.ok(Number(letters[0].style.opacity) > 0);
  assert.equal(letters[1].style.filter, 'blur(8px)');
  assert.equal(letters[2].style.opacity, '0');
  cancel();
  assert.equal(next, undefined);
  assert.equal(completed, 0);
  assert.ok(clean());

  revealLetters(letters, finish);
  next(1450);
  assert.equal(letters[0].style.filter, '');
  assert.equal(letters[15].style.filter, 'blur(8px)');
  next(1750);
  assert.equal(completed, 0);
  next(1880);
  assert.equal(completed, 1);
  assert.ok(clean());
});
