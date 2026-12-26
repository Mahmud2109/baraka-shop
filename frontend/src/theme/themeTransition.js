import { flushSync } from 'react-dom';

export const THEME_TRANSITION_MS = 520;
export const THEME_TRANSITION_EASING = 'cubic-bezier(0.22, 1, 0.36, 1)';

let activeTransitionId = 0;
let activeViewTransition = null;
let fallbackTimer = null;

function getOrigin(origin) {
  if (origin && typeof origin.x === 'number' && typeof origin.y === 'number') {
    return origin;
  }
  return {
    x: Math.round(window.innerWidth - 120),
    y: 36,
  };
}

export function getClickOrigin(event) {
  if (!event) return null;
  if (event.clientX || event.clientY) {
    return { x: event.clientX, y: event.clientY };
  }
  const rect = event.currentTarget?.getBoundingClientRect?.();
  if (rect) {
    return {
      x: Math.round(rect.left + rect.width / 2),
      y: Math.round(rect.top + rect.height / 2),
    };
  }
  return null;
}

export function runThemeTransition(updateFn, origin = null) {
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  if (prefersReduced || typeof document === 'undefined') {
    updateFn();
    return;
  }

  const root = document.documentElement;

  if (typeof document.startViewTransition === 'function') {
    const { x, y } = getOrigin(origin);
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    if (activeViewTransition) {
      try {
        activeViewTransition.skipTransition();
      } catch {
        // ignore already finished transition
      }
      activeViewTransition = null;
    }

    const transitionId = ++activeTransitionId;
    root.classList.add('birklik-vt');

    let vt;
    try {
      vt = document.startViewTransition(() => {
        flushSync(() => {
          updateFn();
        });
      });
      activeViewTransition = vt;
    } catch {
      root.classList.remove('birklik-vt');
      updateFn();
      return;
    }

    vt.ready
      .then(() => {
        root.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${endRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: THEME_TRANSITION_MS,
            easing: THEME_TRANSITION_EASING,
            pseudoElement: '::view-transition-new(root)',
          }
        );
      })
      .catch(() => {});

    vt.finished
      .catch(() => {})
      .finally(() => {
        if (transitionId === activeTransitionId) {
          activeViewTransition = null;
          root.classList.remove('birklik-vt');
        }
      });
    return;
  }

  // Fallback for browsers without View Transitions API:
  // animate every element with the exact same duration and easing simultaneously.
  root.classList.add('theme-transitioning');
  updateFn();
  window.clearTimeout(fallbackTimer);
  fallbackTimer = window.setTimeout(() => {
    root.classList.remove('theme-transitioning');
  }, THEME_TRANSITION_MS + 40);
}
