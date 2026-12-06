import { getState, update, tr } from '../state/store.js';

const ORIENTATION_EVENT = 'mf-orientation';
const FLIP_MS = 460;
let coarseQuery = null;
let flipTimer = null;

/** True on phones & tablets (primary touch input); false on desktop/laptop mouse/trackpad. */
export function isTouchDevice() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  if (!coarseQuery) coarseQuery = window.matchMedia('(pointer: coarse)');
  return coarseQuery.matches;
}

/**
 * Pure policy: 'auto' flips ONLY on phones/tablets; 'on' / 'off' are explicit user overrides.
 */
export function resolveUpsideDown(setting = 'auto', touch = isTouchDevice()) {
  if (setting === 'on') return true;
  if (setting === 'off') return false;
  return Boolean(touch);
}

export function isUpsideDown() {
  return Boolean(document.getElementById('phone-frame')?.classList.contains('is-upside-down'));
}

/**
 * Multiplier (+1 upright, -1 upside down) converting viewport pointer deltas into
 * visual on-screen deltas when #phone-frame is rotated 180deg.
 */
export function gestureSign() {
  return isUpsideDown() ? -1 : 1;
}

export function applyOrientation({ animate = false } = {}) {
  const frame = document.getElementById('phone-frame');
  if (!frame) return false;
  const target = resolveUpsideDown(getState().settings?.upsideDown ?? 'auto');
  const changed = frame.classList.contains('is-upside-down') !== target;
  if (!changed) return target;

  const reduceMotion =
    typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (flipTimer) clearTimeout(flipTimer);
  if (animate && !reduceMotion) {
    frame.classList.add('flip-animated');
    flipTimer = setTimeout(() => frame.classList.remove('flip-animated'), FLIP_MS + 40);
  } else {
    frame.classList.remove('flip-animated');
  }

  frame.classList.toggle('is-upside-down', target);
  document.body?.classList.toggle('is-upside-down', target);
  window.dispatchEvent(new CustomEvent(ORIENTATION_EVENT, { detail: { upsideDown: target } }));
  return target;
}

/** Toggles between explicit 'on' and 'off' relative to the current effective orientation. */
export function toggleUpsideDown() {
  const nextOn = !isUpsideDown();
  update((d) => {
    d.settings.upsideDown = nextOn ? 'on' : 'off';
  });
  applyOrientation({ animate: true });
  return nextOn;
}

export function resetUpsideDownAuto() {
  update((d) => {
    d.settings.upsideDown = 'auto';
  });
  applyOrientation({ animate: true });
}

/** Applies initial orientation synchronously before first screen mount (no boot spin). */
export function initOrientation() {
  const frame = document.getElementById('phone-frame');
  if (!frame) return;
  const target = resolveUpsideDown(getState().settings?.upsideDown ?? 'auto');
  frame.classList.toggle('is-upside-down', target);
  document.body?.classList.toggle('is-upside-down', target);
  if (typeof window.matchMedia === 'function') {
    if (!coarseQuery) coarseQuery = window.matchMedia('(pointer: coarse)');
    coarseQuery.addEventListener?.('change', () => {
      if ((getState().settings?.upsideDown ?? 'auto') === 'auto') applyOrientation({ animate: true });
    });
  }
}

/** Subscribe to effective orientation changes; returns an unsubscribe function. */
export function onOrientationChange(fn) {
  const handler = (ev) => fn(Boolean(ev.detail?.upsideDown));
  window.addEventListener(ORIENTATION_EVENT, handler);
  return () => window.removeEventListener(ORIENTATION_EVENT, handler);
}
