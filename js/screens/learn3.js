/**
 * learn3.js — Multiple Choice.
 *
 * Ten questions mixing character→meaning and meaning→character. Options are
 * shuffled per run; selecting locks the set and reveals the correct answer.
 */

import { el, icons, clear, on, shuffle } from '../lib/dom.js';
import { getPlayableLesson } from '../data/lessons.js';
import { createHud } from '../lib/ui.js';
import { recordChallenge } from '../state.js';
import { navigate } from '../router.js';
import { renderResults } from './results.js';
import * as tts from '../lib/tts.js';

const KEYS = ['A', 'B', 'C', 'D'];
const REVEAL_MS = 1250;

export function mount(container, params) {
  const lesson = getPlayableLesson(params.lessonId);
  if (!lesson) {
    navigate('/', { replace: true });
    return {};
  }

  const questions = lesson.mcQuestions;
  const total = questions.length;

  let index = 0;
  let score = 0;
  let locked = false;
  let advanceTimer = null;
  let finished = false;
  const wrongAnswers = [];
  const disposers = [];

  const hud = createHud({ label: 'Question', total, showScore: true });
  const stage = el('div.quiz');

  /* ---------- intro ---------- */

  function renderIntro() {
    clear(container);
    container.appendChild(el('div.screen.screen--stage.intro', [
      el('div.intro__icon', icons.star(30)),
      el('h1.intro__title', { text: 'Multiple Choice' }),
      el('p.intro__text', {
        text: 'Ten questions. Most show you a Chinese word and ask for the meaning; a couple '
            + 'flip it around and ask you to pick the characters.',
      }),
      el('ul.intro__points', [
        el('li', { text: '10 questions, no time limit' }),
        el('li', { text: 'Press 1–4 or A–D to answer from the keyboard' }),
        el('li', { text: 'The right answer is shown after every pick' }),
      ]),
      el('div.btn-row.btn-row--center', [
        el('button.btn.btn--primary.btn--lg', { type: 'button', text: 'Start quiz', onClick: begin }),
      ]),
    ]));
  }

  /* ---------- question rendering ---------- */

  function promptNode(question) {
    if (question.kind === 'meaning-to-hanzi') {
      return el('div.quiz__prompt.quiz__prompt--text', [
        el('p.quiz__label', { text: 'Which word fits?' }),
        el('p.quiz__question', { text: question.prompt }),
      ]);
    }

    return el('div.quiz__prompt', [
      el('p.quiz__label', { text: question.promptLabel || 'What does this mean?' }),
      el('div.quiz__hanzi.cn', { text: question.prompt }),
      question.pinyin ? el('div.quiz__pinyin', { text: question.pinyin }) : null,
      el('button.speak-btn.quiz__speak', {
        type: 'button',
        'aria-label': `Hear ${question.prompt}`,
        onClick: () => tts.speak(question.prompt),
      }, icons.speaker()),
    ]);
  }

  function optionLabel(question, option) {
    if (question.kind === 'meaning-to-hanzi') {
      const pinyin = question.optionPinyin ? question.optionPinyin[option] : null;
      return el('span.choice__text', [
        el('span.cn', { text: option }),
        pinyin ? el('span.choice__pinyin', { text: pinyin }) : null,
      ]);
    }
    return el('span.choice__text', { text: option });
  }

  function renderQuestion() {
    locked = false;
    const question = questions[index];
    hud.update(index, score);

    const options = shuffle(question.options);
    const buttons = options.map((option, i) => {
      const button = el('button.choice', {
        type: 'button',
        dataset: { option },
        onClick: () => choose(option, buttons),
      }, [
        el('span.choice__key', { text: KEYS[i] }),
        optionLabel(question, option),
        el('span.choice__mark'),
      ]);
      return button;
    });

    const feedbackSlot = el('div.quiz__feedback');

    stage.replaceChildren(
      promptNode(question),
      el('div.choices', buttons),
      feedbackSlot,
    );

    // Speak the prompt for character questions.
    if (question.kind !== 'meaning-to-hanzi') {
      tts.speak(question.prompt, { rate: 0.8 });
    }

    stage.__buttons = buttons;
    stage.__feedback = feedbackSlot;
  }

  function choose(option, buttons) {
    if (locked) return;
    locked = true;

    const question = questions[index];
    const isCorrect = option === question.answer;
    if (isCorrect) score += 1;
    else wrongAnswers.push({ question, picked: option });

    for (const button of buttons) {
      button.disabled = true;
      const value = button.dataset.option;
      const mark = button.querySelector('.choice__mark');

      if (value === question.answer) {
        button.classList.add('is-correct');
        mark.replaceChildren(icons.check());
      } else if (value === option) {
        button.classList.add('is-wrong');
        mark.replaceChildren(icons.cross());
      } else {
        button.classList.add('is-muted');
      }
    }

    stage.__feedback.replaceChildren(
      el(`div.feedback.feedback--${isCorrect ? 'ok' : 'bad'}`, [
        el('span.feedback__icon', isCorrect ? icons.check() : icons.cross()),
        el('span', {
          text: isCorrect
            ? 'Correct!'
            : `The answer is ${question.answer}`,
        }),
      ]),
    );

    hud.update(index, score);
    advanceTimer = setTimeout(nextQuestion, REVEAL_MS);
  }

  function nextQuestion() {
    index += 1;
    if (index >= total) {
      finish();
      return;
    }
    renderQuestion();
  }

  /* ---------- flow ---------- */

  function begin() {
    index = 0;
    score = 0;
    finished = false;
    wrongAnswers.length = 0;

    clear(container);
    container.appendChild(el('div.screen.screen--stage', [
      el('div.stage-head', [hud.node]),
      stage,
    ]));

    renderQuestion();
  }

  function finish() {
    if (finished) return;
    finished = true;
    tts.cancel();
    hud.complete();

    recordChallenge(lesson.id, 'learn3', { score, maxScore: total });

    const detail = wrongAnswers.length
      ? el('div.results__review', [
          el('h3.results__review-title', { text: 'Missed questions' }),
          el('ul.results__review-list', wrongAnswers.map(({ question }) =>
            el('li.results__review-item', [
              el('span.cn', { text: question.kind === 'meaning-to-hanzi' ? question.answer : question.prompt }),
              el('span', {
                text: question.kind === 'meaning-to-hanzi' ? question.prompt : question.answer,
              }),
            ]),
          )),
        ])
      : null;

    renderResults(container, {
      lessonId: lesson.id,
      score,
      maxScore: total,
      detail,
      onRetry: begin,
      nextPath: `/lesson/${lesson.id}/learn/4`,
      nextLabel: 'Next: Runner Game',
    });
  }

  // 1-4 and A-D pick an answer.
  disposers.push(on(document, 'keydown', (event) => {
    if (locked || finished || !stage.__buttons) return;
    if (event.target.matches('input, textarea')) return;

    const key = event.key.toUpperCase();
    let position = KEYS.indexOf(key);
    if (position === -1 && /^[1-4]$/.test(key)) position = Number(key) - 1;
    if (position === -1) return;

    const button = stage.__buttons[position];
    if (button && !button.disabled) {
      event.preventDefault();
      button.click();
    }
  }));

  renderIntro();

  return {
    unmount() {
      clearTimeout(advanceTimer);
      tts.cancel();
      for (const dispose of disposers) dispose();
    },
  };
}
