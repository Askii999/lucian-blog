import assert from 'node:assert/strict';
import test from 'node:test';
import { createTabBarMotion } from '../components/vendor/liquid-glass/glass-tab-bar-motion.ts';

const size = {
  w: 330, h: 48,
  slots: [{ x: 44, w: 80 }, { x: 150, w: 124 }, { x: 277, w: 98 }],
};
const tap = (motion, index) => {
  assert.ok(motion.press({ x: size.slots[index].x, y: 24 }));
  assert.equal(motion.release(true), index);
};
function settle(motion, target) {
  for (let i = 0; i < 180; i++) {
    const frame = motion.step(1 / 60);
    if (frame.moving) continue;
    assert.equal(frame.up, 0);
    assert.equal(frame.bar.sx, 1);
    // The spring hands off to the CSS highlight within a fraction of a pixel.
    assert.ok(Math.abs(frame.lens.x - size.slots[target].x) < 0.1);
    assert.ok(Math.abs(frame.lens.w - size.slots[target].w) < 0.1);
    return;
  }
  assert.fail('The bar did not settle');
}

test('a tap shorter than one frame lifts and slides a single lens across variable width links', () => {
  const motion = createTabBarMotion(size, 0);
  tap(motion, 2);
  const first = motion.step(1 / 60);
  assert.ok(first.bar.sx > 1 && first.up > 0);
  assert.ok(first.lens.x > 44 && first.lens.x < 150);
  settle(motion, 2);
});

test('retargeting preserves the current position and drag cancellation restores the last choice', () => {
  const motion = createTabBarMotion(size, 0);
  tap(motion, 2);
  const halfway = motion.step(0.1);
  tap(motion, 1);
  assert.ok(Math.abs(motion.step(0.001).lens.x - halfway.lens.x) < 5);
  settle(motion, 1);
  motion.press({ x: 150, y: 24 });
  motion.move({ x: 32, y: 26 });
  assert.equal(motion.over, 0);
  assert.equal(motion.selected, 1);
  assert.equal(motion.release(false), 1);
  settle(motion, 1);
  motion.press({ x: 150, y: 24 });
  motion.move({ x: 32, y: 26 });
  assert.equal(motion.release(true), 0);
  settle(motion, 0);
});
