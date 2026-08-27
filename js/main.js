/**
 * main.js — boot: register routes, wire the persistent header.
 */

import * as router from './router.js';
import * as state from './state.js';
import * as tts from './lib/tts.js';
import { on } from './lib/dom.js';
import { toast, openModal } from './lib/ui.js';

/* ---------- routes ---------- */

router.route('/', () => import('./screens/home.js'));
router.route('/lesson/:lessonId', () => import('./screens/lessonMenu.js'));
router.route('/lesson/:lessonId/learn/1', () => import('./screens/learn1.js'));
router.route('/lesson/:lessonId/learn/2', () => import('./screens/learn2.js'));
router.route('/lesson/:lessonId/learn/3', () => import('./screens/learn3.js'));
router.route('/lesson/:lessonId/learn/4', () => import('./screens/learn4.js'));
router.route('/lesson/:lessonId/practice/1', () => import('./screens/practice1.js'));
router.route('/lesson/:lessonId/practice/2', () => import('./screens/practice2.js'));

/* ---------- header ---------- */

const backBtn = document.getElementById('header-back');
const menuBtn = document.getElementById('header-menu-btn');
const menu = document.getElementById('header-menu');
const resetBtn = document.getElementById('menu-reset');
const audioBtn = document.getElementById('menu-audio');

function setMenuOpen(open) {
  menu.hidden = !open;
  menuBtn.setAttribute('aria-expanded', String(open));
}

function refreshAudioLabel() {
  audioBtn.textContent = `Audio: ${state.isAudioEnabled() ? 'on' : 'off'}`;
}

on(menuBtn, 'click', (event) => {
  event.stopPropagation();
  setMenuOpen(menu.hidden);
});

on(document, 'click', (event) => {
  if (!menu.hidden && !menu.contains(event.target) && event.target !== menuBtn) {
    setMenuOpen(false);
  }
});

on(document, 'keydown', (event) => {
  if (event.key === 'Escape' && !menu.hidden) setMenuOpen(false);
});

on(audioBtn, 'click', () => {
  const enabled = state.setAudioEnabled(!state.isAudioEnabled());
  if (!enabled) tts.cancel();
  refreshAudioLabel();
  setMenuOpen(false);
  toast(enabled ? 'Audio turned on' : 'Audio muted');
});

on(resetBtn, 'click', () => {
  setMenuOpen(false);
  openModal({
    title: 'Reset all progress?',
    body: 'Every completed challenge and best score will be cleared. This cannot be undone.',
    actions: [
      {
        label: 'Reset everything',
        variant: 'primary',
        onClick: () => {
          state.resetAll();
          toast('Progress reset.');
          router.navigate('/', { replace: true });
        },
      },
      { label: 'Cancel', variant: 'quiet' },
    ],
  });
});

on(backBtn, 'click', () => {
  const path = router.currentPath();
  // Inside a challenge, back should land on that lesson's menu, not the tab history.
  const match = path.match(/^\/lesson\/([^/]+)\/(?:learn|practice)\//);
  router.navigate(match ? `/lesson/${match[1]}` : '/');
});

/* ---------- start ---------- */

refreshAudioLabel();

router.start(document.getElementById('screen-root'), (path) => {
  backBtn.hidden = path === '/';
  setMenuOpen(false);
  tts.cancel();
});

// Warm the voice list early so the first challenge does not wait on it.
tts.ready().then((ok) => {
  if (!ok) console.info('No Chinese speech voice available in this browser.');
});
