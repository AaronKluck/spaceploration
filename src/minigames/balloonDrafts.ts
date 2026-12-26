import { ConeGeometry, Group, Mesh, MeshBasicMaterial, PlaneGeometry, ShaderMaterial, Vector3 } from 'three'
import { once } from '../core/once'
import { clock, NOISE } from '../world/shading'
import type { Draft } from './balloonCourse'
import type { BalloonView } from './balloonView'

const [RISING, SINKING] = ['#ffffff', '#4a2a7a']
const ARROWS = 3
/** Some of its own height that it reaches past both spots. */
const EXTRA = 0.35

/** A column of air from one height to the next, with arrows that run the way it goes. */
export class DraftColumn {
  readonly group = new Group()
  private readonly air: Mesh
  private readonly arrows: Mesh[]
  private readonly at = new Vector3()

  constructor(private readonly draft: Draft) {
    const { way } = draft
    this.air = new Mesh(once('draft-air', () => new PlaneGeometry(1, 1)), once(`draft-paint-${way}`, () => swirl(way)))
    this.air.renderOrder = -1
    const paint = once(`draft-arrow-${way}`, () => new MeshBasicMaterial({ color: way > 0 ? RISING : SINKING, transparent: true, opacity: 0.95, fog: false }))
    const cone = once('draft-arrow', () => new ConeGeometry(0.22, 0.3, 24))
    this.arrows = Array.from({ length: ARROWS }, () => new Mesh(cone, paint))
    if (way < 0) for (const arrow of this.arrows) arrow.rotation.z = Math.PI
    this.group.add(this.air, ...this.arrows)
  }

  update(time: number, view: BalloonView): void {
    const { col, row, way } = this.draft
    view.at(col, row + way / 2, this.air.position, -1.2)
    this.air.scale.set(0.9, view.tall * (1 + 2 * EXTRA), 1)
    this.arrows.forEach((arrow, i) => {
      const t = (time * 0.35 + i / ARROWS) % 1
      view.at(col, row + way * (t * (1 + EXTRA) - EXTRA / 2), this.at, -0.8)
      // To the side of the middle, where the balloon and its path are.
      arrow.position.copy(this.at)
      arrow.position.x += i % 2 ? 0.27 : -0.27
      arrow.scale.setScalar(Math.sin(t * Math.PI) ** 0.5)
    })
  }
}

/** Soft streaks that rush up or down. */
const swirl = (way: 1 | -1) =>
  new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { time: clock },
    vertexShader: 'varying vec2 vAt; void main() { vAt = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform float time; varying vec2 vAt;
      ${NOISE}
      void main() {
        float side = abs(vAt.x - 0.5) * 2.0;
        float n = noise(vec3(vAt.x * 7.0, vAt.y * 2.5 - time * ${(way * 1.6).toFixed(1)}, 3.0));
        float a = smoothstep(1.0, 0.7, side) * smoothstep(0.0, 0.2, vAt.y) * smoothstep(1.0, 0.8, vAt.y);
        gl_FragColor = vec4(${way > 0 ? '1.0, 0.97, 0.85' : '0.30, 0.14, 0.42'}, a * (0.4 + 0.5 * smoothstep(0.35, 0.75, n)));
        #include <colorspace_fragment>
      }`,
  })
