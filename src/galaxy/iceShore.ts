import { CylinderGeometry, Group, MathUtils, Mesh, MeshPhysicalMaterial, PlaneGeometry, type InstancedMesh } from 'three'
import { once } from '../core/once'
import { quality } from '../core/quality'
import { grain, paint } from '../world/paint'
import { clock, edit, NOISE } from '../world/shading'
import { boulder, heightAt, roughen, stones, terrain, type Terrain } from '../world/terrain'

const SEA_LEVEL = -0.16
/** The horizon. All of the star is behind it, even in a flare, or the water would cut through it. */
const SEA_END = -47
const PLACE = 'varying vec3 vPlace;'
const FIND_PLACE = 'vPlace = (modelMatrix * vec4(transformed, 1.0)).xyz;'

/** How far back the ice goes in the middle. From `BAY` on, it goes farther on both sides. */
const [EDGE, BAY, SLOPE] = [-3.2, 4.1, 0.6]
const edgeAt = (x: number): number => EDGE - Math.max(0, Math.abs(x) - BAY) * SLOPE

const ICE: Terrain = {
  soil: '#f2f8fc',
  rock: '#a9cde4',
  craters: [],
  // The ice is a bit higher than the bumps are deep, or there would be puddles.
  hills: (x, z) => (z < edgeAt(x) ? Math.max(-8, (z - edgeAt(x)) * 1.2) : 0.5 + Math.min(1.6, Math.max(0, Math.abs(x) - 9) * 0.12)),
  flat: 2.5,
  width: 170,
}

/** How high the ice is. */
export const iceAt = (x: number, z: number): number => heightAt(ICE, x, z)

/** The edge of the round ocean on the planet like an eyeball, in the same colors as the planet in paintedPlanets.ts. */
export class IceShore {
  readonly group = new Group()
  /** From 0 to 1: how brightly the reef in the water glows. */
  readonly glow = { value: 0 }

  constructor() {
    const ice = terrain({ ...ICE, detail: quality.light ? 90 : 170 })
    ice.material = once('shore-ice', iceSkin)
    this.group.add(ice, this.sea(), chunks(), floes())
  }

  private sea(): Mesh {
    const waves = grain().clone()
    waves.repeat.set(60, 60)
    // Turned, or the repeats line up toward the star.
    waves.rotation = 0.7
    const material = edit(new MeshPhysicalMaterial({ color: '#0b4f6c', roughness: 0.2, bumpMap: waves, bumpScale: 5 }), 'shore-sea', {
      uniforms: { glow: this.glow, clock },
      vertex: [PLACE, FIND_PLACE],
      head: `${PLACE} uniform float glow, clock; ${NOISE}`,
      color: `
        float far = ${EDGE} - max(0.0, abs(vPlace.x) - ${BAY}) * ${SLOPE} - vPlace.z;
        diffuseColor.rgb = mix(vec3(0.05, 0.36, 0.42), vec3(0.01, 0.07, 0.17), smoothstep(0.0, 16.0, far));
        vec3 p = vec3(vPlace.xz * 0.9, clock * 0.25);
        float reef = smoothstep(0.4, 0.75, noise(p) * 0.7 + noise(p * 2.7) * 0.3) * smoothstep(17.0, 3.0, far);
        totalEmissiveRadiance += mix(vec3(0.05, 1.0, 0.7), vec3(1.0, 0.18, 0.62), smoothstep(0.4, 0.6, noise(p * 0.6 + 5.0))) * reef * glow * 1.6;`,
    })
    const mesh = new Mesh(new PlaneGeometry(ICE.width, ICE.width).rotateX(-Math.PI / 2).translate(0, 0, ICE.width / 2 + SEA_END), material)
    mesh.position.y = SEA_LEVEL
    mesh.onBeforeRender = () => void waves.offset.set(clock.value * 0.012, clock.value * 0.008)
    return mesh
  }
}

/** White, with blue cracks. */
const iceSkin = (): MeshPhysicalMaterial =>
  edit(new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.55, bumpMap: grain(), bumpScale: 1.5 }), 'shore-ice', {
    vertex: [PLACE, FIND_PLACE],
    head: `${PLACE} ${NOISE}`,
    color: `
      vec3 p = vec3(vPlace.xz * 0.45, 2.0);
      p.xy += noise(p * 2.3) * 0.5;
      float crack = smoothstep(0.035, 0.0, abs(noise(p) - 0.5)) + smoothstep(0.03, 0.0, abs(noise(p * 2.1 + 4.0) - 0.5)) * 0.6;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.42, 0.66), min(crack, 1.0) * 0.6);`,
  })

/** Broken ice that lies around. */
function chunks(): InstancedMesh {
  const mesh = stones(quality.light ? 40 : 80, '#d5edfa', (at) => {
    const side = Math.random() * 34 - 17
    // None in front of the animals.
    at.set(side, 0, Math.abs(side) < 5 ? edgeAt(side) + Math.random() * 0.5 : edgeAt(side) + Math.random() * 7)
    at.y = iceAt(at.x, at.z)
  }, boulder(quality.light ? 3 : 7))
  mesh.material = paint('#d5edfa', 'frost')
  return mesh
}

/** Flat pieces of ice that float in the sea. */
function floes(): InstancedMesh {
  const mesh = stones(quality.light ? 45 : 90, '#eef7fc', (at) => {
    const side = Math.random() * 60 - 30
    at.set(side, SEA_LEVEL + 0.02, MathUtils.lerp(edgeAt(side) - 1.5, SEA_END + 4, Math.random() ** 1.5))
  }, once('shore-floe', () => roughen(new CylinderGeometry(1.7, 1.5, 0.3, 14, 2), 0.25, 1.4)))
  mesh.material = paint('#eef7fc', 'frost')
  mesh.castShadow = false
  return mesh
}
