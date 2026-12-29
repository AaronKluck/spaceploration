import { AdditiveBlending, CircleGeometry, Color, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, ShaderMaterial, SphereGeometry, TorusGeometry, Vector3 } from 'three'
import { once } from '../core/once'
import { bakeBall } from '../world/bake'
import { SUN } from '../world/paint'
import { halo } from '../world/planets'
import type { Painted } from './paintedPlanets'

/** How far away its two moons are. */
const [BIG, FIRE] = [1.85, 1.42]

/**
 * A cold giant with bright clouds, that wobbles like a spinning top. A big moon throws two shadows on it, one from each sun,
 * and a moon full of volcanoes drags a glowing cloud around it.
 */
export function pearl(): Painted {
  const top = new Group().add(new Mesh(ball(), skin('pearl', CLOUDS)))
  const moon = new Mesh(ball(), skin('dusk-moon', LAND))
  moon.scale.setScalar(0.2)
  const shadows = [0.72, 0.4].map(shadow)
  const fire = new Mesh(ball(), skin('fire-moon', LAVA, 1.4))
  fire.scale.setScalar(0.085)
  const cloud = trail()
  const around = new Group().add(moon, fire, cloud, ...shadows)
  // Tipped, so that he can see both moons most of the time.
  around.rotation.set(0.32, 0, 0)
  let time = 0
  let way = 0
  return {
    group: new Group().add(top, halo('#ffe3ee', 0.5, 1.1, true), around),
    update(dt) {
      time += dt
      const lean = time * 0.55
      top.rotation.set(Math.cos(lean) * 0.42, 0, Math.sin(lean) * 0.42)
      top.children[0].rotation.y = time * 0.35
      // It takes its time while its shadows cross the clouds, so that he sees both of them.
      way += dt * (shadows.some(({ visible }) => visible) ? 0.16 : 0.75)
      moon.position.set(Math.cos(way) * BIG, 0, -Math.sin(way) * BIG)
      moon.rotation.y = way
      shadows.forEach((spot, i) => cast(spot, moon.position, i ? 0.24 : -0.24))
      fire.position.set(Math.cos(time * 1.05) * FIRE, 0, -Math.sin(time * 1.05) * FIRE)
      cloud.rotation.y = time * 1.05
    },
  }
}

const ball = () => once('pearl-ball', () => new SphereGeometry(1, 64, 40))

const skin = (name: string, body: string, shine = 0): MeshPhysicalMaterial =>
  once(`painted-${name}`, () => {
    const map = bakeBall(`${body} result.rgb = pow(clamp(color, 0.0, 1.0), vec3(2.2));`, { width: 1024 })
    return new MeshPhysicalMaterial({ map, roughness: 0.7, ...(shine ? { emissive: new Color('#ffffff'), emissiveMap: map, emissiveIntensity: shine } : {}) })
  })

/** Milky white, with blue and rose between, in long curls and big round storms. */
const CLOUDS = `
  vec3 bend = vec3(fbm(d * 2.4), fbm(d * 2.4 + 5.0), fbm(d * 2.4 + 9.0)) - 0.5;
  float band = d.y * 5.0 + bend.x * 3.6;
  float curl = fbm(vec3(d.x, d.y * 3.0, d.z) * 3.2 + bend * 5.0);
  vec3 color = mix(vec3(0.42, 0.62, 0.86), vec3(0.9, 0.95, 1.0), smoothstep(0.3, 0.55, curl));
  color = mix(color, vec3(0.98, 0.72, 0.78), smoothstep(0.35, 0.95, sin(band * 1.7)) * 0.75);
  color = mix(color, vec3(1.0, 0.98, 0.94), smoothstep(0.5, 0.68, curl) * 0.9);
  for (int i = 0; i < 4; i++) {
    float n = float(i), turn = n * 1.9 + 0.4, up = sin(n * 2.3) * 0.55;
    vec3 middle = vec3(cos(turn) * sqrt(1.0 - up * up), up, sin(turn) * sqrt(1.0 - up * up));
    float far = acos(clamp(dot(d, middle), -1.0, 1.0)) / (0.16 + 0.07 * fract(n * 0.7));
    float eye = 0.5 + 0.5 * sin(far * 9.0 + atan(dot(d, vec3(0.0, 1.0, 0.0)) - up, dot(d, vec3(-sin(turn), 0.0, cos(turn)))) * 2.0 + curl * 3.0);
    color = mix(color, mix(vec3(0.24, 0.38, 0.72), vec3(0.95, 0.9, 1.0), eye), smoothstep(1.1, 0.75, far) * 0.9);
  }
  color *= 0.7 + 0.2 * fbm(d * vec3(14.0, 24.0, 14.0));`

/** Pale sand and black forests, like the ground where he lands. */
const LAND = `
  vec3 color = mix(vec3(0.95, 0.83, 0.75), vec3(0.74, 0.58, 0.7), smoothstep(0.35, 0.65, fbm(d * 3.0)));
  color = mix(color, vec3(0.09, 0.07, 0.12), smoothstep(0.52, 0.58, fbm(d * 4.5 + 6.0)));`

const LAVA = `
  float crack = smoothstep(0.05, 0.0, abs(fbm(d * 3.4) - 0.5)) + smoothstep(0.64, 0.72, fbm(d * 5.0 + 3.0));
  vec3 color = mix(vec3(0.16, 0.06, 0.05), vec3(1.0, 0.5, 0.1), clamp(crack, 0.0, 1.0));`

function shadow(dark: number): Mesh {
  const mesh = new Mesh(once('pearl-shadow', () => new CircleGeometry(0.2, 28)), new MeshBasicMaterial({ color: dark > 0.5 ? '#2a0d24' : '#26305a', transparent: true, opacity: dark, depthWrite: false }))
  mesh.renderOrder = 1
  return mesh
}

const [toSun, out] = [new Vector3(), new Vector3()]
const UP = new Vector3(0, 1, 0)

/** Puts the shadow where the light from one sun, a bit to the side, hits the clouds behind the moon. The suns are lower here, so it lands in the middle. */
function cast(spot: Mesh, moon: Vector3, aside: number): void {
  const around = spot.parent!
  toSun.set(SUN.x, SUN.y * 0.3, SUN.z).applyAxisAngle(UP, aside).add(around.getWorldPosition(out))
  around.worldToLocal(toSun).normalize()
  const near = moon.dot(toSun)
  const deep = 1 - moon.lengthSq() + near ** 2
  spot.visible = near > 0 && deep > 0.02
  if (!spot.visible) return
  out.copy(moon).addScaledVector(toSun, Math.sqrt(deep) - near)
  spot.position.copy(out).multiplyScalar(1.02)
  spot.lookAt(around.localToWorld(out.multiplyScalar(3)))
}

/** Gold gas that the fire moon leaves behind. It fades out before it gets all the way around. */
function trail(): Mesh {
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    vertexShader: 'varying vec3 vAt; varying vec3 vOut; varying vec3 vEye; void main() { vAt = position; vec4 p = modelViewMatrix * vec4(position, 1.0); vOut = normalize(normalMatrix * normal); vEye = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
    fragmentShader: `varying vec3 vAt, vOut, vEye;
      void main() {
        float behind = fract(-atan(-vAt.z, vAt.x) / 6.2831853);
        float strength = pow(1.0 - behind, 2.2) * smoothstep(0.0, 0.03, behind + 0.015);
        gl_FragColor = vec4(vec3(1.0, 0.66, 0.16) * strength * pow(abs(dot(normalize(vOut), normalize(vEye))), 1.6) * 0.75, 1.0);
      }`,
  })
  const mesh = new Mesh(once('pearl-trail', () => new TorusGeometry(FIRE, 0.12, 12, 120).rotateX(Math.PI / 2)), material)
  mesh.renderOrder = 3
  mesh.raycast = () => undefined
  return mesh
}
