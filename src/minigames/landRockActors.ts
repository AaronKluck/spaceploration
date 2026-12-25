import { BackSide, Color, CylinderGeometry, Group, MathUtils, Mesh, ShaderMaterial, Vector3 } from 'three'
import { Debris } from '../world/effects'
import { paint, solid } from '../world/paint'
import { boulder } from '../world/terrain'
import { RING, type Rock, type RockField } from './landRocks'

const PIECES = 8
const BEAM_TALL = 40

/** A tall light above the ring, so he can see where to go from high up. Only its far side is drawn, so it never covers the lander. */
function lightBeam(): Mesh {
  const shape = new CylinderGeometry(RING, RING, BEAM_TALL, 48, 1, true).translate(0, BEAM_TALL / 2, 0)
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: BackSide,
    uniforms: { color: { value: new Color('#ffd23c') } },
    vertexShader: `varying vec2 vUv; varying vec3 vNormal2, vEye;
      void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); vUv = uv; vNormal2 = normalMatrix * normal; vEye = -p.xyz; gl_Position = projectionMatrix * p; }`,
    // Soft at the sides, and fading out toward the top.
    fragmentShader: `uniform vec3 color; varying vec2 vUv; varying vec3 vNormal2, vEye;
      void main() {
        float facing = abs(dot(normalize(vNormal2), normalize(vEye)));
        gl_FragColor = vec4(color, 0.6 * pow(facing, 1.4) * (1.0 - vUv.y * 0.7));
        #include <colorspace_fragment>
      }`,
  })
  return new Mesh(shape, material)
}

/** The rocks you see, and the light above the clear spot. Rocks break apart when the lander hits them. */
export class RockActors {
  readonly group = new Group()
  private readonly beam = lightBeam()
  private readonly pieces = new Debris(7, 0.12)
  private readonly standing: { rock: Rock; model: Group }[]

  constructor(
    { rocks, ring }: RockField,
    private readonly color: string,
  ) {
    this.standing = rocks.map((rock) => ({ rock, model: this.stack(rock) }))
    this.beam.position.x = ring
    this.group.add(this.beam, ...this.standing.map((s) => s.model))
  }

  /** He made it, so the light goes out. */
  finish(): void {
    this.beam.visible = false
  }

  /** Breaks the rocks that were just hit. */
  shatter(): void {
    for (const { rock, model } of this.standing) {
      if (!rock.smashed || !model.visible) continue
      model.visible = false
      for (let i = 0; i < PIECES; i++) this.throwPiece(rock)
    }
  }

  sweepUp(): void {
    this.pieces.clear()
  }

  update(dt: number): void {
    this.pieces.update(dt)
  }

  private stone(): Mesh {
    const stone = solid(boulder(), paint(this.color, 'rock'))
    stone.rotation.y = Math.random() * 7
    return stone
  }

  /** A tall rock is a few stones balanced on top of each other. */
  private stack({ x, wide, tall }: Rock): Group {
    const g = new Group()
    const count = Math.max(1, Math.round(tall / 1.5))
    const each = tall / count
    for (let i = 0; i < count; i++) {
      const stone = this.stone()
      const across = wide * 2 * (1 - i * 0.14)
      stone.scale.set(across, each * 1.35, across)
      stone.position.set(MathUtils.randFloatSpread(0.2) * i, each * (i + 0.45), 0)
      g.add(stone)
    }
    g.position.x = x
    return g
  }

  private throwPiece({ x, wide, tall }: Rock): void {
    const piece = this.stone()
    piece.scale.setScalar(MathUtils.randFloat(0.25, 0.65))
    piece.position.set(x + MathUtils.randFloatSpread(wide * 2), Math.random() * tall, MathUtils.randFloatSpread(1))
    this.group.add(piece)
    this.pieces.add(piece, new Vector3(MathUtils.randFloatSpread(7), MathUtils.randFloat(2, 6), MathUtils.randFloat(-2, 4)), 6)
  }
}
