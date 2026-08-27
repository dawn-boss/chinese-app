/**
 * home.js — the lesson grid.
 *
 * Ten square tiles. Lesson 1 is playable and shows a progress ring; the rest
 * are locked and open the premium modal.
 */

import { el, svg, icons } from '../lib/dom.js';
import { lessons } from '../data/lessons.js';
import { lessonProgress, isPersistent, subscribe } from '../state.js';
import { navigate } from '../router.js';
import { openPremiumModal } from '../lib/ui.js';

/** Small circular progress indicator for a lesson tile. */
function progressRing(ratio) {
  const size = 34;
  const stroke = 3.5;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  return svg('svg', {
    class: 'tile__ring', width: size, height: size,
    viewBox: `0 0 ${size} ${size}`, 'aria-hidden': 'true',
  }, [
    svg('circle', {
      cx: size / 2, cy: size / 2, r: radius, fill: 'none',
      stroke: 'rgba(139,187,146,0.25)', 'stroke-width': stroke,
    }),
    svg('circle', {
      cx: size / 2, cy: size / 2, r: radius, fill: 'none',
      stroke: 'var(--gold)', 'stroke-width': stroke, 'stroke-linecap': 'round',
      'stroke-dasharray': circumference,
      'stroke-dashoffset': circumference * (1 - ratio),
      transform: `rotate(-90 ${size / 2} ${size / 2})`,
    }),
  ]);
}

function lessonTile(lesson) {
  const progress = lesson.locked ? null : lessonProgress(lesson.id);
  const isDone = progress && progress.done === progress.total;

  const tile = el(
    `button.tile${lesson.locked ? '.tile--locked' : ''}${isDone ? '.tile--done' : ''}`,
    {
      type: 'button',
      'aria-label': lesson.locked
        ? `Lesson ${lesson.id}, ${lesson.title}. Locked — premium required.`
        : `Lesson ${lesson.id}, ${lesson.title}. ${progress.done} of ${progress.total} challenges complete.`,
      onClick: () => {
        if (lesson.locked) openPremiumModal(lesson);
        else navigate(`/lesson/${lesson.id}`);
      },
    },
    [
      el('span.tile__number', { text: String(lesson.id) }),
      el('span.tile__title', { text: lesson.title }),
      lesson.locked
        ? el('span.tile__lock', icons.lock(22))
        : el('span.tile__meta', [
            progressRing(progress.ratio),
            el('span.tile__count', { text: `${progress.done}/${progress.total}` }),
          ]),
      lesson.locked ? null : el('span.tile__words', { text: `${lesson.vocab.length} words` }),
    ],
  );

  return tile;
}

export function mount(container) {
  let unsubscribe = null;

  const grid = el('div.lesson-grid');

  const screen = el('div.screen', [
    el('section.hero', [
      el('p.hero__eyebrow', { text: 'HSK Vocabulary · Level 4' }),
      el('h1.hero__title', [
        'Learn ',
        el('span.cn.hero__cn', { text: '汉字' }),
        ' one lesson at a time',
      ]),
      el('p.hero__sub', {
        text: 'Ten words per lesson across six challenges — flashcards, recall, quizzes, '
            + 'a typing game and two practice rounds.',
      }),
    ]),

    el('div.section-label', [
      el('h2', { text: 'Lessons' }),
      el('span.section-label__hint', { text: '1 of 10 unlocked' }),
    ]),

    grid,

    isPersistent()
      ? null
      : el('p.empty-note', {
          text: 'Your browser is blocking site storage, so progress will only last until you '
              + 'close this tab.',
        }),
  ]);

  function render() {
    grid.replaceChildren(...lessons.map(lessonTile));
  }

  render();
  unsubscribe = subscribe(render);
  container.appendChild(screen);

  return {
    unmount() {
      if (unsubscribe) unsubscribe();
    },
  };
}
