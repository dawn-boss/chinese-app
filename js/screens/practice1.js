/**
 * practice1.js — Fill the Gap.
 *
 * Five cloze sentences. Whatever you pick, every option's explanation is then
 * revealed. Correct answers drop a coin into the cat's jar.
 */

import { el, icons, clear, on, shuffle } from '../lib/dom.js';
import { getPlayableLesson } from '../data/lessons.js';
import { createHud } from '../lib/ui.js';
import { createCatBank } from '../art/cat.js';
import { recordChallenge } from '../state.js';
import { navigate } from '../router.js';
import { renderResults } from './results.js';
import * as tts from '../lib/tts.js';

const KEYS = ['A', 'B', 'C', 'D'];

export function mount(container, params) {
  const lesson = getPlayableLesson(params.lessonId);
  if (!lesson) {
    navigate('/', { replace: true });
    return {};
  }

  const questions = lesson.clozeQuestions;
  const total = questions.length;

  let index = 0;
  let score = 0;
  let locked = false;
  let finished = false;
  let bank = null;
  const disposers = [];

  const hud = createHud({ label: 'Sentence', total, showScore: true });
  const stage = el('div.cloze');
  const bankSlot = el('div.cat-bank');

  /* ---------- intro ---------- */

  function renderIntro() {
    clear(container);
    const preview = createCatBank({ total });
    preview.setCount(2);

    container.appendChild(el('div.screen.screen--stage.intro', [
      el('div.intro__art', preview.node),
      el('h1.intro__title', { text: 'Fill the Gap' }),
      el('p.intro__text', {
        text: 'Five sentences, each missing one word. Every coin you earn goes straight in the '
            + "cat's jar — and whatever you pick, you will see why the other three are wrong.",
      }),
      el('ul.intro__points', [
        el('li', { text: '5 sentences, no time limit' }),
        el('li', { text: 'All four explanations are shown after each answer' }),
        el('li', { text: 'One coin per correct choice' }),
      ]),
      el('div.btn-row.btn-row--center', [
        el('button.btn.btn--primary.btn--lg', { type: 'button', text: 'Start practice', onClick: begin }),
      ]),
    ]));
  }

  /* ---------- sentence rendering ---------- */

  /** Render the sentence with the gap as a styled blank. */
  function sentenceNode(question, filled) {
    const parts = question.sentence.split('____');
    return el('p.cloze__sentence.cn', [
      parts[0],
      filled
        ? el('span.cloze__blank.is-filled', { text: question.answer })
        : el('span.cloze__blank', { text: '？' }),
      parts[1] || '',
    ]);
  }

  function renderQuestion() {
    locked = false;
    const question = questions[index];
    hud.update(index, score);

    const sentenceSlot = el('div.cloze__sentence-slot', sentenceNode(question, false));
    const options = shuffle(question.options);

    const buttons = options.map((option, i) => el('button.choice.choice--cloze', {
      type: 'button',
      dataset: { hanzi: option.hanzi },
      onClick: () => choose(option, buttons, sentenceSlot),
    }, [
      el('span.choice__key', { text: KEYS[i] }),
      el('span.choice__text', [
        el('span.cn', { text: option.hanzi }),
        el('span.choice__pinyin', { text: option.pinyin }),
      ]),
      el('span.choice__mark'),
    ]));

    const explainSlot = el('div.cloze__explain');

    stage.replaceChildren(
      el('div.cloze__card', [
        el('p.quiz__label', { text: 'Complete the sentence' }),
        sentenceSlot,
        el('p.cloze__translation', { text: question.translation }),
      ]),
      el('div.choices', buttons),
      explainSlot,
    );

    stage.__buttons = buttons;
    stage.__explain = explainSlot;
  }

  function choose(picked, buttons, sentenceSlot) {
    if (locked) return;
    locked = true;

    const question = questions[index];
    const isCorrect = !!picked.correct;

    if (isCorrect) {
      score += 1;
      if (bank) bank.addCoin();
    } else if (bank) {
      bank.disappoint();
    }

    sentenceSlot.replaceChildren(sentenceNode(question, true));
    tts.speak(question.sentence.replace('____', question.answer), { rate: 0.78 });

    for (const button of buttons) {
      button.disabled = true;
      const option = question.options.find((o) => o.hanzi === button.dataset.hanzi);
      const mark = button.querySelector('.choice__mark');
      if (option.correct) {
        button.classList.add('is-correct');
        mark.replaceChildren(icons.check());
      } else if (option.hanzi === picked.hanzi) {
        button.classList.add('is-wrong');
        mark.replaceChildren(icons.cross());
      }
    }

    // Every option's reasoning, correct answer first.
    const ordered = [
      ...question.options.filter((o) => o.correct),
      ...question.options.filter((o) => !o.correct),
    ];

    stage.__explain.replaceChildren(
      el(`div.feedback.feedback--${isCorrect ? 'ok' : 'bad'}`, [
        el('span.feedback__icon', isCorrect ? icons.check() : icons.cross()),
        el('span', {
          text: isCorrect
            ? 'Correct — a coin for the cat.'
            : `Not this time. The answer is ${question.answer}.`,
        }),
      ]),
      el('div.explain-list', [
        el('h3.explain-list__title', { text: 'Why each option does or does not fit' }),
        ...ordered.map((option) => el(
          `div.explain-row${option.correct ? '.explain-row--ok' : ''}`
          + `${!option.correct && option.hanzi === picked.hanzi ? '.explain-row--picked' : ''}`,
          [
            el('span.explain-row__mark', option.correct ? icons.check() : icons.cross()),
            el('div.explain-row__body', [
              el('span.explain-row__word', [
                el('span.cn', { text: option.hanzi }),
                el('span.explain-row__pinyin', { text: option.pinyin }),
              ]),
              el('p.explain-row__why', { text: option.why }),
            ]),
          ],
        )),
      ]),
      el('div.btn-row.btn-row--center', [
        el('button.btn.btn--primary', {
          type: 'button',
          text: index === total - 1 ? 'See results' : 'Next sentence',
          onClick: nextQuestion,
        }),
      ]),
    );

    hud.update(index, score);
    stage.__explain.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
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

    bank = createCatBank({ total });
    bankSlot.replaceChildren(bank.node);

    clear(container);
    container.appendChild(el('div.screen.screen--stage', [
      el('div.stage-head', [hud.node]),
      el('div.cat-bank-wrap', [
        bankSlot,
        el('p.cat-bank__count', { text: `0 / ${total} coins` }),
      ]),
      stage,
    ]));

    stage.__countLabel = container.querySelector('.cat-bank__count');
    renderQuestion();
  }

  function finish() {
    if (finished) return;
    finished = true;
    tts.cancel();
    hud.complete();

    recordChallenge(lesson.id, 'practice1', { score, maxScore: total });

    const finalBank = createCatBank({ total });
    finalBank.setCount(score);

    renderResults(container, {
      lessonId: lesson.id,
      score,
      maxScore: total,
      stats: [{ value: `${score}`, label: score === 1 ? 'coin earned' : 'coins earned' }],
      detail: el('div.results__art', finalBank.node),
      onRetry: begin,
      nextPath: `/lesson/${lesson.id}/practice/2`,
      nextLabel: 'Next: Story Builder',
    });
  }

  // Keep the coin counter in sync with the score.
  const syncCount = () => {
    if (stage.__countLabel) {
      stage.__countLabel.textContent = `${score} / ${total} coins`;
    }
  };
  const originalUpdate = hud.update;
  hud.update = (...args) => {
    originalUpdate(...args);
    syncCount();
  };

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
      tts.cancel();
      for (const dispose of disposers) dispose();
    },
  };
}
