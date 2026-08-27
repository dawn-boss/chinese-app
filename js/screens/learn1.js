/**
 * learn1.js — Flash Preview.
 *
 * Ten cards, six seconds each, auto-advancing. Each card is spoken on arrival.
 * Pause and replay are available but do not extend the six seconds.
 */

import { el, icons, clear, on } from '../lib/dom.js';
import { getPlayableLesson } from '../data/lessons.js';
import { createRing } from '../lib/timer.js';
import { createHud, toast } from '../lib/ui.js';
import { recordChallenge } from '../state.js';
import { navigate } from '../router.js';
import { renderResults } from './results.js';
import * as tts from '../lib/tts.js';

const CARD_MS = 6000;

export function mount(container, params) {
  const lesson = getPlayableLesson(params.lessonId);
  if (!lesson) {
    navigate('/', { replace: true });
    return {};
  }

  const deck = lesson.vocab;
  let index = 0;
  let timer = null;
  let paused = false;
  let finished = false;
  const disposers = [];

  /* ---------- intro ---------- */

  function renderIntro() {
    clear(container);
    container.appendChild(el('div.screen.screen--stage.intro', [
      el('div.intro__icon', icons.speaker()),
      el('h1.intro__title', { text: 'Flash Preview' }),
      el('p.intro__text', {
        text: `Ten cards, six seconds each. Watch the character, hear it spoken, and read the `
            + `meaning. The deck advances on its own — just take it in.`,
      }),
      el('ul.intro__points', [
        el('li', { text: `${deck.length} words from ${lesson.title}` }),
        el('li', { text: '6 seconds per card, about one minute total' }),
        el('li', { text: 'Audio plays automatically for every card' }),
      ]),
      el('div.btn-row.btn-row--center', [
        el('button.btn.btn--primary.btn--lg', {
          type: 'button', text: 'Start preview', onClick: begin,
        }),
      ]),
    ]));
  }

  /* ---------- run ---------- */

  const hud = createHud({ label: 'Card', total: deck.length });
  const cardSlot = el('div.card-slot');
  const controls = el('div.btn-row.btn-row--center.stage-controls');

  function buildCard(word) {
    const card = el('article.card.card--flash', { 'aria-live': 'polite' }, [
      el('div.card__hanzi.cn', { text: word.hanzi }),
      el('div.card__pinyin', { text: word.pinyin }),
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
    return card;
  }

  function speakCurrent() {
    const word = deck[index];
    if (!word) return;
    tts.speak(word.hanzi, { rate: 0.8 });
  }

  function showCard() {
    const word = deck[index];
    hud.update(index);
    cardSlot.replaceChildren(buildCard(word));
    speakCurrent();

    if (timer) timer.stop();
    timer = createRing({ duration: CARD_MS, onDone: advance });
    ringSlot.replaceChildren(timer.node);
    timer.start();
  }

  function advance() {
    index += 1;
    if (index >= deck.length) {
      finish();
      return;
    }
    showCard();
  }

  const ringSlot = el('div.stage-timer');

  function togglePause() {
    if (!timer) return;
    paused = !paused;
    if (paused) {
      timer.pause();
      tts.cancel();
    } else {
      timer.resume();
    }
    pauseBtn.textContent = paused ? 'Resume' : 'Pause';
    pauseBtn.setAttribute('aria-pressed', String(paused));
  }

  const pauseBtn = el('button.btn.btn--ghost', {
    type: 'button', text: 'Pause', 'aria-pressed': 'false', onClick: togglePause,
  });

  const replayBtn = el('button.speak-btn', {
    type: 'button', 'aria-label': 'Replay audio', onClick: speakCurrent,
  }, icons.speaker());

  const skipBtn = el('button.btn.btn--quiet', {
    type: 'button',
    text: 'Skip ahead',
    onClick: () => {
      if (paused) togglePause();
      if (timer) timer.stop();
      advance();
    },
  });

  function begin() {
    // Voices may still be loading; warn once if none will be available.
    tts.ready().then(() => {
      const notice = tts.takeMissingVoiceNotice();
      if (notice) toast(notice, { duration: 4200 });
    });

    clear(container);
    controls.replaceChildren(replayBtn, pauseBtn, skipBtn);

    container.appendChild(el('div.screen.screen--stage', [
      el('div.stage-head', [hud.node, ringSlot]),
      cardSlot,
      controls,
      el('p.stage-hint', { text: 'Cards advance automatically. Press space to pause.' }),
    ]));

    index = 0;
    paused = false;
    showCard();
  }

  function finish() {
    if (finished) return;
    finished = true;
    if (timer) timer.stop();
    tts.cancel();

    recordChallenge(lesson.id, 'learn1', { score: deck.length, maxScore: deck.length });

    renderResults(container, {
      lessonId: lesson.id,
      title: 'Preview complete',
      stats: [
        { value: String(deck.length), label: 'words previewed' },
        { value: `${Math.round((deck.length * CARD_MS) / 1000)}s`, label: 'time on cards' },
      ],
      onRetry: () => {
        finished = false;
        begin();
      },
      nextPath: `/lesson/${lesson.id}/learn/2`,
      nextLabel: 'Next: Recall & Swipe',
    });
  }

  // Space toggles pause while a card is on screen.
  disposers.push(on(document, 'keydown', (event) => {
    if (event.key !== ' ' || finished || !timer) return;
    if (event.target.matches('input, textarea, button')) return;
    event.preventDefault();
    togglePause();
  }));

  renderIntro();

  return {
    unmount() {
      if (timer) timer.stop();
      tts.cancel();
      for (const dispose of disposers) dispose();
    },
  };
}
