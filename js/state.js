/**
 * state.js — progress model persisted to localStorage.
 *
 * Shape:
 * {
 *   version: 1,
 *   audioEnabled: true,
 *   lessons: {
 *     "1": {
 *       challenges: {
 *         "learn1": { completed: true, bestScore: 10, maxScore: 10, lastPlayed: 172... }
 *       }
 *     }
 *   }
 * }
 *
 * Storage can be unavailable (private mode, blocked site data). Every access is
 * guarded; on failure the app keeps a purely in-memory copy for the session.
 */

const STORAGE_KEY = 'chinese-app:v1';
const VERSION = 1;

/** Challenge ids in display order — also the denominator for lesson progress. */
export const CHALLENGE_IDS = ['learn1', 'learn2', 'learn3', 'learn4', 'practice1', 'practice2'];

let storageWorks = true;
let data = load();
const listeners = new Set();

function blank() {
  return { version: VERSION, audioEnabled: true, lessons: {} };
}

function load() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return blank();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || parsed.version !== VERSION) return blank();
    return {
      version: VERSION,
      audioEnabled: parsed.audioEnabled !== false,
      lessons: parsed.lessons && typeof parsed.lessons === 'object' ? parsed.lessons : {},
    };
  } catch (err) {
    storageWorks = false;
    console.warn('Progress storage unavailable; running in memory only.', err);
    return blank();
  }
}

function persist() {
  if (!storageWorks) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    storageWorks = false;
    console.warn('Could not save progress; continuing in memory only.', err);
  }
}

function emit() {
  for (const fn of listeners) {
    try {
      fn(data);
    } catch (err) {
      console.error('State listener failed:', err);
    }
  }
}

/** Subscribe to state changes. Returns an unsubscribe function. */
export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** True when progress is actually being written to disk. */
export const isPersistent = () => storageWorks;

/* ---------- lessons ---------- */

function lessonBucket(lessonId) {
  const key = String(lessonId);
  if (!data.lessons[key]) data.lessons[key] = { challenges: {} };
  if (!data.lessons[key].challenges) data.lessons[key].challenges = {};
  return data.lessons[key];
}

/** Read one challenge record. Always returns an object. */
export function getChallenge(lessonId, challengeId) {
  const bucket = data.lessons[String(lessonId)];
  const record = bucket && bucket.challenges ? bucket.challenges[challengeId] : null;
  return record || { completed: false, bestScore: 0, maxScore: 0, lastPlayed: 0 };
}

/**
 * Record a finished challenge run. Best score only ever moves up, but the run
 * is always stamped as completed and time-stamped.
 */
export function recordChallenge(lessonId, challengeId, { score = 0, maxScore = 0 } = {}) {
  const bucket = lessonBucket(lessonId);
  const previous = bucket.challenges[challengeId] || { bestScore: 0, maxScore: 0 };

  bucket.challenges[challengeId] = {
    completed: true,
    bestScore: Math.max(previous.bestScore || 0, score),
    maxScore: Math.max(previous.maxScore || 0, maxScore),
    lastPlayed: Date.now(),
  };

  persist();
  emit();
  return bucket.challenges[challengeId];
}

/** How many of a lesson's challenges have been completed. */
export function lessonProgress(lessonId) {
  const bucket = data.lessons[String(lessonId)];
  const challenges = bucket && bucket.challenges ? bucket.challenges : {};
  const done = CHALLENGE_IDS.filter((id) => challenges[id] && challenges[id].completed).length;
  return { done, total: CHALLENGE_IDS.length, ratio: done / CHALLENGE_IDS.length };
}

/* ---------- settings ---------- */

export const isAudioEnabled = () => data.audioEnabled !== false;

export function setAudioEnabled(enabled) {
  data.audioEnabled = !!enabled;
  persist();
  emit();
  return data.audioEnabled;
}

/* ---------- reset ---------- */

export function resetAll() {
  data = blank();
  if (storageWorks) {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch { /* already degraded; nothing more to do */ }
  }
  emit();
}
