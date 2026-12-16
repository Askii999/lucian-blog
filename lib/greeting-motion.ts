const staggerMs = 30;
const timeScale = 1.2;
const decay = 24 / 2;
const frequency = Math.sqrt(200 - decay ** 2);

// Unit-mass spring released from rest. Stop at the first crossing: blur can't be negative.
export function blurRemaining(ms: number) {
  if (ms <= 0) return 1;
  const time = ms / 1000;
  const phase = frequency * time;
  if (phase >= Math.PI) return 0;
  return Math.max(0, Math.exp(-decay * time) * (Math.cos(phase) + decay / frequency * Math.sin(phase)));
}

export function revealLetters(letters: SVGPathElement[], done: () => void) {
  const start = performance.now();
  let frame = 0;
  let first = 0;
  for (const letter of letters) letter.style.opacity = '0';

  function clear(letter: SVGPathElement) {
    letter.style.opacity = '';
    letter.style.filter = '';
  }

  function draw(now: number) {
    for (let i = first; i < letters.length; i++) {
      const age = now - start - i * staggerMs;
      if (age < 0) break;
      const remaining = blurRemaining(age / timeScale);
      const letter = letters[i];
      if (remaining === 0) {
        clear(letter);
        first = i + 1;
      } else {
        letter.style.opacity = String(1 - remaining);
        letter.style.filter = `blur(${8 * remaining}px)`;
      }
    }
    if (first < letters.length) frame = requestAnimationFrame(draw);
    else done();
  }
  frame = requestAnimationFrame(draw);
  return () => {
    cancelAnimationFrame(frame);
    letters.forEach(clear);
  };
}
