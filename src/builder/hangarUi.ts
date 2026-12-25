import { PART_INFO } from '../content/lines'
import { places, type Place, type PlaceId } from '../content/places'
import { el, icon } from '../core/dom'
import { followPress } from '../core/engine'
import { go } from '../core/router'
import { lacking } from './advice'
import { rangeOf, type Design, type PartKind } from './rules'
import { openSlot } from './snapping'
import { thumbnail } from './thumbnails'

/** The top of the distance meter is a bit past the farthest place. */
const RANGE_BAR_TOP = 1.2 * Math.max(...Object.values(places).map((place) => place.need))
/** How far apart two names on the meter must be, as a part of its height. */
const NAME_GAP = 0.14

interface Actions {
  add(kind: PartKind): void
  /** A piece is being dragged out of its button. */
  hold(kind: PartKind): void
  help(): void
  launch(): void
  skip(): void
}

/** The buttons, distance meter and countdown around the rocket. */
export class HangarUi {
  readonly root: HTMLElement
  private readonly buttons: Map<PartKind, HTMLButtonElement>
  private readonly fill = el('div', { class: 'range-fill' })
  private readonly rocketRoom = el('div', { class: 'rocket-room' })
  private readonly counter = el('div', { class: 'countdown' })
  /** The part that made the last launch fail, until he adds it. */
  private missing: PartKind | null = null
  private readonly need: number

  constructor(
    target: PlaceId,
    private readonly unlocked: PartKind[],
    actions: Actions,
  ) {
    this.need = places[target].need
    this.buttons = new Map(unlocked.map((kind) => [kind, partButton(kind, actions)]))
    const tray = el('div', { class: 'tray', label: 'Rocket pieces', role: 'group' }, ...this.buttons.values())
    this.root = el(
      'div',
      { class: 'screen hangar' },
      el('button', { class: 'round top-left', label: 'Back to the map', onclick: () => go({ name: 'map' }) }, icon('back')),
      el(
        'div',
        { class: 'workspace' },
        this.rocketRoom,
        el('div', { class: 'panel range-box' }, el('b', {}, 'How far?'), rangeMeter(target, this.fill)),
      ),
      el(
        'div',
        { class: 'bottom' },
        tray,
        el(
          'div',
          { class: 'stack' },
          el('button', { onclick: actions.help }, 'Help me'),
          el('button', { class: 'big go', onclick: actions.launch }, 'Launch!'),
        ),
      ),
      this.counter,
      el('button', { class: 'skip', onclick: actions.skip }, 'Skip'),
    )
  }

  /** The part of the screen with nothing in the rocket's way. */
  roomForRocket(): DOMRect {
    return this.rocketRoom.getBoundingClientRect()
  }

  /** Shows what this rocket can do, and which pieces still fit. */
  refresh(design: Design): void {
    const range = rangeOf(design)
    this.fill.style.height = `${Math.min(1, range / RANGE_BAR_TOP) * 100}%`
    this.fill.classList.toggle('enough', range >= this.need)
    for (const [kind, button] of this.buttons) button.classList.toggle('full', !openSlot(design, kind))
    if (this.missing !== this.lackedBy(design)) this.hint(null)
  }

  /** After a launch fails, the piece it needed bounces gently. Nothing bounces before that. */
  hintAfterFailing(design: Design): void {
    this.hint(this.lackedBy(design))
  }

  private lackedBy(design: Design): PartKind | null {
    return lacking(design, this.unlocked, this.need)
  }

  private hint(missing: PartKind | null): void {
    this.missing = missing
    for (const [kind, button] of this.buttons) button.classList.toggle('hint', kind === missing)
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

  setHolding(holding: boolean): void {
    this.root.classList.toggle('holding', holding)
  }

  setFlying(flying: boolean, canSkip = false): void {
    this.root.classList.toggle('flying', flying)
    this.root.classList.toggle('can-skip', canSkip)
  }
}

function partButton(kind: PartKind, actions: Actions): HTMLButtonElement {
  const picture = el('img')
  picture.src = thumbnail(kind)
  picture.alt = ''
  const button = el('button', { class: 'part', onclick: () => actions.add(kind) }, picture, PART_INFO[kind].name)
  button.addEventListener('pointerdown', (e) => followPress(e, () => actions.hold(kind)))
  return button
}

function rangeMeter(target: PlaceId, fill: HTMLElement): HTMLElement {
  const named = placesToName(target)
  const marks = Object.values(places).map((place) => {
    const mark = el('div', { class: `range-mark ${place.id === target ? 'goal' : ''}` }, named.includes(place) && place.name)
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

/** Some places are nearly as far as each other. The goal always gets its name, and others only if there is room. */
function placesToName(target: PlaceId): Place[] {
  const named = [places[target]]
  for (const place of Object.values(places)) {
    if (named.every((other) => Math.abs(other.need - place.need) > NAME_GAP * RANGE_BAR_TOP)) named.push(place)
  }
  return named
}
