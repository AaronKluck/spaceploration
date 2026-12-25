import { PART_INFO } from '../content/lines'
import { places, type PlaceId } from '../content/places'
import { el, icon } from '../core/dom'
import { go } from '../core/router'
import { addPart, fly, rangeOf, suggest, type Design, type PartKind } from './rules'
import { thumbnail } from './thumbnails'

const RANGE_BAR_TOP = 5.4

interface Actions {
  add(kind: PartKind): void
  help(): void
  launch(): void
  skip(): void
}

/** The buttons, distance meter and countdown around the rocket. */
export class HangarUi {
  readonly root: HTMLElement
  private readonly buttons: Map<PartKind, HTMLButtonElement>
  private readonly fill = el('div', { class: 'range-fill' })
  private readonly counter = el('div', { class: 'countdown' })
  private readonly launchButton: HTMLButtonElement
  private readonly need: number

  constructor(
    target: PlaceId,
    private readonly unlocked: PartKind[],
    actions: Actions,
  ) {
    this.need = places[target].need
    this.buttons = new Map(unlocked.map((kind) => [kind, partButton(kind, () => actions.add(kind))]))
    this.launchButton = el('button', { class: 'big go', onclick: actions.launch }, 'Launch!')
    const tray = el('div', { class: 'tray', label: 'Rocket pieces', role: 'group' }, ...this.buttons.values())
    this.root = el(
      'div',
      { class: 'screen hangar' },
      el('button', { class: 'round top-left', label: 'Back to the map', onclick: () => go({ name: 'map' }) }, icon('back')),
      el('div', { class: 'panel range-box' }, el('b', {}, 'How far?'), rangeMeter(target, this.fill)),
      el(
        'div',
        { class: 'bottom' },
        tray,
        el('div', { class: 'stack' }, el('button', { onclick: actions.help }, 'Help me'), this.launchButton),
      ),
      this.counter,
      el('button', { class: 'skip', onclick: actions.skip }, 'Skip'),
    )
  }

  /** Shows what this rocket can do, and which pieces still fit. */
  refresh(design: Design, hint: boolean): void {
    const range = rangeOf(design)
    this.fill.style.height = `${Math.min(1, range / RANGE_BAR_TOP) * 100}%`
    this.fill.classList.toggle('enough', range >= this.need)
    for (const [kind, button] of this.buttons) button.classList.toggle('full', !addPart(design, kind))
    this.showHint(design, hint)
  }

  /** Makes the most useful next button bounce gently. */
  showHint(design: Design, on: boolean): void {
    for (const b of [...this.buttons.values(), this.launchButton]) b.classList.remove('hint')
    if (!on) return
    const next = suggest(design, this.unlocked, this.need)
    if (next) this.buttons.get(next)?.classList.add('hint')
    else if (fly(design, this.need).kind === 'ok') this.launchButton.classList.add('hint')
  }

  refuse(kind: PartKind): void {
    const button = this.buttons.get(kind)!
    button.classList.remove('no')
    // Reading the size restarts the wiggle.
    void button.offsetWidth
    button.classList.add('no')
  }

  count(text: string): void {
    this.counter.textContent = text
  }

  setFlying(flying: boolean, canSkip = false): void {
    this.root.classList.toggle('flying', flying)
    this.root.classList.toggle('can-skip', canSkip)
  }
}

function partButton(kind: PartKind, onclick: () => void): HTMLButtonElement {
  const picture = el('img')
  picture.src = thumbnail(kind)
  picture.alt = ''
  return el('button', { class: 'part', onclick }, picture, PART_INFO[kind].name)
}

function rangeMeter(target: PlaceId, fill: HTMLElement): HTMLElement {
  const marks = Object.values(places).map((place) => {
    const mark = el('div', { class: `range-mark ${place.id === target ? 'goal' : ''}` }, place.name)
    mark.style.bottom = `${(place.need / RANGE_BAR_TOP) * 100}%`
    return mark
  })
  return el(
    'div',
    { class: 'range', label: 'How far this rocket can go', role: 'img' },
    el('div', { class: 'range-track' }, fill),
    ...marks,
  )
}
