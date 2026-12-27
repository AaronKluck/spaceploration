import { PART_INFO } from '../content/lines'
import { places, type RocketGoal, type Sight } from '../content/places'
import { el, icon, star } from '../core/dom'
import { followPress } from '../core/engine'
import { go } from '../core/router'
import { isMystery } from '../travel/bodies'
import { beforeRocket } from '../travel/goals'
import { lacking } from './advice'
import { fly, rangeOf, type Design, type Goal, type PartKind } from './rules'
import { openSlot, withCabin } from './snapping'
import { MOST_STARS } from './stars'
import { thumbnail } from './thumbnails'
import { leftOf, partsIn, type Tray } from './tray'

/** The top of the distance meter is a bit past the place he is flying to. */
const topOfMeter = ({ need }: Goal): number => 1.2 * need
/** How far apart two names on the meter must be, as a part of its height. On a phone held sideways, the meter is very short. */
const nameGap = (): number => (innerHeight < 480 ? 0.34 : 0.14)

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
  private readonly stars = Array.from({ length: MOST_STARS }, () => star())
  private readonly rangeBox: HTMLElement
  private readonly helpButton: HTMLButtonElement
  private readonly rocketRoom = el('div', { class: 'rocket-room' })
  private readonly counter = el('div', { class: 'countdown' })
  /** The part that made the last launch fail, until he adds it. */
  private missing: PartKind | null = null
  private readonly goal: Goal

  constructor(
    target: RocketGoal,
    private readonly tray: Tray,
    actions: Actions,
  ) {
    this.goal = places[target]
    this.buttons = new Map(partsIn(tray).map((kind) => [kind, partButton(kind, actions)]))
    const buttons = el('div', { class: 'tray', label: 'Rocket pieces', role: 'group' }, ...this.buttons.values())
    this.helpButton = el('button', { onclick: actions.help }, 'Help me')
    this.rangeBox = el(
      'div',
      { class: 'panel range-box' },
      el('div', { class: 'stars', label: 'Stars you can win', role: 'img' }, ...this.stars),
      el('b', { class: 'range-title' }, 'How far?'),
      el('b', { class: 'heavy-title' }, 'Too heavy!'),
      rangeMeter(target, this.fill),
    )
    this.root = el(
      'div',
      { class: 'screen hangar' },
      el('button', { class: 'round top-left', label: 'Back', onclick: () => go(beforeRocket(target)) }, icon('back')),
      el(
        'div',
        { class: 'workspace' },
        this.rocketRoom,
        this.rangeBox,
      ),
      el(
        'div',
        { class: 'bottom' },
        buttons,
        el(
          'div',
          { class: 'stack' },
          this.helpButton,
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

  /** Shows what this rocket can do, even before it has a cabin, and which pieces still fit. */
  refresh(design: Design): void {
    const whole = withCabin(design)
    const range = rangeOf(whole, this.goal)
    this.fill.style.height = `${Math.min(1, range / topOfMeter(this.goal)) * 100}%`
    this.fill.classList.toggle('enough', range >= this.goal.need)
    this.rangeBox.classList.toggle('heavy', fly(whole, this.goal).kind === 'tooHeavy')
    for (const [kind, button] of this.buttons) {
      const left = leftOf(this.tray, design, kind)
      button.classList.toggle('full', !left || !openSlot(design, kind))
      button.querySelector('.left')!.textContent = String(left)
    }
    if (!this.missing || this.missing !== this.lackedBy(design)) this.hint(null)
  }

  /** After a launch fails, the piece it needed bounces gently. Nothing bounces before that. */
  hintAfterFailing(design: Design): void {
    this.hint(this.lackedBy(design))
  }

  /** Makes one button bounce until the rocket changes. */
  suggest(kind: PartKind): void {
    this.hint(kind)
    this.missing = null
  }

  /** He has heard the idea. More help now costs a star. */
  offerSteps(): void {
    this.helpButton.replaceChildren('Show me', star())
  }

  /** A crash puts a star out. A heavy rocket only empties it, so taking some off fills it again. */
  showStars(lit: number, neat: number): void {
    this.stars.forEach((s, i) => {
      s.classList.toggle('out', i >= lit)
      s.classList.toggle('empty', i >= neat)
    })
  }

  celebrate(won: number): void {
    const stars = Array.from({ length: won }, () => star())
    this.root.append(el('div', { class: 'stars won' }, ...stars))
  }

  private lackedBy(design: Design): PartKind | null {
    return lacking(design, this.tray, this.goal)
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
  const button = el('button', { class: 'part', onclick: () => actions.add(kind) }, picture, PART_INFO[kind].name, el('span', { class: 'left' }))
  button.addEventListener('pointerdown', (e) => followPress(e, () => actions.hold(kind)))
  return button
}

function rangeMeter(target: RocketGoal, fill: HTMLElement): HTMLElement {
  const top = topOfMeter(places[target])
  const marks = placesToShow(target, top).map(({ id, name, need }) => {
    const mark = el('div', { class: `range-mark ${id === target ? 'goal' : ''}` }, isMystery(id) ? '???' : name)
    mark.style.bottom = `${(need / top) * 100}%`
    return mark
  })
  return el(
    'div',
    { class: 'range', label: 'How far this rocket can go', role: 'img' },
    el('div', { class: 'range-track' }, fill),
    ...marks,
  )
}

/** The goal, and other places on the way if there is room for their names. */
function placesToShow(target: RocketGoal, top: number): Sight[] {
  const shown: Sight[] = [places[target]]
  const gap = nameGap() * top
  for (const place of Object.values(places)) {
    const hasRoom = shown.every((other) => Math.abs(other.need - place.need) > gap)
    if (place.need < places[target].need && hasRoom) shown.push(place)
  }
  return shown
}
