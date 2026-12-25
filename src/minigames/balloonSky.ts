import {
  Color,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  ShaderMaterial,
  type Scene,
} from 'three'
import type { BalloonRules, PlaceId, World } from '../content/place'
import { once } from '../core/once'
import { quality } from '../core/quality'
import { clock, NOISE } from '../world/shading'
import { boulder, heightAt, stones, terrain, type Terrain } from '../world/terrain'
import { COLS } from './balloonCourse'
import type { BalloonView } from './balloonView'

/** How far behind the balloon the painted sky is. */
const BACK = 70
const STREAKS = 34
/** Streaks blow in on the left and out on the right of this much space. */
const SPAN = COLS + 14

/** Air that gets cooler, faster and cloudier with height, over the ground far below. */
export class BalloonSky {
  private readonly land: Group
  private readonly wall: Mesh<PlaneGeometry, ShaderMaterial>
  private readonly streaks: InstancedMesh
  private readonly winds: number[]
  private readonly lines: { row: number; x: number; y: number; long: number }[]
  private readonly m = new Matrix4()

  constructor(scene: Scene, id: PlaceId, world: World, { winds, air }: BalloonRules) {
    this.winds = winds
    this.land = once(`balloon-land-${id}-${quality.light}`, () => makeLand(world))
    this.wall = new Mesh(new PlaneGeometry(1, 1), painted(winds, air))
    this.wall.renderOrder = -7
    this.streaks = new InstancedMesh(streak(), new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.75, depthWrite: false, fog: false }), STREAKS)
    this.streaks.frustumCulled = false
    const total = winds.reduce((sum, w) => sum + w, 0)
    // The faster the wind, the more streaks, and the longer they are.
    this.lines = winds.flatMap((wind, row) =>
      Array.from({ length: Math.floor((STREAKS * wind) / total) }, () => ({ row, x: Math.random() * SPAN, y: Math.random() - 0.5, long: 0.25 + wind * 0.3 * (0.6 + Math.random() * 0.8) })),
    )
    this.streaks.count = this.lines.length
    scene.add(this.land, this.wall, this.streaks)
  }

  /** `shift` is how far the world has slid to the left. */
  update(dt: number, view: BalloonView, shift: number): void {
    this.land.position.set(-shift, view.floor - 0.12, 0)
    const { wall, m } = this
    const { distance, camera, tall } = view
    const grow = (distance + BACK) / distance
    wall.position.set(0, camera.position.y, -BACK)
    wall.scale.set(view.reach * 2.1 * camera.aspect * grow, view.reach * 2.1 * grow, 1)
    const { uniforms } = wall.material
    uniforms.middle.value = camera.position.y / tall
    uniforms.high.value = (view.reach * 2.1) / tall
    uniforms.wide.value = view.reach * 2.1 * camera.aspect
    this.lines.forEach((line, i) => {
      line.x = (line.x + this.winds[line.row] * 1.1 * dt) % SPAN
      m.makeScale(line.long, view.size, 1).setPosition(line.x - SPAN / 2, (line.row + line.y * 0.86) * tall, -1.5)
      this.streaks.setMatrixAt(i, m)
    })
    this.streaks.instanceMatrix.needsUpdate = true
  }
}

/** Fades out at both ends. */
function streak(): PlaneGeometry {
  const shape = new PlaneGeometry(1, 0.035, 2, 1)
  const clear = [0, 1, 0, 0, 1, 0]
  return shape.setAttribute('color', new Float32BufferAttribute(clear.flatMap((a) => [1, 1, 1, a]), 4)) as PlaneGeometry
}

function painted(winds: number[], air: string[]): ShaderMaterial {
  const rows = air.length
  return new ShaderMaterial({
    uniforms: {
      air: { value: air.map((c) => new Color(c)) },
      winds: { value: winds },
      time: clock,
      middle: { value: 0 },
      high: { value: 1 },
      wide: { value: 1 },
    },
    vertexShader: 'varying vec2 vAt; void main() { vAt = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform vec3 air[${rows}]; uniform float winds[${rows}]; uniform float time, middle, high, wide; varying vec2 vAt;
      ${NOISE}
      float puffy(vec3 p) {
        float s = 0.0, a = 0.55;
        for (int i = 0; i < ${quality.light ? 3 : 5}; i++) { s += a * noise(p); p = p * 2.1 + vec3(1.7, 9.2, 3.1); a *= 0.5; }
        return s;
      }
      void main() {
        float row = middle + vAt.y * high;
        float x = vAt.x * wide;
        vec3 c = air[0];
        for (int i = 1; i < ${rows}; i++) c = mix(c, air[i], smoothstep(float(i) - 0.85, float(i) - 0.15, row));
        // Each height is its own band, blown along at its own speed.
        int band = int(clamp(floor(row + 0.5), 0.0, ${rows - 1}.0));
        float edge = abs(fract(row) - 0.5);
        float slide = time * winds[band] * 0.22;
        float n = puffy(vec3((x - slide) * 0.3, row * 1.7, float(band) * 5.0));
        float cloudy = smoothstep(1.2, 2.2, row);
        float cloud = smoothstep(0.44, 0.66, n) * cloudy;
        float lit = clamp(0.5 + (n - puffy(vec3((x - slide) * 0.3 - 0.16, row * 1.7 + 0.22, float(band) * 5.0))) * 3.0, 0.0, 1.0);
        c = mix(c, mix(c * vec3(0.74, 0.64, 0.56), vec3(1.0, 0.96, 0.84), lit), cloud * 0.75 * smoothstep(0.0, 0.16, edge));
        c *= 1.0 + (n - 0.5) * 0.22 * (1.0 - cloudy);
        // Heat shimmers over the ground.
        c += vec3(0.35, 0.05, 0.0) * smoothstep(0.75, -0.4, row) * (0.6 + 0.4 * noise(vec3(x * 1.4, row * 5.0 - time * 1.3, 2.0)));
        c *= 1.0 - 0.1 * smoothstep(0.05, 0.0, edge) * step(0.0, row) * step(row, ${rows - 1}.0);
        // Stronger, because the picture softens bright colors later.
        gl_FragColor = vec4(pow(c, vec3(1.3)) * 1.12, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
}

const VOLCANOES = [[-5, -40, 2.3, 6], [7, -55, 2.9, 8], [-24, -50, 2.6, 7], [25, -44, 2.2, 6]]

/** A wide strip of ground, with volcanoes far away. */
function makeLand({ ground, rock }: World): Group {
  const cone = (d: number, wide: number) => Math.max(0, 1 - d / wide) ** 1.5 - 0.7 * Math.max(0, 0.22 - d / wide)
  const land: Terrain = {
    soil: ground,
    rock,
    craters: [[-4, -7, 1.6], [6, -11, 2.2], [15, -9, 1.8], [-14, -12, 2.4]].map(([x, z, r]) => ({ x, z, r })),
    // It slopes down toward us, so that it fills the bottom of a tall screen too.
    hills: (x, z) => VOLCANOES.reduce((sum, [vx, vz, tall, wide]) => sum + tall * cone(Math.hypot(x - vx, z - vz), wide * 1.7), Math.min(0, (6 - z) * 0.35)),
    flat: 3,
    width: 130,
    detail: quality.light ? 120 : 240,
  }
  const rocks = stones(120, rock, (at) => {
    at.set((Math.random() - 0.5) * 50, 0, 3 - Math.random() ** 1.5 * 26)
    at.y = heightAt(land, at.x, at.z)
  }, boulder(quality.light ? 3 : 6))
  if (quality.light) rocks.castShadow = false
  const g = new Group().add(terrain(land), rocks)
  // Seen almost from the side, so that the ground stays low.
  g.scale.z = 0.4
  return g
}
