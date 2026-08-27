/**
 * swipe.js — pointer-drag swiping for the study card in Learn 2.
 *
 * Dragging left reveals a red X ("not memorized"), right a green check
 * ("memorized"). Arrow keys are wired as equivalents so the card is usable
 * without a pointer.
 */

import { on, prefersReducedMotion } from './dom.js';

const THRESHOLD = 96;   // px of travel that commits a swipe
const MAX_TILT = 12;    // deg of rotation at full travel

/**
 * Make an element swipeable.
 *
 * @param {HTMLElement} node the card
 * @param {{
 *   onSwipe: (direction: 'left'|'right') => void,
 *   onProgress?: (ratio: number, direction: 'left'|'right'|null) => void
 * }} handlers
 * @returns {{destroy: Function, trigger: Function}}
 */
export function makeSwipeable(node, { onSwipe, onProgress }) {
  let pointerId = null;
  let startX = 0;
  let startY = 0;
  let dx = 0;
  let locked = false;   // committed to a horizontal drag
  let released = false; // swipe already fired for this card

  const disposers = [];

  function report(delta) {
    const ratio = Math.min(1, Math.abs(delta) / THRESHOLD);
    const direction = delta === 0 ? null : delta < 0 ? 'left' : 'right';
    if (onProgress) onProgress(ratio, direction);
  }

  function paint(delta) {
    const tilt = (delta / THRESHOLD) * MAX_TILT;
    node.style.transform = `translateX(${delta}px) rotate(${Math.max(-MAX_TILT, Math.min(MAX_TILT, tilt))}deg)`;
  }

  function reset(animate = true) {
    node.style.transition = animate && !prefersReducedMotion()
      ? 'transform 0.28s cubic-bezier(0.34, 1.56, 0.64, 1)'
      : '';
    node.style.transform = '';
    report(0);
    if (animate) {
      setTimeout(() => { node.style.transition = ''; }, 300);
    }
  }

  function fly(direction, then) {
    const distance = direction === 'left' ? -window.innerWidth : window.innerWidth;
    const reduced = prefersReducedMotion();
    node.style.transition = reduced ? '' : 'transform 0.3s ease-in, opacity 0.3s ease-in';
    node.style.transform = `translateX(${distance}px) rotate(${direction === 'left' ? -MAX_TILT : MAX_TILT}deg)`;
    node.style.opacity = '0';
    if (reduced) {
      then();
    } else {
      setTimeout(then, 260);
    }
  }

  /** Fire a swipe programmatically (used by the arrow keys and the buttons). */
  function trigger(direction) {
    if (released) return;
    released = true;
    report(1);
    fly(direction, () => onSwipe(direction));
  }

  disposers.push(on(node, 'pointerdown', (event) => {
    if (released || pointerId !== null) return;
    // Let the learner select text / press buttons inside the card.
    if (event.target.closest('button, a, input, textarea')) return;

    pointerId = event.pointerId;
    startX = event.clientX;
    startY = event.clientY;
    dx = 0;
    locked = false;
    node.style.transition = '';
  }));

  disposers.push(on(node, 'pointermove', (event) => {
    if (event.pointerId !== pointerId) return;

    const deltaX = event.clientX - startX;
    const deltaY = event.clientY - startY;

    // Decide once whether this gesture is a horizontal swipe or a page scroll.
    if (!locked) {
      if (Math.abs(deltaX) < 8 && Math.abs(deltaY) < 8) return;
      if (Math.abs(deltaX) <= Math.abs(deltaY)) {
        pointerId = null;
        reset(false);
        return;
      }
      locked = true;
      node.setPointerCapture(event.pointerId);
    }

    event.preventDefault();
    dx = deltaX;
    paint(dx);
    report(dx);
  }));

  const finish = (event) => {
    if (event.pointerId !== pointerId) return;
    pointerId = null;

    if (!locked) return;
    locked = false;

    if (Math.abs(dx) >= THRESHOLD) {
      const direction = dx < 0 ? 'left' : 'right';
      released = true;
      fly(direction, () => onSwipe(direction));
    } else {
      reset(true);
    }
    dx = 0;
  };

  disposers.push(on(node, 'pointerup', finish));
  disposers.push(on(node, 'pointercancel', finish));

  return {
    trigger,
    destroy() {
      for (const dispose of disposers) dispose();
      node.style.transform = '';
      node.style.transition = '';
      node.style.opacity = '';
    },
  };
}

export const SWIPE_THRESHOLD = THRESHOLD;
