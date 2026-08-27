/**
 * router.js — hash router with a mount/unmount lifecycle.
 *
 * Screens are modules exporting `mount(container, params)` and optionally
 * `unmount()`. Only one screen is mounted at a time; the previous screen is
 * always unmounted first so its timers and listeners are disposed.
 */

const routes = [];
let container = null;
let current = null;      // { unmount, path }
let onChange = null;     // notified after every successful navigation

/**
 * Register a route.
 * @param {string} pattern e.g. "/lesson/:lessonId/learn/:n"
 * @param {() => Promise<{mount: Function, unmount?: Function}>} loader
 */
export function route(pattern, loader) {
  const keys = [];
  const regexSource = pattern
    .replace(/\/$/, '')
    .split('/')
    .map((segment) => {
      if (segment.startsWith(':')) {
        keys.push(segment.slice(1));
        return '/([^/]+)';
      }
      return segment ? `/${escapeRegex(segment)}` : '';
    })
    .join('');

  routes.push({ pattern, keys, regex: new RegExp(`^${regexSource || '/'}$`), loader });
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Current path from the hash, normalized without a trailing slash. */
export function currentPath() {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  const path = raw.split('?')[0];
  return path.length > 1 ? path.replace(/\/$/, '') : path;
}

/** Navigate to a path. */
export function navigate(path, { replace = false } = {}) {
  const hash = `#${path}`;
  if (window.location.hash === hash) {
    resolve();
    return;
  }
  if (replace) {
    window.history.replaceState(null, '', hash);
    resolve();
  } else {
    window.location.hash = hash;
  }
}

/** Go back if there is app history, otherwise fall back to a known path. */
export function back(fallback = '/') {
  if (window.history.length > 1) {
    window.history.back();
    // If the hash did not change (we were the first entry), force the fallback.
    const before = currentPath();
    setTimeout(() => {
      if (currentPath() === before) navigate(fallback, { replace: true });
    }, 80);
  } else {
    navigate(fallback, { replace: true });
  }
}

async function resolve() {
  const path = currentPath();
  const match = routes
    .map((r) => ({ r, m: path.match(r.regex) }))
    .find(({ m }) => m !== null);

  if (!match) {
    navigate('/', { replace: true });
    return;
  }

  const params = {};
  match.r.keys.forEach((key, i) => {
    params[key] = decodeURIComponent(match.m[i + 1]);
  });

  // Tear down the outgoing screen before building the next one.
  if (current && typeof current.unmount === 'function') {
    try {
      current.unmount();
    } catch (err) {
      console.error('Screen unmount failed:', err);
    }
  }
  current = null;

  while (container.firstChild) container.removeChild(container.firstChild);

  let screen;
  try {
    screen = await match.r.loader();
  } catch (err) {
    console.error('Failed to load screen for', path, err);
    container.innerHTML =
      '<p class="empty-note">This screen failed to load. Please refresh the page.</p>';
    return;
  }

  // A newer navigation may have started while the module was loading.
  if (currentPath() !== path) return;

  try {
    const instance = screen.mount(container, params) || {};
    current = {
      path,
      unmount: instance.unmount || screen.unmount || null,
    };
  } catch (err) {
    console.error('Screen mount failed for', path, err);
    container.innerHTML =
      '<p class="empty-note">Something went wrong on this screen. Please refresh the page.</p>';
    return;
  }

  container.scrollTop = 0;
  window.scrollTo({ top: 0, behavior: 'auto' });
  if (onChange) onChange(path, params);
}

/** Start the router against a container element. */
export function start(rootEl, changeHandler) {
  container = rootEl;
  onChange = changeHandler;
  window.addEventListener('hashchange', resolve);
  if (!window.location.hash) {
    window.history.replaceState(null, '', '#/');
  }
  resolve();
}
