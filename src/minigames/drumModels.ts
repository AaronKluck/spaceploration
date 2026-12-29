import {
  AdditiveBlending,
  BoxGeometry,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  RingGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  type Material,
} from 'three'
import { once } from '../core/once'
import { bakeBall } from '../world/bake'
import { BEATS, EVERY, type Drum } from './drumBoard'

/** How far each planet's own ring is from the star. The closer ones really are closer. */
export const RING: Record<Drum, number> = { e: 1.75, f: 2.36, g: 2.97, h: 3.58 }
export const RIM = 4.28
/** The holes for the second and third planet on the same beat are this much farther out. */
export const STEP = 0.5
export const COLOR: Record<Drum, string> = { e: '#39a9ff', f: '#6fe065', g: '#ffb02e', h: '#e07bff' }
const DARKER: Record<Drum, string> = { e: '#0f4fb8', f: '#1f8a55', g: '#c2560f', h: '#7a2fc4' }
const BALL = 0.2

const ball = () => once('drum-ball', () => new SphereGeometry(1, 24, 16))
const disc = () => once('drum-disc', () => new CircleGeometry(1, 32))
const flat = (color: string, opacity = 1): MeshBasicMaterial => new MeshBasicMaterial({ color, transparent: opacity < 1, opacity, side: DoubleSide, depthWrite: opacity === 1 })

/** Counted from the top, to the right, like a clock. */
export const angleOf = (beat: number): number => (beat / BEATS) * Math.PI * 2
export const spotAt = (angle: number, far: number, z = 0): Vector3 => new Vector3(Math.sin(angle) * far, Math.cos(angle) * far, z)

const skin = (drum: Drum): Material =>
  once(`drum-skin-${drum}`, () => {
    const map = bakeBall(
      `
      float bands = fbm(vec3(d.x * 1.5, d.y * 6.0, d.z * 1.5) + fbm(d * 3.0) * 1.4);
      result.rgb = mix(low, high, smoothstep(0.34, 0.62, bands));`,
      { width: 256, head: 'uniform vec3 low, high;', uniforms: { low: { value: new Color(DARKER[drum]) }, high: { value: new Color(COLOR[drum]) } } },
    )
    return new MeshPhysicalMaterial({ map, roughness: 0.55, emissive: new Color(COLOR[drum]), emissiveIntensity: 0.28 })
  })

/** One planet, and a small copy of it on every beat it plays, joined by lines. So each planet has a shape: six corners, four, three, or a line. */
export class DrumModel {
  readonly group = new Group()
  readonly planet: Mesh
  /** Where the first copy is. It can go around many times. */
  angle = 0
  radius = 0.8
  /** How big the copies are. */
  private readonly balls: Mesh[]
  private readonly lines: Mesh[]
  /** From every copy straight out to the rim, to show which circle it belongs to. */
  private readonly spokes: Mesh[]
  private readonly ring: Mesh
  private readonly bumps: number[]

  constructor(readonly drum: Drum) {
    const count = BEATS / EVERY[drum]
    this.planet = new Mesh(ball(), skin(drum))
    this.balls = Array.from({ length: count }, () => new Mesh(ball(), skin(drum)))
    this.bumps = this.balls.map(() => 0)
    const line = once('drum-line', () => new CylinderGeometry(1, 1, 1, 8))
    this.lines = Array.from({ length: count === 2 ? 1 : count }, () => new Mesh(line, once(`drum-line-${drum}`, () => flat(COLOR[drum], 0.6))))
    this.spokes = this.balls.map(() => new Mesh(line, once(`drum-spoke-${drum}`, () => flat(COLOR[drum], 0.85))))
    this.ring = new Mesh(once(`drum-ring-${drum}`, () => new TorusGeometry(RING[drum], 0.014, 6, 96)), once('drum-ring', () => flat('#b9a6ff', 0.45)))
    this.group.add(this.planet, this.ring, ...this.balls, ...this.lines, ...this.spokes)
  }

  /** The copy that plays on this beat jumps. */
  bump(copy: number): void {
    this.bumps[copy] = 1
  }

  /** `out` is 0 beside the wheel, where the planet itself shows, and 1 on the wheel, where only its copies do. */
  draw(dt: number, out: number, wobble = 0): void {
    const { balls, lines, radius, drum } = this
    const corners = balls.map((_, i) => spotAt(this.angle + angleOf(i * EVERY[drum]) + wobble, radius, 0.12))
    balls.forEach((one, i) => {
      this.bumps[i] = Math.max(0, this.bumps[i] - dt * 3.2)
      one.position.copy(corners[i])
      one.scale.setScalar(MathUtils.lerp(0.12, BALL, out) * (1 + Math.sin(this.bumps[i] * Math.PI) * 0.9))
      one.rotation.y += dt
    })
    lines.forEach((one, i) => {
      const [a, b] = [corners[i], corners[(i + 1) % corners.length]]
      one.position.copy(a).add(b).multiplyScalar(0.5).setZ(-0.05)
      one.scale.set(0.028, a.distanceTo(b), 0.028)
      one.rotation.z = Math.atan2(a.x - b.x, b.y - a.y)
    })
    const long = RIM - 0.2 - radius
    this.spokes.forEach((one, i) => {
      const angle = this.angle + angleOf(i * EVERY[drum]) + wobble
      one.visible = out > 0.95
      one.position.copy(spotAt(angle, radius + long / 2, 0.05))
      one.scale.set(0.045, long, 0.045)
      one.rotation.z = -angle
    })
    const jump = Math.max(...this.bumps)
    this.planet.scale.setScalar(Math.max(0.001, 0.4 * (1 - out) * (1 + jump * 0.35)))
    this.planet.rotation.y += dt * 0.5
    this.ring.visible = out > 0.95
  }
}

/** Twelve slices around the star, one for every beat: bright, or dark when a planet passes. */
export class Slices {
  readonly group = new Group()
  private readonly slices: Mesh<RingGeometry, MeshBasicMaterial>[]
  private readonly flashes: number[]
  /** How brightly the slices without a planet blink, while the ship talks about them. */
  blink = 0
  private readonly looks: { color: Color; see: number }[]

  constructor(private readonly dark: (number | undefined)[]) {
    const wide = (Math.PI * 2) / BEATS
    this.flashes = dark.map(() => 0)
    this.looks = dark.map((n) => ({ color: new Color(n ? '#0d0524' : '#b3602c'), see: n ? 0.85 : 0.78 }))
    this.slices = dark.map((_, beat) => {
      const gap = 0.035
      const middle = Math.PI / 2 - angleOf(beat)
      return new Mesh(new RingGeometry(1.25, RIM - 0.3, 10, 1, middle - wide / 2 + gap, wide - gap * 2), flat('#ffffff', 0.5))
    })
    this.group.position.z = -0.25
    this.group.add(...this.slices)
    this.update(0)
  }

  flash(beat: number): void {
    this.flashes[beat] = 1
  }

  update(dt: number): void {
    this.slices.forEach(({ material }, i) => {
      const flash = (this.flashes[i] = Math.max(0, this.flashes[i] - dt * 2.6))
      material.color.copy(this.looks[i].color).lerp(FLASH, flash * 0.55)
      if (this.dark[i] === 0) material.color.lerp(BLINK, this.blink)
      material.opacity = MathUtils.lerp(this.looks[i].see, 0.85, flash * 0.6)
    })
  }

  dispose(): void {
    for (const { geometry, material } of this.slices) {
      geometry.dispose()
      material.dispose()
    }
  }
}
const FLASH = new Color('#8f6bff')
const BLINK = new Color('#ffd27a')

/** The mark of one planet on the rim: empty, filled by a planet, or missing one. */
export class Hole {
  readonly group = new Group()
  private readonly ring: Mesh
  private readonly fill: Mesh
  private bump = 0
  private size = 0
  /** From 0 to 1, while the ship talks about it. */
  blink = 0
  private drum?: Drum
  private isMissing = false
  /** It turned out to be only a spot on the star. */
  isSpot = false

  constructor(beat: number, step: number) {
    this.ring = new Mesh(once('drum-hole', () => new TorusGeometry(0.2, 0.035, 10, 32)), once('drum-hole-rim', () => flat('#d8ccff')))
    const back = new Mesh(disc(), once('drum-hole-back', () => flat('#0d0524')))
    back.scale.setScalar(0.2)
    back.position.z = -0.02
    this.fill = new Mesh(ball(), skin('e'))
    this.group.add(this.ring, back, this.fill)
    this.group.position.copy(spotAt(angleOf(beat), RIM + step * STEP))
  }

  show(drum?: Drum, isMissing = false): void {
    if (drum && drum !== this.drum) this.bump = 1
    this.drum = drum
    if (drum) this.fill.material = skin(drum)
    this.isMissing = isMissing
  }

  jump(): void {
    this.bump = 1
  }

  update(dt: number): void {
    this.ring.visible = !this.isSpot
    this.ring.material = this.isMissing
      ? once('drum-hole-missing', () => flat('#ff4b5c'))
      : this.blink > 0.35
        ? once('drum-hole-blink', () => flat('#ffd23e'))
        : once('drum-hole-rim', () => flat('#d8ccff'))
    this.bump = Math.max(0, this.bump - dt * 3)
    this.size = MathUtils.damp(this.size, this.drum ? 0.19 : 0, 14, dt)
    this.fill.scale.setScalar(Math.max(0.001, this.size))
    this.group.scale.setScalar(1 + Math.max(Math.sin(this.bump * Math.PI) * 0.5, this.blink * 0.75) - (this.isSpot ? 0.35 : 0))
  }
}

/** Red crosses on copies that are in the wrong place. */
export class Crosses {
  readonly group = new Group()
  private readonly crosses = Array.from({ length: 15 }, () => cross())

  constructor() {
    this.group.add(...this.crosses)
    this.show([])
  }

  show(spots: Vector3[]): void {
    this.crosses.forEach((one, i) => {
      one.visible = i < spots.length
      if (one.visible) one.position.copy(spots[i]).setZ(0.5)
    })
  }
}

function cross(): Group {
  const bar = once('drum-cross', () => new BoxGeometry(0.46, 0.1, 0.03))
  const edge = once('drum-cross-edge', () => new BoxGeometry(0.54, 0.18, 0.02))
  const [red, white] = [once('drum-cross-red', () => flat('#ff2f45')), once('drum-cross-white', () => flat('#ffffff'))]
  const group = new Group()
  for (const turn of [Math.PI / 4, -Math.PI / 4]) {
    const [front, back] = [new Mesh(bar, red), new Mesh(edge, white)]
    front.rotation.z = back.rotation.z = turn
    front.position.z = 0.03
    group.add(back, front)
  }
  return group
}

/** The light that goes around once in twelve beats. */
export function hand(): Group {
  const beam = new Mesh(
    new RingGeometry(1.1, RIM + 0.55, 6, 1, Math.PI / 2 - 0.05, 0.1),
    new MeshBasicMaterial({ color: '#fff0c2', transparent: true, opacity: 0.6, blending: AdditiveBlending, depthWrite: false }),
  )
  beam.position.z = 0.02
  return new Group().add(beam)
}

/** The black dot of a planet that passes in front of the star. */
export function passer(): Mesh {
  const one = new Mesh(disc(), once('drum-passer', () => flat('#120414')))
  one.visible = false
  return one
}

/** A soft plate behind each planet beside the wheel, with a note on it: a tap plays its drum. */
export function plate(): Mesh {
  const one = new Mesh(disc(), once('drum-plate', () => flat('#2a1857', 0.75)))
  one.scale.setScalar(1.12)
  one.position.z = -0.4
  const white = once('drum-note', () => flat('#fff3c4'))
  const [head, stem, flag] = [new Mesh(disc(), white), new Mesh(once('drum-note-stem', () => new BoxGeometry(0.05, 0.34, 0.01)), white), new Mesh(once('drum-note-flag', () => new BoxGeometry(0.17, 0.07, 0.01)), white)]
  head.scale.set(0.12, 0.095, 1)
  stem.position.set(0.09, 0.17, 0)
  flag.position.set(0.15, 0.3, 0)
  flag.rotation.z = -0.5
  const note = new Group().add(head, stem, flag)
  note.position.set(0.74, -0.78, 0.6)
  one.add(note)
  return one
}

const TIMER_STEPS = 72

/** A bright ring around a planet beside the wheel. It runs out like a clock while the planet plays. */
export class Timer {
  readonly ring = new Mesh(new RingGeometry(1.14, 1.3, TIMER_STEPS, 1, Math.PI / 2), flat('#ffffff'))
  private seconds = 0
  private left = 0

  start(drum?: Drum, seconds = 0): void {
    this.seconds = this.left = seconds
    if (drum) this.ring.material.color.set(COLOR[drum])
  }

  update(dt: number): void {
    this.left = Math.max(0, this.left - dt)
    this.ring.visible = this.left > 0
    // Every step of the ring is two triangles.
    if (this.ring.visible) this.ring.geometry.setDrawRange(0, Math.ceil((this.left / this.seconds) * TIMER_STEPS) * 6)
  }
}
