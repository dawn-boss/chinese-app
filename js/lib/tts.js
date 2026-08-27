/**
 * tts.js — speechSynthesis wrapper for Mandarin.
 *
 * Voices load asynchronously in most browsers, so `ready()` resolves once the
 * list is populated (or a short timeout elapses). If no Chinese voice exists on
 * the machine the module reports `hasVoice() === false` and callers fall back to
 * showing pinyin instead of speaking.
 */

import { isAudioEnabled } from '../state.js';

const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;

let voice = null;
let readyPromise = null;
let noticeShown = false;

/** True when the browser exposes the Web Speech synthesis API at all. */
export const isSupported = () => !!synth;

function pickVoice() {
  if (!synth) return null;
  const voices = synth.getVoices() || [];
  if (!voices.length) return null;

  // Prefer mainland Mandarin, then any Chinese variant.
  return (
    voices.find((v) => /^zh[-_]CN$/i.test(v.lang))
    || voices.find((v) => /^zh[-_](Hans|SG)/i.test(v.lang))
    || voices.find((v) => /^zh/i.test(v.lang))
    || voices.find((v) => /chinese|mandarin|putonghua/i.test(v.name))
    || null
  );
}

/** Resolve once voices are available (or we give up waiting). */
export function ready() {
  if (readyPromise) return readyPromise;

  readyPromise = new Promise((resolve) => {
    if (!synth) {
      resolve(false);
      return;
    }

    voice = pickVoice();
    if (voice) {
      resolve(true);
      return;
    }

    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      synth.removeEventListener('voiceschanged', onVoices);
      clearTimeout(timeout);
      voice = pickVoice();
      resolve(!!voice);
    };

    const onVoices = () => {
      voice = pickVoice();
      if (voice) finish();
    };

    synth.addEventListener('voiceschanged', onVoices);
    // Some browsers only populate the list after the first getVoices() call.
    synth.getVoices();
    const timeout = setTimeout(finish, 1200);
  });

  return readyPromise;
}

/** True when a usable Chinese voice was found. Call after `ready()`. */
export const hasVoice = () => !!voice;

/** The chosen voice's display name, for diagnostics. */
export const voiceName = () => (voice ? `${voice.name} (${voice.lang})` : null);

/**
 * Speak Chinese text.
 * @param {string} text
 * @param {{rate?: number, onStart?: Function, onEnd?: Function}} options
 * @returns {boolean} whether speech was actually started
 */
export function speak(text, { rate = 0.85, onStart, onEnd } = {}) {
  if (!synth || !text || !isAudioEnabled()) {
    if (onEnd) onEnd();
    return false;
  }

  try {
    synth.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = voice ? voice.lang : 'zh-CN';
    if (voice) utterance.voice = voice;
    utterance.rate = rate;
    utterance.pitch = 1;
    utterance.volume = 1;

    if (onStart) utterance.addEventListener('start', onStart);
    if (onEnd) {
      utterance.addEventListener('end', onEnd);
      utterance.addEventListener('error', onEnd);
    }

    synth.speak(utterance);
    return true;
  } catch (err) {
    console.warn('Speech synthesis failed:', err);
    if (onEnd) onEnd();
    return false;
  }
}

/** Stop anything currently being spoken. */
export function cancel() {
  if (!synth) return;
  try {
    synth.cancel();
  } catch { /* nothing useful to do */ }
}

/**
 * One-time "no Chinese voice" notice. Returns the message the first time it is
 * warranted, then null on every later call, so screens can toast it once.
 */
export function takeMissingVoiceNotice() {
  if (noticeShown || !isSupported() || hasVoice()) return null;
  noticeShown = true;
  return 'No Chinese voice is installed in this browser — pinyin is shown instead of audio.';
}
