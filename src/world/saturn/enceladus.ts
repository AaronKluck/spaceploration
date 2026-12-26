import { AdditiveBlending, Color, ConeGeometry, DoubleSide, Group, MathUtils, Mesh, ShaderMaterial, Vector3 } from 'three'
import { once } from '../../core/once'
import { craterAt, fbm, latLon, scatterCraters, spot, within } from '../features'
import { clock, NOISE } from '../shading'
import type { World } from '../worlds'

const SOUTH = new Vector3(0, -1, 0)
/** The four tiger stripes are side by side across the south pole: how far each is from the middle, and half its length, in degrees. */
const STRIPES = [
  { across: -10.5, half: 11 },
  { across: -3.6, half: 16 },
  { across: 3.6, half: 16 },
  { across: 10.5, half: 11 },
]
/** Everything around the stripes is smooth and young. */
const SMOOTH = spot(-90, 0, 33)
/** Three craters in a row, touching each other, like a snowman. */
const SNOWMAN = [spot(41.9, 160, 6.2), spot(50.6, 160, 4.7), spot(57.4, 160, 3.4)]
/** Two big craters side by side in the north: Ali Baba and Aladdin. */
const PAIR = [spot(55, -16, 5), spot(59.5, -32, 4.8)]
const CRATERS = scatterCraters(260, 0.9, 3.2, 9.4).filter(
  ({ at }) => at.y > -0.25 && Math.abs(at.dot(latLon(0, 90))) > 0.42 && [...SNOWMAN, ...PAIR].every((s) => within(at, s) > 1.9),
)
/** Deep canyons, away from the craters. */
const CANYONS = [
  { from: latLon(-32, 75), to: latLon(22, 82), wide: 1.5 },
  { from: latLon(-28, 100), to: latLon(12, 104), wide: 1 },
  { from: latLon(-30, -72), to: latLon(35, -60), wide: 1.5 },
  { from: latLon(-25, -98), to: latLon(18, -92), wide: 1.1 },
  { from: latLon(5, -65), to: latLon(-14, -105), wide: 0.8 },
].map(({ from, to, wide }) => {
  const axis = new Vector3().crossVectors(from, to).normalize()
  const middle = from.clone().add(to).normalize()
  return { axis, middle, reach: middle.dot(from), wide }
})

/** Degrees across the stripes and along them. */
const onStripes = (d: Vector3): [number, number] => {
  const down = MathUtils.radToDeg(d.angleTo(SOUTH))
  const a = Math.atan2(d.z, d.x)
  return [down * Math.cos(a), down * Math.sin(a)]
}

export const enceladus: World = {
  tilt: 0,
  jets: STRIPES.flatMap(({ across, half }) => [-0.75, -0.25, 0.25, 0.75].map((t) => ({ across, along: half * t }))),
  surface(d) {
    const wobble = fbm(d, 3, 3, 14.2)
    const fine = fbm(d, 9, 3, 2.7)
    const pole = within(d, SMOOTH) + wobble * 0.35
    if (pole < 1.1) {
      const [x, y] = onStripes(d)
      const stripe = Math.min(...STRIPES.map(({ across, half }) => (Math.abs(y) < half + wobble * 6 ? Math.abs(x - across + Math.sin(y * 0.35) * 0.9 + fine * 2) : 9)))
      if (stripe < 0.75) return { color: '#1f7fa8', height: -0.06 }
      if (stripe < 1.7) return { color: '#8fd6ea', height: 0.03 }
      if (pole > 0.94) return { color: '#a9dcec', height: 0.03 }
      return { color: fine > 0.1 ? '#ffffff' : fine < -0.12 ? '#cfeaf4' : '#ecf8fc', height: fine * 0.05 }
    }
    const crater = craterAt(d, [...SNOWMAN, ...PAIR])
    if (crater < 0.8) return { color: '#a8c9d8', height: -0.06 }
    if (crater < 1) return { color: '#ffffff', height: 0.06 }
    for (const { axis, middle, reach, wide } of CANYONS) {
      if (d.dot(middle) < reach) continue
      const off = Math.abs(MathUtils.radToDeg(Math.asin(d.dot(axis))) + wobble * 7) / wide
      if (off < 1) return { color: '#5fb2cf', height: -0.07 }
      if (off < 1.6) return { color: '#ffffff', height: 0.03 }
    }
    const small = craterAt(d, CRATERS)
    if (small < 0.75) return { color: '#c3dbe5', height: -0.03 }
    if (small < 1) return { color: '#ffffff', height: 0.03 }
    return { color: wobble > 0.12 ? '#ffffff' : wobble < -0.12 ? '#dcedf4' : '#f0f8fb', height: 0.008 }
  },
}

/** Thin sprays of ice, straight out of the tiger stripes. On a world of radius 1, seen best against the dark sky. */
export function jets(spots: { across: number; along: number }[]): Group {
  const group = new Group()
  spots.forEach(({ across, along }, i) => {
    const [x, z] = [MathUtils.degToRad(across), MathUtils.degToRad(along)]
    const out = new Vector3(x, -1, z).normalize()
    const jet = new Mesh(once('jet', () => new ConeGeometry(0.11, 1, 20, 1, true).translate(0, -0.5, 0)), once('jet-paint', jetPaint))
    jet.position.copy(out).multiplyScalar(0.99)
    // The narrow end is at the ground.
    jet.quaternion.setFromUnitVectors(new Vector3(0, -1, 0), out)
    jet.scale.set(0.8, 0.42 + 0.3 * Math.abs(Math.sin(i * 2.4)), 0.8)
    jet.renderOrder = 3
    jet.raycast = () => undefined
    group.add(jet)
  })
  return group
}

const jetPaint = (): ShaderMaterial =>
  new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    blending: AdditiveBlending,
    uniforms: { time: clock, color: { value: new Color('#bfeaff') } },
    vertexShader: `varying vec3 vAt, vNormal2, vEye;
      void main() { vAt = position; vec4 p = modelViewMatrix * vec4(position, 1.0); vNormal2 = normalMatrix * normal; vEye = -p.xyz; gl_Position = projectionMatrix * p; }`,
    fragmentShader: `uniform float time; uniform vec3 color; varying vec3 vAt, vNormal2, vEye;
      ${NOISE}
      void main() {
        float far = -vAt.y;
        float facing = abs(dot(normalize(vNormal2), normalize(vEye)));
        float n = noise(vec3(vAt.xz * 22.0, vAt.y * 7.0 + time * 1.6));
        gl_FragColor = vec4(color * pow(facing, 1.5) * pow(1.0 - far, 1.4) * (0.35 + n * 0.75) * 0.8, 1.0);
        #include <colorspace_fragment>
      }`,
  })
