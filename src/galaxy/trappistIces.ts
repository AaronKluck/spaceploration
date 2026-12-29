import { IcosahedronGeometry, InstancedMesh, MathUtils, Mesh, MeshPhysicalMaterial, Object3D, SphereGeometry, Vector3 } from 'three'
import { once } from '../core/once'
import { bakeBall } from '../world/bake'
import { halo } from '../world/planets'
import { clock, edit, NOISE } from '../world/shading'
import { flesh } from './flesh'
import { ball, skin, type Painted } from './paintedPlanets'
import { DAY, selfLit, slow, towardStar } from './trappistRocks'

/** A roof of ice. Something glows in the deep water under it, and swims in swirls. */
export function lights(): Painted {
  const map = once('painted-lights-map', () => bakeBall('result = vec4(smoothstep(0.03, 0.0, abs(fbm(d * 3.2 + (fbm(d * 6.0) - 0.5) * 0.7) - 0.5)) + smoothstep(0.02, 0.0, abs(fbm(d * 7.0 + 4.0) - 0.5)) * 0.6, fbm(d * 3.0 + 8.0), fbm(d * 15.0), 1.0);', { width: 1024, data: true }))
  const ice = edit(new MeshPhysicalMaterial({ map, roughness: 0.22, clearcoat: 0.8 }), 'painted-lights', {
    uniforms: { clock },
    vertex: ['varying vec3 vPart;', 'vPart = position;'],
    head: `varying vec3 vPart; uniform float clock; ${NOISE}`,
    color: `
      vec3 here = texture2D(map, vMapUv).rgb;
      diffuseColor.rgb = mix(mix(vec3(0.012, 0.05, 0.13), vec3(0.09, 0.2, 0.34), smoothstep(0.35, 0.62, here.g)), vec3(0.5, 0.7, 0.85), clamp(here.r, 0.0, 1.0) * 0.5) * (0.75 + here.b * 0.4);
      float shine = 0.0;
      vec3 swim = vec3(0.0), at = normalize(vPart);
      for (int i = 0; i < 6; i++) {
        float n = float(i), turn = clock * (0.1 + n * 0.012) + n * 2.4, high = sin(clock * 0.13 + n * 1.9) * 0.7;
        vec3 middle = vec3(cos(turn) * sqrt(1.0 - high * high), high, sin(turn) * sqrt(1.0 - high * high));
        vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), middle)), top = cross(middle, side);
        vec2 p = vec2(dot(at, side), dot(at, top));
        float far = length(p) + step(dot(at, middle), 0.0) * 9.0;
        float arms = 0.5 + 0.5 * sin(atan(p.y, p.x) * 3.0 + log(far + 0.02) * 5.0 + clock * 2.2);
        float glow = smoothstep(0.5, 0.05, far) * (0.25 + arms * arms);
        swim += mix(vec3(0.0, 1.0, 0.5), vec3(0.45, 0.1, 1.0), fract(n * 0.37 + 0.2)) * glow;
      }
      float dots = smoothstep(0.55, 0.8, noise(at * 34.0 + vec3(0.0, clock * 0.5, 0.0)));
      totalEmissiveRadiance += swim * (0.5 + dots * 1.6 + clamp(here.r, 0.0, 1.0) * 0.8);`,
  })
  const planet = new Mesh(ball(), ice)
  return { group: towardStar(DAY, planet, halo('#9fe8ff', 0.6, 1.12, true)), update: (dt) => (planet.rotation.y += slow(dt) * 0.03) }
}

/** An ocean planet. The planet next door flies around it, and pulls up a mountain of water. */
export function bulge(): Painted {
  const pull = { value: new Vector3(1, 0, 0) }
  const map = once('painted-bulge-map', () => bakeBall('result = vec4(fbm(d * 5.0 + fbm(d * 4.0) * 1.5), fbm(d * vec3(3.0, 6.0, 3.0) + 6.0), fbm(d * 22.0), 1.0);', { width: 1024, data: true }))
  const sea = edit(new MeshPhysicalMaterial({ map, roughness: 0.16, clearcoat: 1 }), 'painted-bulge', {
    uniforms: { pull, clock },
    vertex: [
      'varying float vHigh; varying vec3 vPart; uniform vec3 pull;',
      `float near = max(0.0, dot(normal, pull));
      vHigh = pow(near, 9.0);
      transformed += normal * vHigh * 0.42;
      vNormal = normalize(normalMatrix * normalize(normal - (pull - normal * near) * 9.0 * pow(near, 8.0) * 0.36));
      vPart = position;`,
    ],
    head: `varying float vHigh; varying vec3 vPart; uniform float clock; uniform vec3 pull; ${NOISE}`,
    color: `
      vec3 here = texture2D(map, vMapUv).rgb;
      vec3 at = normalize(vPart);
      vec3 water = mix(vec3(0.02, 0.08, 0.3), vec3(0.05, 0.4, 0.62), smoothstep(0.35, 0.65, here.r));
      water = mix(water, vec3(0.1, 0.75, 0.8), smoothstep(0.1, 0.75, vHigh));
      // Foam runs down from the top in rings.
      float far = acos(clamp(dot(at, pull), -1.0, 1.0));
      float ring = smoothstep(0.75, 1.0, sin(far * 34.0 - clock * 4.0 + noise(at * 9.0) * 4.0)) * smoothstep(0.95, 0.25, far) * smoothstep(0.42, 0.55, noise(at * 20.0));
      water = mix(water, vec3(1.0), max(ring * 0.8, smoothstep(0.86, 0.98, vHigh + (here.b - 0.5) * 0.3)));
      diffuseColor.rgb = mix(water, vec3(1.0), smoothstep(0.55, 0.68, here.g) * smoothstep(0.35, 0.1, vHigh) * 0.85);`,
  })
  const planet = new Mesh(once('painted-fine-ball', () => new SphereGeometry(1, 128, 80)), sea)
  const neighbor = new Mesh(ball(), skin('bulge-neighbor', 'vec3 color = mix(vec3(0.62, 0.8, 0.95), vec3(0.95, 0.98, 1.0), smoothstep(0.4, 0.6, fbm(d * 4.0))); color = mix(color, vec3(0.45, 0.25, 0.3), smoothstep(0.03, 0.0, abs(fbm(d * 5.0) - 0.5)) * 0.7);'))
  neighbor.scale.setScalar(0.3)
  let time = 0
  return {
    group: towardStar(DAY, planet, halo('#8fd8ff', 0.6, 1.12, true), neighbor),
    update(dt) {
      time += slow(dt)
      const turn = time * 0.55
      onWay(neighbor.position, turn).multiplyScalar(1.95)
      // Water needs a moment to follow.
      onWay(pull.value, turn - 0.12)
    },
  }
}

/** Tipped, so that he mostly sees the mountain from the side. */
const onWay = (out: Vector3, turn: number): Vector3 => out.set(Math.cos(turn), Math.sin(turn) * 0.85, Math.sin(turn) * 0.53)

const FLAKES = 260

/** Dark rock under a thick coat of frozen air. It falls as snow on the night side, and steams away where the star shines. */
export function airsnow(): Painted {
  const ground = `
    float far = acos(clamp(d.x, -1.0, 1.0)) + (fbm(d * 4.5) - 0.5) * 0.6;
    vec3 rock = mix(vec3(0.3, 0.16, 0.2), vec3(0.62, 0.36, 0.32), smoothstep(0.35, 0.65, fbm(d * 7.0)));
    float ridge = abs(fbm(d * vec3(4.0, 8.0, 4.0) + 3.0) - 0.5) * 4.0;
    vec3 snow = mix(vec3(0.72, 0.68, 0.95), vec3(1.0, 0.97, 1.0), smoothstep(0.0, 0.5, ridge));
    vec3 color = mix(rock, snow, smoothstep(0.62, 0.7, far));
    color = mix(color, vec3(0.55, 0.85, 1.0), smoothstep(0.55, 0.63, far) * smoothstep(0.75, 0.67, far));`
  const flakes = new InstancedMesh(once('air-flake', () => new IcosahedronGeometry(1, 0)), flesh('air-flake', '1.0, 1.0, 1.0', { color: '#ffffff', emissive: '#b9b0ff', emissiveIntensity: 0.5 }), FLAKES)
  flakes.frustumCulled = false
  flakes.raycast = () => undefined
  const one = new Object3D()
  let time = 0
  return {
    group: towardStar(0.5, new Mesh(ball(), selfLit(skin('airsnow', ground))), halo('#d9d0ff', 0.7, 1.16, true), flakes),
    update(dt) {
      time += slow(dt)
      for (let i = 0; i < FLAKES; i++) blow(one, flakes, i, (time * 0.13 + some(i, 1)) % 1)
      flakes.instanceMatrix.needsUpdate = true
    },
  }
}

/** Always the same number from 0 to 1 for the same flake. */
const some = (i: number, k: number): number => Math.abs(Math.sin(i * 12.9 + k * 78.2) * 43758.5) % 1

/** From the warm side up into the sky, around to the cold side, and down again. */
function blow(one: Object3D, flakes: InstancedMesh, i: number, t: number): void {
  const around = some(i, 2) * Math.PI * 2
  const far = 0.1 + some(i, 3) * 0.55 + t * (0.9 + some(i, 4) * 1.7)
  const high = 1 + Math.sin(t * Math.PI) ** 0.7 * (0.16 + some(i, 5) * 0.3)
  one.position.set(Math.cos(far), Math.sin(far) * Math.cos(around), Math.sin(far) * Math.sin(around)).multiplyScalar(high)
  // Thin air at first, and thick flakes in the end.
  one.scale.setScalar((0.006 + MathUtils.smoothstep(t, 0.2, 0.75) * (0.014 + some(i, 6) * 0.018)) * Math.min(1, (1 - t) * 14))
  one.rotation.set(t * 9 + i, t * 7, 0)
  one.updateMatrix()
  flakes.setMatrixAt(i, one.matrix)
}
