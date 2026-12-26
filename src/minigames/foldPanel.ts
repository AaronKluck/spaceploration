import './fold.css'
import type { Sight } from '../content/place'
import { el, icon } from '../core/dom'
import { go } from '../core/router'
import { TRIES } from './foldRules'
import { marks } from './marks'

const FOLD = '<path class="sheet" d="M4 7l9-3v13l-9 3z"/><path class="flap" d="M13 4l7 6v12l-7-5z"/>'
const TRY = '<path d="M5 12a7 7 0 1 1 2.300 5.200M5 12l-2.500-2.500M5 12l3-2"/>'

/** The buttons and counters beside the sheet of space. */
export class FoldPanel {
  readonly ui: HTMLElement
  private readonly maps = el('div', { class: 'panel crater-count', role: 'img' })
  private readonly folds = el('div', { class: 'panel fold-count', role: 'img' })
  private readonly tries = el('div', { class: 'panel try-count', role: 'img' })
  private readonly foldButton: HTMLButtonElement
  private readonly openButton: HTMLButtonElement
  private readonly tools: HTMLElement

  constructor(place: Sight, fold: () => void, unfold: () => void) {
    this.foldButton = el('button', { class: 'big go', onclick: fold }, 'Fold!')
    this.openButton = el('button', { class: 'big unfold', onclick: unfold }, 'Unfold')
    this.tools = el('div', { class: 'mirror-tools fold-tools' }, this.maps, this.tries, this.folds, this.openButton, this.foldButton)
    const leave = () => go({ name: 'place', id: place.id })
    this.ui = el('div', { class: 'screen mirrors folding' }, el('button', { class: 'round top-left', label: `Back to ${place.name}`, onclick: leave }, icon('back')), this.tools)
  }

  showMaps(done: number, total: number): void {
    this.maps.replaceChildren(...Array.from({ length: total }, (_, i) => el('i', { class: i < done ? 'got' : i === done ? 'now' : '' })))
    this.maps.setAttribute('aria-label', `Sheet ${Math.min(done + 1, total)} of ${total}`)
  }

  showFolds(left: number, total: number): void {
    this.folds.replaceChildren(...marks(FOLD, left, total))
    this.folds.setAttribute('aria-label', `Folds left: ${left} of ${total}`)
  }

  showTries(left: number): void {
    this.tries.replaceChildren(...marks(TRY, left, TRIES))
    this.tries.classList.toggle('low', left === 1)
    this.tries.setAttribute('aria-label', `Tries left: ${left} of ${TRIES}`)
  }

  /** The buttons sleep until there is something to fold, or to unfold. */
  ready(canFold: boolean, canUnfold: boolean): void {
    this.foldButton.disabled = !canFold
    this.openButton.disabled = !canUnfold
  }

  offerRetry(retry: () => void): void {
    this.hideTools()
    const button = el('button', { class: 'big go again' }, 'Try again!')
    button.addEventListener('click', () => {
      button.remove()
      this.tools.hidden = false
      retry()
    })
    this.ui.append(button)
  }

  hideTools(): void {
    this.tools.hidden = true
  }
}
