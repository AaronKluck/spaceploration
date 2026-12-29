import type { Stop } from '../content/stops'
import { el, icon } from '../core/dom'
import { go } from '../core/router'
import { KINDS, type Board, type State } from './furnaceBoard'

/** The same shapes and colors as the models. */
const ICONS = [
  '<circle cx="12" cy="12" r="6" fill="#fff" stroke="#b9b3cf" stroke-width="1.500"/>',
  '<g fill="#35d06c" stroke="#1c8a43" stroke-width="1.200"><circle cx="12" cy="7.500" r="4.200"/><circle cx="7.800" cy="12.500" r="4.200"/><circle cx="16.200" cy="12.500" r="4.200"/><circle cx="12" cy="16.500" r="4.200"/></g>',
  '<path d="M12 3.500l8 5v8l-8 4.500-8-4.500v-8z" fill="#23232c"/><path d="M12 7l4.500 3.200-1.700 5.300H9.200l-1.700-5.300z" fill="#55556a"/>',
  '<circle cx="12" cy="12" r="6.500" fill="none" stroke="#2f8dff" stroke-width="6.500"/><path d="M5.500 9.500a7 7 0 0 1 4.500-4.300" stroke="#bfe0ff" stroke-width="1.600" fill="none" stroke-linecap="round"/>',
  '<path d="M12 1.500l6 10.500-6 10.500L6 12z" fill="#c06bff"/><path d="M12 1.500L12 22.500 6 12z" fill="#9a3fe0"/><path d="M19 11l3.500 5-3.500 5-3.500-5zM5 12l3 4.500L5 21l-3-4.500z" fill="#d79aff"/>',
  '<rect x="3" y="3" width="18" height="18" rx="3" fill="#a3a8b4" stroke="#6b707d" stroke-width="1.500"/><g fill="#6b707d"><circle cx="7.500" cy="7.500" r="1.600"/><circle cx="16.500" cy="7.500" r="1.600"/><circle cx="7.500" cy="16.500" r="1.600"/><circle cx="16.500" cy="16.500" r="1.600"/></g>',
]

/** The counters and buttons around the star furnace. */
export class FurnacePanel {
  readonly ui: HTMLElement
  private readonly count = el('div', { class: 'panel star-count', role: 'img' })
  private readonly chain = el('div', { class: 'panel chain', role: 'img' })
  private readonly flames = el('div', { class: 'panel flames', role: 'img' })
  private readonly retry: HTMLButtonElement
  private readonly tools: HTMLElement

  constructor(stop: Pick<Stop, 'id'>, retry: () => void) {
    this.retry = el('button', { class: 'furnace-retry', onclick: retry }, 'Retry')
    this.tools = el('div', { class: 'furnace-tools' }, this.chain, el('div', { class: 'row' }, this.flames), el('div', { class: 'row' }, this.count, this.retry))
    const leave = () => go({ name: 'imagined', id: stop.id })
    this.ui = el('div', { class: 'screen furnace' }, el('div', { class: 'pretend' }), el('button', { class: 'round top-left', label: 'Back', onclick: leave }, icon('back')), this.tools)
  }

  showStars(done: number, total: number): void {
    this.count.replaceChildren(...Array.from({ length: total }, (_, i) => el('i', { class: i < done ? 'got' : i === done ? 'now' : '' })))
    this.count.setAttribute('aria-label', `Star ${Math.min(done + 1, total)} of ${total}`)
  }

  /** Two of one kind make the next, up to the one he has to make here. */
  showGoal({ goal, lanes }: Board): void {
    const lightest = Math.min(...lanes.flat())
    const kinds = Array.from({ length: goal - lightest + 1 }, (_, i) => lightest + i)
    this.chain.replaceChildren(...kinds.flatMap((kind, i) => [i ? el('b', {}, '›') : null, picture(kind, kind === goal ? 'goal' : '')]).filter((one) => !!one))
    this.chain.setAttribute('aria-label', `Make ${KINDS[goal - 1]}`)
  }

  /** How many moves without a squeeze are left. */
  showHeat({ heat, burps }: State, total: number): void {
    const burp = Array.from({ length: burps }, () => el('u', {}))
    this.flames.replaceChildren(...Array.from({ length: total }, (_, i) => el('i', { class: i < heat ? 'on' : '' })), ...burp)
    this.flames.classList.toggle('low', heat <= 1)
    this.flames.setAttribute('aria-label', `Flames left: ${heat} of ${total}`)
  }

  /** There is no flame left for what he tried. */
  shakeHeat(): void {
    this.flames.animate({ transform: ['none', 'translateX(-9px)', 'translateX(9px)', 'translateX(-6px)', 'none'] }, 450)
  }

  canRetry(can: boolean): void {
    this.retry.disabled = !can
  }

  hideTools(): void {
    this.tools.hidden = true
  }
}

function picture(kind: number, name: string): HTMLElement {
  const holder = el('span', { class: name })
  holder.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[kind - 1]}</svg>`
  return holder
}
