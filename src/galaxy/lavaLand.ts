import { ConeGeometry, Mesh, MeshPhysicalMaterial, Vector3, type Object3D } from 'three'
import { once } from '../core/once'
import { quality } from '../core/quality'
import { lavaLevel, stoneModel } from '../minigames/lavaModels'
import { grain } from '../world/paint'
import { edit, NOISE } from '../world/shading'
import { boulder, heightAt, roughen, stones, terrain, type Terrain } from '../world/terrain'

/** How high the lava stands at the shore. */
export const SEA = -0.3

/** The land ends here in the middle, and reaches farther out on both sides. */
export const edgeAt = (x: number): number => -1.5 - Math.max(0, Math.abs(x) - 3.4) * 0.55
const LAND: Terrain = {
  soil: '#5a3a70',
  rock: '#22142f',
  craters: [],
  hills: (x, z) => (z < edgeAt(x) ? Math.max(-7, (z - edgeAt(x)) * 0.75) : 0.12 + Math.min(1.5, Math.max(0, Math.abs(x) - 6) * 0.16)),
  flat: 1.1,
  width: 170,
}
export const landAt = (x: number, z: number): number => heightAt(LAND, x, z)

/** Black glass, with a violet shine. It glows where the lava has just been. */
export function ground(): Mesh {
  const mesh = terrain({ ...LAND, detail: quality.light ? 100 : 190 })
  mesh.material = edit(new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.62, specularIntensity: 0.35, bumpMap: grain(), bumpScale: 5 }), 'lava-shore', {
    uniforms: { level: lavaLevel },
    vertex: ['varying vec3 vPlace;', 'vPlace = (modelMatrix * vec4(transformed, 1.0)).xyz;'],
    head: `varying vec3 vPlace; uniform float level; ${NOISE}`,
    color: `
      vec3 p = vec3(vPlace.xz * 1.1, 3.0);
      float folds = sin((vPlace.z + noise(p * 0.7) * 2.6) * 11.0) * smoothstep(0.35, 0.6, noise(p * 0.35 + 7.0));
      diffuseColor.rgb *= 0.85 + folds * 0.28;
      float high = vPlace.y - level + (noise(p * 3.0) - 0.5) * 0.14;
      float crack = smoothstep(0.05, 0.0, abs(noise(p * 1.4) - 0.5)) * smoothstep(0.7, 0.1, high);
      totalEmissiveRadiance += mix(vec3(0.85, 0.07, 0.0), vec3(1.0, 0.42, 0.03), smoothstep(0.14, 0.0, high)) * max(smoothstep(0.26, 0.0, high), crack * 0.8);`,
  })
  return mesh
}

const isClear = (x: number, z: number): boolean => x < -1.2 || x > 1.9 || z < -0.4

/** Thick on the left, where he can tap it, and all along the shore. */
export function meadow(): { at: Vector3; size: number }[] {
  const tufts: { at: Vector3; size: number }[] = []
  for (let i = 0; tufts.length < (quality.light ? 90 : 170) && i < 4000; i++) {
    const n = (k: number): number => Math.abs(Math.sin(i * 12.9 + k * 78.2) * 43758.5) % 1
    const [x, z] = [n(1) * 17 - 8.5, n(2) * 6.5 - 3.4]
    const isBushy = Math.hypot((x + 2.6) * 0.8, z - 0.3) < 1.1
    if (z < edgeAt(x) + 0.55 || !isClear(x, z) || (!isBushy && n(3) > 0.45)) continue
    tufts.push({ at: new Vector3(x, landAt(x, z) - 0.03, z), size: (isBushy ? 0.8 : 0.45) + n(4) * 0.5 })
  }
  return tufts
}

export function rocks(): Object3D {
  const mesh = stones(quality.light ? 45 : 90, '#3a2447', (at) => {
    const side = Math.random() * 30 - 15
    at.set(side, 0, edgeAt(side) + (Math.abs(side) < 4 ? Math.random() * 0.4 : Math.random() * 5))
    at.y = landAt(at.x, at.z)
  }, boulder(quality.light ? 3 : 6))
  mesh.material = once('lava-shore-rock', () => new MeshPhysicalMaterial({ color: '#3a2447', roughness: 0.25, clearcoat: 0.9, bumpMap: grain(), bumpScale: 4 }))
  return mesh
}

/** Stones that swim out there, like the ones in the puzzle. */
export function rafts(): Object3D[] {
  return [[1.6, -3.7], [3, -4.6], [2.3, -6.1], [4.4, -6.6], [0.4, -5.3], [-1.6, -7], [6, -5.2]].map(([x, z], i) => {
    const { group } = stoneModel('thin', i)
    group.position.set(x, SEA, z)
    group.scale.setScalar(0.95)
    return group
  })
}

/** x, y, z and size. */
export const VOLCANOES: [number, number, number, number][] = [[17, 0, -44, 9], [26, 0, -40, 6], [-27, 0, -38, 7]]

export function volcanoes(): Object3D[] {
  const shape = once('lava-volcano', () => {
    const cone = roughen(new ConeGeometry(1.7, 1.5, 90, 26, true), 0.17, 2.6)
    const p = cone.getAttribute('position')
    for (let i = 0; i < p.count; i++) p.setY(i, Math.min(p.getY(i), 0.42 + Math.sin(p.getX(i) * 23) * 0.03 + Math.sin(p.getZ(i) * 31) * 0.025))
    cone.computeVertexNormals()
    return cone
  })
  const skin = once('lava-volcano-skin', () =>
    edit(new MeshPhysicalMaterial({ color: '#4a2a52', roughness: 0.7 }), 'lava-volcano', {
      vertex: ['varying vec3 vPart;', 'vPart = position;'],
      head: `varying vec3 vPart; ${NOISE}`,
      color: `
        float turn = atan(vPart.z, vPart.x);
        float stream = smoothstep(0.07, 0.0, abs(noise(vec3(turn * 1.8, vPart.y * 1.6, 1.0)) - 0.5)) * smoothstep(-0.75, 0.5, vPart.y);
        totalEmissiveRadiance += mix(vec3(0.85, 0.08, 0.0), vec3(1.0, 0.45, 0.04), smoothstep(-0.1, 0.55, vPart.y)) * max(stream, smoothstep(0.4, 0.5, vPart.y));`,
    }),
  )
  return VOLCANOES.map(([x, y, z, size], i) => {
    const mesh = new Mesh(shape, skin)
    mesh.position.set(x, y, z)
    mesh.rotation.y = i * 2
    mesh.scale.setScalar(size)
    return mesh
  })
}
