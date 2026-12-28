import { CatmullRomCurve3, CircleGeometry, Color, DirectionalLight, ExtrudeGeometry, Group, HemisphereLight, InstancedMesh, MathUtils, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, Object3D, Shape, ShapeGeometry, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { calm, later } from '../core/engine'
import { once } from '../core/once'
import { play } from '../core/sound'
import { Puffs } from '../world/effects'
import { light, paint, solid } from '../world/paint'
import { edit, NOISE } from '../world/shading'
import { sceneIn } from '../world/sky'
import { Beamcaps } from './beamcaps'
import { livePulsar } from './crabModels'
import { crabSky } from './crabSky'
import type { Crosser } from './crosser'
import { diamond } from './diamond'
import { flumbrella } from './flumbrella'
import { StarCompass } from './starCompass'
import type { World } from './world'

/** Where the round floor ends. */
const EDGE = 12
/** Seconds for one turn of the pulsar. It has two beams, so one comes by every nine seconds. */
const TURN = 18
/** x, z, size, and how far it walks around. */
const HERD: [number, number, number, number][] = [[-0.2, 1.2, 1.3, 0.3], [0.75, 0.3, 1, 0.4], [-0.3, -1.6, 0.85, 0.4], [4.4, -3.2, 1.2, 0.6]]

/** The made-up station by the pulsar. Whoever built it is long gone. The ids of the things are the ones in src/content/crab.ts. */
export function stationWorld(): World {
  const { scene } = sceneIn('space', 95)
  scene.clear()
  const key = light(scene, 7, new Vector3(-5, 8, 8))
  key.intensity = 2.1
  key.color.set('#ffe9f4')
  const pulsar = livePulsar(TURN)
  pulsar.position.set(0.8, 9.6, -48)
  pulsar.scale.setScalar(1.75)
  // The light of the beam, from behind. It comes and goes slowly, and never fills the whole screen.
  const beam = new DirectionalLight('#a9d4ff', 0)
  beam.position.copy(pulsar.position)
  const planet = diamond()
  planet.group.position.set(-19.5, 9, -60)
  planet.group.scale.setScalar(6.2)
  // Its bright side looks at the pulsar, and its moon at us.
  planet.group.rotation.set(0, Math.PI, 0)
  planet.group.scale.x *= -1

  const compass = new StarCompass()
  compass.group.position.set(-1.95, 0, -0.9)
  const caps = new Beamcaps()
  caps.group.position.set(2.05, 0.32, -0.6)
  const herd = HERD.map(([x, z, size], i) => {
    const one: Crosser = flumbrella()
    one.group.position.set(x, 0, z)
    one.group.scale.setScalar(size)
    return { one, x, z, way: i * 1.7, tuck: 0 }
  })
  const puffs = new Puffs(60)
  scene.add(crabSky(95), new HemisphereLight('#8fa4ff', '#4a2a66', 1.1), beam, pulsar, planet.group, floor(), ...ruins(), compass.group, block(), caps.group, ...herd.map(({ one }) => one.group), puffs.mesh)

  let time = 0
  /** Turns faster until the next beam is here, so that he doesn't have to wait for it. */
  let hurry = false
  const callBeam = (): void => void (hurry = pulsar.facing() < 0.6)
  const pokes: Record<string, () => void> = {
    compass() {
      play('chimes')
      compass.showWay()
    },
    fungus() {
      play('pop')
      callBeam()
      const spores = (): void => {
        if (caps.light < 0.7) return void later(250, spores)
        play('sparkle')
        puffs.burst(caps.group.position.clone().add(new Vector3(0, 1, 0.3)), 24, 0.9, 0.12, ['#7dffe0', '#ff8fd0', '#fff2b0'], 2.4)
      }
      spores()
    },
    crosser() {
      play('puff')
      callBeam()
    },
  }
  return {
    scene,
    things: { compass: { at: anchor(compass.group, 2.1), size: 0.35 }, fungus: { at: anchor(caps.group, 1.2), size: 0.35 }, crosser: { at: anchor(herd[0].one.group, 0.6), size: 0.25 } },
    update(dt) {
      time += dt
      if (hurry && pulsar.facing() > 0.75) hurry = false
      pulsar.update!(hurry ? dt * 3 : dt)
      const here = pulsar.facing()
      beam.intensity = 0.7 + here * (calm.matches ? 1 : 2.6)
      deckLight.value = here
      caps.light = here > 0.35 ? 1 : 0
      planet.update(dt, 0)
      compass.update(dt)
      caps.update(dt)
      for (const each of herd) walk(each, dt, here > 0.2)
      puffs.update(dt)
    },
    poke: (id) => pokes[id](),
  }

  /** They stroll around, and stand still while the beam is here. */
  function walk(each: (typeof herd)[number], dt: number, isLit: boolean): void {
    each.tuck = MathUtils.damp(each.tuck, isLit ? 1 : 0, isLit ? 7 : 3, dt)
    const wide = HERD[herd.indexOf(each)][3]
    const goes = !isLit && Math.sin(time * 0.7 + each.x * 3) > -0.2 ? 1 : 0
    if (goes) each.way += (dt * 0.55 * (calm.matches ? 0.4 : 1)) / Math.max(0.3, wide)
    const { position, rotation } = each.one.group
    position.set(each.x + Math.cos(each.way) * wide, 0, each.z + Math.sin(each.way) * wide * 0.7)
    rotation.y = -each.way
    each.one.update(dt, each.tuck, goes)
  }
}

const deckLight = { value: 0 }

/** Round plates like the ones around the pulsar, with worn signs that nobody can read anymore. They light up when the beam comes. */
const floor = (): Mesh => {
  const mesh = new Mesh(
    once('station-floor', () => new CircleGeometry(EDGE, 96).rotateX(-Math.PI / 2)),
    once('station-floor-skin', () =>
      edit(new MeshPhysicalMaterial({ color: '#8f8ab4', roughness: 0.62, metalness: 0.1, clearcoat: 0.08, clearcoatRoughness: 0.5 }), 'station-floor', {
        uniforms: { deckLight },
        vertex: ['varying vec3 vPart;', 'vPart = position;'],
        head: `varying vec3 vPart; uniform float deckLight; ${NOISE}`,
        color: `
          float far = length(vPart.xz + vec2(0.0, 1.5)), turn = atan(vPart.z + 1.5, vPart.x);
          float ring = floor(far / 1.45), count = 6.0 + ring * 5.0;
          float along = turn / 6.2831853 * count + ring * 0.37;
          float seam = min(abs(fract(far / 1.45) - 0.5) * -1.45 + 0.725, (0.5 - abs(fract(along) - 0.5)) * 6.2831853 * far / count);
          float worn = noise(vPart * 1.3) * 0.6 + noise(vPart * 6.0) * 0.4;
          float tile = hash(vec3(ring, floor(along), 3.0));
          diffuseColor.rgb *= 0.72 + tile * 0.35 + (worn - 0.5) * 0.45;
          diffuseColor.rgb = mix(vec3(0.05, 0.03, 0.12), diffuseColor.rgb, smoothstep(0.015, 0.05, seam));
          // Signs: rows of dots and bars, different on every plate.
          vec2 cell = vec2(fract(along) * 6.0, fract(far / 1.45) * 4.0);
          vec2 which = floor(cell);
          float made = step(0.52, hash(vec3(which.x + ring * 7.0, which.y, floor(along)))) * step(0.5, which.x) * step(which.x, 4.5) * step(0.5, which.y) * step(which.y, 2.5) * step(0.62, tile);
          vec2 inside = abs(fract(cell) - 0.5);
          float sign = made * smoothstep(0.34, 0.26, max(inside.x, inside.y * 1.3)) * smoothstep(0.3, 0.55, worn + 0.12);
          totalEmissiveRadiance += vec3(0.15, 0.85, 0.75) * sign * (0.25 + deckLight * 0.75);`,
        rough: 'roughnessFactor += (noise(vPart * 2.5) - 0.5) * 0.16;',
      }),
    ),
  )
  mesh.receiveShadow = true
  return mesh
}

/** Bent ribs of a roof that is long gone, a rail with lamps, and doors for somebody low and wide. */
function ruins(): Object3D[] {
  const ribs = solid(once('station-ribs', ribShape), paint('#cdb594', 'panels'))
  const rail = solid(once('station-rail', () => new TorusGeometry(EDGE, 0.16, 10, 120).rotateX(Math.PI / 2).translate(0, 0.42, 0)), paint('#6a5c9c', 'metal'))
  const lamps = new InstancedMesh(once('station-lamp', () => new SphereGeometry(0.13, 12, 10)), new MeshBasicMaterial({ color: '#7dffc8' }), 36)
  const spot = new Object3D()
  for (let i = 0; i < 36; i++) {
    const turn = (i / 36) * Math.PI * 2
    spot.position.set(Math.cos(turn) * EDGE, 0.66, Math.sin(turn) * EDGE)
    spot.updateMatrix()
    lamps.setMatrixAt(i, spot.matrix)
    // Some went out long ago.
    lamps.setColorAt(i, new Color((i * 7) % 5 < 2 ? '#2a3a4a' : '#7dffc8'))
  }
  return [ribs, rail, lamps, doorway(-5.6, -5.2, 0.55), doorway(6.4, -6.2, -0.5)]
}

/** Two pairs that meet high up, and one that broke off. */
function ribShape(): BufferGeometry {
  const curves = [
    [[-7.4, 0, -4], [-7.2, 3.4, -4.4], [-5, 6.2, -5], [-1.6, 7.6, -5.4]],
    [[7.6, 0, -4], [7.5, 3.2, -4.4], [6.2, 5.2, -4.8]],
    [[-9.6, 0, -8.5], [-9.2, 4, -9], [-6, 7.6, -9.6], [0, 9, -10], [6, 7.6, -9.6], [9.2, 4, -9], [9.6, 0, -8.5]],
  ].map((points) => new CatmullRomCurve3(points.map(([x, y, z]) => new Vector3(x, y, z))))
  return mergeGeometries(curves.flatMap((curve) => [new TubeGeometry(curve, 60, 0.2, 10), ...[0.12, 0.3, 0.5, 0.7, 0.9].map((t) => bandOn(curve, t))]))
}

function bandOn(curve: CatmullRomCurve3, t: number): BufferGeometry {
  const o = new Object3D()
  o.position.copy(curve.getPointAt(t))
  o.lookAt(o.position.clone().add(curve.getTangentAt(t)))
  o.updateMatrix()
  return new TorusGeometry(0.23, 0.07, 8, 20).applyMatrix4(o.matrix)
}

/** Up over three round tops and down again, from the left to the right. */
const threeTops = (size: number): Vector2[] =>
  [
    [-1.5, -0.2],
    ...bow(-0.9, 0.75, 0.6, 1, 0.32),
    ...bow(0, 1.15, 0.62, 0.88, 0.12),
    ...bow(0.9, 0.75, 0.6, 0.68, 0),
    [1.5, -0.2],
  ].map(([x, y]) => new Vector2(x * size, y < 0 ? y : y * size))

const bow = (x: number, y: number, r: number, from: number, to: number): number[][] =>
  Array.from({ length: 15 }, (_, i) => MathUtils.lerp(from, to, i / 14) * Math.PI).map((turn) => [x + Math.cos(turn) * r, y + Math.sin(turn) * r])

/** Wider than it is high, with three round tops, and a soft green light deep inside. */
function doorway(x: number, z: number, turn: number): Group {
  const frame = solid(
    once('station-door', () => {
      const arch = new Shape([...threeTops(1.24), ...threeTops(1).reverse()])
      return new ExtrudeGeometry(arch, { depth: 0.5, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3 })
    }),
    paint('#d8c3a0', 'panels'),
  )
  const inside = new Mesh(
    once('station-door-inside', () => new ShapeGeometry(new Shape(threeTops(1.04)))),
    once('station-door-dark', () =>
      edit(new MeshBasicMaterial({ color: '#0a1220' }), 'station-door', {
        vertex: ['varying vec3 vPart;', 'vPart = position;'],
        head: 'varying vec3 vPart;',
        color: 'diffuseColor.rgb += vec3(0.05, 0.75, 0.42) * pow(max(0.0, 1.0 - length(vPart.xy - vec2(0.0, 0.2)) / 1.6), 1.8);',
      }),
    ),
  )
  inside.position.z = 0.1
  const door = new Group().add(frame, inside)
  door.position.set(x, 0, z)
  door.rotation.y = turn
  return door
}

/** A fallen piece of the wall. The beamcaps grow on it. */
function block(): Mesh {
  const mesh = solid(
    once('station-block', () => {
      const shape = new Shape()
      shape.absarc(0, 0, 2.7, 1.2, 1.94, false)
      shape.absarc(0, 0, 1.75, 1.94, 1.2, true)
      return new ExtrudeGeometry(shape, { depth: 0.3, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3, curveSegments: 24 }).rotateX(-Math.PI / 2)
    }),
    paint('#b59c86', 'panels'),
  )
  mesh.position.set(2.05, 0.02, 1.6)
  return mesh
}

function anchor(on: Object3D, up: number): Object3D {
  const at = new Group()
  at.position.y = up
  on.add(at)
  return at
}
