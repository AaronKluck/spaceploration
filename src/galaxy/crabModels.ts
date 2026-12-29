import { CylinderGeometry, DoubleSide, Group, MathUtils, Mesh, SphereGeometry, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { calm } from '../core/engine'
import { once } from '../core/once'
import { NOISE } from '../world/shading'
import { bakeBall } from '../world/bake'
import { glowing, Pulsar, wisps } from './pulsar'
import type { Model } from './star'

/** Seconds for one turn. The real one takes a thirtieth of a second, which nobody could look at. */
const TURN = 11
/** Leans over, so that a beam sweeps nearly over us, and never both at once. */
const LEAN = 0.42

/** The pulsar with its beams, its ring and ripples, and the two jets. Its own radius is 1. `facing` is 1 while a beam points toward +z. */
export function livePulsar(turn = TURN): Model & { facing: () => number } {
  const star = new Pulsar()
  const beams = new Mesh(once('pulsar-beams', beamShape), once('pulsar-beam-skin', beamSkin))
  // The beams don't leave from the poles that it spins around. That is why they sweep.
  const poles = new Group().add(beams)
  poles.rotation.z = 0.3
  star.spinner.add(poles)
  const ripples = wisps(2.1, 9.5)
  const jets = new Mesh(once('pulsar-jets', jetShape), once('pulsar-jet-skin', jetSkin))
  jets.renderOrder = 3
  for (const mesh of [beams, jets]) {
    mesh.frustumCulled = false
    mesh.raycast = () => undefined
  }
  star.group.add(ripples, jets)
  star.group.rotation.set(LEAN, 0, 0.32)
  const model = Object.assign(new Group().add(star.group), { update, facing: () => MathUtils.smoothstep(Math.abs(Math.sin(star.spinner.rotation.y)), 0.88, 1) })
  function update(dt: number): void {
    // The page turns every model a bit. This one only turns by itself, so its jets stay where they are.
    model.rotation.y = -(model.parent?.rotation.y ?? 0)
    star.spinner.rotation.y += ((calm.matches ? dt * 0.3 : dt) / turn) * Math.PI * 2
    star.update(dt)
  }
  return model
}

/** Two long cones along the x axis. */
function beamShape(): BufferGeometry {
  const cone = new CylinderGeometry(1.35, 0.14, 13, 28, 24, true).translate(0, 7.3, 0).rotateZ(-Math.PI / 2)
  return mergeGeometries([cone, cone.clone().rotateZ(Math.PI)])
}

/** Brightest in the middle, soft at the edges, with streaks that rush outward. */
const beamSkin = () => {
  const skin = glowing(
    `
    float far = clamp((abs(vPart.x) - 0.8) / 13.0, 0.0, 1.0);
    float middle = pow(abs(dot(normalize(vSide), normalize(vEye))), 2.4);
    float streaks = noise(vec3(abs(vPart.x) * 0.55 - flow * 2.2, vPart.yz * 1.6));
    // Never bright right in front of us, or it would light up the whole screen on its way past.
    float fade = pow(1.0 - far, 1.7) * smoothstep(0.0, 0.03, far) * smoothstep(2.0, 5.5, vFar);
    vec3 color = mix(vec3(0.5, 0.8, 1.0), vec3(0.12, 0.24, 1.0), far);
    gl_FragColor = vec4(color * middle * fade * (0.16 + streaks * 0.36), 1.0);`,
    {},
    `varying float vFar; ${NOISE}`,
  )
  skin.side = DoubleSide
  return skin
}

/** Up and down from the poles, a bit crooked, like the real ones. */
function jetShape(): BufferGeometry {
  const up = new CylinderGeometry(0.62, 0.12, 8, 18, 30, true).translate(0, 4.8, 0)
  return mergeGeometries([up, up.clone().rotateX(Math.PI)])
}

const jetSkin = () => {
  const skin = glowing(
    `
    float far = clamp((abs(vPart.y) - 0.8) / 8.0, 0.0, 1.0);
    float middle = pow(abs(dot(normalize(vSide), normalize(vEye))), 2.0);
    float knots = noise(vec3(vPart.x * 1.5, abs(vPart.y) * 1.3 - flow * 0.9, vPart.z * 1.5));
    vec3 color = mix(vec3(0.8, 0.6, 1.0), vec3(0.45, 0.08, 0.95), far);
    gl_FragColor = vec4(color * middle * pow(1.0 - far, 1.4) * (0.08 + smoothstep(0.35, 0.8, knots) * 0.5), 1.0);`,
    {},
    NOISE,
  )
  skin.side = DoubleSide
  // It sways a little on its way out.
  skin.vertexShader = skin.vertexShader.replace('vec4 p = modelViewMatrix * vec4(position, 1.0);', `float reach = abs(position.y) * 0.12;
    vec3 bent = position + vec3(sin(position.y * 0.55 + flow * 0.35), 0.0, cos(position.y * 0.4 + flow * 0.25)) * reach * reach;
    vec4 p = modelViewMatrix * vec4(bent, 1.0);`).replace('varying vec2 vAt;', 'uniform float flow; varying vec2 vAt;')
  return skin
}

/** A bright knot in the cloud: threads of red, gold and green gas around a blue glow. Its own radius is 1. */
export function gasCloud(): Model {
  const shells = [1, 0.8, 0.6].map((size, i) => {
    const skin = once(`gas-${i}`, () => {
      const made = glowing(
        `
        vec3 gas = pow(texture2D(threads, vAt).rgb, vec3(2.2));
        // Softer toward the edge, so that it is no ball.
        float edge = pow(clamp(abs(dot(normalize(vSide), normalize(vEye))), 0.0, 1.0), 2.6);
        gl_FragColor = vec4(gas * edge * ${(0.42 - i * 0.08).toFixed(2)}, 1.0);`,
        { threads: { value: bakeBall(THREADS(i * 7.3), { width: 512 }) } },
        'uniform sampler2D threads;',
      )
      made.side = DoubleSide
      return made
    })
    const shell = new Mesh(once('gas-ball', () => new SphereGeometry(1, 40, 28)), skin)
    shell.scale.set(size * (1.3 - i * 0.25), size * (1 + i * 0.2), size)
    shell.rotation.set(i * 0.7, i * 1.9, 0.35)
    shell.renderOrder = 1
    return shell
  })
  const model: Model = new Group().add(...shells)
  model.update = (dt) => shells.forEach((shell, i) => void (shell.rotation.y += (calm.matches ? 0.2 : 1) * dt * (0.05 + i * 0.04) * (i % 2 ? -1 : 1)))
  return model
}

const THREADS = (seed: number): string => `
  vec3 at = d + ${seed.toFixed(1)};
  vec3 bend = vec3(fbm(at * 2.6), fbm(at * 2.6 + 5.0), fbm(at * 2.6 + 9.0)) - 0.5;
  vec3 q = at + bend * 1.0;
  float web = pow(1.0 - abs(fbm(q * 3.6) - 0.5) * 2.0, 12.0);
  float fine = pow(1.0 - abs(fbm(q * 8.0 + 3.0) - 0.5) * 2.0, 14.0);
  vec3 thread = mix(vec3(1.0, 0.2, 0.08), vec3(1.0, 0.62, 0.2), fbm(at * 5.0) * 1.8 - 0.4);
  thread = mix(thread, vec3(0.2, 0.9, 0.62), smoothstep(0.54, 0.68, fbm(at * 3.0 + 17.0)) * 0.8);
  result.rgb = thread * (web * 0.9 + fine * 0.55) + vec3(0.05, 0.1, 0.32) * smoothstep(0.3, 0.7, fbm(q * 2.0 + 4.0)) * 0.5;`

