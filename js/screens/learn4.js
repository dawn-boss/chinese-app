/**
 * learn4.js — Runner Game.
 *
 * A word is spoken; an obstacle rolls toward the cat. Type the Chinese
 * characters (or tap them from the character bank) before it arrives and the
 * cat leaps over. Miss, and it is a hit. Three hits ends the run.
 *
 * The character bank exists because typing hanzi needs an IME. Typing is
 * always accepted; the bank is the equivalent path for anyone without one.
 */

import { el, icons, clear, on, shuffle, setChildren, prefersReducedMotion } from '../lib/dom.js';
import { getPlayableLesson } from '../data/lessons.js';
import { gradeHanzi } from '../lib/match.js';
import { createRunnerCat } from '../art/cat.js';
import { recordChallenge, isAudioEnabled } from '../state.js';
import { navigate } from '../router.js';
import { renderResults } from './results.js';
import { toast } from '../lib/ui.js';
import * as tts from '../lib/tts.js';

const MAX_HITS = 3;
const START_TRAVEL_MS = 9000;   // time an obstacle takes to reach the cat
const MIN_TRAVEL_MS = 4800;
const SPEEDUP_PER_ROUND = 260;  // ms shaved off each round
const JUMP_MS = 620;

/** Decoy characters mixed into the bank so it is not a giveaway. */
const DECOY_CHARS = ['东', '西', '南', '北', '车', '心', '手', '文', '生', '好', '本', '国', '中', '大'];

export function mount(container, params) {
  const lesson = getPlayableLesson(params.lessonId);
  if (!lesson) {
    navigate('/', { replace: true });
    return {};
  }

  /* ---------- run state ---------- */

  let queue = [];
  let word = null;
  let hits = 0;
  let cleared = 0;
  let round = 0;
  let answered = false;      // current obstacle already dealt with
  let running = false;
  let finished = false;
  let rafId = null;
  let roundStart = 0;
  let travelMs = START_TRAVEL_MS;
  let jumpTimer = null;
  const missedWords = [];
  const disposers = [];

  const cat = createRunnerCat();
  const track = el('div.runner__track');
  const obstacleLayer = el('div.runner__obstacles');
  const heartsSlot = el('div.runner__hearts');
  const scoreSlot = el('div.runner__score');
  const promptSlot = el('div.runner__prompt');
  const bankSlot = el('div.char-bank');
  const flashSlot = el('div.runner__flash');

  let obstacleNode = null;

  const input = el('input.input.input--cn.runner__input', {
    type: 'text',
    placeholder: '输入汉字…',
    autocomplete: 'off',
    autocapitalize: 'off',
    spellcheck: false,
    'aria-label': 'Type the word you hear, in Chinese characters',
  });

  /* ---------- intro ---------- */

  function renderIntro() {
    clear(container);

    const demoCat = createRunnerCat();

    container.appendChild(el('div.screen.screen--stage.intro', [
      el('div.intro__art.intro__art--runner', [
        el('div.runner__demo', [demoCat.node, el('div.runner__demo-rock')]),
      ]),
      el('h1.intro__title', { text: 'Runner Game' }),
      el('p.intro__text', {
        text: 'Listen to each word and enter its characters before the obstacle reaches the '
            + 'cat. Get it in time and the cat jumps clear. Three hits and the run is over.',
      }),
      el('ul.intro__points', [
        el('li', { text: 'Words come from this lesson in random order' }),
        el('li', { text: 'Type the characters, or tap them from the bank below' }),
        el('li', { text: 'Three misses ends the run — the obstacles speed up as you go' }),
      ]),
      el('p.intro__caveat', {
        text: 'Typing Chinese needs an IME installed. If you do not have one, use the character '
            + 'bank — it works exactly the same.',
      }),
      el('div.btn-row.btn-row--center', [
        el('button.btn.btn--primary.btn--lg', { type: 'button', text: 'Start running', onClick: begin }),
      ]),
    ]));
  }

  /* ---------- HUD ---------- */

  function renderHearts() {
    heartsSlot.replaceChildren(
      ...Array.from({ length: MAX_HITS }, (_, i) => el(
        `span.heart${i < MAX_HITS - hits ? '' : '.is-lost'}`,
        { 'aria-hidden': 'true' },
        '♥',
      )),
      el('span.visually-hidden', { text: `${MAX_HITS - hits} lives remaining` }),
    );
    scoreSlot.textContent = `${cleared} cleared`;
  }

  /* ---------- character bank ---------- */

  function renderBank() {
    const needed = Array.from(word.hanzi);
    // Pad with decoys so the answer is not simply "tap every tile".
    const decoyCount = Math.max(3, 7 - needed.length);
    const decoys = shuffle(DECOY_CHARS.filter((c) => !needed.includes(c))).slice(0, decoyCount);
    const tiles = shuffle([...needed, ...decoys]);

    bankSlot.replaceChildren(
      el('p.char-bank__label', { text: 'No Chinese keyboard? Tap the characters in order.' }),
      el('div.char-bank__tiles', tiles.map((char) => el('button.char-tile.cn', {
        type: 'button',
        text: char,
        'aria-label': `Add character ${char}`,
        onClick: () => {
          if (answered || !running) return;
          input.value += char;
          checkAnswer(false);
        },
      }))),
      el('div.char-bank__actions', [
        el('button.btn.btn--quiet', {
          type: 'button',
          text: 'Backspace',
          onClick: () => {
            input.value = Array.from(input.value).slice(0, -1).join('');
          },
        }),
        el('button.btn.btn--quiet', {
          type: 'button',
          text: 'Clear',
          onClick: () => { input.value = ''; },
        }),
      ]),
    );
  }

  /* ---------- round lifecycle ---------- */

  function nextRound() {
    if (!running || finished) return;

    if (!queue.length) queue = shuffle(lesson.vocab);
    word = queue.shift();
    answered = false;
    round += 1;
    travelMs = Math.max(MIN_TRAVEL_MS, START_TRAVEL_MS - (round - 1) * SPEEDUP_PER_ROUND);

    input.value = '';
    input.disabled = false;
    input.classList.remove('is-ok', 'is-bad');

    // Audio is the intended prompt. Without a Chinese voice installed the
    // learner would have nothing to go on, so fall back to showing the pinyin.
    tts.speak(word.hanzi, { rate: 0.85 });
    const audible = tts.isSupported() && tts.hasVoice() && isAudioEnabled();

    setChildren(promptSlot, [
      audible
        ? el('button.speak-btn.runner__replay', {
            type: 'button',
            'aria-label': 'Replay the word',
            onClick: () => tts.speak(word.hanzi, { rate: 0.85 }),
          }, icons.speaker())
        : null,
      el('div.runner__prompt-body', [
        el('span.runner__prompt-label', { text: audible ? 'Listen and type' : 'Type this word' }),
        el('span.runner__prompt-hint', audible
          ? [el('span', { text: word.meaning })]
          : [
              el('span.pinyin.runner__prompt-pinyin', { text: word.pinyin }),
              el('span', { text: ` — ${word.meaning}` }),
            ]),
      ]),
    ]);

    renderBank();
    spawnObstacle();
    roundStart = performance.now();
    input.focus();
  }

  function spawnObstacle() {
    if (obstacleNode) obstacleNode.remove();
    obstacleNode = el('div.obstacle', { 'aria-hidden': 'true' }, [
      el('span.obstacle__rock'),
    ]);
    obstacleLayer.appendChild(obstacleNode);
  }

  function loop(now) {
    if (!running) return;

    const elapsed = now - roundStart;
    const progress = Math.min(1, elapsed / travelMs);

    if (obstacleNode) {
      // Travel from the right edge to the cat's position.
      obstacleNode.style.transform = `translateX(${(1 - progress) * 100}%)`;
    }

    if (progress >= 1) {
      resolveRound(false);
      return;
    }

    rafId = requestAnimationFrame(loop);
  }

  /** Grade the current buffer. `explicit` = the learner pressed Enter. */
  function checkAnswer(explicit) {
    if (answered || !running) return;
    const typed = input.value.trim();
    if (!typed) return;

    if (gradeHanzi(typed, word.hanzi)) {
      resolveRound(true);
      return;
    }

    // Only an explicit submit counts as a wrong answer; tapping tiles mid-word
    // must not punish a partially built answer.
    if (explicit) {
      input.classList.add('is-bad');
      setTimeout(() => input.classList.remove('is-bad'), 400);
      resolveRound(false);
    }
  }

  function resolveRound(success) {
    if (answered) return;
    answered = true;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;

    input.disabled = true;

    if (success) {
      cleared += 1;
      input.classList.add('is-ok');
      jump();
      flash('ok', `${word.hanzi} — ${word.meaning}`);
      if (obstacleNode) obstacleNode.classList.add('is-cleared');
    } else {
      hits += 1;
      missedWords.push(word);
      cat.flashHit();
      track.classList.add('shake');
      setTimeout(() => track.classList.remove('shake'), 460);
      flash('bad', `${word.hanzi} (${word.pinyin}) — ${word.meaning}`);
      if (obstacleNode) obstacleNode.classList.add('is-hit');
    }

    renderHearts();

    if (hits >= MAX_HITS) {
      setTimeout(finish, 1100);
      return;
    }

    setTimeout(() => {
      if (obstacleNode) {
        obstacleNode.remove();
        obstacleNode = null;
      }
      nextRound();
      rafId = requestAnimationFrame(loop);
    }, success ? 850 : 1400);
  }

  function jump() {
    cat.setJumping(true);
    clearTimeout(jumpTimer);
    jumpTimer = setTimeout(() => cat.setJumping(false), prefersReducedMotion() ? 60 : JUMP_MS);
  }

  function flash(kind, message) {
    flashSlot.replaceChildren(el(`div.feedback.feedback--${kind}`, [
      el('span.feedback__icon', kind === 'ok' ? icons.check() : icons.cross()),
      el('span', { text: message }),
    ]));
    clearTimeout(flashSlot.__timer);
    flashSlot.__timer = setTimeout(() => flashSlot.replaceChildren(), 2000);
  }

  /* ---------- flow ---------- */

  function begin() {
    tts.ready().then(() => {
      const notice = tts.takeMissingVoiceNotice();
      if (notice) toast(notice, { duration: 4600 });
    });

    queue = shuffle(lesson.vocab);
    hits = 0;
    cleared = 0;
    round = 0;
    finished = false;
    running = true;
    missedWords.length = 0;

    clear(container);
    track.replaceChildren(
      el('div.runner__sky'),
      obstacleLayer,
      el('div.runner__ground'),
      cat.node,
    );

    container.appendChild(el('div.screen.screen--stage.runner', [
      el('div.runner__hud', [heartsSlot, scoreSlot]),
      track,
      flashSlot,
      promptSlot,
      el('div.runner__entry', [
        input,
        el('button.btn.btn--primary', {
          type: 'button', text: 'Enter', onClick: () => checkAnswer(true),
        }),
      ]),
      bankSlot,
    ]));

    renderHearts();
    nextRound();
    rafId = requestAnimationFrame(loop);
  }

  function finish() {
    if (finished) return;
    finished = true;
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    clearTimeout(jumpTimer);
    tts.cancel();

    recordChallenge(lesson.id, 'learn4', { score: cleared, maxScore: Math.max(cleared, 10) });

    const unique = [...new Map(missedWords.map((w) => [w.id, w])).values()];
    const detail = unique.length
      ? el('div.results__review', [
          el('h3.results__review-title', { text: 'Words that got you' }),
          el('ul.results__review-list', unique.map((w) =>
            el('li.results__review-item', [
              el('span.cn', { text: w.hanzi }),
              el('span.pinyin', { text: w.pinyin }),
              el('span', { text: w.meaning }),
            ]),
          )),
        ])
      : null;

    renderResults(container, {
      lessonId: lesson.id,
      title: cleared === 0 ? 'Out of lives' : `${cleared} obstacles cleared`,
      stats: [
        { value: String(cleared), label: 'obstacles cleared' },
        { value: String(round), label: 'words heard' },
      ],
      detail,
      onRetry: begin,
      nextPath: `/lesson/${lesson.id}/practice/1`,
      nextLabel: 'Next: Fill the Gap',
    });
  }

  /* ---------- input wiring ---------- */

  disposers.push(on(input, 'keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      checkAnswer(true);
    }
  }));

  // An IME composing 保安 fires input events per keystroke; grade only on the
  // committed text, and auto-accept as soon as it matches.
  disposers.push(on(input, 'input', (event) => {
    if (event.isComposing) return;
    checkAnswer(false);
  }));

  disposers.push(on(input, 'compositionend', () => checkAnswer(false)));

  // Pause the run if the tab goes away, so the learner does not lose lives.
  disposers.push(on(document, 'visibilitychange', () => {
    if (!running || finished) return;
    if (document.hidden) {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
      tts.cancel();
    } else if (!answered) {
      // Restart the current obstacle rather than resuming mid-flight.
      roundStart = performance.now();
      rafId = requestAnimationFrame(loop);
    }
  }));

  renderIntro();

  return {
    unmount() {
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
      clearTimeout(jumpTimer);
      clearTimeout(flashSlot.__timer);
      tts.cancel();
      for (const dispose of disposers) dispose();
    },
  };
}
