import { DoubleSide, Group, Mesh, PlaneGeometry, ShaderMaterial, Vector3 } from 'three'
import { latLon } from '../features'
import { clock, NOISE } from '../shading'

/** How high they go here. The real ones reach about 8 kilometers, which would be far too small to see. */
const TALL = 0.2
/** Up there, the wind takes over and blows them this far sideways. */
const LONG = 0.42

/** Thin columns of dark dust that go straight up, and then bend and drift away with the wind. */
export function plumes(spots: { lat: number; lon: number }[]): Group {
  const group = new Group()
  for (const { lat, lon } of spots) {
    const out = latLon(lat, lon)
    const east = new Vector3(0, 1, 0).cross(out).normalize()
    const north = new Vector3().crossVectors(out, east)
    const wind = east.multiplyScalar(0.86).add(north.multiplyScalar(0.5)).normalize()
    const mesh = new Mesh(column(out, wind), dust())
    mesh.renderOrder = 1
    // Taps go through them to the ground.
    mesh.raycast = () => undefined
    group.add(mesh)
  }
  return group
}

/** One ribbon, twisted so that there is something to see from everywhere. */
function column(out: Vector3, wind: Vector3): PlaneGeometry {
  const side = new Vector3().crossVectors(out, wind)
  const g = new PlaneGeometry(1, 1, 48, 1)
  const [p, uv] = [g.getAttribute('position'), g.getAttribute('uv')]
  const at = new Vector3()
  for (let i = 0; i < p.count; i++) {
    const t = uv.getX(i)
    const up = TALL * (1 - Math.exp(-t * 7))
    const along = LONG * t * t * (1.6 - 0.6 * t)
    const wide = (uv.getY(i) - 0.5) * (0.045 + 0.17 * t)
    // The column faces sideways, and the part that drifts lies flat.
    const lie = Math.min(1, t / 0.4)
    at.copy(out).multiplyScalar(1 + up).addScaledVector(wind, along).addScaledVector(side, wide * (0.5 + 0.5 * lie)).addScaledVector(wind, wide * (1 - lie))
    p.setXYZ(i, at.x, at.y, at.z)
  }
  return g
}

const dust = (): ShaderMaterial =>
  new ShaderMaterial({
    side: DoubleSide,
    transparent: true,
    depthWrite: false,
    uniforms: { time: clock },
    vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float time; varying vec2 at;
      ${NOISE}
      void main() {
        float n = noise(vec3(at.x * 9.0 - time * 0.7, at.y * 3.0, 2.0)) * 0.7 + noise(vec3(at.x * 26.0 - time * 1.4, at.y * 7.0, 5.0)) * 0.3;
        float thick = smoothstep(0.5, 0.1, abs(at.y - 0.5) + (n - 0.5) * 0.35) * smoothstep(1.0, 0.45, at.x) * (0.55 + 0.6 * n);
        gl_FragColor = vec4(mix(vec3(0.035, 0.025, 0.03), vec3(0.13, 0.095, 0.10), at.x), min(0.92, thick));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
