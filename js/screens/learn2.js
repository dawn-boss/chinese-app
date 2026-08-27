/**
 * learn2.js — Recall & Swipe.
 *
 * Two phases per word:
 *   1. Recall (10s) — characters only, type the English meaning, submit.
 *   2. Study (untimed) — the card flips to the full entry and becomes
 *      swipeable: left = not memorized, right = memorized.
 *
 * Words swiped left are re-queued once at the end of the deck.
 */

import { el, icons, clear, on, shuffle } from '../lib/dom.js';
import { getPlayableLesson } from '../data/lessons.js';
import { createBar } from '../lib/timer.js';
import { gradeAnswer } from '../lib/match.js';
import { makeSwipeable } from '../lib/swipe.js';
import { createHud, toast } from '../lib/ui.js';
import { recordChallenge } from '../state.js';
import { navigate } from '../router.js';
import { renderResults } from './results.js';
import * as tts from '../lib/tts.js';

const RECALL_MS = 10000;

export function mount(container, params) {
  const lesson = getPlayableLesson(params.lessonId);
  if (!lesson) {
    navigate('/', { replace: true });
    return {};
  }

  /** Queue of words still to see. Left-swiped words get pushed back on once. */
  let queue = [];
  let seen = 0;          // cards shown, including requeued repeats
  let correct = 0;       // correct typed answers (first attempt per word)
  let memorized = 0;     // right-swipes
  const graded = new Set();  // word ids already counted toward `correct`
  const missedWords = [];

  let timer = null;
  let swiper = null;
  let finished = false;
  const disposers = [];

  const total = lesson.vocab.length;
  const hud = createHud({ label: 'Word', total, showScore: true });
  const cardSlot = el('div.card-slot');

  /* ---------- intro ---------- */

  function renderIntro() {
    clear(container);
    container.appendChild(el('div.screen.screen--stage.intro', [
      el('div.intro__icon', icons.check()),
      el('h1.intro__title', { text: 'Recall & Swipe' }),
      el('p.intro__text', {
        text: 'You get ten seconds to type what each character means. Right or wrong, the card '
            + 'then flips over so you can study it properly.',
      }),
      el('ul.intro__points', [
        el('li', { text: '10 seconds to type the meaning' }),
        el('li', { text: 'Swipe right (or press →) if you have it memorized' }),
        el('li', { text: 'Swipe left (or press ←) to see the word again later' }),
      ]),
      el('div.btn-row.btn-row--center', [
        el('button.btn.btn--primary.btn--lg', { type: 'button', text: 'Start', onClick: begin }),
      ]),
    ]));
  }

  /* ---------- phase 1: recall ---------- */

  function renderRecall(word) {
    hud.update(Math.min(seen, total - 1), correct);

    const input = el('input.input', {
      type: 'text',
      placeholder: 'Type the meaning in English…',
      autocomplete: 'off',
      autocapitalize: 'off',
      spellcheck: false,
      'aria-label': `What does ${word.hanzi} mean?`,
    });

    const feedbackSlot = el('div.recall__feedback');

    const submitBtn = el('button.btn.btn--primary.btn--block', {
      type: 'button', text: 'Submit',
    });

    let settled = false;

    function settle(fromTimeout) {
      if (settled) return;
      settled = true;
      if (timer) timer.stop();

      const typed = input.value;
      const result = fromTimeout && !typed.trim()
        ? { correct: false, close: false }
        : gradeAnswer(typed, word);

      const firstTry = !graded.has(word.id);
      if (firstTry) {
        graded.add(word.id);
        if (result.correct) correct += 1;
        else missedWords.push(word);
      }

      input.disabled = true;
      submitBtn.disabled = true;
      input.classList.add(result.correct ? 'is-ok' : 'is-bad');

      feedbackSlot.replaceChildren(
        el(`div.feedback.feedback--${result.correct ? 'ok' : 'bad'}`, [
          el('span.feedback__icon', result.correct ? icons.check() : icons.cross()),
          el('span', {
            text: result.correct
              ? (result.close ? `Close enough — ${word.meaning}` : 'Correct!')
              : fromTimeout && !typed.trim()
                ? `Time — it means "${word.meaning}"`
                : `Not quite — it means "${word.meaning}"`,
          }),
        ]),
      );

      hud.update(Math.min(seen, total - 1), correct);
      setTimeout(() => renderStudy(word), 1000);
    }

    on(submitBtn, 'click', () => settle(false));
    disposers.push(on(input, 'keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        settle(false);
      }
    }));

    timer = createBar({ duration: RECALL_MS, onDone: () => settle(true) });

    const card = el('article.card.card--recall', [
      el('div.card__prompt-label', { text: 'What does this mean?' }),
      el('div.card__hanzi.cn.card__hanzi--xl', { text: word.hanzi }),
      el('button.speak-btn.card__speak', {
        type: 'button',
        'aria-label': `Hear ${word.hanzi}`,
        onClick: () => tts.speak(word.hanzi),
      }, icons.speaker()),
    ]);

    cardSlot.replaceChildren(el('div.recall', [
      timer.node,
      card,
      el('div.recall__form', [input, submitBtn]),
      feedbackSlot,
    ]));

    timer.start();
    input.focus();
  }

  /* ---------- phase 2: study + swipe ---------- */

  function renderStudy(word) {
    const xBadge = el('div.swipe-badge.swipe-badge--x', icons.cross());
    const checkBadge = el('div.swipe-badge.swipe-badge--check', icons.check());

    const card = el('article.card.card--study', [
      xBadge,
      checkBadge,
      el('div.card__hanzi.cn', { text: word.hanzi }),
      el('div.card__pinyin', { text: word.pinyin }),
      el('button.speak-btn.card__speak', {
        type: 'button',
        'aria-label': `Hear ${word.hanzi}`,
        onClick: () => tts.speak(word.hanzi),
      }, icons.speaker()),
      el('span.card__arrow', icons.arrowDown()),
      el('div.card__meaning', { text: word.meaning }),
      el('div', el('span.card__pos', { text: word.pos })),
      el('div.card__example', [
        el('div.card__example-label', { text: 'Example' }),
        el('p.card__example-text.cn', { text: word.example }),
        el('p.card__example-gloss', { text: word.exampleMeaning }),
      ]),
      word.note ? el('p.card__note', { text: word.note }) : null,
    ]);

    card.classList.add('is-flipping-in');

    function handleSwipe(direction) {
      if (direction === 'right') {
        memorized += 1;
      } else {
        // Show it once more at the end of the deck.
        if (!word.__requeued) {
          queue.push({ ...word, __requeued: true });
        }
      }
      if (swiper) {
        swiper.destroy();
        swiper = null;
      }
      next();
    }

    swiper = makeSwipeable(card, {
      onSwipe: handleSwipe,
      onProgress(ratio, direction) {
        xBadge.style.opacity = direction === 'left' ? String(ratio) : '0';
        checkBadge.style.opacity = direction === 'right' ? String(ratio) : '0';
        card.classList.toggle('is-swiping-left', direction === 'left' && ratio > 0.35);
        card.classList.toggle('is-swiping-right', direction === 'right' && ratio > 0.35);
      },
    });

    cardSlot.replaceChildren(el('div.study', [
      card,
      el('div.swipe-actions', [
        el('button.swipe-btn.swipe-btn--no', {
          type: 'button',
          'aria-label': 'Not memorized — show this word again',
          onClick: () => swiper && swiper.trigger('left'),
        }, [icons.cross(), el('span', { text: 'Not yet' })]),
        el('button.swipe-btn.swipe-btn--yes', {
          type: 'button',
          'aria-label': 'Memorized — move on',
          onClick: () => swiper && swiper.trigger('right'),
        }, [icons.check(), el('span', { text: 'Got it' })]),
      ]),
      el('p.stage-hint', { text: 'Swipe the card, tap a button, or use the ← and → keys.' }),
    ]));
  }

  /* ---------- flow ---------- */

  function next() {
    seen += 1;
    if (!queue.length) {
      finish();
      return;
    }
    renderRecall(queue.shift());
  }

  function begin() {
    tts.ready().then(() => {
      const notice = tts.takeMissingVoiceNotice();
      if (notice) toast(notice, { duration: 4200 });
    });

    queue = shuffle(lesson.vocab);
    seen = 0;
    correct = 0;
    memorized = 0;
    graded.clear();
    missedWords.length = 0;
    finished = false;

    clear(container);
    container.appendChild(el('div.screen.screen--stage', [
      el('div.stage-head', [hud.node]),
      cardSlot,
    ]));

    renderRecall(queue.shift());
  }

  function finish() {
    if (finished) return;
    finished = true;
    if (timer) timer.stop();
    if (swiper) { swiper.destroy(); swiper = null; }
    tts.cancel();
    hud.complete();

    recordChallenge(lesson.id, 'learn2', { score: correct, maxScore: total });

    const detail = missedWords.length
      ? el('div.results__review', [
          el('h3.results__review-title', { text: 'Worth another look' }),
          el('ul.results__review-list', missedWords.map((word) =>
            el('li.results__review-item', [
              el('span.cn', { text: word.hanzi }),
              el('span.pinyin', { text: word.pinyin }),
              el('span', { text: word.meaning }),
            ]),
          )),
        ])
      : null;

    renderResults(container, {
      lessonId: lesson.id,
      score: correct,
      maxScore: total,
      stats: [
        { value: `${memorized}`, label: 'swiped as known' },
        { value: `${total - correct}`, label: 'to review' },
      ],
      detail,
      onRetry: begin,
      nextPath: `/lesson/${lesson.id}/learn/3`,
      nextLabel: 'Next: Multiple Choice',
    });
  }

  // Arrow keys mirror the swipe gestures during the study phase.
  disposers.push(on(document, 'keydown', (event) => {
    if (!swiper || finished) return;
    if (event.target.matches('input, textarea')) return;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      swiper.trigger('left');
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      swiper.trigger('right');
    }
  }));

  renderIntro();

  return {
    unmount() {
      if (timer) timer.stop();
      if (swiper) swiper.destroy();
      tts.cancel();
      for (const dispose of disposers) dispose();
    },
  };
}
