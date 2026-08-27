# Hanzi Garden

A Chinese vocabulary learning app built with plain HTML, CSS and JavaScript.
No backend, no database, no build step — progress lives in `localStorage`.

## Running it

The app uses ES modules, which browsers refuse to load over `file://`. Serve it
over HTTP:

```bash
cd chinese-app
python -m http.server 8000     # or: npx serve .
```

Then open <http://localhost:8000>.

## What's in it

Ten lessons on the homepage. **Lesson 1 is fully authored**; lessons 2–10 are
locked premium tiles with no content behind them.

Lesson 1 contains six challenges over the same ten words:

| Challenge | What it does |
|---|---|
| **Learn 1 — Flash Preview** | 10 cards, 6 seconds each, auto-advancing, spoken on arrival |
| **Learn 2 — Recall & Swipe** | Type the meaning in 10s, then the card flips to study and you swipe left (not yet) or right (got it) |
| **Learn 3 — Multiple Choice** | 10 questions, character→meaning and meaning→character |
| **Learn 4 — Runner Game** | Hear a word, enter its characters before the obstacle hits. 3 hits ends the run |
| **Practice 1 — Fill the Gap** | 5 cloze sentences; every option's reasoning is shown. Correct answers drop a coin in the cat's jar |
| **Practice 2 — Story Builder** | A 101-character story with 6 gaps. Correct fills build the cat's house; mistakes knock a piece off |

## Notes on the design

**Audio** uses the browser's `speechSynthesis` with a `zh-CN` voice. Voice
availability varies by OS and browser — if no Chinese voice is installed, the
app says so once and the runner game shows pinyin instead of speaking. Audio can
be muted from the header menu.

**Typing Chinese** in the runner game needs an IME. Because many users will not
have one, every round also offers a character bank: tap the hanzi tiles in order
to build the word. Typing and tapping are graded identically.

**Answer grading** for the English meanings (`js/lib/match.js`) normalizes case,
whitespace, punctuation and leading articles, accepts a per-word list of
alternatives, and forgives typos within a length-scaled edit-distance budget —
so `guard`, `Security Guard` and `securty guard` all pass for 保安, while short
words must be exact.

## Layout

```
index.html
css/     tokens · layout · components · screens
js/
  main.js router.js state.js
  data/    lesson1.js (all Lesson 1 content) · lessons.js (registry)
  lib/     dom · tts · timer · match · swipe · ui
  screens/ home · lessonMenu · learn1-4 · practice1-2 · results
  art/     cat.js (SVG cat, coin jar, 6-stage house, runner cat)
```

Screens are ES modules exporting `mount(container, params)`; the hash router
unmounts the previous screen before mounting the next, so each screen disposes
its own timers and listeners.

## Adding a lesson

1. Author a `js/data/lessonN.js` alongside `lesson1.js` (same shape: `vocab`,
   `mcQuestions`, `clozeQuestions`, `story`).
2. Import it in `js/data/lessons.js` and move its entry out of `lockedLessons`.

`js/data/lessons.js` also holds the challenge registry, which is where a
per-lesson alternative to the runner game would be wired in.
