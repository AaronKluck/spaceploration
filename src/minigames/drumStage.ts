import { Color, Group, MathUtils, Mesh, MeshBasicMaterial, PerspectiveCamera, Plane, Vector3, type Raycaster } from 'three'
import { calm } from '../core/engine'
import { distanceFor } from '../galaxy/pins'
import { star } from '../galaxy/star'
import { Puffs } from '../world/effects'
import { light } from '../world/paint'
import { sceneIn } from '../world/sky'
import { BEATS, DRUMS, drumsAt, EVERY, firstFor, type Drum, type State } from './drumBoard'
import type { Song } from './drumDeal'
import { angleOf, COLOR, Crosses, DrumModel, hand, Hole, passer, plate, RIM, RING, Slices, spotAt, Timer } from './drumModels'

/** His finger may be this far outside the rim and still be on the wheel. */
const REACH = RIM + 0.75
/** The plane his finger moves on. */
const TABLE = new Plane(new Vector3(0, 0, 1), 0)
const STAR: [string, string, string] = ['#8f1408', '#e0431b', '#ff9a58']

interface Layout {
  fit: [number, number]
  wheel: Vector3
  /** Where the planets wait. */
  slot: (i: number, count: number) => Vector3
}

const WIDE: Layout = {
  fit: [15.4, 11.4],
  wheel: new Vector3(-2.2, -0.55, 0),
  slot: (i, count) => new Vector3(count > 2 ? 4.35 + (i % 2) * 2.35 : 5.5, count > 2 ? 1.5 - Math.floor(i / 2) * 2.5 : 1.5 - i * 2.5, 0),
}
const TALL: Layout = {
  fit: [10.2, 16],
  wheel: new Vector3(0, 1.6, 0),
  slot: (i, count) => new Vector3((i - (count - 1) / 2) * 2.45, -4.9, 0),
}

/** What the ship talks about: every circle, the spots with two, or the ones without any. */
export type Part = 'circles' | 'twice' | 'none'

/** What a finger found. */
export interface Touch {
  drum: Drum
  /** Beside the wheel, or on it. */
  isWaiting: boolean
}

interface Held {
  drum: Drum
  /** From his finger to the copy of the planet that he moves. */
  offset: number
  at: Vector3
  isOnWheel: boolean
}

/** The star, the wheel of twelve beats around it, and the planets beside it. */
export class DrumStage {
  readonly scene = sceneIn('space', 90).scene
  readonly camera = new PerspectiveCamera(30, 1, 0.1, 200)
  readonly puffs = new Puffs(140)
  private readonly wheel = new Group()
  private readonly star = star(STAR)
  private readonly fire: MeshBasicMaterial
  private readonly hand = hand()
  private readonly passers = [passer(), passer(), passer()]
  private readonly crosses = new Crosses()
  private readonly models: Record<Drum, DrumModel>
  private readonly plates = DRUMS.map(plate)
  private readonly timer = new Timer()
  private slices?: Slices
  private readonly rim = new Group()
  private holes: Hole[][] = []
  private song!: Song
  private state: State = {}
  private held?: Held
  private layout = WIDE
  private isLaid = false
  private shakes: Partial<Record<Drum, number>> = {}
  /** How long the planets still dance. */
  private party = 0
  private part?: Part
  private blinking = 0
  private readonly spot = new Vector3()

  constructor() {
    light(this.scene, 8)
    // The game shares one material for every star of these colors, and this one gets darker.
    const ball = this.star.children[0] as Mesh<never, MeshBasicMaterial>
    this.fire = ball.material = ball.material.clone()
    this.star.scale.setScalar(1.02)
    this.models = Object.fromEntries(DRUMS.map((drum) => [drum, new DrumModel(drum)])) as Record<Drum, DrumModel>
    this.wheel.add(this.star, this.hand, this.rim, this.crosses.group, ...this.passers)
    this.scene.add(this.wheel, this.puffs.mesh, this.timer.ring, ...this.plates, ...DRUMS.map((drum) => this.models[drum].group))
  }

  lay(song: Song, state: State): void {
    this.song = song
    this.slices?.dispose()
    this.slices?.group.removeFromParent()
    this.slices = new Slices(song.dark)
    this.wheel.add(this.slices.group)
    this.rim.clear()
    this.holes = song.dark.map((dark, beat) => Array.from({ length: dark }, (_, i) => new Hole(beat, i)))
    this.rim.add(...this.holes.flat().map(({ group }) => group))
    this.blinkAt()
    this.isLaid = false
    this.show(state)
  }

  show(state: State): void {
    this.state = state
  }

  /** Fills the holes on these beats, and marks what is wrong there. */
  judge(beats: Set<number>, last?: Drum): void {
    const wrong: Vector3[] = []
    this.holes.forEach((holes, beat) => {
      const here = beats.has(beat) ? drumsAt(this.state, beat) : []
      holes.forEach((hole, i) => hole.show(here[i], beats.has(beat) && !here[i]))
    })
    for (const beat of beats) {
      const here = drumsAt(this.state, beat)
      // The one he moved last is the one in the way.
      const tooMany = [...here].sort((a, b) => Number(a === last) - Number(b === last)).slice(this.song.dark[beat])
      wrong.push(...tooMany.map((drum) => spotAt(angleOf(beat), RING[drum])))
    }
    this.crosses.show(wrong)
  }

  /** The same, without red holes: he is still trying things out. */
  preview(last?: Drum): void {
    this.judge(new Set(this.song.dark.keys()), last)
    this.holes.forEach((holes, beat) => {
      const here = drumsAt(this.state, beat)
      holes.forEach((hole, i) => hole.show(here[i]))
    })
  }

  clearMarks(): void {
    this.judge(new Set())
  }

  /** This part of the wheel blinks, until something else does. */
  blinkAt(part?: Part): void {
    this.part = part
    this.blinking = 0
  }

  private blink(dt: number): void {
    this.blinking += dt
    const now = calm.matches ? 0.7 : (1 - Math.cos(this.blinking * 5)) / 2
    this.slices!.blink = this.part === 'none' ? now : 0
    for (const holes of this.holes) for (const hole of holes) hole.blink = this.part === 'circles' || (this.part === 'twice' && holes.length > 1) ? now : 0
  }

  // ---------- Touching ----------

  private point(ray: Raycaster): Vector3 {
    return ray.ray.intersectPlane(TABLE, this.spot) ?? this.spot
  }

  pick(ray: Raycaster): Touch | undefined {
    const p = this.point(ray)
    const waiting = this.song.tray.findIndex((_, i) => this.slot(i).distanceTo(p) < 1.2)
    if (waiting >= 0) return { drum: this.song.tray[waiting], isWaiting: true }
    const far = Math.hypot(p.x - this.layout.wheel.x, p.y - this.layout.wheel.y)
    if (far > REACH) return undefined
    const [drum] = DRUMS.filter((one) => this.state[one] !== undefined).sort((a, b) => Math.abs(RING[a] - far) - Math.abs(RING[b] - far))
    return drum && { drum, isWaiting: false }
  }

  /** He pulls a planet out of its place, or turns one that is on the wheel. */
  grab({ drum, isWaiting }: Touch, ray: Raycaster): void {
    const model = this.models[drum]
    this.held = { drum, offset: 0, at: this.point(ray).clone(), isOnWheel: !isWaiting }
    if (!isWaiting) this.held.offset = model.angle - this.angleTo(this.held.at)
    this.drag(ray)
  }

  /** The beat the planet would start on now, or nothing beside the wheel. */
  drag(ray: Raycaster): { drum: Drum; first?: number } | undefined {
    const { held } = this
    if (!held) return undefined
    held.at.copy(this.point(ray))
    const far = held.at.distanceTo(this.layout.wheel)
    held.isOnWheel = far < REACH
    if (!held.isOnWheel) {
      held.offset = 0
      return { drum: held.drum }
    }
    return { drum: held.drum, first: firstFor(held.drum, Math.round(((this.angleTo(held.at) + held.offset) / (Math.PI * 2)) * BEATS)) }
  }

  drop(): void {
    this.held = undefined
  }

  private angleTo({ x, y }: Vector3): number {
    return Math.atan2(x - this.layout.wheel.x, y - this.layout.wheel.y)
  }

  shake(drum: Drum): void {
    this.shakes[drum] = 1
  }

  // ---------- The music ----------

  /** The hand is on this beat. */
  beat(beat: number): void {
    this.slices?.flash(beat)
    for (const drum of drumsAt(this.state, beat)) this.models[drum].bump(Math.floor(beat / EVERY[drum]))
  }

  /** This planet plays all by itself. */
  sing(drum: Drum, beat: number): void {
    this.models[drum].bump(beat / EVERY[drum])
  }

  /** A ring around this planet runs out while it plays, or goes away. */
  playing(drum?: Drum, seconds = 0): void {
    this.timer.start(drum, seconds)
    if (drum) this.timer.ring.position.copy(this.slot(this.song.tray.indexOf(drum)))
  }

  jump(beat: number): void {
    for (const hole of this.holes[beat]) hole.jump()
  }

  /** Sparks on the rim, in the color of the planets that play there. */
  spark(beat: number): void {
    const at = spotAt(angleOf(beat), RIM, 0.3).add(this.layout.wheel)
    this.puffs.burst(at, 7, 2, 0.35, drumsAt(this.state, beat).map((drum) => COLOR[drum]).concat('#fff3c4'), 0.9)
  }

  celebrate(seconds: number): void {
    this.party = seconds
  }

  /** `now` is where the hand is, in beats. */
  update(dt: number, now: number): void {
    const layout = this.camera.aspect < 1 ? TALL : WIDE
    if (layout !== this.layout) this.isLaid = false
    this.layout = layout
    const far = distanceFor(this.camera, ...layout.fit)
    // A long phone has room left over. Everything moves down a bit there, away from the speech bubble.
    const spare = 2 * far * Math.tan(MathUtils.degToRad(this.camera.fov / 2)) - layout.fit[1]
    this.camera.position.set(0, layout === TALL ? Math.min(1.3, spare * 0.22) : 0, far)
    this.wheel.position.copy(layout.wheel)
    this.party = Math.max(0, this.party - dt)
    this.hand.rotation.z = -angleOf(now)
    this.darken(now)
    this.star.rotation.y += dt * 0.15
    this.blink(dt)
    this.timer.update(dt)
    this.slices?.update(dt)
    for (const hole of this.holes.flat()) hole.update(dt)
    DRUMS.forEach((drum) => this.move(drum, dt, now))
    this.isLaid = true
    this.puffs.update(dt)
  }

  /** The planets cross the star, and it gets darker. */
  private darken(now: number): void {
    const near = Math.round(now)
    const off = now - near
    const dark = this.song.dark[((near % BEATS) + BEATS) % BEATS]
    const shade = dark * MathUtils.smoothstep(0.5 - Math.abs(off), 0, 0.35)
    this.fire.color.copy(FULL).multiplyScalar(1 - shade * 0.32)
    this.passers.forEach((one, i) => {
      one.visible = i < dark
      one.scale.setScalar(i ? 0.2 : 0.26)
      const y = dark === 1 ? 0.1 : 0.42 - i * 0.7
      one.position.set(off * 2 * Math.sqrt(1 - y * y), y, 1.1)
    })
  }

  private slot(i: number): Vector3 {
    return this.layout.slot(i, this.song.tray.length)
  }

  /** Moves a planet toward where it belongs. */
  private move(drum: Drum, dt: number, now: number): void {
    const { models, held, layout } = this
    const model = models[drum]
    const i = this.song.tray.indexOf(drum)
    model.group.visible = i >= 0
    const spare = this.plates[DRUMS.indexOf(drum)]
    spare.visible = i >= 0
    if (i < 0) return
    spare.position.copy(this.slot(i)).setZ(-0.4)
    const mine = held?.drum === drum ? held : undefined
    const isOn = mine ? mine.isOnWheel : this.state[drum] !== undefined
    const k = !this.isLaid || calm.matches ? 1 : 1 - Math.exp(-14 * dt)
    model.group.position.lerp(isOn ? layout.wheel : (mine?.at ?? this.slot(i)), mine && !isOn ? Math.max(k, 0.6) : k)
    const shake = (this.shakes[drum] = Math.max(0, (this.shakes[drum] ?? 0) - dt * 2))
    if (shake) model.group.position.x += Math.sin(shake * 25) * shake * 0.06
    model.radius = MathUtils.lerp(model.radius, isOn ? RING[drum] : 0.82, k)
    const goal = mine && isOn ? this.angleTo(mine.at) + mine.offset : angleOf(this.state[drum] ?? 0)
    // The copies all look the same, so it never has to turn farther than to the next one.
    const same = angleOf(EVERY[drum])
    model.angle = MathUtils.lerp(model.angle, goal + Math.round((model.angle - goal) / same) * same, k)
    const sway = this.party && !calm.matches ? Math.sin((now / 3) * Math.PI) * 0.13 * Math.min(1, this.party) * (DRUMS.indexOf(drum) % 2 ? 1 : -1) : 0
    model.draw(dt, MathUtils.clamp((model.radius - 0.82) / (RING[drum] - 0.82), 0, 1), sway)
  }
}

const FULL = new Color(1.05, 1.05, 1.05)
