import { CircleGeometry, CylinderGeometry, Group, InstancedMesh, MathUtils, Matrix4, Mesh, PlaneGeometry, Quaternion, ShaderMaterial, TorusGeometry, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { quality } from '../core/quality'
import { ALIEN_METAL, shining } from '../world/kuiper/ruinsBuilt'
import { paint, solid } from '../world/paint'
import { polished } from './foldModels'

const RADIUS = 4.75
const LAMPS = 21
const DARK = '#2a2356'

/** The giant gate behind the sheet of space. A part of its lamps goes on for every map he solves. */
export class FoldGate {
  readonly body = new Group()
  private readonly on: InstancedMesh
  private readonly off: InstancedMesh
  private readonly portal = new Mesh(new CircleGeometry(RADIUS - 0.35, 64), portalMaterial())
  /** From 0, closed, to 1. */
  private open = 0
  private wanted = 0

  constructor() {
    const lamp = new CylinderGeometry(0.15, 0.15, 0.14, 16).rotateX(Math.PI / 2)
    this.on = new InstancedMesh(lamp, shining('#25d9f0', 0.9), LAMPS)
    this.off = new InstancedMesh(lamp, paint(DARK), LAMPS)
    const pillars = [-1, 1].flatMap((side) => [6.4, 8.6, 11.2].map((x, i) => new CylinderGeometry(0.34, 0.62, 9 - i * 1.4, 6).rotateZ(side * (0.05 + i * 0.06)).translate(side * x, -2.4 - i * 0.7, -2 - i * 2.2)))
    const ground = solid(new PlaneGeometry(90, 60).rotateX(-Math.PI / 2), paint('#7fb2dc', 'frost'))
    ground.position.y = -6.1
    ground.receiveShadow = false
    this.portal.position.z = -0.25
    this.portal.visible = false
    this.body.add(
      new Mesh(new TorusGeometry(RADIUS, 0.36, quality.light ? 10 : 20, quality.light ? 60 : 120), polished(ALIEN_METAL)),
      solid(mergeGeometries(pillars)!, paint(ALIEN_METAL, 'metal')),
      this.on,
      this.off,
      this.portal,
      ground,
    )
    this.body.position.z = -1.3
    this.light(0)
  }

  /** As big as it must be to go around a sheet this many squares wide. */
  fit(size: number): void {
    this.body.scale.setScalar(size / 6)
  }

  /** Lights up this share of the lamps, starting at the top. */
  light(share: number): void {
    const lit = Math.round(share * LAMPS)
    const [at, turn, one, all] = [new Vector3(), new Quaternion(), new Vector3(1, 1, 1), new Matrix4()]
    for (let i = 0; i < LAMPS; i++) {
      const a = Math.PI / 2 - (i / LAMPS) * Math.PI * 2
      all.compose(at.set(Math.cos(a) * RADIUS, Math.sin(a) * RADIUS, 0.33), turn, one)
      if (i < lit) this.on.setMatrixAt(i, all)
      else this.off.setMatrixAt(i - lit, all)
    }
    this.on.count = lit
    this.off.count = LAMPS - lit
    this.on.instanceMatrix.needsUpdate = this.off.instanceMatrix.needsUpdate = true
  }

  /** Opens or closes the way to somewhere far away. */
  set isOpen(isOpen: boolean) {
    this.wanted = isOpen ? 1 : 0
  }

  update(dt: number): void {
    this.open = MathUtils.damp(this.open, this.wanted, this.wanted ? 1.6 : 4, dt)
    this.portal.visible = this.open > 0.01
    const { uniforms } = this.portal.material
    uniforms.open.value = this.open
    uniforms.time.value += dt
  }
}

/** Stars that race toward him, in colors that he has never seen in the sky. It opens from the middle. */
function portalMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { open: { value: 0 }, time: { value: 0 } },
    vertexShader: 'varying vec2 at; void main() { at = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      varying vec2 at; uniform float open, time;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        float r = length(at);
        if (r > open) discard;
        float a = atan(at.y, at.x);
        vec3 color = mix(vec3(0.02, 0.0, 0.12), vec3(0.16, 0.05, 0.42), r);
        for (int i = 0; i < 3; i++) {
          float layer = float(i);
          float around = (a / 6.2832 + 0.5) * (34.0 + layer * 18.0);
          float slice = floor(around);
          float seed = hash(vec2(slice, layer));
          float way = fract(seed * 7.0 - time * (0.3 + seed * 0.4) + 0.4 / (r + 0.12));
          // Thin, round and pointed at the back, like a star that races past.
          float across = abs(fract(around) - 0.5 + (seed - 0.5) * 0.5) * 2.0;
          float streak = smoothstep(0.55, 1.0, way) * smoothstep(0.42, 0.0, across) * step(0.4, seed) * smoothstep(0.03, 0.35, r);
          color += streak * 1.5 * mix(vec3(0.45, 0.95, 1.0), vec3(1.0, 0.6, 0.95), hash(vec2(slice, 9.0)));
        }
        color += vec3(0.55, 0.85, 1.0) * 0.05 / (r + 0.05);
        color += vec3(0.35, 0.95, 1.0) * smoothstep(0.1, 0.0, open - r) * 1.6;
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }`,
  })
}
