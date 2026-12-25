/**
 * How much detail to draw. Slower devices get the light version: the same look, with less of everything.
 * Add ?light or ?full to the address to choose by hand.
 */
const asked = new URLSearchParams(location.search)
const chosen = asked.has('light') || asked.has('full')

export const quality = {
  light: asked.has('light') || (!chosen && /Android/.test(navigator.userAgent)),
}

const SLOW_FRAME = 1 / 42
const FRAMES = 60
let frames = 0
let slow = 0

/** Watches how long frames take. Returns true once, if this device cannot keep up with full detail. */
export function tooSlow(dt: number): boolean {
  // A very long frame means the page was hidden.
  if (chosen || quality.light || dt > 1) return false
  frames++
  // Counting slow frames, not adding up time, so one long pause while something loads does not matter.
  if (dt > SLOW_FRAME) slow++
  if (frames < FRAMES) return false
  quality.light = slow > FRAMES * 0.7
  frames = slow = 0
  return quality.light
}
