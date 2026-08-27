/**
 * ui.js — toast and modal helpers shared by every screen.
 */

import { el, clear, on, icons } from './dom.js';

const toastStack = () => document.getElementById('toast-stack');
const modalRoot = () => document.getElementById('modal-root');

/** Show a transient message at the bottom of the screen. */
export function toast(message, { duration = 2600 } = {}) {
  const stack = toastStack();
  if (!stack) return () => {};

  const node = el('div.toast', { role: 'status', text: message });
  stack.appendChild(node);

  const dismiss = () => {
    if (!node.isConnected) return;
    node.classList.add('is-leaving');
    setTimeout(() => node.remove(), 260);
  };

  const timer = setTimeout(dismiss, duration);
  return () => {
    clearTimeout(timer);
    dismiss();
  };
}

/**
 * Open a modal dialog.
 *
 * @param {{
 *   title: string, body?: Node|string, icon?: Node,
 *   list?: string[], actions: Array<{label: string, variant?: string, onClick?: Function, close?: boolean}>,
 *   onClose?: Function
 * }} options
 * @returns {{close: Function}}
 */
export function openModal({ title, body, icon, list, actions = [], onClose }) {
  const root = modalRoot();
  if (!root) return { close: () => {} };

  clear(root);

  const previouslyFocused = document.activeElement;
  const disposers = [];

  const dialog = el('div.modal', {
    role: 'dialog',
    'aria-modal': 'true',
    'aria-labelledby': 'modal-title',
  });

  if (icon) dialog.appendChild(el('div.modal__icon', icon));
  dialog.appendChild(el('h2.modal__title', { id: 'modal-title', text: title }));

  if (body) {
    dialog.appendChild(
      body instanceof Node ? el('div.modal__body', body) : el('p.modal__body', { text: body }),
    );
  }

  if (list && list.length) {
    dialog.appendChild(el('ul.modal__list', list.map((item) =>
      el('li', [icons.check(), el('span', { text: item })]),
    )));
  }

  const close = () => {
    for (const dispose of disposers) dispose();
    clear(root);
    if (previouslyFocused && previouslyFocused.focus) previouslyFocused.focus();
    if (onClose) onClose();
  };

  const actionRow = el('div.modal__actions');
  const buttons = actions.map((action) => {
    const button = el(`button.btn.btn--${action.variant || 'ghost'}`, {
      type: 'button',
      text: action.label,
      onClick: () => {
        if (action.onClick) action.onClick();
        if (action.close !== false) close();
      },
    });
    actionRow.appendChild(button);
    return button;
  });
  dialog.appendChild(actionRow);

  const backdrop = el('div.modal-backdrop', dialog);
  disposers.push(on(backdrop, 'click', (event) => {
    if (event.target === backdrop) close();
  }));

  disposers.push(on(document, 'keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }
    // Trap focus inside the dialog.
    if (event.key === 'Tab') {
      const focusable = dialog.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  }));

  root.appendChild(backdrop);
  if (buttons.length) buttons[0].focus();

  return { close };
}

/** The premium upsell shown when a locked lesson is tapped. */
export function openPremiumModal(lesson) {
  return openModal({
    icon: icons.lock(30),
    title: `${lesson.title} is locked`,
    body: `${lesson.subtitle} Unlock the full course to open lessons 2 through 10.`,
    list: [
      '9 more lessons, 90 more words',
      'All six challenges in every lesson',
      'Native audio for every word and example',
      'Progress synced across your devices',
    ],
    actions: [
      { label: 'See premium plans', variant: 'primary', onClick: () => toast('Premium plans are not available in this demo.') },
      { label: 'Maybe later', variant: 'quiet' },
    ],
  });
}

/**
 * Standard challenge header: counter, progress bar, optional score.
 * Returns { node, update(index, total, score) }.
 */
export function createHud({ label, total, showScore = false, extra }) {
  const counter = el('span', { text: `${label} 1 / ${total}` });
  const score = el('span.hud__score');
  const fill = el('div.progress-track__fill', { style: { width: '0%' } });

  const node = el('div.hud', [
    el('div.hud__progress', [
      el('div.hud__counter', [counter, showScore ? score : null]),
      el('div.progress-track', { role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(total) }, fill),
    ]),
    extra || null,
  ]);

  const track = node.querySelector('.progress-track');

  return {
    node,
    update(index, currentScore) {
      const shown = Math.min(index + 1, total);
      counter.textContent = `${label} ${shown} / ${total}`;
      fill.style.width = `${(index / total) * 100}%`;
      track.setAttribute('aria-valuenow', String(index));
      if (showScore && currentScore != null) {
        score.textContent = `Score ${currentScore}`;
      }
    },
    complete() {
      fill.style.width = '100%';
      track.setAttribute('aria-valuenow', String(total));
    },
  };
}
