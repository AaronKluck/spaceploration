import { Color, Group, HemisphereLight, InstancedMesh, MathUtils, Object3D, Plane, PointLight, Vector3, type Mesh, type Raycaster } from 'three'
import { calm } from '../core/engine'
import { note, noiseAt, play, soundTime } from '../core/sound'
import { crabSky } from '../galaxy/crabSky'
import { wisps } from '../galaxy/pulsar'
import { WarpShip } from '../galaxy/warpShip'
import { Puffs } from '../world/effects'
import { light } from '../world/paint'
import { sceneIn } from '../world/sky'
import { isShady, reach, ringOf, SLICES, sliceOf, startOf, type Deck, type State, type Step } from './lighthouseBoard'
import { PulsarBeam } from './lighthouseBeam'
import { crossMark, doorModel, goodMark, helperModel, plateShape, plateSkin, ringMark, wallFront, wallModel } from './lighthouseModels'
import { around, DeckView, EDGES, placeOf, SLICE, TOP } from './lighthousePlaces'

const HOP = 0.3
/** Seconds that he tumbles away when the beam gets him. */
const BLOWN = 1.1
const FLOOR = new Plane(new Vector3(0, 1, 0), -TOP)
const [OPEN, SHADE] = [new Color('#a79ac4'), new Color('#2c2a5e')]
const SPARKS = ['#ffffff', '#9fd2ff', '#8dffd0', '#ffd76a']

/** A spot where he could go now. */
export interface Mark {
  step: Step
  /** The beam would get him there. */
  isTrap: boolean
  isGood: boolean
}

/** The round deck, the pulsar in its middle, and whoever crosses it. */
export class LighthouseStage {
  readonly scene = sceneIn('space', 95).scene
  readonly view = new DeckView()
  readonly ship = new WarpShip()
  readonly beam = new PulsarBeam()
  private readonly deckParts = new Group()
  private readonly helper = helperModel()
  private readonly door = doorModel()
  private readonly rings = Array.from({ length: 5 }, ringMark)
  private readonly crosses = Array.from({ length: 5 }, crossMark)
  private readonly good = goodMark()
  private readonly puffs = new Puffs(70)
  private deck!: Deck
  private state!: State
  /** What he is doing: hopping somewhere, or flying off. */
  private move?: { from: Vector3; to: Vector3; time: number; long: number; then: () => void; isBlown?: boolean }
  private showsNext = false
  private isDancing = false
  private time = 0

  constructor() {
    // From the usual sky, only what shiny things reflect.
    this.scene.clear()
    this.scene.add(crabSky(95))
    const day = light(this.scene, 7, new Vector3(-6, 9, 5))
    day.intensity = 1.5
    // The only shadows here come from the pulsar, or he would hide in the wrong ones.
    day.castShadow = false
    const shine = new PointLight('#9cc8ff', 26, 14, 1.4)
    shine.position.y = 0.9
    // They start past the deck, so that the gaps in it are dark.
    const far = wisps(4.6, 30)
    far.position.y = -2.4
    this.scene.add(new HemisphereLight('#9db4ff', '#3a1c4c', 1.25), shine, far, this.deckParts, this.beam.group, this.helper, this.door, this.puffs.mesh, this.ship.group, ...this.rings, ...this.crosses, this.good)
  }

  lay(deck: Deck): void {
    this.deck = deck
    for (const part of this.deckParts.children) if (part instanceof InstancedMesh) part.dispose()
    this.deckParts.clear()
    const first = startOf(deck)
    const o = new Object3D()
    for (let ring = 0; ring < deck.rings; ring++) {
      const spots = Array.from({ length: SLICES }, (_, slice) => ring * SLICES + slice).filter((spot) => !deck.holes.includes(spot))
      const plates = new InstancedMesh(plateShape(ring), plateSkin(), spots.length)
      spots.forEach((spot, i) => {
        o.rotation.y = sliceOf(spot) * SLICE
        o.updateMatrix()
        plates.setMatrixAt(i, o.matrix)
        plates.setColorAt(i, isShady(deck, first, spot) ? SHADE : OPEN)
      })
      this.deckParts.add(plates)
    }
    deck.rocks.forEach((spot, i) => {
      const wall = wallModel(ringOf(spot), i)
      wall.rotation.y = sliceOf(spot) * SLICE
      this.deckParts.add(wall)
    })
    placeOf(deck.door, TOP + 0.02, this.door.position)
    this.beam.shape(deck.beams, deck.rings, this.reaches(first))
    this.reset()
  }

  private reaches(state: State): (number | undefined)[] {
    return Array.from({ length: SLICES }, (_, slice) => {
      const ring = reach(this.deck, state, slice)
      return ring < this.deck.rings ? wallFront(ring) : undefined
    })
  }

  reset(): void {
    this.state = startOf(this.deck)
    this.move = undefined
    this.isDancing = false
    this.beam.set(this.state.beam)
    this.mark([], false)
    placeOf(this.state.at, TOP, this.helper.position)
    this.helper.rotation.set(0, 0, 0)
    this.helper.scale.setScalar(0.01)
    this.burst(this.state.at, 10, 1.2)
  }

  /** `showsNext` paints the slice where the beam goes next. */
  mark(marks: Mark[], showsNext: boolean): void {
    this.showsNext = showsNext
    this.rings.forEach((ring, i) => this.put(ring, marks.filter(({ isTrap }) => !isTrap)[i]))
    this.crosses.forEach((cross, i) => this.put(cross, marks.filter(({ isTrap }) => isTrap)[i]))
    this.put(this.good, marks.find(({ isGood }) => isGood))
  }

  private put(model: Object3D, mark?: Mark): void {
    model.visible = !!mark
    if (mark) placeOf(mark.step.to, TOP + 0.05, model.position)
  }

  /** The spot nearest to his finger, out of these. */
  pick(ray: Raycaster, spots: number[]): number | undefined {
    const p = ray.ray.intersectPlane(FLOOR, new Vector3())
    if (!p) return undefined
    const far = spots.map((spot) => p.distanceTo(placeOf(spot)))
    const best = far.indexOf(Math.min(...far))
    return far[best] < 0.95 ? spots[best] : undefined
  }

  // ---------- What happens ----------

  hop(step: Step, state: State, then: () => void): void {
    this.state = state
    this.mark([], false)
    if (step.way === 'wait') return then()
    play('pop')
    const to = placeOf(step.to)
    this.helper.rotation.y = Math.atan2(to.x - this.helper.position.x, to.z - this.helper.position.z)
    this.move = { from: this.helper.position.clone(), to, time: 0, long: HOP, then }
  }

  /** The beam goes one notch on. */
  turnBeam(): void {
    this.beam.turn()
    const now = soundTime()
    if (now === undefined) return
    noiseAt(now, 260, 1100, 0.4, 'bandpass', 0.22)
    note(now, 92, 124, 0.42, 'sine', 0.4)
  }

  /** The light blows him right off the deck. */
  blowAway(then: () => void): void {
    const { position } = this.helper
    play('puff')
    this.burst(this.state.at, 16, 2)
    this.move = { from: position.clone(), to: around(sliceOf(this.state.at) * SLICE, EDGES[this.deck.rings] + 4.5, 2.6), time: 0, long: BLOWN, isBlown: true, then }
  }

  private burst(spot: number, count: number, speed: number): void {
    this.puffs.burst(placeOf(spot, 0.6), count, speed, 0.16, SPARKS, 0.9)
  }

  dance(): void {
    this.isDancing = true
    this.burst(this.deck.door, 34, 3)
  }

  // ---------- Every frame ----------

  update(dt: number): void {
    this.time += dt
    this.view.aim(this.deck.rings)
    this.beam.update(dt, this.showsNext)
    this.fly(dt)
    const beat = 1 + Math.sin(this.time * 4) * 0.05
    for (const mark of [...this.rings, this.good]) mark.scale.setScalar(beat)
    const glow = this.door.children[0] as Mesh
    glow.scale.setScalar(0.92 + Math.sin(this.time * 2) * 0.08)
    this.puffs.update(dt)
    this.view.placeShip(this.ship.group)
    this.ship.update(dt, 0)
  }

  private fly(dt: number): void {
    const { helper, move } = this
    if (!move?.isBlown) helper.scale.setScalar(MathUtils.damp(helper.scale.x, 1, 12, dt))
    if (!move) {
      if (this.isDancing && !calm.matches) {
        helper.position.y = TOP + Math.abs(Math.sin(this.time * 7)) * 0.4
        helper.rotation.y += dt * 5
      }
      return
    }
    move.time = Math.min(1, move.time + dt / move.long)
    const t = move.time
    helper.position.lerpVectors(move.from, move.to, t)
    if (move.isBlown) {
      helper.rotation.x += dt * 7
      helper.rotation.z += dt * 5
      helper.scale.setScalar(1 - t * 0.75)
    } else helper.position.y += Math.sin(t * Math.PI) * 0.38
    if (t < 1) return
    this.move = undefined
    move.then()
  }
}
