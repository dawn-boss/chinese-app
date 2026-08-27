/**
 * lessonMenu.js — the six challenges inside a lesson, plus a word list.
 */

import { el, svg, icons } from '../lib/dom.js';
import { getPlayableLesson } from '../data/lessons.js';
import { challenges } from '../data/lessons.js';
import { getChallenge, lessonProgress, subscribe } from '../state.js';
import { navigate } from '../router.js';
import * as tts from '../lib/tts.js';

/** Simple line icons keyed by the challenge metadata. */
const challengeIcon = {
  timer: () => svg('svg', { viewBox: '0 0 24 24', width: 22, height: 22, 'aria-hidden': 'true' }, [
    svg('circle', { cx: 12, cy: 13, r: 8, fill: 'none', stroke: 'currentColor', 'stroke-width': 2 }),
    svg('path', { d: 'M12 9v4l2.5 2M9 2h6', stroke: 'currentColor', 'stroke-width': 2, fill: 'none', 'stroke-linecap': 'round' }),
  ]),
  keyboard: () => svg('svg', { viewBox: '0 0 24 24', width: 22, height: 22, 'aria-hidden': 'true' }, [
    svg('rect', { x: 2, y: 6, width: 20, height: 13, rx: 2.5, fill: 'none', stroke: 'currentColor', 'stroke-width': 2 }),
    svg('path', { d: 'M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 15h8', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round' }),
  ]),
  list: () => svg('svg', { viewBox: '0 0 24 24', width: 22, height: 22, 'aria-hidden': 'true' }, [
    svg('path', { d: 'M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round' }),
  ]),
  game: () => svg('svg', { viewBox: '0 0 24 24', width: 22, height: 22, 'aria-hidden': 'true' }, [
    svg('rect', { x: 2, y: 7, width: 20, height: 11, rx: 5.5, fill: 'none', stroke: 'currentColor', 'stroke-width': 2 }),
    svg('path', { d: 'M7 10v4M5 12h4M16 11h.01M18.5 13.5h.01', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round' }),
  ]),
  coin: () => svg('svg', { viewBox: '0 0 24 24', width: 22, height: 22, 'aria-hidden': 'true' }, [
    svg('circle', { cx: 12, cy: 12, r: 8.5, fill: 'none', stroke: 'currentColor', 'stroke-width': 2 }),
    svg('path', { d: 'M12 7.5v9M9.7 9.7h4.6M9.7 14.3h4.6', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round' }),
  ]),
  house: () => svg('svg', { viewBox: '0 0 24 24', width: 22, height: 22, 'aria-hidden': 'true' }, [
    svg('path', { d: 'M3 11l9-7 9 7v9a1 1 0 01-1 1H4a1 1 0 01-1-1z', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linejoin': 'round' }),
    svg('path', { d: 'M9.5 21v-6h5v6', fill: 'none', stroke: 'currentColor', 'stroke-width': 2 }),
  ]),
};

function challengeCard(lesson, meta) {
  const record = getChallenge(lesson.id, meta.id);
  const hasScore = record.completed && record.maxScore > 0;

  return el('button.challenge-card', {
    type: 'button',
    onClick: () => navigate(meta.path(lesson.id)),
  }, [
    el('span.challenge-card__icon', (challengeIcon[meta.icon] || challengeIcon.list)()),
    el('span.challenge-card__body', [
      el('span.challenge-card__track', { text: `${meta.track} ${meta.n}` }),
      el('span.challenge-card__title', { text: meta.title }),
      el('span.challenge-card__blurb', { text: meta.blurb }),
    ]),
    el('span.challenge-card__status', [
      record.completed ? el('span.challenge-card__check', icons.check()) : null,
      hasScore
        ? el('span.challenge-card__score', { text: `${record.bestScore}/${record.maxScore}` })
        : el('span.challenge-card__score', { text: record.completed ? 'Done' : 'Start' }),
    ]),
  ]);
}

function wordRow(word) {
  return el('li.word-row', [
    el('button.word-row__speak', {
      type: 'button',
      'aria-label': `Play audio for ${word.hanzi}`,
      onClick: (event) => {
        const button = event.currentTarget;
        button.classList.add('is-speaking');
        tts.speak(word.hanzi, { onEnd: () => button.classList.remove('is-speaking') });
      },
    }, icons.speaker()),
    el('span.word-row__hanzi.cn', { text: word.hanzi }),
    el('span.word-row__pinyin', { text: word.pinyin }),
    el('span.word-row__meaning', { text: word.meaning }),
    el('span.word-row__pos', { text: word.pos }),
  ]);
}

export function mount(container, params) {
  const lesson = getPlayableLesson(params.lessonId);

  if (!lesson) {
    container.appendChild(el('div.screen', [
      el('p.empty-note', { text: 'That lesson is locked or does not exist.' }),
      el('div.btn-row.btn-row--center', [
        el('button.btn.btn--primary', { type: 'button', text: 'Back to lessons', onClick: () => navigate('/') }),
      ]),
    ]));
    return {};
  }

  const learnList = el('div.challenge-list');
  const practiceList = el('div.challenge-list');
  const progressPill = el('span.stat-pill');

  const screen = el('div.screen', [
    el('div.screen-head', [
      el('p.screen-head__eyebrow', { text: `Lesson ${lesson.id}` }),
      el('h1.screen-head__title', { text: lesson.title }),
      el('p.screen-head__sub', { text: lesson.subtitle }),
      el('div.btn-row', { style: { marginTop: '1rem' } }, [
        progressPill,
        el('span.stat-pill', { text: `${lesson.vocab.length} words` }),
      ]),
    ]),

    el('div.section-label', [el('h2', { text: 'Learn' })]),
    learnList,

    el('div.section-label', [el('h2', { text: 'Practice' })]),
    practiceList,

    el('details.word-list', [
      el('summary.word-list__summary', [
        el('span', { text: 'Word list' }),
        el('span.word-list__hint', { text: 'Tap a word to hear it' }),
      ]),
      el('ul.word-list__items', lesson.vocab.map(wordRow)),
    ]),
  ]);

  function render() {
    const progress = lessonProgress(lesson.id);
    progressPill.textContent = `${progress.done} / ${progress.total} complete`;
    progressPill.classList.toggle('stat-pill--gold', progress.done === progress.total);

    learnList.replaceChildren(
      ...challenges.filter((c) => c.track === 'Learn').map((c) => challengeCard(lesson, c)),
    );
    practiceList.replaceChildren(
      ...challenges.filter((c) => c.track === 'Practice').map((c) => challengeCard(lesson, c)),
    );
  }

  render();
  const unsubscribe = subscribe(render);
  container.appendChild(screen);

  return {
    unmount() {
      unsubscribe();
      tts.cancel();
    },
  };
}
