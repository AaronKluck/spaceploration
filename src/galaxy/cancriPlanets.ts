import { AdditiveBlending, DoubleSide, Group, IcosahedronGeometry, Mesh, MeshPhysicalMaterial, Quaternion, ShaderMaterial, TorusGeometry, Vector3, type Texture } from 'three'
import { calm } from '../core/engine'
import { once } from '../core/once'
import { bakeBall } from '../world/bake'
import { halo } from '../world/planets'
import { clock, edit, NOISE } from '../world/shading'
import { roughen } from '../world/terrain'
import { flesh } from './flesh'
import { ball, glow, skin, type Painted } from './paintedPlanets'

/** How far it is from Janssen to its star, for a painted planet of radius 1: `far` / (`size` * PAINTED_SIZE). */
const TO_THE_STAR = 2.05 / (0.36 * 1.6)

/** The distance to the nearest crack between plates of cooled skin, and a number for the plate. */
const PLATES = `
  vec2 plates(vec3 p) {
    vec3 cell = floor(p), home = vec3(0.0);
    float near = 9.0, name = 0.0, edge = 9.0;
    for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) for (int k = -1; k <= 1; k++) {
      vec3 c = cell + vec3(i, j, k), to = c + 0.15 + 0.7 * vec3(hash(c), hash(c + 11.0), hash(c + 23.0)) - p;
      if (dot(to, to) < near) { near = dot(to, to); home = to; name = hash(c + 37.0); }
    }
    for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) for (int k = -2; k <= 2; k++) {
      vec3 c = cell + vec3(i, j, k), to = c + 0.15 + 0.7 * vec3(hash(c), hash(c + 11.0), hash(c + 23.0)) - p;
      if (dot(to - home, to - home) > 0.0001) edge = min(edge, dot(0.5 * (to + home), normalize(to - home)));
    }
    return vec2(edge, name);
  }`

/** Red is how hot the ocean is, green is how bright the volcanoes on the land are, and blue is rough noise. */
const lavaMap = (): Texture =>
  bakeBall(
    `
    vec2 plate = plates(d * 7.0 + (vec3(fbm(d * 5.0), fbm(d * 5.0 + 4.0), fbm(d * 5.0 + 9.0)) - 0.5) * 2.2);
    float middle = smoothstep(1.3, 0.1, acos(clamp(d.x, -1.0, 1.0)));
    float open = 0.03 + smoothstep(0.42, 0.66, fbm(d * 3.0 + 5.0) + middle * 0.12) * 0.7;
    float melted = 1.0 - smoothstep(open, open + 0.05, plate.x);
    float hot = mix(exp(-max(0.0, plate.x - open) * 11.0) * 0.42, 0.62 + (fbm(d * 9.0 + fbm(d * 6.0) * 2.0) - 0.5) * 1.3 + middle * 0.12, melted);
    float peak = 0.0;
    for (int i = 0; i < 26; i++) {
      float n = float(i), y = 1.0 - (n + 0.5) / 13.0, turn = n * 2.4 + 0.7;
      vec3 at = vec3(cos(turn) * sqrt(1.0 - y * y), y, sin(turn) * sqrt(1.0 - y * y));
      float far = distance(d, at), way = fbm(d * 13.0 + n);
      peak = max(peak, max(smoothstep(0.05, 0.02, far), smoothstep(0.24, 0.05, far) * smoothstep(0.06, 0.0, abs(way - 0.5)) * 0.8));
    }
    result = vec4(clamp(hot, 0.0, 1.0), peak, fbm(d * 11.0), 1.0);`,
    { width: 1024, head: PLATES, data: true },
  )

/** An ocean of lava on the day side that sloshes over the land, clouds of lava drops, and dust that flies away. */
export function lava(): Painted {
  const map = once('painted-lava-map', lavaMap)
  const ground = once('painted-lava', () =>
    edit(new MeshPhysicalMaterial({ map, roughness: 0.42, clearcoat: 0.4 }), 'painted-lava', {
      uniforms: { clock },
      vertex: ['varying vec3 vPart;', 'vPart = position;'],
      head: 'varying vec3 vPart; uniform float clock;',
      color: `
        vec3 here = texture2D(map, vMapUv).rgb;
        float wave = sin(clock * 0.9 + vPart.y * 2.2) * 0.13 + sin(clock * 1.7 - vPart.y * 5.0) * 0.03;
        float shore = acos(clamp(vPart.x, -1.0, 1.0)) + (here.b - 0.5) * 0.75 - wave - 1.36;
        float sea = smoothstep(0.015, -0.015, shore);
        float heat = mix(here.g, max(here.r, smoothstep(-0.13, -0.01, shore) * 0.72), sea);
        vec3 fire = mix(mix(vec3(0.45, 0.01, 0.01) * smoothstep(0.0, 0.35, heat), vec3(1.0, 0.13, 0.005), smoothstep(0.25, 0.55, heat)), vec3(1.0, 0.55, 0.05), smoothstep(0.52, 0.8, heat));
        fire = mix(fire, vec3(1.0, 0.88, 0.5), smoothstep(0.8, 1.0, heat));
        // The rock that the last wave ran over still glows.
        float wet = (1.0 - sea) * smoothstep(0.22, 0.0, shore) * (0.5 - wave * 2.6);
        diffuseColor.rgb = mix(mix(vec3(0.05, 0.02, 0.09), vec3(0.2, 0.12, 0.26), smoothstep(0.35, 0.65, here.b)), vec3(0.05, 0.012, 0.04), sea) * (1.0 - smoothstep(0.3, 0.7, heat) * sea);
        totalEmissiveRadiance += fire * smoothstep(0.02, 0.3, heat) + vec3(0.8, 0.07, 0.01) * max(0.0, wet) * 0.7;`,
    }),
  )
  const [clouds, dust] = [dropClouds(map), dustRing()]
  return {
    group: new Group().add(new Mesh(ball(), ground), clouds, halo('#ff6a2a', 0.8, 1.16, false), dust.mesh),
    update: () => dust.stay(),
  }
}

/** They come, get thicker toward the evening, and clear up again. */
function dropClouds(map: Texture): Mesh {
  const material = once('painted-drop-clouds', () =>
    edit(new MeshPhysicalMaterial({ map, transparent: true, depthWrite: false, roughness: 0.8 }), 'painted-drop-clouds', {
      uniforms: { clock },
      vertex: ['varying vec3 vPart;', 'vPart = position;'],
      head: `varying vec3 vPart; uniform float clock; ${NOISE}`,
      color: `
        float thick = 0.5 - 0.5 * cos(clock * 0.5);
        vec3 p = vPart * vec3(2.4, 4.6, 2.4) + vec3(-clock * 0.09, 0.0, 0.0);
        float puff = noise(p) * 0.55 + noise(p * 2.3 + 3.0) * 0.29 + noise(p * 5.1) * 0.16;
        float cover = smoothstep(0.78 - thick * 0.27, 0.86 - thick * 0.2, puff + smoothstep(-0.2, 0.25, vPart.x) * smoothstep(1.0, 0.3, vPart.x) * 0.07);
        diffuseColor = vec4(mix(vec3(0.42, 0.1, 0.12), vec3(1.0, 0.72, 0.55), smoothstep(0.5, 0.75, puff)), cover * smoothstep(-0.35, 0.1, vPart.x) * 0.95);
        totalEmissiveRadiance += vec3(1.0, 0.25, 0.04) * smoothstep(0.62, 0.5, puff) * 0.6;`,
    }),
  )
  const mesh = new Mesh(ball(), material)
  mesh.scale.setScalar(1.05)
  mesh.renderOrder = 1
  mesh.raycast = () => undefined
  return mesh
}

/** Patches of dust all the way around the star, where the planet goes. */
function dustRing(): { mesh: Mesh; stay: () => void } {
  const shape = once('painted-dust-shape', () => new TorusGeometry(TO_THE_STAR, 0.5, 12, 140))
  const material = once('painted-dust', () => new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    blending: AdditiveBlending,
    uniforms: { clock },
    vertexShader: `varying vec3 vAt, vNormal2, vEye;
      void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); vAt = position; vNormal2 = normalMatrix * normal; vEye = -p.xyz; gl_Position = projectionMatrix * p; }`,
    fragmentShader: `uniform float clock; varying vec3 vAt, vNormal2, vEye; ${NOISE}
      void main() {
        float turn = clock * 0.12;
        vec3 at = vec3(vAt.x * cos(turn) - vAt.y * sin(turn), vAt.x * sin(turn) + vAt.y * cos(turn), vAt.z);
        float inside = pow(abs(dot(normalize(vNormal2), normalize(vEye))), 1.5);
        float patches = smoothstep(0.3, 0.65, noise(at * 0.8 + 2.0)) * smoothstep(0.38, 0.62, fbm(at * 2.6));
        float grains = step(0.8, noise(at * 26.0)) * patches;
        gl_FragColor = vec4(mix(vec3(0.6, 0.16, 0.07), vec3(0.95, 0.5, 0.2), patches) * inside * (patches * 0.42 + grains * 0.5), 1.0);
        #include <colorspace_fragment>
      }`,
  }))
  const mesh = new Mesh(shape, material)
  mesh.renderOrder = 2
  mesh.raycast = () => undefined
  // The planet's holder turns toward the star, but the ring must not. See `goAround` in starSystem.ts.
  const tipped = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.atan2(0.9, 0.42))
  const [back, out] = [new Quaternion(), new Vector3()]
  return {
    mesh,
    stay() {
      const holder = mesh.parent?.parent
      if (!holder) return
      const [x, z] = [-Math.cos(holder.rotation.y), Math.sin(holder.rotation.y) / 0.9]
      const long = Math.hypot(x, z)
      back.copy(holder.quaternion).invert()
      out.set(-x, z * 0.42, -z * 0.9).multiplyScalar(TO_THE_STAR / long)
      mesh.position.copy(out.applyQuaternion(back))
      mesh.quaternion.copy(back).multiply(tipped)
    },
  }
}

/** A calm giant with stripes, and a moon with purple seas that used to be a planet. */
export function caught(): Painted {
  const stripes = `
    float wave = (fbm(d * vec3(3.0, 7.0, 3.0)) - 0.5) * 0.5, up = d.y * 7.0 + wave;
    vec3 color = mix(vec3(0.06, 0.4, 0.42), vec3(0.36, 0.75, 0.62), smoothstep(-0.5, 0.5, sin(up * 1.7)));
    color = mix(color, vec3(0.98, 0.92, 0.7), smoothstep(0.35, 0.9, sin(up * 2.9 + 1.0)) * 0.85);
    color = mix(color, vec3(0.9, 0.55, 0.3), smoothstep(0.75, 1.0, sin(up * 1.3 + 4.0)) * 0.6);
    color *= 0.82 + 0.34 * fbm(d * vec3(7.0, 38.0, 7.0));`
  const seas = `
    float land = fbm(d * 2.3 + 8.0) + (fbm(d * 9.0) - 0.5) * 0.28;
    vec3 color = mix(vec3(0.2, 0.02, 0.36), vec3(0.62, 0.14, 0.72), smoothstep(0.36, 0.53, land));
    color = mix(color, vec3(0.95, 0.5, 0.85), smoothstep(0.51, 0.53, land));
    color = mix(color, mix(vec3(0.82, 0.62, 0.38), vec3(0.5, 0.3, 0.24), smoothstep(0.56, 0.72, land)), smoothstep(0.53, 0.54, land));
    color = mix(color, vec3(1.0), smoothstep(0.55, 0.7, fbm(d * vec3(2.6, 4.6, 2.6) + 20.0)) * 0.9);
    color = mix(color, vec3(0.97, 0.93, 1.0), smoothstep(0.86, 0.9, abs(d.y) + (fbm(d * 7.0) - 0.5) * 0.14));`
  const giant = new Mesh(ball(), skin('caught-giant', stripes))
  const moon = new Mesh(ball(), skin('caught-moon', seas, '', () => ({ roughness: 0.4, clearcoat: 0.3 })))
  moon.scale.setScalar(0.42)
  const pair = new Group().add(moon)
  const air = halo('#e7a8ff', 0.7, 1.14, true)
  air.scale.setScalar(0.42)
  pair.add(air)
  const way = new Group().add(pair)
  way.rotation.set(0.5, 0, 0.2)
  let time = 0
  return {
    group: new Group().add(giant, halo('#a8ffe0', 0.6, 1.12, true), way),
    update(dt) {
      time += dt * (calm.matches ? 0.3 : 1)
      giant.rotation.y = time * 0.1
      moon.rotation.y = time * 0.16
      // A long way out and close in again, because it was caught.
      const turn = 1.5 - time * 0.11
      const far = 1.95 + 0.22 * Math.cos(turn * 2)
      pair.position.set(Math.cos(turn) * far, 0, Math.sin(turn) * far)
    },
  }
}

const BALLS = 9
/** Where the storm is, seen from the middle of the planet. */
const STORM = new Vector3(0.18, 0.28, 0.94).normalize()

/** All white clouds, with a big storm that throws balls of slush. */
export function mushballs(): Painted {
  const clouds = `
    vec3 eye = vec3(${STORM.toArray().map((n) => n.toFixed(3)).join(', ')});
    float far = acos(clamp(dot(d, eye), -1.0, 1.0));
    vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), eye)), top = cross(eye, side);
    float turn = atan(dot(d, top), dot(d, side));
    float arms = sin(turn * 3.0 - log(far + 0.03) * 6.5 + fbm(d * 8.0) * 2.4) * smoothstep(0.75, 0.2, far);
    float high = fbm(d * vec3(2.4, 6.5, 2.4) + (fbm(d * 5.0) - 0.5) * 1.6) + arms * 0.13;
    vec3 color = mix(vec3(0.5, 0.66, 0.88), vec3(0.8, 0.88, 0.97), smoothstep(0.28, 0.45, high));
    color = mix(color, vec3(1.0), smoothstep(0.43, 0.6, high));
    color = mix(color, vec3(0.2, 0.32, 0.62), smoothstep(0.1, 0.03, far));
    color *= 0.9 + 0.18 * fbm(d * vec3(14.0, 26.0, 14.0));`
  const flashes = `
    float far = acos(clamp(dot(d, vec3(${STORM.toArray().map((n) => n.toFixed(3)).join(', ')})), -1.0, 1.0));
    float branch = smoothstep(0.03, 0.0, abs(fbm(d * 8.0 + 2.0) - 0.5)) + smoothstep(0.4, 0.8, fbm(d * 4.0)) * 0.5;
    result.rgb = vec3(0.7, 0.8, 1.0) * branch * smoothstep(0.5, 0.15, far);`
  const lightning = glow('mush-lightning', flashes, 1.006)
  const slush = flesh('mushball', '0.6, 0.85, 1.0', { color: '#a9d9f5', roughness: 0.12, clearcoat: 1 }, 'diffuseColor.rgb = mix(vec3(0.35, 0.65, 0.9), vec3(0.97, 1.0, 1.0), smoothstep(0.35, 0.6, noise(vPart * 7.0)));')
  const shape = once('mushball', () => roughen(new IcosahedronGeometry(1, 5), 0.22, 2.2))
  const balls = Array.from({ length: BALLS }, () => new Mesh(shape, slush))
  let time = 0
  return {
    group: new Group().add(new Mesh(ball(), skin('mushballs', clouds)), halo('#d5e8ff', 0.7, 1.12, true), lightning, ...balls),
    update(dt) {
      time += dt * (calm.matches ? 0.3 : 1)
      const beat = time % 2.3
      lightning.material.opacity = beat < 0.07 || (beat > 0.16 && beat < 0.3) ? 1 : 0
      balls.forEach((one, i) => throwBall(one, i, time * 0.3 + i / BALLS))
    },
  }
}

const [SIDE, TOP] = [new Vector3(0, 1, 0).cross(STORM).normalize(), new Vector3()]
TOP.crossVectors(STORM, SIDE)

/** Out of the storm, up in an arc, and back into the clouds. */
function throwBall(one: Mesh, i: number, t: number): void {
  const [n, at] = [Math.floor(t), t % 1]
  const turn = i * 2.4 + n * 1.7
  const out = 0.08 + at * (0.55 + ((i * 7 + n) % 5) * 0.09)
  one.position.copy(STORM).addScaledVector(SIDE, Math.cos(turn) * out).addScaledVector(TOP, Math.sin(turn) * out).normalize()
  one.position.multiplyScalar(0.93 + Math.sin(at * Math.PI) * (0.4 + (i % 3) * 0.1))
  one.scale.setScalar(0.055 + (i % 4) * 0.013)
  one.rotation.set(t * 5 + i, t * 3, 0)
}

