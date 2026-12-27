import { MathUtils, PerspectiveCamera, Vector3 } from 'three'
import { BIG_DISH } from '../content/place'
import { el, icon } from '../core/dom'
import { play } from '../core/sound'
import { say, type Line } from '../narration/narrator'
import { save } from '../save/save'
import { AU, REAL_WORLDS, SUN_X, type RealWorld } from './bodies'
import { closeUps } from './closeUps'
import { FAR_ROBOTS, robotPictures } from './farRobots'
import { spread, type Box, type Spot } from './spread'

/** Space on the left of the Sun when the map opens, and how far past the last world it goes. */
const LEFT_OF_SUN = 5
const PAST_THE_END = AU
/** Buttons are above and below this part of the screen, in pixels. */
const TOP = 96
const BOTTOM = 96
/** On a narrow screen, there is a note above the buttons. A phone held sideways has no height to spare. */
const BOTTOM_NARROW = 230
const isNarrow = (): boolean => innerWidth <= 760 && innerHeight > 480
/** How long a push keeps going after he lets go, in seconds, and the farthest it can go, in screens. */
const GLIDE = 0.25
const LONGEST_GLIDE = 0.6
/** If he stops for this many milliseconds before he lets go, the map stays there. */
const STOPPED = 80

interface Label {
  world: RealWorld
  circle: HTMLElement
  name: HTMLElement
  line: SVGLineElement
  picture: HTMLImageElement
  /** How far the name is from its circle now. It slides to where it should be. */
  offset: Spot | null
}

/** The part of the real map he can slide along, from the Sun to past Pluto, or to the farthest robot his dish can hear, with a name and a line for every world. */
export class RealMap {
  readonly ui: HTMLElement
  /** The middle of the screen, along the map. */
  x = 0
  private to = 0
  /** How fast he is sliding it, and when it last moved. */
  private speed = 0
  private movedAt = 0
  /** How much of the map fits across the screen. */
  private width = 1
  private readonly robots = save.earned.includes(BIG_DISH) ? FAR_ROBOTS : []
  private readonly worlds = [...REAL_WORLDS, ...this.robots]
  private readonly end = Math.max(...this.worlds.map(({ at }) => at.x)) + PAST_THE_END
  private readonly lines = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  private readonly labels = this.worlds.map((world) => this.label(world))
  private readonly back = arrow('back', 'Closer to the Sun', () => this.jump(-1))
  private readonly on = arrow('on', 'Farther out', () => this.jump(1))
  private readonly spot = new Vector3()

  constructor() {
    const names = el('div', { class: 'real-names' }, this.lines, ...this.labels.flatMap(({ circle, name }) => [circle, name]))
    this.ui = el('div', { class: 'real-map' }, names, this.back, this.on)
  }

  get atEnd(): boolean {
    return this.x > this.end - 1
  }

  private get start(): number {
    return SUN_X - LEFT_OF_SUN + this.width / 2
  }

  open(): void {
    const pictures = new Map([...closeUps(REAL_WORLDS.map(({ id }) => id)), ...(this.robots.length ? robotPictures() : [])])
    for (const { world, picture } of this.labels) picture.src = pictures.get(world.id)!
    this.x = this.to = this.start
  }

  /** Slides the map by this many pixels. */
  slide(pixels: number): void {
    const by = -(pixels / innerWidth) * this.width
    const now = performance.now()
    this.to = this.keepOn(this.to + by)
    this.speed = by / (Math.max(8, now - this.movedAt) / 1000)
    this.movedAt = now
  }

  letGo(): void {
    if (performance.now() - this.movedAt > STOPPED) return
    const longest = this.width * LONGEST_GLIDE
    this.to = this.keepOn(this.to + MathUtils.clamp(this.speed * GLIDE, -longest, longest))
  }

  /** Goes to the next world, or to the one before. */
  private jump(way: 1 | -1): void {
    const stops = [this.start, ...this.worlds.map(({ at }) => at.x), this.end].map((x) => this.keepOn(x))
    const ahead = stops.filter((x) => (x - this.to) * way > this.width / 8).sort((a, b) => (a - b) * way)
    this.to = ahead[0] ?? this.to
  }

  private readonly keepOn = (x: number): number => MathUtils.clamp(x, this.start, this.end)

  /** `width` is how much of the map fits across the screen. */
  update(dt: number, width: number): void {
    if (Math.abs(width - this.width) > 0.01) {
      const wasAtStart = this.to <= this.start
      this.width = width
      this.to = wasAtStart ? this.start : this.keepOn(this.to)
    }
    this.x = MathUtils.damp(this.x, this.to, 9, dt)
    this.back.hidden = this.to <= this.start
    this.on.hidden = this.to >= this.end
  }

  /** Puts every name near its circle. Up close to Earth, only Earth and the Moon count. */
  place(camera: PerspectiveCamera, closeToEarth: boolean, dt: number): void {
    this.ui.classList.toggle('near-earth', closeToEarth)
    const shown = this.labels.filter((label) => this.show(label, camera, closeToEarth))
    const tags = shown.map(({ circle, name }) => ({ x: circle.offsetLeft, y: circle.offsetTop, width: name.offsetWidth, height: name.offsetHeight }))
    const arrows = [this.back, this.on].filter((button) => button.offsetWidth).map(boxOf)
    const circle = shown[0]?.circle.offsetWidth ?? 0
    const names = spread(tags, circle, { width: innerWidth, top: TOP, bottom: innerHeight - (isNarrow() ? BOTTOM_NARROW : BOTTOM) }, arrows)
    shown.forEach((label, i) => connect(label, tags[i], names[i], dt))
  }

  /** Moves the circle. Returns false if it is not on the screen. */
  private show({ world, circle, name, line }: Label, camera: PerspectiveCamera, closeToEarth: boolean): boolean {
    this.spot.copy(world.at).project(camera)
    const x = ((this.spot.x + 1) / 2) * innerWidth
    const y = ((1 - this.spot.y) / 2) * innerHeight
    const fits = this.spot.z < 1 && x > 0 && x < innerWidth && y > 0 && y < innerHeight
    const on = fits && (closeToEarth ? world.id === 'moon' || world.id === 'earth' : world.id !== 'moon')
    circle.hidden = name.hidden = !on
    line.style.visibility = on ? 'visible' : 'hidden'
    circle.style.left = `${x}px`
    circle.style.top = `${y}px`
    return on
  }

  private label(world: RealWorld): Label {
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line')
    this.lines.append(line)
    const name = el('div', { class: 'real-name' }, el('b', {}, world.name), world.time && el('span', {}, world.time))
    const picture = el('img')
    picture.alt = ''
    const { hello } = world
    const circle = hello ? el('button', { class: 'real-circle robot', label: world.name, onclick: () => greet(circle, hello) }, picture) : el('i', { class: 'real-circle' }, picture)
    return { world, circle, name, line, picture, offset: null }
  }
}

/** A robot answers him. */
function greet(circle: HTMLElement, hello: Line): void {
  play('robot')
  say(hello)
  circle.animate([{ boxShadow: '0 0 0 0 #ffd23e' }, { boxShadow: '0 0 0 34px #ffd23e00' }], { duration: 700, iterations: 2 })
}

function connect(label: Label, circle: Spot, name: Spot, dt: number): void {
  const want = { x: name.x - circle.x, y: name.y - circle.y }
  const offset = (label.offset ??= want)
  offset.x = MathUtils.damp(offset.x, want.x, 12, dt)
  offset.y = MathUtils.damp(offset.y, want.y, 12, dt)
  const x = circle.x + offset.x
  const y = circle.y + offset.y
  label.name.style.left = `${x}px`
  label.name.style.top = `${y}px`
  // The line starts at the circle's edge, so that it does not cross what is inside.
  const edge = label.circle.offsetWidth / 2 / Math.hypot(offset.x, offset.y)
  const ends = { x1: circle.x + offset.x * edge, y1: circle.y + offset.y * edge, x2: x, y2: y }
  for (const [key, value] of Object.entries(ends)) label.line.setAttribute(key, `${value}`)
}

const boxOf = ({ offsetLeft: x, offsetTop: y, offsetWidth: width, offsetHeight: height }: HTMLElement): Box => ({
  x: x + width / 2,
  y: y + height / 2,
  width: width + 16,
  height: height + 16,
})

const arrow = (kind: 'back' | 'on', label: string, onclick: () => void): HTMLButtonElement =>
  el('button', { class: `round only-real slide-${kind}`, label, onclick }, icon('back'))
