import { AdditiveBlending, CatmullRomCurve3, Group, Mesh, PointLight, ShaderMaterial, TubeGeometry, Vector3 } from 'three'
import { once } from '../core/once'
import { clock, NOISE } from '../world/shading'
import type { Painted } from './paintedPlanets'
import { star } from './star'
import { watchPost } from './watchPost'

/** Where the watching post hangs beside the little star. */
const POST = new Vector3(0.1, 0.62, 0.62)
/** The big star is in the middle of the scene, and toward +x from here. The post leans, so that its light blows into the sail. */
const [BIG_STAR, LEAN] = [new Vector3(), 0.6]

/** The little star with its trail in the gas, and the watching post beside it, which sips from the big star. */
export function post(): Painted {
  const little = star(['#a9ccff', '#e2efff', '#ffffff'])
  little.scale.setScalar(0.5)
  little.position.set(-0.1, -0.4, -0.1)
  const { group: small, machine } = watchPost(BIG_STAR, true)
  small.scale.setScalar(0.1)
  const leaning = new Group().add(small)
  leaning.position.copy(POST)
  leaning.rotation.z = LEAN
  // The light of the whole scene comes from above, and would leave the side toward the big star black.
  const glow = new PointLight('#ff9a66', 0.8, 2)
  glow.position.set(POST.x + 0.6, POST.y - 0.45, POST.z - 0.3)
  let time = 0
  return {
    group: new Group().add(little, wake(), leaning, glow, straw()),
    update(dt) {
      time += dt
      little.rotation.y += dt * 0.2
      leaning.position.y = POST.y + Math.sin(time * 0.9) * 0.03
      small.rotation.set(Math.sin(time * 0.7) * 0.05, time * 0.12, 0)
      machine.update(dt)
    },
  }
}

const tube = (points: [number, number, number][], wide: number) => new TubeGeometry(new CatmullRomCurve3(points.map((at) => new Vector3(...at))), 40, wide, 10)

/** It curves back around the big star, on the way that the little one came. */
function wake(): Mesh {
  const mesh = new Mesh(once('post-wake', () => tube([[-0.1, -0.4, 0.1], [0, -0.42, 1], [0.4, -0.45, 1.9], [1.1, -0.5, 2.7]], 0.34)), once('post-wake-paint', wakePaint))
  mesh.renderOrder = 2
  mesh.raycast = () => undefined
  return mesh
}

const wakePaint = (): ShaderMaterial =>
  new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { clock },
    vertexShader: 'varying vec2 vUv; varying vec3 vAt, vOut, vEye; void main() { vUv = uv; vAt = position; vec4 p = modelViewMatrix * vec4(position, 1.0); vOut = normalMatrix * normal; vEye = -p.xyz; gl_Position = projectionMatrix * p; }',
    fragmentShader: `uniform float clock; varying vec2 vUv; varying vec3 vAt, vOut, vEye;
      ${NOISE}
      void main() {
        float soft = pow(abs(dot(normalize(vOut), normalize(vEye))), 1.8);
        float gas = noise(vec3(vAt.xy * 5.0, vAt.z * 2.4 - clock * 0.8)) * 0.65 + noise(vAt * 11.0) * 0.35;
        float thick = soft * smoothstep(0.0, 0.12, vUv.x) * pow(max(0.0, 1.0 - vUv.x), 1.4) * smoothstep(0.25, 0.7, gas);
        gl_FragColor = vec4(mix(vec3(0.5, 0.72, 1.0), vec3(1.0, 0.35, 0.2), vUv.x) * thick * 0.95, 1.0);
        #include <colorspace_fragment>
      }`,
  })

/** Gold drops run through it, from the big star to the post. */
function straw(): Mesh {
  const paint = once('post-straw-paint', () => new ShaderMaterial({
    uniforms: { clock },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float clock; varying vec2 vUv;
      void main() {
        float drop = smoothstep(0.55, 0.95, sin(vUv.x * 60.0 + clock * 7.0) * 0.5 + 0.5);
        gl_FragColor = vec4(mix(vec3(0.85, 0.42, 0.08), vec3(1.0, 0.95, 0.6), drop), 1.0);
        #include <colorspace_fragment>
      }`,
  }))
  const mesh = new Mesh(once('post-straw', () => tube([[POST.x, POST.y - 0.12, POST.z], [0.7, 0.2, 0.75], [1.6, 0.35, 0.4], [3.2, 0.1, 0]], 0.017)), paint)
  mesh.raycast = () => undefined
  return mesh
}
