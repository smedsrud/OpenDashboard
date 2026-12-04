import { cubicOut, quartInOut, expoOut } from 'svelte/easing';

// Svelte compiles these css() transitions to Web Animations, so they work under a strict CSP.

/** Incoming page is revealed behind the sweeping curtain (left to right). */
export function pageIn(node, { duration = 900, delay = 650 } = {}) {
  return {
    duration,
    delay,
    easing: quartInOut,
    css: (t) => `clip-path: inset(0 ${(1 - t) * 100}% 0 0);`,
  };
}

/** Outgoing page drifts slightly left and dims while the curtain covers it. */
export function pageOut(node, { duration = 1100 } = {}) {
  return {
    duration,
    easing: cubicOut,
    css: (t, u) => `opacity: ${0.25 + 0.75 * t}; transform: translateX(${-u * 60}px);`,
  };
}

/** A line of text rising out of an invisible mask (parent must clip). */
export function lineUp(node, { delay = 0, duration = 1000 } = {}) {
  return {
    delay,
    duration,
    easing: expoOut,
    css: (t, u) => `transform: translateY(${u * 105}%);`,
  };
}

/** Page entering from the side we are travelling towards (dir 1 = from the right). */
export function slideIn(node, { dir = 1, duration = 750 } = {}) {
  return {
    duration,
    easing: quartInOut,
    css: (t, u) => `transform: translateX(${dir * u * 100}%);`,
  };
}

/** Page leaving towards the opposite side. */
export function slideOut(node, { dir = 1, duration = 750 } = {}) {
  return {
    duration,
    easing: quartInOut,
    css: (t, u) => `transform: translateX(${-dir * u * 100}%);`,
  };
}

/** Quiet staggered entrance for blocks. */
export function rise(node, { delay = 0, duration = 900, y = 28 } = {}) {
  return {
    delay,
    duration,
    easing: cubicOut,
    css: (t, u) => `opacity: ${t}; transform: translateY(${u * y}px);`,
  };
}

/** A hairline that draws itself from the left. */
export function draw(node, { delay = 0, duration = 900 } = {}) {
  return {
    delay,
    duration,
    easing: expoOut,
    css: (t) => `transform: scaleX(${t}); transform-origin: 0 50%;`,
  };
}
