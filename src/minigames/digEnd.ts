import type { Treasure } from '../content/place'
import { el } from '../core/dom'
import { play } from '../core/sound'
import type { Line } from '../narration/narrator'
import { readOut } from './prize'

/** The end of a dig that is just for fun: what he found, and something true about it. */
export function showFinds(ui: HTMLElement, title: string, treasure: Treasure, steps: Line[], { again, leave }: { again: () => void; leave: () => void }): void {
  const lines = steps.map(({ text }) => el('li', {}, text))
  const buttons = el('div', { class: 'next' }, el('button', { class: 'big go', onclick: leave }, 'Keep exploring!'), el('button', { class: 'big', onclick: again }, 'Dig again'))
  const picture = el('img', { alt: '', class: 'finds' })
  picture.src = pictureOf(treasure)
  ui.append(el('section', { class: 'panel reward' }, el('h2', {}, title), picture, el('ol', {}, ...lines), buttons))
  play('fanfare')
  readOut(steps, lines)
}

const pictureOf = ({ color, glow }: Treasure): string =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M50 6l36 21v42L50 94 14 69V27z" fill="${color}" stroke="${glow}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M50 6L32 38h36zM14 27l18 11L14 69M86 27L68 38l18 31M32 38l18 34 18-34M50 72v22M14 69l36 3 36-3" fill="none" stroke="#fff" stroke-width="2.5" stroke-linejoin="round" opacity="0.75"/></svg>`,
  )}`
