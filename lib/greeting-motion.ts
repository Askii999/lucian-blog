// Each path is a single pen stroke. Durations and pen lifts are in milliseconds.
export const strokes = [
  // Hello,
  ['M217 341Q203 369 195 389', 99, 34],
  ['M244 340Q223 381 224 389', 92, 30],
  ['M203 369Q217 363 238 360', 64, 20],
  ['M243 374C252 372 258 365 252 366C246 366 236 380 244 381Q250 382 260 373', 115, 22],
  ['M281 337C268 361 258 389 268 381', 82, 27],
  ['M297 337C284 361 273 389 283 381', 78, 12],
  ['M303 366C298 365 288 382 296 381C304 380 311 365 302 367', 106, 25],
  ['M318 377Q319 381 313 386', 47, 155],
  // I’m
  ['M203 430Q247 415 258 418', 91, 30],
  ['M235 420Q196 494 199 497', 140, 26],
  ['M183 502Q211 490 230 487', 80, 55],
  ['M273 420Q271 429 263 436', 51, 32],
  ['M280 457L269 480C301 441 293 462 288 476C313 449 310 461 309 468Q305 488 330 468', 232, 95],
  // Lucian. Return to dot the i after the final upstroke.
  ['M402 417C403 407 369 466 357 492Q353 502 363 497Q404 480 409 482', 209, 22],
  ['M426 460C402 503 434 470 446 461Q429 491 455 473', 142, 16],
  ['M480 460C485 449 466 459 460 474Q453 491 494 467', 121, 15],
  ['M504 458Q490 484 497 481', 67, 14],
  ['M540 461C535 448 508 476 514 480Q518 483 538 462Q524 492 563 466', 166, 9],
  ['M568 459L557 479C615 423 561 504 608 468', 151, 64],
  ['M512 439Q509 441 511 443', 37, 74],
  ['M615 480l.5-.7', 42, 0],
] as const;

const writingSpeed = 1.3;

export function writeGreeting(paths: SVGPathElement[], done: () => void) {
  const startedAt = performance.now();
  let index = 0;
  let strokeStart = 0;
  let frame = 0;
  for (const path of paths) path.style.visibility = 'hidden';

  function reveal(path: SVGPathElement) {
    path.style.visibility = '';
    path.style.strokeDashoffset = '';
    path.style.strokeDasharray = '';
  }

  function draw(now: number) {
    // Keep one clock through dropped frames, including the pauses between strokes.
    const elapsed = (now - startedAt) * writingSpeed;
    while (index < paths.length && elapsed >= strokeStart) {
      const path = paths[index];
      const [, duration, lift] = strokes[index];
      const t = (elapsed - strokeStart) / duration;
      if (t < 1) {
        // Slow down at contact and lift, keeping some forward momentum.
        const ink = t - .55 * Math.sin(2 * Math.PI * t) / (2 * Math.PI);
        path.style.strokeDasharray = '1 2';
        path.style.strokeDashoffset = String(1 - ink);
        path.style.visibility = '';
        break;
      }
      reveal(path);
      strokeStart += duration + lift;
      index++;
    }
    if (index === paths.length) done();
    else frame = requestAnimationFrame(draw);
  }
  frame = requestAnimationFrame(draw);
  return () => {
    cancelAnimationFrame(frame);
    paths.forEach(reveal);
  };
}
