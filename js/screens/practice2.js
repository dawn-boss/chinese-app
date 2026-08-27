/**
 * practice2.js — Story Builder.
 *
 * A short story with six blanks and a bank of eight word tiles. Tapping a tile
 * drops it into the active blank. Correct fills add one piece to the cat's
 * house; a wrong fill knocks one piece back off.
 */

import { el, icons, clear, on, shuffle, setChildren } from '../lib/dom.js';
import { getPlayableLesson } from '../data/lessons.js';
import { createCatHouse } from '../art/cat.js';
import { recordChallenge } from '../state.js';
import { navigate } from '../router.js';
import { renderResults } from './results.js';
import * as tts from '../lib/tts.js';

export function mount(container, params) {
  const lesson = getPlayableLesson(params.lessonId);
  if (!lesson || !lesson.story) {
    navigate('/', { replace: true });
    return {};
  }

  const story = lesson.story;
  const blanks = story.segments.filter((segment) => typeof segment === 'object');
  const totalBlanks = blanks.length;

  let house = null;
  let activeIndex = 0;      // which blank is being filled
  let filled = [];          // per-blank: null | { answer, correct }
  let mistakes = 0;
  let firstTryHits = 0;
  let finished = false;
  const disposers = [];

  const storySlot = el('div.story__text');
  const bankSlot = el('div.word-bank');
  const houseSlot = el('div.story__house');
  const statusSlot = el('div.story__status');

  /* ---------- intro ---------- */

  function renderIntro() {
    clear(container);
    const preview = createCatHouse();
    preview.setStage(3);

    container.appendChild(el('div.screen.screen--stage.intro', [
      el('div.intro__art', preview.node),
      el('h1.intro__title', { text: 'Story Builder' }),
      el('p.intro__text', {
        text: `Read the story and drop the right word into each gap. Every correct word adds a `
            + `piece to the cat's house — get one wrong and a piece falls back off.`,
      }),
      el('ul.intro__points', [
        el('li', { text: `${totalBlanks} gaps to fill, ${totalBlanks + story.distractors.length} words to choose from` }),
        el('li', { text: 'Tap a word to place it in the highlighted gap' }),
        el('li', { text: 'Build all six parts of the house to finish' }),
      ]),
      el('div.btn-row.btn-row--center', [
        el('button.btn.btn--primary.btn--lg', { type: 'button', text: 'Start building', onClick: begin }),
      ]),
    ]));
  }

  /* ---------- story rendering ---------- */

  function renderStory() {
    let blankIndex = -1;

    const nodes = story.segments.map((segment) => {
      if (typeof segment === 'string') {
        return el('span.story__fixed', { text: segment });
      }

      blankIndex += 1;
      const myIndex = blankIndex;
      const state = filled[myIndex];

      if (state) {
        return el('span.story__blank.is-filled', {
          text: state.answer,
          'aria-label': `Gap ${myIndex + 1}, filled with ${state.answer}`,
        });
      }

      const isActive = myIndex === activeIndex;
      return el(`span.story__blank${isActive ? '.is-active' : '.is-waiting'}`, {
        role: 'button',
        tabindex: '0',
        'aria-label': `Gap ${myIndex + 1}${isActive ? ', active' : ''}. Choose a word.`,
        text: '？',
        onClick: () => {
          activeIndex = myIndex;
          renderStory();
        },
        onKeydown: (event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            activeIndex = myIndex;
            renderStory();
          }
        },
      });
    });

    storySlot.replaceChildren(el('p.story__paragraph.cn', nodes));
    updateStatus();
  }

  function updateStatus() {
    const done = filled.filter(Boolean).length;
    setChildren(statusSlot, [
      el('span.stat-pill', { text: `${done} / ${totalBlanks} gaps filled` }),
      house ? el('span.stat-pill', { text: `House: ${house.stage} / ${house.stages}` }) : null,
      mistakes
        ? el('span.stat-pill.stat-pill--danger', {
            text: `${mistakes} ${mistakes === 1 ? 'collapse' : 'collapses'}`,
          })
        : null,
    ]);
  }

  /* ---------- word bank ---------- */

  function renderBank() {
    const remaining = bankWords.filter((word) => !word.used);

    bankSlot.replaceChildren(
      el('p.word-bank__label', { text: 'Tap a word to place it in the highlighted gap' }),
      el('div.word-bank__tiles', remaining.map((word) => el('button.word-tile', {
        type: 'button',
        'aria-label': `${word.answer}, ${word.gloss}`,
        onClick: () => place(word),
      }, [
        el('span.word-tile__hanzi.cn', { text: word.answer }),
        el('span.word-tile__pinyin', { text: word.pinyin }),
        el('span.word-tile__gloss', { text: word.gloss }),
      ]))),
    );
  }

  let bankWords = [];

  /* ---------- placing a word ---------- */

  function place(word) {
    if (finished) return;

    // Find the next unfilled blank if the active one is already done.
    if (filled[activeIndex]) {
      const nextOpen = filled.findIndex((value) => !value);
      if (nextOpen === -1) return;
      activeIndex = nextOpen;
    }

    const target = blanks[activeIndex];
    const isCorrect = word.answer === target.answer;

    if (isCorrect) {
      filled[activeIndex] = { answer: word.answer, correct: true };
      word.used = true;
      firstTryHits += 1;
      house.setStage(house.stage + 1);
      tts.speak(target.answer, { rate: 0.8 });

      flashHouse('ok', `${house.stageLabel(house.stage)} built!`);

      const nextOpen = filled.findIndex((value) => !value);
      activeIndex = nextOpen === -1 ? activeIndex : nextOpen;

      renderStory();
      renderBank();

      if (filled.every(Boolean)) {
        setTimeout(finish, 900);
      }
    } else {
      mistakes += 1;
      if (house.stage > 0) {
        house.setStage(house.stage - 1, { collapse: true });
        flashHouse('bad', `${word.answer} does not fit — a piece fell off.`);
      } else {
        house.shake();
        flashHouse('bad', `${word.answer} does not fit here.`);
      }
      storySlot.classList.add('shake');
      setTimeout(() => storySlot.classList.remove('shake'), 450);
      updateStatus();
    }
  }

  const flashSlot = el('div.story__flash');

  function flashHouse(kind, message) {
    flashSlot.replaceChildren(el(`div.feedback.feedback--${kind === 'ok' ? 'ok' : 'bad'}`, [
      el('span.feedback__icon', kind === 'ok' ? icons.check() : icons.cross()),
      el('span', { text: message }),
    ]));
    clearTimeout(flashSlot.__timer);
    flashSlot.__timer = setTimeout(() => flashSlot.replaceChildren(), 2400);
  }

  /* ---------- flow ---------- */

  function begin() {
    filled = new Array(totalBlanks).fill(null);
    activeIndex = 0;
    mistakes = 0;
    firstTryHits = 0;
    finished = false;

    bankWords = shuffle([
      ...blanks.map((blank) => ({ ...blank, used: false })),
      ...story.distractors.map((word) => ({ ...word, used: false })),
    ]);

    house = createCatHouse();
    houseSlot.replaceChildren(house.node);

    clear(container);
    container.appendChild(el('div.screen.screen--stage.story', [
      el('div.screen-head', [
        el('p.screen-head__eyebrow', { text: 'Practice 2' }),
        el('h1.screen-head__title', [
          story.title,
          el('span.story__title-en', { text: story.titleEn }),
        ]),
      ]),
      houseSlot,
      flashSlot,
      statusSlot,
      el('div.story__card', storySlot),
      bankSlot,
      el('div.btn-row.btn-row--center', [
        el('button.btn.btn--quiet', {
          type: 'button',
          text: 'Read the story aloud',
          onClick: () => {
            const text = story.segments
              .map((segment, i) => {
                if (typeof segment === 'string') return segment;
                const blankNumber = story.segments.slice(0, i).filter((s) => typeof s === 'object').length;
                return filled[blankNumber] ? filled[blankNumber].answer : '';
              })
              .join('');
            tts.speak(text, { rate: 0.78 });
          },
        }),
      ]),
    ]));

    renderStory();
    renderBank();
  }

  function finish() {
    if (finished) return;
    finished = true;
    tts.cancel();

    // Score is the house height: every blank filled, minus pieces knocked off.
    const score = house.stage;
    recordChallenge(lesson.id, 'practice2', { score, maxScore: totalBlanks });

    const finalHouse = createCatHouse();
    finalHouse.setStage(house.stage);

    renderResults(container, {
      lessonId: lesson.id,
      title: house.stage === house.stages ? 'The house is finished!' : 'Story complete',
      score,
      maxScore: totalBlanks,
      stats: [
        { value: `${house.stage}/${house.stages}`, label: 'house parts standing' },
        { value: String(mistakes), label: mistakes === 1 ? 'collapse' : 'collapses' },
      ],
      detail: el('div.results__art', [
        finalHouse.node,
        el('div.story__translation', [
          el('h3.results__review-title', { text: 'The full story' }),
          el('p.story__paragraph.cn.story__paragraph--plain', {
            text: story.segments
              .map((segment) => (typeof segment === 'string' ? segment : segment.answer))
              .join(''),
          }),
          el('p.story__translation-en', { text: story.translation }),
        ]),
      ]),
      onRetry: begin,
      nextPath: `/lesson/${lesson.id}`,
      nextLabel: 'Back to challenges',
    });
  }

  // Number keys 1-8 place the corresponding tile.
  disposers.push(on(document, 'keydown', (event) => {
    if (finished) return;
    if (event.target.matches('input, textarea')) return;
    if (!/^[1-8]$/.test(event.key)) return;

    const tiles = bankSlot.querySelectorAll('.word-tile');
    const tile = tiles[Number(event.key) - 1];
    if (tile) {
      event.preventDefault();
      tile.click();
    }
  }));

  renderIntro();

  return {
    unmount() {
      clearTimeout(flashSlot.__timer);
      tts.cancel();
      for (const dispose of disposers) dispose();
    },
  };
}
