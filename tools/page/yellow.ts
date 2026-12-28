/** Sounds to choose from for the yellow planet. Only for the demo, until one is picked. */
import { el } from '../../src/core/dom'
import { noiseAt, note, soundTime, wakeSound } from '../../src/core/sound'
import { SOUNDS } from '../../src/minigames/drumMusic'

type Sound = (typeof SOUNDS)['g']

function bongos(at: number, loud: number): void {
  note(at, 640, 470, 0.13, 'sine', 0.52 * loud)
  note(at + 0.14, 430, 300, 0.2, 'sine', 0.65 * loud)
  for (const hand of [0, 0.14]) noiseAt(at + hand, 2500, 800, 0.02, 'lowpass', 0.26 * loud)
}

function xylophone(at: number, loud: number): void {
  note(at, 523, 523, 0.45, 'sine', 0.48 * loud)
  note(at, 2092, 2092, 0.07, 'sine', 0.17 * loud)
}

const drop: Sound = (at, loud) => note(at, 420, 1250, 0.1, 'sine', loud)

const YELLOWS: Record<string, Sound> = { 'Horse hooves': SOUNDS.g, Bongos: bongos, Xylophone: xylophone, 'Water drop': drop }

/** A button for each. It plays the sound three times, as fast as in a song, and keeps it for the game. */
export function yellowButtons(): HTMLElement {
  const buttons = Object.entries(YELLOWS).map(([name, sound]) => {
    const button = el('button', {}, name)
    button.setAttribute('aria-pressed', String(sound === SOUNDS.g))
    button.addEventListener('click', () => {
      wakeSound()
      SOUNDS.g = sound
      for (const one of buttons) one.setAttribute('aria-pressed', String(one === button))
      const now = soundTime() ?? 0
      for (const turn of [0, 1, 2]) sound(now + 0.05 + turn * 0.72, 1)
    })
    return button
  })
  return el('div', { class: 'picks' }, ...buttons)
}
