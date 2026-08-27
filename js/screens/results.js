/**
 * results.js — the end-of-challenge summary panel.
 *
 * Not a route; challenges call `renderResults()` to swap their own content for
 * this once the run is over.
 */

import { el, svg, icons, clear } from '../lib/dom.js';
import { navigate } from '../router.js';

/** Encouragement scaled to the score. */
function verdict(ratio, hasScore) {
  if (!hasScore) return { title: 'Session complete', note: 'Every word has been through the deck.' };
  if (ratio >= 1) return { title: 'Perfect run', note: 'Not a single miss. Move straight on.' };
  if (ratio >= 0.8) return { title: 'Strong work', note: 'Nearly all of them. A quick review and it will stick.' };
  if (ratio >= 0.5) return { title: 'Good progress', note: 'Solid start — another pass will lock these in.' };
  return { title: 'Keep going', note: 'These words are new. Run the flashcards again and come back.' };
}

/** Big circular score dial. */
function scoreDial(score, maxScore) {
  const size = 132;
  const stroke = 10;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const ratio = maxScore > 0 ? score / maxScore : 0;

  const fill = svg('circle', {
    cx: size / 2, cy: size / 2, r: radius, fill: 'none',
    stroke: ratio >= 0.8 ? 'var(--gold)' : 'var(--green-400)',
    'stroke-width': stroke, 'stroke-linecap': 'round',
    'stroke-dasharray': circumference,
    'stroke-dashoffset': circumference,
    transform: `rotate(-90 ${size / 2} ${size / 2})`,
    style: 'transition: stroke-dashoffset 0.9s cubic-bezier(0.22,0.61,0.36,1);',
  });

  // Animate the dial after it is in the document.
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      fill.setAttribute('stroke-dashoffset', String(circumference * (1 - ratio)));
    });
  });

  return el('div.result-dial', [
    svg('svg', { width: size, height: size, viewBox: `0 0 ${size} ${size}`, 'aria-hidden': 'true' }, [
      svg('circle', {
        cx: size / 2, cy: size / 2, r: radius, fill: 'none',
        stroke: 'rgba(139,187,146,0.2)', 'stroke-width': stroke,
      }),
      fill,
    ]),
    el('div.result-dial__label', [
      el('span.result-dial__score', { text: String(score) }),
      el('span.result-dial__max', { text: `of ${maxScore}` }),
    ]),
  ]);
}

/**
 * Replace a container's contents with the results panel.
 *
 * @param {HTMLElement} container
 * @param {{
 *   lessonId: string|number,
 *   title?: string,
 *   score?: number, maxScore?: number,
 *   stats?: Array<{label: string, value: string}>,
 *   detail?: Node,
 *   onRetry: Function,
 *   nextPath?: string, nextLabel?: string
 * }} options
 */
export function renderResults(container, {
  lessonId,
  title,
  score = 0,
  maxScore = 0,
  stats = [],
  detail,
  onRetry,
  nextPath,
  nextLabel = 'Next challenge',
}) {
  const hasScore = maxScore > 0;
  const ratio = hasScore ? score / maxScore : 0;
  const { title: verdictTitle, note } = verdict(ratio, hasScore);

  clear(container);

  container.appendChild(el('div.screen.results', [
    el('div.results__badge', ratio >= 0.8 ? icons.star(30) : icons.check()),
    el('h1.results__title', { text: title || verdictTitle }),
    el('p.results__note', { text: note }),

    hasScore ? scoreDial(score, maxScore) : null,

    stats.length
      ? el('div.results__stats', stats.map((stat) =>
          el('div.result-stat', [
            el('span.result-stat__value', { text: stat.value }),
            el('span.result-stat__label', { text: stat.label }),
          ]),
        ))
      : null,

    detail || null,

    el('div.results__actions', [
      el('button.btn.btn--primary.btn--lg', {
        type: 'button', text: 'Try again', onClick: onRetry,
      }),
      nextPath
        ? el('button.btn.btn--ghost', {
            type: 'button', text: nextLabel, onClick: () => navigate(nextPath),
          })
        : null,
      el('button.btn.btn--quiet', {
        type: 'button',
        text: 'Back to lesson',
        onClick: () => navigate(`/lesson/${lessonId}`),
      }),
    ]),
  ]));
}
