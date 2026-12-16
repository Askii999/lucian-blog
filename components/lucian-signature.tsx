'use client';

import { useContext, useLayoutEffect, useRef, useState } from 'react';
import { revealLetters } from '@/lib/greeting-motion';
import { GreetingReady, useMotion } from './atmosphere';

const greeting = 'Hello, I’m Lucian.';
// Each path is one letter or punctuation mark, with connected strokes kept together.
const strokes = [
  'M217 341Q203 369 195 389 M244 340Q223 381 224 389 M203 369Q217 363 238 360',
  'M243 374C252 372 258 365 252 366C246 366 236 380 244 381Q250 382 260 373',
  'M281 337C268 361 258 389 268 381',
  'M297 337C284 361 273 389 283 381',
  'M303 366C298 365 288 382 296 381C304 380 311 365 302 367',
  'M318 377Q319 381 313 386',
  'M203 430Q247 415 258 418 M235 420Q196 494 199 497 M183 502Q211 490 230 487',
  'M273 420Q271 429 263 436',
  'M280 457L269 480C301 441 293 462 288 476C313 449 310 461 309 468Q305 488 330 468',
  'M402 417C403 407 369 466 357 492Q353 502 363 497Q404 480 409 482',
  'M426 460C402 503 434 470 446 461Q429 491 455 473',
  'M480 460C485 449 466 459 460 474Q453 491 494 467',
  'M504 458Q490 484 497 481 M512 439Q509 441 511 443',
  'M540 461C535 448 508 476 514 480Q518 483 538 462Q524 492 563 466',
  'M568 459L557 479C615 423 561 504 608 468',
  'M615 480l.5-.7',
];

export function LucianSignature() {
  const ready = useContext(GreetingReady);
  const { enabled } = useMotion();
  const signature = useRef<SVGSVGElement>(null);
  const [finished, setFinished] = useState(false);

  useLayoutEffect(() => {
    if (finished || !signature.current) return;
    if (!enabled) {
      setFinished(true);
      return;
    }
    if (!ready) return;
    const letters = Array.from(signature.current.querySelectorAll('path'));
    return revealLetters(letters, () => setFinished(true));
  }, [ready, enabled, finished]);

  return (
    <h1 id="welcome-title" aria-label={greeting}>
      <svg ref={signature} className="hero-signature" data-waiting={!ready && !finished || undefined}
        aria-hidden="true" viewBox="178 332 446 176"
        fill="none" stroke="#fff" strokeLinecap="round" strokeLinejoin="round">
        {strokes.map((d, index) => (
          <path key={d} d={d} strokeWidth={index < 6 ? 1.85 : index === strokes.length - 1 ? 5 : 3} />
        ))}
      </svg>
    </h1>
  );
}
