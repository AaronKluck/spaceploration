import { AdditiveBlending, CylinderGeometry, Group, IcosahedronGeometry, MathUtils, Mesh, MeshPhysicalMaterial, SphereGeometry, TorusGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { once } from '../core/once'
import { bakeBall } from '../world/bake'
import { paint } from '../world/paint'
import { halo } from '../world/planets'
import { edit, NOISE } from '../world/shading'
import type { Painted } from './paintedPlanets'
import { glowing } from './pulsar'

/** How far away the moon and the station are. When he looks at it, the pulsar is on the left, so -z is on our side. */
const [MOON, STATION] = [1.75, 1.72]

/**
 * A heavy planet under very thick air. The light of the pulsar, from +x, makes the top of the clouds glow. One moon is a
 * diamond that throws rainbows, and an old round station hides in the shade.
 */
export function diamond(): Painted {
  const ball = once('diamond-ball', () => new SphereGeometry(1, 64, 40))
  const planet = new Mesh(ball, once('diamond-clouds', () => new MeshPhysicalMaterial({ map: bakeBall(CLOUDS, { width: 1024 }), roughness: 0.6, emissiveMap: bakeBall(HOT, { width: 512 }), emissive: '#ffffff', emissiveIntensity: 0.6 })))
  const rainbows = new Mesh(ball, once('diamond-rainbows', rainbowSkin))
  rainbows.scale.setScalar(1.012)
  rainbows.renderOrder = 2
  rainbows.raycast = () => undefined
  const moon = new Mesh(gemShape(), gemSkin())
  moon.scale.setScalar(0.27)
  const station = stationModel()
  station.scale.setScalar(0.36)
  station.position.set(-STATION, -0.35, -0.45)
  let time = 0
  return {
    group: new Group().add(planet, halo('#6fd0ff', 0.75, 1.22, true), halo('#ff9a5a', 0.35, 1.1, true), rainbows, moon, station),
    update(dt) {
      time += dt
      const way = 0.9 + Math.sin(time * 0.22) * 1.15
      // Always on the side that we see and that has light, or there would be no rainbows.
      moon.position.set(Math.cos(way) * MOON * 0.75 + 0.35, 0.62 + Math.sin(time * 0.3) * 0.12, -Math.sin(way) * MOON * 0.8 - 0.55)
      moon.rotation.set(time * 0.16, time * 0.4, 0)
      rainbows.rotation.z = Math.sin(time * 0.3) * 0.12
      rainbowAt.value = MathUtils.lerp(-0.5, 0.5, 0.5 + 0.5 * Math.sin(time * 0.35))
      station.rotation.set(0.5, time * 0.18, 0.25)
    },
  }
}

const CLOUDS = `
  vec3 bend = vec3(fbm(d * 2.0), fbm(d * 2.0 + 5.0), fbm(d * 2.0 + 9.0)) - 0.5;
  float curl = fbm(vec3(d.x, d.y * 3.4, d.z) * 2.8 + bend * 5.5);
  float band = sin(d.y * 11.0 + bend.x * 9.0);
  vec3 color = mix(vec3(0.03, 0.07, 0.22), vec3(0.1, 0.36, 0.5), smoothstep(0.3, 0.55, curl));
  color = mix(color, vec3(0.32, 0.14, 0.46), smoothstep(0.0, 0.9, band) * 0.6);
  color = mix(color, vec3(0.55, 0.86, 0.86), smoothstep(0.54, 0.72, curl) * 0.85);
  // Holes, where he can look down into the dark.
  color *= mix(1.0, 0.18, smoothstep(0.42, 0.3, fbm(d * 4.2 + bend * 3.0 + 13.0)));
  result.rgb = pow(color, vec3(2.0));`

/** The clouds glow where the beam crashes into them. */
const HOT = `
  float day = smoothstep(0.25, 1.0, d.x + (fbm(d * 5.0) - 0.5) * 0.5);
  float curl = fbm(vec3(d.x, d.y * 3.0, d.z) * 4.0 + 3.0);
  result.rgb = mix(vec3(0.7, 0.08, 0.12), vec3(1.0, 0.5, 0.16), curl) * day * smoothstep(0.35, 0.7, curl);`

const rainbowAt = { value: 0 }

/** Bows of every color on the clouds, that wander slowly. */
const rainbowSkin = () => {
  const skin = glowing(
    `
    vec3 at = normalize(vPart);
    vec3 spot = normalize(vec3(0.35, 0.1 + rainbowAt, -0.9));
    float far = acos(clamp(dot(at, spot), -1.0, 1.0));
    float light = 0.0;
    vec3 color = vec3(0.0);
    for (int i = 0; i < 2; i++) {
      float t = (far - (0.34 + float(i) * 0.42)) / 0.2;
      if (t < 0.0 || t > 1.0) continue;
      vec3 bow = clamp(abs(fract(0.83 - t * 0.83 + vec3(0.0, 0.667, 0.333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0);
      color += bow * smoothstep(0.0, 0.2, t) * smoothstep(1.0, 0.8, t) * (i == 0 ? 0.5 : 0.24);
    }
    float torn = 0.45 + 0.55 * smoothstep(0.35, 0.6, noise(at * 5.0 + flow * 0.05));
    gl_FragColor = vec4(color * torn * smoothstep(-0.25, 0.35, at.x) * 0.7, 1.0);`,
    { rainbowAt },
    `uniform float rainbowAt; ${NOISE}`,
  )
  skin.blending = AdditiveBlending
  return skin
}

const gemShape = () => once('gem', () => new IcosahedronGeometry(1, 1).toNonIndexed())

/** Every face has its own color of the rainbow, which changes as it turns. */
export const gemSkin = (): MeshPhysicalMaterial =>
  once('gem-skin', () =>
    edit(new MeshPhysicalMaterial({ color: '#dff4ff', roughness: 0.06, metalness: 0.1, clearcoat: 1, flatShading: true, envMapIntensity: 3 }), 'gem', {
      vertex: ['varying vec3 vPart;', 'vPart = position;'],
      head: `varying vec3 vPart; ${NOISE}`,
      color: '',
      normal: `
        float tilt = dot(normal, normalize(vViewPosition));
        vec3 colors = 0.5 + 0.5 * cos(6.2831 * (tilt * 1.7 + dot(normal, vec3(0.7, 1.1, 0.3)) + vec3(0.0, 0.33, 0.67)));
        totalEmissiveRadiance += colors * 0.55 + vec3(0.9, 0.97, 1.0) * pow(max(0.0, tilt), 22.0) * 1.2;`,
    }),
  )

/** The old station from far away: a round deck with a hump in the middle and three arms, like the one that he visits. */
function stationModel(): Group {
  const deck = new Mesh(once('far-station', () => mergeGeometries([new TorusGeometry(1, 0.13, 10, 48).rotateX(Math.PI / 2), new CylinderGeometry(0.42, 0.62, 0.34, 24), ...[0, 1, 2].map((i) => new CylinderGeometry(0.07, 0.07, 1.1, 8).rotateZ(Math.PI / 2).translate(0.55, 0, 0).rotateY((i / 3) * Math.PI * 2))])), paint('#b9a7e0', 'panels'))
  const lamps = new Mesh(
    once('far-lamps', () => mergeGeometries(Array.from({ length: 12 }, (_, i) => new SphereGeometry(0.06, 8, 6).translate(Math.cos((i / 12) * Math.PI * 2) * 1.13, 0, Math.sin((i / 12) * Math.PI * 2) * 1.13)))),
    once('far-lamp', () => new MeshPhysicalMaterial({ color: '#7dffc8', emissive: '#3dffb0', emissiveIntensity: 1.6 })),
  )
  return new Group().add(deck, lamps)
}
