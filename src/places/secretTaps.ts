export type Side = 'left' | 'middle' | 'right'

/** From one end to the other and back again. Nobody does that by accident. */
const PATTERN: Side[] = ['left', 'right', 'left', 'right', 'left']
/** The longest wait between two taps, in milliseconds. */
const SOON = 2000

/** Opens something for grown-ups after a pattern of taps. Call what it returns for every tap. */
export function secretTaps(open: () => void): (side: Side, now: number) => void {
  let done = 0
  let last = 0
  return (side, now) => {
    if (now - last > SOON) done = 0
    last = now
    if (side !== PATTERN[done]) done = 0
    if (side === PATTERN[done]) done++
    if (done < PATTERN.length) return
    done = 0
    open()
  }
}

/** Which third of it he tapped. */
export function sideOf(x: number, { left, width }: { left: number; width: number }): Side {
  const part = (x - left) / width
  if (part < 1 / 3) return 'left'
  return part > 2 / 3 ? 'right' : 'middle'
}
