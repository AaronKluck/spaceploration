import { BufferGeometry, Color, Group, InstancedMesh, MathUtils, Matrix4, MeshBasicMaterial, SphereGeometry, type Mesh, type Vector3 } from 'three'
import { tumble, turned, type Board, type Fall, type Kind, type Spot, type State, type Way } from './rollBoard'
import { crossModel, ghostModel, placeOf } from './rollModels'

/** Dots from one square to the next. */
const DOTS = 4
const MOST_DOTS = 240
/** In front of everything in the wheel. */
const NEAR = 0.5
/** How well he can see the dots, the pale copies and the red crosses: before he turns the wheel, and while he does. The crosses warn him, so they are never very faint. */
const [DOT, GHOST, CROSS] = [[0.2, 1], [0.05, 0.45], [0.75, 1]]
/** Bubbles go the other way, so their dots look different. */
const COLORS: Record<Kind, Color> = { diamond: new Color('#ffffff'), rock: new Color('#ffffff'), bubble: new Color('#b6f25c') }

/** Where everything would roll: dots along the way, and a pale copy where it would stop. A red cross means it would be lost. */
export class RollPreview {
  readonly group = new Group()
  /** What it shows where things stop, and how well he can see it. */
  private ends: { model: Mesh<BufferGeometry, MeshBasicMaterial>; seen: number[] }[] = []
  private readonly dots = new InstancedMesh(new SphereGeometry(0.06, 12, 8), new MeshBasicMaterial({ depthTest: false, transparent: true }), MOST_DOTS)
  private readonly m = new Matrix4()
  /** Every dot, and how many come before it on its way. */
  private places: { at: Vector3; number: number; kind: Kind }[] = []

  constructor() {
    this.dots.frustumCulled = false
    this.dots.setColorAt(0, COLORS.diamond)
    this.dots.renderOrder = 4
    this.group.add(this.dots)
    this.hide()
  }

  /** Shows what would happen after a turn each of these ways. */
  show(board: Board, state: State, ways: Way[]): void {
    this.hide()
    for (const way of ways) {
      const { falls } = tumble(board, { ...state, down: turned(state.down, way) })
      falls.forEach((fall, i) => this.showFall(board.size, board.things[i].kind, fall))
    }
  }

  hide(): void {
    this.group.remove(...this.ends.map(({ model }) => model))
    this.ends = []
    this.places = []
    this.dots.count = 0
  }

  /** The dots grow and shrink one after another, so that he sees which way they go. `clear` is 0 for faint, and up to 1. */
  update(clock: number, angle: number, clear: number): void {
    this.dots.material.opacity = MathUtils.lerp(DOT[0], DOT[1], clear)
    for (const { model, seen } of this.ends) {
      model.rotation.z = -angle
      model.material.opacity = MathUtils.lerp(seen[0], seen[1], clear)
    }
    this.dots.count = Math.min(MOST_DOTS, this.places.length)
    this.places.slice(0, MOST_DOTS).forEach(({ at, number, kind }, i) => {
      const size = 1 + 0.45 * Math.sin(clock * 6 - number * 0.7)
      this.dots.setMatrixAt(i, this.m.makeScale(size, size, size).setPosition(at))
      this.dots.setColorAt(i, COLORS[kind])
    })
    this.dots.instanceMatrix.needsUpdate = this.dots.instanceColor!.needsUpdate = true
  }

  private showFall(size: number, kind: Kind, { steps, end }: Fall): void {
    const way = [...new Set(steps)]
    if (way.length < 2) return
    this.addDots(size, kind, way)
    const isBad = end === 'burned' || end === 'wrong'
    const model = isBad ? crossModel() : ghostModel(kind)
    model.position.copy(placeOf(size, way.at(-1)!, isBad ? NEAR : 0.1))
    this.group.add(model)
    this.ends.push({ model, seen: isBad ? CROSS : GHOST })
  }

  /** Not under the thing itself, and not on the place where it stops. */
  private addDots(size: number, kind: Kind, way: Spot[]): void {
    const all = (way.length - 1) * DOTS
    for (let n = 2; n < all - 1; n++) {
      const step = Math.floor(n / DOTS)
      const [from, to] = [placeOf(size, way[step], NEAR), placeOf(size, way[step + 1], NEAR)]
      this.places.push({ at: from.lerp(to, (n % DOTS) / DOTS), number: n, kind })
    }
  }
}
