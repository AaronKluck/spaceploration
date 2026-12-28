import { CatmullRomCurve3, Color, DoubleSide, Group, InstancedMesh, MathUtils, Object3D, Vector3 } from 'three'
import { flesh } from './flesh'
import { bead, lamp } from './glimmerShapes'
import { Noodle } from './noodle'

const { sin, cos, PI } = Math
const TURN = PI * 2
/** How long it is, and how often its two strings go around each other. */
const [LONG, TWISTS] = [3.1, 4.2]
const BEADS = 26
const FEELERS = 6
/** Never quite along the body. */
const UP = new Vector3(0.02, 1, 0.05)
const COLORS = ['#7df3ff', '#ffffff', '#b58cff']

/** One string and then the other: thick in the front third, like a sea snake that has eaten. */
const wide = (t: number): number => 0.15 * Math.pow(sin(PI * Math.min(1, t * 0.92 + 0.09)), 0.7) + 0.015

const string = (name: string, color: string, rim: string) => flesh(`twistle-${name}`, rim, { color, side: DoubleSide, roughness: 0.25 })

/**
 * Two strings twisted like a rope, with beads that glow between them, and a wreath of feelers in front, like a feather star.
 * It swims after its own head, wherever `path` goes.
 */
export class Twistle {
  readonly group = new Group()
  /** 0 is lazy, and 1 is wild. */
  joy = 0
  private wild = 0
  private time: number
  private readonly strings = [string('one', '#2b6bff', '0.4, 0.9, 1.0'), string('two', '#8a35e8', '1.0, 0.5, 1.0')].map((skin) => new Noodle(60, 7, (t) => 0.052 * (1 - t * 0.6), skin))
  private readonly feelers = Array.from({ length: FEELERS }, () => new Noodle(9, 5, (t) => 0.022 * (1 - t * 0.7), string('one', '#2b6bff', '0.4, 0.9, 1.0')))
  private readonly beads = new InstancedMesh(bead(), lamp(), BEADS + FEELERS)
  private readonly one = new Object3D()
  private readonly spine = Array.from({ length: 14 }, () => new Vector3())
  private readonly curve = new CatmullRomCurve3(this.spine)
  private readonly along = new Vector3()
  private readonly side = new Vector3()
  private readonly up = new Vector3()

  constructor(start = 0) {
    this.time = start
    this.beads.frustumCulled = false
    for (let i = 0; i < BEADS + FEELERS; i++) this.beads.setColorAt(i, new Color(COLORS[i % 3]))
    this.group.add(...[...this.strings, ...this.feelers].map(({ mesh }) => mesh), this.beads)
    this.update(0)
  }

  /** Loops that never quite repeat. They get much bigger when it is happy. */
  private path(s: number, out: Vector3): Vector3 {
    const big = 0.85 + this.wild * 0.75
    return out.set(cos(s) * big, sin(s * 2) * (0.32 + this.wild * 0.75) + sin(s * 0.7) * 0.1, sin(s) * big * 0.6)
  }

  update(dt: number): void {
    this.wild = MathUtils.damp(this.wild, this.joy, 1.8, dt)
    this.time += dt * (0.55 + this.wild * 1.6)
    // Slower ones are bent more, so the body always is about as long.
    this.spine.forEach((point, i) => this.path(this.time - (i / 13) * (LONG / (1 + this.wild * 0.75)), point))
    this.strings.forEach((one, n) => one.bend((t, out) => this.beside(t, t * TWISTS * TURN + n * PI + this.time * 1.2, wide(t), out)))
    this.pulse()
    this.wave()
    this.beads.instanceMatrix.needsUpdate = true
  }

  /** A point that is this far beside the middle line. */
  private beside(t: number, turn: number, far: number, out: Vector3): void {
    this.curve.getPoint(t, out)
    this.frame(t)
    out.addScaledVector(this.side, cos(turn) * far).addScaledVector(this.up, sin(turn) * far)
  }

  private frame(t: number): void {
    this.curve.getTangent(t, this.along).negate()
    this.side.crossVectors(this.along, UP).normalize()
    this.up.crossVectors(this.side, this.along)
  }

  /** Light runs from the front to the back. */
  private pulse(): void {
    for (let i = 0; i < BEADS; i++) {
      const t = (i + 0.7) / (BEADS + 0.5)
      this.curve.getPoint(t, this.one.position)
      const beat = Math.pow(0.5 + 0.5 * sin(t * 14 - this.time * 5), 3)
      this.one.scale.setScalar(wide(t) * (0.42 + beat * 0.34))
      this.one.updateMatrix()
      this.beads.setMatrixAt(i, this.one.matrix)
    }
  }

  private wave(): void {
    this.feelers.forEach((one, i) => {
      const turn = (i / FEELERS) * TURN + this.time * 0.5
      const open = 0.24 + 0.1 * sin(this.time * 2.4 + i)
      const at = (t: number, out: Vector3): void => {
        this.curve.getPoint(0, out)
        this.frame(0)
        const far = 0.05 + sin(t * PI * 0.62) * open
        out.addScaledVector(this.along, t * 0.42).addScaledVector(this.side, cos(turn + t * 0.7) * far).addScaledVector(this.up, sin(turn + t * 0.7) * far)
      }
      one.bend(at)
      at(1.04, this.one.position)
      this.one.scale.setScalar(0.042)
      this.one.updateMatrix()
      this.beads.setMatrixAt(BEADS + i, this.one.matrix)
    })
  }
}
