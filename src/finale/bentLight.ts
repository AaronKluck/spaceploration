/**
 * How light bends around a black hole, for a camera at any distance from it, even inside. Every way of the light comes from
 * far away, so all of them fit into one table. The camera only stands somewhere else on the same ways.
 *
 * All distances are in units of the hole's own radius (its event horizon).
 */

/** Light that passes closer than this falls in, so this is how big the dark ball looks from far away. */
export const EDGE = Math.sqrt(27) / 2
/** The farthest that light passes by in the table, and how far around the hole the table follows it. */
const FAR = 45
export const TURN = Math.PI * 3
export const [WAYS, SPOTS] = [512, 384]
/** Closer to the middle than this, nothing is drawn anymore. */
const DEEPEST = 8

/** Finer near the edge of the dark ball, where the light goes around the hole. `s` goes from -1 to 1. */
const missBy = (s: number): number => (s < 0 ? EDGE - EDGE * s * s : EDGE + (FAR - EDGE) * s * s)
/** The same the other way around, for the shader. It goes from 0 to 1. */
export const WAY_OF = `0.5 + 0.5 * (miss < ${EDGE.toFixed(5)} ? -sqrt((${EDGE.toFixed(5)} - miss) / ${EDGE.toFixed(5)}) : sqrt(min(1.0, (miss - ${EDGE.toFixed(5)}) / ${(FAR - EDGE).toFixed(5)})))`

/** For every way of the light: how close it is after each bit of its turn (1 is at the edge), and how much farther than straight it turns in all. */
export function wayTable(write: (at: number, close: number, bend: number) => void): void {
  const fine = 6
  const step = TURN / (SPOTS - 1) / fine
  for (let i = 0; i < WAYS; i++) {
    const miss = Math.max(0.02, missBy(((i + 0.5) / WAYS) * 2 - 1))
    let u = 0
    let v = 1 / miss
    let out = TURN
    const near: number[] = []
    for (let n = 0; n < SPOTS * fine; n++) {
      if (n % fine === 0) near.push(u)
      if (u < 0 || u >= DEEPEST) continue
      // Einstein's bent light: u'' = 1.5 u² - u.
      const half = v + (1.5 * u * u - u) * (step / 2)
      const next = u + half * step
      v = half + (1.5 * next * next - next) * (step / 2)
      if (next < 0) out = (n + u / (u - next)) * step
      u = next < 0 ? -1 : Math.min(DEEPEST, next)
    }
    near.forEach((one, n) => write(n * WAYS + i, Math.max(0, one), out - Math.PI))
  }
}

/** How the camera moves. Light from the direction with this cosine (1 is toward the hole) misses the hole by `r * sine / (still - speed * cosine)`. */
export interface Motion {
  still: number
  speed: number
}

/** `fall` is 0 for a ship that hovers, and 1 for something that falls freely. Inside, everything falls. */
export function motionAt(r: number, fall: number): Motion {
  const river = Math.sqrt(1 / r)
  if (r <= 1 || fall === 1) return { still: 1, speed: river }
  const speed = river * fall
  const still = Math.sqrt((1 - 1 / r) / (1 - speed * speed))
  return { still, speed: still * speed }
}

/** How big the dark ball looks, from its middle to its rim, in radians. */
export function darkAngle(r: number, motion: Motion): number {
  // Half of the sky is steps of light that comes out, and the other half goes in. Outside of 1.5, the rim is made of light that comes out.
  let [low, high] = [0, Math.PI]
  for (let i = 0; i < 40; i++) {
    const angle = (low + high) / 2
    const below = motion.still - motion.speed * Math.cos(angle)
    const comesOut = Math.cos(angle) * motion.still > motion.speed
    const isDark = below <= 0 || (r > 1.5 ? comesOut && (r * Math.sin(angle)) / below < EDGE : comesOut || (r * Math.sin(angle)) / below > EDGE)
    if (isDark) low = angle
    else high = angle
  }
  return low
}

const POINTS = 12

/**
 * For light that misses the hole by `miss`, seen by a camera at 1 / `u`: how much the light has turned when it first gets
 * there, and how much is left to its closest point. Light that falls in has no closest point, so there it is 0.
 */
export function turnsTo(miss: number, u: number): [turn: number, left: number] {
  const m = 1 / (miss * miss)
  if (miss <= EDGE) {
    let sum = 0
    const steps = POINTS * 3
    for (let i = 0; i < steps; i++) {
      const at = ((i + 0.5) / steps) * u
      sum += 1 / Math.sqrt(Math.max(1e-7, m - at * at + at * at * at))
    }
    return [(sum * u) / steps, 0]
  }
  // The three places where the light would turn back. The middle one is the closest point.
  const third = Math.acos(Math.max(-1, 1 - 13.5 * m)) / 3
  const [low, close, high] = [2, 4, 0].map((k) => 1 / 3 + (2 / 3) * Math.cos(third + (k * Math.PI) / 3))
  const leftFrom = (from: number): number => {
    const gap = Math.max(0, close - from)
    let sum = 0
    for (let i = 0; i < POINTS; i++) {
      const s = (i + 0.5) / POINTS
      const at = close - gap * s * s
      sum += 1 / Math.sqrt(Math.max(1e-7, (high - at) * (at - low)))
    }
    return (2 * Math.sqrt(gap) * sum) / POINTS
  }
  const left = leftFrom(u)
  return [leftFrom(0) - left, left]
}

/** For every direction, from toward the hole to away from it: the two numbers of `turnsTo`. What is left is below 0 if the light has passed its closest point already. */
export function fillView(view: Float32Array, r: number, { still, speed }: Motion): void {
  const many = view.length / 2
  for (let i = 0; i < many; i++) {
    const angle = (i / (many - 1)) * Math.PI
    const [c, below] = [Math.cos(angle), still - speed * Math.cos(angle)]
    const miss = below <= 0 ? FAR : Math.min(FAR * 4, Math.max(0.001, (r * Math.sin(angle)) / below))
    const [turn, left] = turnsTo(miss, 1 / r)
    view[i * 2] = turn
    view[i * 2 + 1] = c * still > speed ? left : -left
  }
}
