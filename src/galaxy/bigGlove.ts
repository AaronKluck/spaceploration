import { CapsuleGeometry, Group, MathUtils, SphereGeometry, TorusGeometry } from 'three'
import { once } from '../core/once'
import { paint, solid } from '../world/paint'
import { gold } from './goldenParts'

const CLOTH = '#e8663a'
/** x and y where each finger starts, how far it leans, and how long it is: a thumb on each side, and five in the middle. */
const FINGERS: [number, number, number, number][] = [[-0.4, -0.08, 1.15, 0.26], [-0.33, 0.24, 0.42, 0.36], [-0.17, 0.33, 0.2, 0.43], [0, 0.36, 0, 0.46], [0.17, 0.33, -0.2, 0.43], [0.33, 0.24, -0.42, 0.36], [0.4, -0.08, -1.15, 0.26]]

/** A glove for a hand with seven fingers, as wide as he is tall. The open hand looks along z. */
export class BigGlove {
  readonly group = new Group()
  /** Where the ball lies. */
  readonly palm = new Group()
  private readonly fingers: { root: Group; tip: Group }[]
  private grip = 0
  /** 0 is wide open, and 1 is closed. */
  closed = 0.25

  constructor() {
    const cloth = paint(CLOTH, 'cloth')
    const hand = solid(once('glove-hand', () => new SphereGeometry(0.44, 28, 20).scale(1, 0.98, 0.42)), cloth)
    const pad = solid(once('glove-pad', () => new SphereGeometry(0.33, 24, 16).scale(1, 0.95, 0.3).translate(0, -0.02, 0.12)), paint('#ffb45e', 'cloth'))
    const cuff = solid(once('glove-cuff', () => new TorusGeometry(0.2, 0.07, 12, 32).rotateX(Math.PI / 2).scale(1, 1, 0.75).translate(0, -0.46, 0)), gold())
    this.fingers = FINGERS.map(([x, y, lean, long]) => {
      const root = new Group()
      const tip = new Group()
      const part = (name: string, thick: number): ReturnType<typeof solid> => solid(once(`glove-${name}-${long}`, () => new CapsuleGeometry(thick, long * 0.5, 6, 14).translate(0, long * 0.28, 0)), cloth)
      tip.position.y = long * 0.56
      tip.add(part('tip', 0.082))
      root.add(part('root', 0.092), tip)
      const holder = new Group().add(root)
      holder.position.set(x, y, 0)
      holder.rotation.z = lean
      this.group.add(holder)
      return { root, tip }
    })
    this.palm.position.set(0, 0.06, 0.33)
    this.group.add(hand, pad, cuff, this.palm)
  }

  update(dt: number): void {
    this.grip = MathUtils.damp(this.grip, this.closed, 9, dt)
    for (const { root, tip } of this.fingers) {
      root.rotation.x = 0.1 + this.grip * 0.95
      tip.rotation.x = 0.15 + this.grip * 1.15
    }
  }
}
