/**
 * match.js — grading free-text answers.
 *
 * Learners type English meanings, so grading has to survive casing, spacing,
 * punctuation, articles and small typos without accepting anything vaguely
 * similar. Rules, in order:
 *   1. exact match after normalization
 *   2. match after stripping leading articles and a leading "to " on verbs
 *   3. Levenshtein distance within a length-scaled budget (typo tolerance)
 */

/** Lowercase, strip punctuation, collapse whitespace. */
export function normalize(text) {
  return String(text ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')      // drop combining accents (pinyin tones)
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')    // punctuation -> space
    .replace(/\s+/g, ' ')
    .trim();
}

/** Remove leading articles and the infinitive "to". */
function stripLeaders(text) {
  return text.replace(/^(?:the|a|an|to)\s+/i, '').trim();
}

/** Classic Levenshtein distance with a two-row buffer. */
export function editDistance(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  let current = new Array(b.length + 1);

  for (let i = 1; i <= a.length; i++) {
    current[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      current[j] = Math.min(
        current[j - 1] + 1,      // insertion
        previous[j] + 1,         // deletion
        previous[j - 1] + cost,  // substitution
      );
    }
    [previous, current] = [current, previous];
  }

  return previous[b.length];
}

/** How many character edits we forgive for a target of this length. */
function typoBudget(length) {
  if (length <= 3) return 0;   // short words must be exact
  if (length <= 6) return 1;
  if (length <= 12) return 2;
  return 3;
}

/**
 * Grade an answer against a word's accepted answers.
 *
 * @param {string} input what the learner typed
 * @param {{meaning: string, accepts?: string[]}} word
 * @returns {{correct: boolean, close: boolean, matched: string|null}}
 *          `close` is true when the answer only passed on typo tolerance.
 */
export function gradeAnswer(input, word) {
  const typed = normalize(input);
  if (!typed) return { correct: false, close: false, matched: null };

  const candidates = new Set();
  for (const value of [word.meaning, ...(word.accepts || [])]) {
    const base = normalize(value);
    if (!base) continue;
    candidates.add(base);
    candidates.add(stripLeaders(base));
    // Multi-sense glosses ("precious, valuable") accept either sense alone.
    for (const piece of base.split(/\s*(?:,|\/|;| or )\s*/)) {
      const trimmed = stripLeaders(normalize(piece));
      if (trimmed.length > 2) candidates.add(trimmed);
    }
  }
  candidates.delete('');

  const typedBare = stripLeaders(typed);

  // 1 & 2 — exact, then article-stripped.
  for (const candidate of candidates) {
    if (typed === candidate || typedBare === candidate) {
      return { correct: true, close: false, matched: candidate };
    }
  }

  // 3 — typo tolerance.
  for (const candidate of candidates) {
    const budget = typoBudget(candidate.length);
    if (budget === 0) continue;
    const distance = Math.min(
      editDistance(typed, candidate),
      editDistance(typedBare, candidate),
    );
    if (distance <= budget) {
      return { correct: true, close: true, matched: candidate };
    }
  }

  return { correct: false, close: false, matched: null };
}

/**
 * Grade typed Chinese. Characters are unambiguous, so this only tolerates
 * surrounding whitespace and full-width punctuation.
 */
export function gradeHanzi(input, expected) {
  const clean = (text) =>
    String(text ?? '')
      .replace(/[\s　]/g, '')
      .replace(/[，。、！？；：""''（）]/g, '');
  return clean(input) === clean(expected) && clean(input).length > 0;
}
