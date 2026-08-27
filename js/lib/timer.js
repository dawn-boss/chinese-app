/**
 * timer.js — countdown driven by requestAnimationFrame, with two visual forms.
 *
 * Both `createRing()` and `createBar()` return { node, start, stop, pause,
 * resume, remaining }. The countdown is wall-clock based, so a throttled
 * background tab does not silently stretch the deadline.
 */

import { el, svg } from './dom.js';

const URGENT_AT = 3000; // ms remaining when the visual switches to amber

function createCountdown({ render, onDone, duration }) {
  let rafId = null;
  let endAt = 0;
  let pausedAt = 0;
  let running = false;
  let finished = false;

  function frame() {
    const left = Math.max(0, endAt - Date.now());
    render(left, duration);

    if (left <= 0) {
      running = false;
      rafId = null;
      if (!finished) {
        finished = true;
        if (onDone) onDone();
      }
      return;
    }
    rafId = requestAnimationFrame(frame);
  }

  return {
    start(ms = duration) {
      duration = ms;
      finished = false;
      endAt = Date.now() + ms;
      running = true;
      if (rafId) cancelAnimationFrame(rafId);
      frame();
    },
    stop() {
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
    },
    pause() {
      if (!running) return;
      pausedAt = Date.now();
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
    },
    resume() {
      if (running || !pausedAt) return;
      endAt += Date.now() - pausedAt;
      pausedAt = 0;
      running = true;
      frame();
    },
    get running() { return running; },
    remaining: () => Math.max(0, endAt - Date.now()),
  };
}

/**
 * Circular countdown ring with a seconds label.
 * @param {{duration: number, onDone?: Function, size?: number}} options
 */
export function createRing({ duration, onDone, size = 52 }) {
  const stroke = 5;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  const fill = svg('circle', {
    class: 'timer-ring__fill',
    cx: size / 2, cy: size / 2, r: radius,
    fill: 'none',
    'stroke-width': stroke,
    'stroke-dasharray': circumference,
    'stroke-dashoffset': 0,
  });

  const label = el('div.timer-ring__label', { text: String(Math.ceil(duration / 1000)) });

  const node = el('div.timer-ring', { role: 'timer', 'aria-live': 'off' }, [
    svg('svg', { class: 'timer-ring__svg', width: size, height: size, 'aria-hidden': 'true' }, [
      svg('circle', {
        class: 'timer-ring__track',
        cx: size / 2, cy: size / 2, r: radius,
        fill: 'none', 'stroke-width': stroke,
      }),
      fill,
    ]),
    label,
  ]);

  const timer = createCountdown({
    duration,
    onDone,
    render(left, total) {
      const ratio = total > 0 ? left / total : 0;
      fill.setAttribute('stroke-dashoffset', String(circumference * (1 - ratio)));
      const seconds = Math.ceil(left / 1000);
      if (label.textContent !== String(seconds)) label.textContent = String(seconds);
      node.classList.toggle('is-urgent', left <= URGENT_AT);
    },
  });

  return { node, ...timer };
}

/**
 * Horizontal countdown bar.
 * @param {{duration: number, onDone?: Function}} options
 */
export function createBar({ duration, onDone }) {
  const fill = el('div.timer-bar__fill');
  const node = el('div.timer-bar', { role: 'timer', 'aria-live': 'off' }, fill);

  const timer = createCountdown({
    duration,
    onDone,
    render(left, total) {
      const ratio = total > 0 ? left / total : 0;
      fill.style.transform = `scaleX(${ratio})`;
      node.classList.toggle('is-urgent', left <= URGENT_AT);
    },
  });

  return { node, ...timer };
}
