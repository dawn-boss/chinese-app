/**
 * lessons.js — the lesson registry.
 *
 * Lesson 1 is authored and unlocked. Lessons 2-10 exist only as locked tiles on
 * the homepage: they carry a title and theme for the premium upsell but no
 * vocabulary, quiz or story content.
 */

import lesson1 from './lesson1.js';

/** Titles for the locked premium lessons shown on the homepage grid. */
const lockedLessons = [
  { id: 2,  title: 'Travel & Transport',    subtitle: 'Getting around a Chinese city.' },
  { id: 3,  title: 'Food & Ordering',       subtitle: 'Menus, flavours and paying up.' },
  { id: 4,  title: 'Work & Office',         subtitle: 'Meetings, emails and deadlines.' },
  { id: 5,  title: 'Health & Body',         subtitle: 'At the clinic and the pharmacy.' },
  { id: 6,  title: 'Home & Neighbourhood',  subtitle: 'Rooms, repairs and neighbours.' },
  { id: 7,  title: 'Study & School',        subtitle: 'Classes, exams and campus life.' },
  { id: 8,  title: 'Weather & Seasons',     subtitle: 'Forecasts and small talk.' },
  { id: 9,  title: 'Shopping & Money',      subtitle: 'Bargaining, sizes and refunds.' },
  { id: 10, title: 'Festivals & Customs',   subtitle: 'Holidays and traditions.' },
];

export const lessons = [
  { ...lesson1, locked: false },
  ...lockedLessons.map((lesson) => ({
    ...lesson,
    locked: true,
    vocab: [],
    mcQuestions: [],
    clozeQuestions: [],
    story: null,
  })),
];

/** Look up a lesson by id. Returns undefined for unknown ids. */
export function getLesson(id) {
  const numeric = Number(id);
  return lessons.find((lesson) => lesson.id === numeric);
}

/** Look up an unlocked, fully authored lesson. Returns null otherwise. */
export function getPlayableLesson(id) {
  const lesson = getLesson(id);
  return lesson && !lesson.locked ? lesson : null;
}

/**
 * The six challenges every unlocked lesson exposes, in menu order.
 * `id` matches the keys used by state.js.
 */
export const challenges = [
  {
    id: 'learn1',
    track: 'Learn',
    n: 1,
    path: (lessonId) => `/lesson/${lessonId}/learn/1`,
    title: 'Flash Preview',
    blurb: 'Six seconds per card. Watch, listen, absorb all ten words.',
    icon: 'timer',
  },
  {
    id: 'learn2',
    track: 'Learn',
    n: 2,
    path: (lessonId) => `/lesson/${lessonId}/learn/2`,
    title: 'Recall & Swipe',
    blurb: 'Type the meaning against the clock, then swipe to mark what stuck.',
    icon: 'keyboard',
  },
  {
    id: 'learn3',
    track: 'Learn',
    n: 3,
    path: (lessonId) => `/lesson/${lessonId}/learn/3`,
    title: 'Multiple Choice',
    blurb: 'Ten questions matching characters to meanings, and back again.',
    icon: 'list',
  },
  {
    id: 'learn4',
    track: 'Learn',
    n: 4,
    path: (lessonId) => `/lesson/${lessonId}/learn/4`,
    title: 'Runner Game',
    blurb: 'Hear a word, type the characters, and leap the obstacle. Three hits and you are out.',
    icon: 'game',
  },
  {
    id: 'practice1',
    track: 'Practice',
    n: 1,
    path: (lessonId) => `/lesson/${lessonId}/practice/1`,
    title: 'Fill the Gap',
    blurb: 'Choose the right word and feed the cat a coin for every hit.',
    icon: 'coin',
  },
  {
    id: 'practice2',
    track: 'Practice',
    n: 2,
    path: (lessonId) => `/lesson/${lessonId}/practice/2`,
    title: 'Story Builder',
    blurb: 'Complete the story to build the cat a house, one wall at a time.',
    icon: 'house',
  },
];

export const getChallengeMeta = (id) => challenges.find((c) => c.id === id);
