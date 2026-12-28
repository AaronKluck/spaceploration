import { AdditiveBlending, DodecahedronGeometry, Group, MathUtils, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, SphereGeometry, TorusGeometry, Vector3, type Object3D } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { calm } from '../core/engine'
import { once } from '../core/once'
import { bakeBall } from '../world/bake'
import { halo } from '../world/planets'
import { edit } from '../world/shading'
import { flesh } from './flesh'
import { ball, skin, type Painted } from './paintedPlanets'

/** How far the day side turns toward us. With less, he sees half of the night side, too. */
export const [DAY, HALF] = [0.75, 0.2]

/** Their star is on the left, so the day side (+x) turns there. */
export function towardStar(turn: number, ...parts: Object3D[]): Group {
  const group = new Group().add(...parts)
  group.rotation.y = Math.PI + turn
  return new Group().add(group)
}

/** So that there is something to see on the night side. */
export function selfLit(material: MeshPhysicalMaterial): MeshPhysicalMaterial {
  material.emissiveMap = material.map
  material.emissive.set('#ffffff')
  material.emissiveIntensity = 0.28
  return material
}

/** Less happens if he asked for calm pictures. */
export const slow = (dt: number): number => dt * (calm.matches ? 0.3 : 1)

const RINGS = 5

/** Dark green rock that melts from the inside, each time a ring of the star's magnet runs through it. */
export function cooker(): Painted {
  const heat = { value: 0 }
  const map = once('painted-cooker-map', () =>
    bakeBall(
      `
      float crack = smoothstep(0.045, 0.0, abs(fbm(d * 4.0 + (fbm(d * 7.0) - 0.5) * 0.8) - 0.5)) + smoothstep(0.03, 0.0, abs(fbm(d * 8.0 + 5.0) - 0.5)) * 0.6;
      float pool = smoothstep(0.57, 0.68, fbm(d * 3.1 + 9.0));
      result = vec4(clamp(crack, 0.0, 1.0), pool, fbm(d * 9.0), 1.0);`,
      { width: 1024, data: true },
    ),
  )
  const ground = edit(new MeshPhysicalMaterial({ map, roughness: 0.55, clearcoat: 0.3 }), 'painted-cooker', {
    uniforms: { heat },
    head: 'uniform float heat;',
    color: `
      vec3 here = texture2D(map, vMapUv).rgb;
      diffuseColor.rgb = mix(vec3(0.035, 0.05, 0.035), vec3(0.17, 0.2, 0.08), smoothstep(0.35, 0.65, here.b));
      float melted = max(here.r * (0.45 + heat * 0.75), smoothstep(0.75 - heat * 0.6, 1.0 - heat * 0.5, here.g));
      totalEmissiveRadiance += mix(vec3(0.75, 0.05, 0.0), vec3(1.0, 0.6, 0.12), smoothstep(0.45, 1.0, melted)) * melted * (0.6 + heat * 0.6);`,
  })
  const rings = Array.from({ length: RINGS }, () => new Mesh(once('cooker-ring', () => new TorusGeometry(1, 0.018, 8, 72).rotateY(Math.PI / 2)), new MeshBasicMaterial({ color: '#59b8ff', transparent: true, blending: AdditiveBlending, depthWrite: false })))
  let time = 0
  return {
    group: towardStar(DAY, new Mesh(ball(), ground), halo('#ff7a3a', 0.6, 1.14, false), ...rings),
    update(dt) {
      time += slow(dt)
      heat.value = 0.5 - 0.5 * Math.cos(time * 1.4)
      rings.forEach((ring, i) => {
        const t = (time * 0.22 + i / RINGS) % 1
        ring.position.x = 1.7 - t * 3.4
        ring.scale.setScalar(1.25 + Math.cos((t - 0.5) * Math.PI) * 0.12)
        ring.material.opacity = Math.sin(t * Math.PI) * 0.9
      })
    },
  }
}

const RACE_SECONDS = 5

/** Bare, pale rock. The planet next door races past, and its round shadow runs over the ground. */
export function shadow(): Painted {
  const dark = { value: new Vector3() }
  const map = once('painted-shadow-map', () =>
    bakeBall(
      `
      float high = 0.0;
      for (int i = 0; i < 40; i++) {
        float n = float(i), y = 1.0 - (n + 0.5) / 20.0, turn = n * 2.4 + hash(vec3(n, 5.0, 1.0));
        vec3 middle = vec3(cos(turn) * sqrt(1.0 - y * y), y, sin(turn) * sqrt(1.0 - y * y));
        float size = 0.05 + 0.16 * pow(hash(vec3(n, 2.0, 9.0)), 2.0), far = distance(d, middle) / size + (fbm(d * 12.0) - 0.5) * 0.3;
        high += (smoothstep(0.7, 1.0, far) - 1.0) * 0.7 + exp(-pow((far - 1.05) * 5.0, 2.0)) * 0.5;
      }
      vec3 color = mix(vec3(0.62, 0.42, 0.34), vec3(0.93, 0.78, 0.6), smoothstep(0.35, 0.62, fbm(d * 3.0 + fbm(d * 6.0))));
      color = mix(color, vec3(0.4, 0.27, 0.34), smoothstep(0.55, 0.66, fbm(d * 2.2 + 4.0)));
      color *= 0.85 + 0.3 * fbm(d * 18.0) + high * 0.22;
      result.rgb = pow(clamp(color, 0.0, 1.0), vec3(2.2));`,
      { width: 1024 },
    ),
  )
  const ground = edit(new MeshPhysicalMaterial({ map, roughness: 0.85 }), 'painted-shadow', {
    uniforms: { dark },
    vertex: ['varying vec3 vPart;', 'vPart = position;'],
    head: 'varying vec3 vPart; uniform vec3 dark;',
    color: 'diffuseColor.rgb *= mix(0.07, 1.0, smoothstep(0.32, 0.42, distance(normalize(vPart), dark)));',
  })
  const neighbor = new Mesh(ball(), skin('shadow-neighbor', 'vec3 color = mix(vec3(0.16, 0.2, 0.12), vec3(0.95, 0.3, 0.08), smoothstep(0.05, 0.0, abs(fbm(d * 5.0) - 0.5)));'))
  neighbor.scale.setScalar(0.33)
  let time = 0
  return {
    group: towardStar(DAY, new Mesh(ball(), ground), halo('#ffd0a8', 0.25, 1.08, true), neighbor),
    update(dt) {
      time += slow(dt)
      const side = (((time / RACE_SECONDS) % 1) - 0.5) * 6
      neighbor.position.set(1.75, 0.25, side)
      neighbor.rotation.y = time * 0.4
      // Straight away from the star. Past the edge of the ball there is no shadow.
      const [y, z] = [0.12, side * 0.95]
      dark.value.set(Math.sqrt(Math.max(0, 1 - y * y - z * z)), y, z)
    },
  }
}

/** Seconds that it stays the same, and that it needs to turn around. */
const [STAY, TURN] = [5, 3]

/** Half desert and half ice. Now and then it turns around, and then the ice melts and the desert freezes. */
export function flip(): Painted {
  const warm = { value: new Vector3(1, 0, 0) }
  const map = once('painted-flip-map', () => bakeBall('result = vec4(fbm(d * 4.0 + fbm(d * 5.0)), smoothstep(0.035, 0.0, abs(fbm(d * 5.5 + 3.0) - 0.5)), fbm(d * vec3(5.0, 26.0, 5.0)), 1.0);', { width: 1024, data: true }))
  const ground = edit(new MeshPhysicalMaterial({ map, roughness: 0.6 }), 'painted-flip', {
    uniforms: { warm },
    vertex: ['varying vec3 vPart;', 'vPart = position;'],
    head: 'varying vec3 vPart; uniform vec3 warm;',
    color: `
      vec3 here = texture2D(map, vMapUv).rgb;
      float sun = dot(normalize(vPart), warm) + (here.r - 0.5) * 0.7;
      vec3 sand = mix(vec3(0.75, 0.24, 0.07), vec3(1.0, 0.62, 0.22), smoothstep(0.35, 0.65, here.b)) * (0.7 + here.r * 0.5);
      vec3 ice = mix(vec3(0.82, 0.93, 1.0), vec3(0.2, 0.5, 0.75), here.g * 0.8);
      vec3 water = vec3(0.02, 0.32, 0.42);
      diffuseColor.rgb = mix(mix(ice, water, smoothstep(-0.06, -0.03, sun)), sand, smoothstep(0.05, 0.09, sun));
      totalEmissiveRadiance += diffuseColor.rgb * 0.28;`,
  })
  const planet = new Mesh(ball(), ground)
  const want = new Vector3()
  let time = 0
  return {
    group: towardStar(HALF, planet, halo('#ffe0c0', 0.5, 1.12, true)),
    update(dt) {
      time += slow(dt)
      const [n, t] = [Math.floor(time / (STAY + TURN)), time % (STAY + TURN)]
      planet.rotation.y = (n + MathUtils.smootherstep(t, STAY, STAY + TURN)) * Math.PI
      // The side that the star warms now. The ground needs a while to follow.
      want.set(Math.cos(planet.rotation.y), 0, Math.sin(planet.rotation.y))
      warm.value.lerp(want, 1 - Math.exp(-0.9 * slow(dt)))
    },
  }
}

const ROCKS = 7

/** Red desert that looks at the star, a ring of shiny black forest with blue streams, and ice on the night side. Rocks take off with riders on them. */
export function forest(): Painted {
  const land = `
    float far = acos(clamp(d.x, -1.0, 1.0)) + (fbm(d * 5.0) - 0.5) * 0.4;
    vec3 sand = mix(vec3(0.6, 0.2, 0.17), vec3(0.93, 0.5, 0.36), smoothstep(0.35, 0.62, fbm(d * vec3(5.0, 14.0, 5.0))));
    vec3 ice = mix(vec3(0.95, 0.97, 1.0), vec3(0.6, 0.74, 0.9), smoothstep(0.4, 0.65, fbm(d * 6.0)));
    float leaves = noise(d * 60.0) * 0.6 + noise(d * 110.0) * 0.4;
    vec3 trees = mix(vec3(0.04, 0.02, 0.1), vec3(0.42, 0.28, 0.62), smoothstep(0.62, 0.85, leaves));
    vec3 color = mix(sand, trees, smoothstep(1.02, 1.1, far + (fbm(d * 14.0) - 0.5) * 0.3));
    color = mix(color, ice, smoothstep(1.85, 1.91, far));
    float around = atan(d.z, d.y);
    float way = abs(fract(around * 2.55 + (fbm(d * 4.0 + 2.0) - 0.5) * 1.5) - 0.5);
    color = mix(color, vec3(0.1, 0.85, 0.85), smoothstep(0.075, 0.045, way) * smoothstep(1.91, 1.85, far) * smoothstep(0.62, 0.8, far));
    color = mix(color, vec3(1.0, 0.93, 0.9), smoothstep(0.58, 0.72, fbm(d * vec3(3.0, 5.0, 3.0) + 11.0)) * 0.75);`
  const planet = new Mesh(ball(), selfLit(skin('dark-forest', land, '', () => ({ roughness: 0.3, clearcoat: 0.5 }))))
  const rocks = Array.from({ length: ROCKS }, () => new Mesh(once('rider-rock', () => new DodecahedronGeometry(1, 1)), flesh('rider-rock', '1.0, 0.6, 0.5', { color: '#a8503f', roughness: 0.8, clearcoat: 0 }, 'diffuseColor.rgb *= 0.55 + noise(vPart * 4.0) * 0.8;')))
  const riders = once('riders', () => mergeGeometries([[0.55, 0.85, 0.1], [-0.35, 0.95, 0.4], [0.1, 0.9, -0.55]].map(([x, y, z]) => new SphereGeometry(0.3, 12, 9).translate(x, y, z))))
  for (const rock of rocks) rock.add(new Mesh(riders, flesh('riders', '0.8, 1.0, 1.0', { color: '#3dffc8', emissive: '#20e0a0', emissiveIntensity: 0.9 })))
  let time = 0
  return {
    group: new Group().add(towardStar(HALF, planet, halo('#ffb7a0', 0.6, 1.13, true)), ...rocks),
    update(dt) {
      time += slow(dt)
      rocks.forEach((rock, i) => fly(rock, i, (time * 0.16 + i / ROCKS) % 1))
    },
  }
}

/** Up from the ground, and away to the planet next door. */
function fly(rock: Mesh, i: number, t: number): void {
  const turn = 0.55 + Math.sin(i * 2.4) * 0.22 - t * 0.5
  const far = 0.98 + t * 1.7
  rock.position.set(Math.cos(turn) * far, Math.sin(turn) * far, 0.35 + Math.sin(i * 5) * 0.2)
  rock.scale.setScalar((0.045 + (i % 3) * 0.016) * Math.min(1, t * 12, (1 - t) * 5))
  rock.rotation.set(t * 5 + i, t * 3, t * 4)
}
