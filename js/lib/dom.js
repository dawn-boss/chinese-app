/**
 * dom.js — tiny DOM helpers used across every screen.
 */

/**
 * Create an element.
 *   el("div.card", { id: "x" }, [child, "text"])
 *   el("button.btn.btn--primary", "Start")
 *
 * Tag string supports `tag.class.class` and a leading `.` implies a div.
 */
export function el(tag, props, children) {
  const parts = String(tag).split('.');
  const name = parts[0] || 'div';
  const node = document.createElement(name);

  for (let i = 1; i < parts.length; i++) {
    if (parts[i]) node.classList.add(parts[i]);
  }

  // Allow el(tag, children) with props omitted.
  if (props != null && (typeof props === 'string' || Array.isArray(props) || props instanceof Node)) {
    children = props;
    props = null;
  }

  if (props) {
    for (const [key, value] of Object.entries(props)) {
      if (value == null || value === false) continue;

      if (key === 'class' || key === 'className') {
        for (const cls of String(value).split(/\s+/)) if (cls) node.classList.add(cls);
      } else if (key === 'style' && typeof value === 'object') {
        Object.assign(node.style, value);
      } else if (key === 'dataset' && typeof value === 'object') {
        Object.assign(node.dataset, value);
      } else if (key === 'html') {
        node.innerHTML = value;
      } else if (key === 'text') {
        node.textContent = value;
      } else if (key.startsWith('on') && typeof value === 'function') {
        node.addEventListener(key.slice(2).toLowerCase(), value);
      } else if (key in node && key !== 'list' && key !== 'type' && key !== 'form') {
        node[key] = value;
      } else {
        node.setAttribute(key, value === true ? '' : value);
      }
    }
  }

  append(node, children);
  return node;
}

/** Create an SVG element (namespaced). Attributes only, no prop shortcuts. */
export function svg(tag, attrs, children) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  if (attrs) {
    for (const [key, value] of Object.entries(attrs)) {
      if (value == null || value === false) continue;
      node.setAttribute(key, value === true ? '' : value);
    }
  }
  if (children) {
    const list = Array.isArray(children) ? children : [children];
    for (const child of list) {
      if (child == null || child === false) continue;
      node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
    }
  }
  return node;
}

/** Append a child, array of children, or text to a node. */
export function append(node, children) {
  if (children == null) return node;
  const list = Array.isArray(children) ? children : [children];
  for (const child of list) {
    if (child == null || child === false || child === true) continue;
    node.appendChild(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

/** Empty a node. */
export function clear(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
  return node;
}

/**
 * Replace a node's children, dropping nullish entries.
 *
 * Native replaceChildren() stringifies null into a literal "null" text node,
 * which makes conditional children (`cond ? el(...) : null`) unsafe.
 */
export function setChildren(node, children) {
  const list = (Array.isArray(children) ? children : [children])
    .filter((child) => child != null && child !== false && child !== true);
  node.replaceChildren(...list);
  return node;
}

/**
 * Attach a listener and return a disposer. Screens collect these so
 * unmount() can tear everything down in one pass.
 */
export function on(target, type, handler, options) {
  target.addEventListener(type, handler, options);
  return () => target.removeEventListener(type, handler, options);
}

export const qs = (sel, root = document) => root.querySelector(sel);
export const qsa = (sel, root = document) => Array.from(root.querySelectorAll(sel));

/** Fisher-Yates shuffle; returns a new array. */
export function shuffle(items) {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Promise-based delay that resolves after `ms`. */
export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Clamp a number into [min, max]. */
export const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

/** True when the user has asked for reduced motion. */
export function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Re-trigger a CSS animation class on an element. */
export function replayAnimation(node, className) {
  node.classList.remove(className);
  // Force reflow so the class re-add restarts the animation.
  void node.offsetWidth;
  node.classList.add(className);
}

/* ---------- common inline icons ---------- */

export const icons = {
  check: () => svg('svg', { viewBox: '0 0 24 24', width: 22, height: 22, 'aria-hidden': 'true' }, [
    svg('path', {
      d: 'M20 6L9 17l-5-5', fill: 'none', stroke: 'currentColor',
      'stroke-width': '2.6', 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
    }),
  ]),

  cross: () => svg('svg', { viewBox: '0 0 24 24', width: 22, height: 22, 'aria-hidden': 'true' }, [
    svg('path', {
      d: 'M18 6L6 18M6 6l12 12', fill: 'none', stroke: 'currentColor',
      'stroke-width': '2.6', 'stroke-linecap': 'round',
    }),
  ]),

  speaker: () => svg('svg', { viewBox: '0 0 24 24', width: 22, height: 22, 'aria-hidden': 'true' }, [
    svg('path', {
      d: 'M4 9v6h4l5 4V5L8 9H4z', fill: 'currentColor',
    }),
    svg('path', {
      d: 'M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12', fill: 'none',
      stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round',
    }),
  ]),

  lock: (size = 24) => svg('svg', { viewBox: '0 0 24 24', width: size, height: size, 'aria-hidden': 'true' }, [
    svg('rect', { x: 4, y: 10, width: 16, height: 11, rx: 2.5, fill: 'currentColor' }),
    svg('path', {
      d: 'M8 10V7a4 4 0 118 0v3', fill: 'none', stroke: 'currentColor',
      'stroke-width': '2.2', 'stroke-linecap': 'round',
    }),
  ]),

  arrowDown: () => svg('svg', { viewBox: '0 0 24 24', width: 34, height: 34, 'aria-hidden': 'true' }, [
    svg('path', {
      d: 'M12 5v14M6 13l6 6 6-6', fill: 'none', stroke: 'currentColor',
      'stroke-width': '2.2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
    }),
  ]),

  star: (size = 18) => svg('svg', { viewBox: '0 0 24 24', width: size, height: size, 'aria-hidden': 'true' }, [
    svg('path', {
      d: 'M12 3l2.7 5.9 6.3.7-4.7 4.3 1.3 6.1L12 17l-5.6 3 1.3-6.1L3 9.6l6.3-.7L12 3z',
      fill: 'currentColor',
    }),
  ]),
};
