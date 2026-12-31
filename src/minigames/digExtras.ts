import { BoxGeometry, DoubleSide, Group, MathUtils, Mesh, MeshBasicMaterial, Shape, ShapeGeometry, type Object3D, type Scene } from 'three'
import type { DigTwist } from '../content/place'
import { once } from '../core/once'
import { clock, edit, NOISE } from '../world/shading'
import { COLS, ROWS } from './digBoard'
import { TOP } from './digScenery'
import { BEAT, SLIDING, tapsLeft, type Dig } from './digTurns'

/** Things around the blocks that only some digs have. */
export interface Extra {
  readonly shape: Object3D
  /** A new board, or something changed on it. */
  show(dig: Dig, isNew: boolean): void
  update(dt: number): void
}

const IN_FRONT = 0.75

const EXTRAS: Partial<Record<DigTwist, () => Extra>> = {
  lava: () => new Lava(),
  slide: () => new Arrows(),
}

export function extrasFor(twists: DigTwist[], scene: Scene): Extra[] {
  const extras = twists.flatMap((twist) => EXTRAS[twist]?.() ?? [])
  for (const { shape } of extras) scene.add(shape)
  return extras
}

/** How far the lava reaches to the front. */
export const LAVA_FRONT = 0.65
/** How deep the lava goes. On a phone, he can see far down. */
const DEPTH = ROWS + 8

/** It comes up in front of the layers that it has swallowed. */
class Lava implements Extra {
  /** Its top is at y = 0. */
  readonly shape = new Mesh(new BoxGeometry(COLS + 0.1, DEPTH, 2 * LAVA_FRONT, 40, 1, 1).translate(0, -DEPTH / 2, 0), melted())
  private goal = 0

  show({ lava }: Dig, isNew: boolean): void {
    this.goal = TOP - ROWS + lava - (lava ? 0.08 : 0.2)
    if (isNew) this.shape.position.y = this.goal
  }

  update(dt: number): void {
    this.shape.position.y = MathUtils.damp(this.shape.position.y, this.goal, 3.5, dt)
  }
}

/** Slow, bright streaks with a dark skin here and there, and a hot edge on top. */
const melted = (): MeshBasicMaterial =>
  once('dig-lava', () => {
    return edit(new MeshBasicMaterial({ toneMapped: false }), 'dig-lava', {
      uniforms: { clock },
      vertex: ['varying vec3 vPart;', 'vPart = position;'],
      head: `varying vec3 vPart; uniform float clock; ${NOISE}`,
      color: `
        vec3 q = vec3(vPart.x * 0.9, vPart.y * 1.4 + clock * 0.12, vPart.z);
        float heat = noise(q * 1.6 + noise(q * 2.7 + clock * 0.1) * 1.8) * 0.7 + noise(q * 5.0 - clock * 0.15) * 0.3;
        vec3 c = mix(vec3(0.22, 0.03, 0.05), vec3(0.95, 0.16, 0.01), smoothstep(0.34, 0.56, heat));
        c = mix(c, vec3(1.0, 0.62, 0.08), smoothstep(0.58, 0.86, heat));
        diffuseColor.rgb = mix(c, vec3(1.0, 0.7, 0.15), smoothstep(-0.12, 0.0, vPart.y));`,
    })
  })

/** Which way the layers slide. */
class Arrows implements Extra {
  readonly shape = new Group()
  private left = 9
  private time = 0

  constructor() {
    const material = new MeshBasicMaterial({ color: '#fff27a', toneMapped: false, side: DoubleSide })
    SLIDING.forEach((row, i) => {
      for (const side of [-1, 1]) {
        const arrow = new Mesh(once('dig-slide-arrow', arrowShape), material)
        arrow.position.set(side * (COLS / 2 + 0.32), TOP - 0.5 - row, IN_FRONT)
        arrow.rotation.z = i ? Math.PI : 0
        this.shape.add(arrow)
      }
    })
  }

  show(dig: Dig): void {
    this.left = tapsLeft(dig, BEAT)
  }

  /** They get excited right before it happens. */
  update(dt: number): void {
    this.time += dt
    const bounce = this.left === 1 ? 1 + Math.sin(this.time * 14) * 0.18 : 1
    for (const arrow of this.shape.children) arrow.scale.setScalar(bounce)
  }
}

function arrowShape(): ShapeGeometry {
  const s = new Shape()
  s.moveTo(-0.2, 0.08)
  for (const [x, y] of [[0, 0.08], [0, 0.22], [0.24, 0], [0, -0.22], [0, -0.08], [-0.2, -0.08]]) s.lineTo(x, y)
  return new ShapeGeometry(s)
}
