import { Color, CylinderGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshPhysicalMaterial, Quaternion, SphereGeometry, Vector3, type BufferGeometry, type Material } from 'three'
import type { PaintedLook } from '../content/stops'
import { once } from '../core/once'
import { bakeBall } from '../world/bake'
import { halo } from '../world/planets'

/**
 * Planets the way the warp ship imagines them, all of radius 1. They are too silly to be mistaken for real ones.
 * Each is made the first time he imagines it.
 */
const MAKERS: Record<PaintedLook, () => Group> = { toast, bubbles, gardens }

export const paintedPlanet = (look: PaintedLook): Group => MAKERS[look]()

const UP = new Vector3(0, 1, 0)

/** Golden toast with rivers of jam, and marshmallows that stick out. */
function toast(): Group {
  const skin = `
    float brown = fbm(d * 3.0) * 0.7 + fbm(d * 14.0) * 0.3;
    vec3 crust = mix(vec3(0.95, 0.72, 0.36), vec3(0.55, 0.25, 0.08), smoothstep(0.38, 0.66, brown));
    float river = abs(fbm(d * 2.2 + 7.0) - 0.5);
    result.rgb = mix(crust, vec3(0.9, 0.05, 0.16), smoothstep(0.034, 0.022, river));`
  const group = ball('toast', skin, '#ffb45e')
  const puff = once('marshmallow', () => new CylinderGeometry(0.13, 0.14, 0.2, 20, 1).translate(0, 0.08, 0))
  group.add(sprinkle(puff, once('marshmallow-white', () => new MeshPhysicalMaterial({ color: '#fff3ee', roughness: 0.6 })), allAround(16)))
  return group
}

/** Swirls of bubble bath, and a ring of bubbles. */
function bubbles(): Group {
  const skin = `
    float up = d.y * 4.2 + (fbm(d * 2.6) - 0.5) * 3.2 + (fbm(d * 9.0) - 0.5) * 0.7;
    float band = 0.5 + 0.5 * sin(up * 2.6), other = 0.5 + 0.5 * sin(up * 1.3 + 2.0);
    result.rgb = mix(mix(vec3(0.22, 0.78, 0.8), vec3(1.0, 0.52, 0.78), smoothstep(0.3, 0.7, band)), vec3(0.62, 0.42, 0.95), smoothstep(0.6, 0.9, other));
    result.rgb = mix(result.rgb, vec3(1.0), smoothstep(0.6, 0.75, fbm(d * 7.0 + up)) * 0.7);`
  const group = ball('bubbles', skin, '#ff9ad5')
  const soap = once('soap', () => new MeshPhysicalMaterial({ color: '#d8f6ff', emissive: '#7fc8ff', emissiveIntensity: 0.55, transparent: true, opacity: 0.6, roughness: 0.05, clearcoat: 1 }))
  const places = Array.from({ length: 46 }, (_, i) => {
    const angle = i * 2.4
    const far = 1.42 + ((i * 7) % 10) * 0.045
    const size = 0.045 + ((i * 3) % 7) * 0.011
    return new Matrix4().makeScale(size, size, size).setPosition(Math.cos(angle) * far, Math.sin(i * 5.1) * 0.05, Math.sin(angle) * far)
  })
  const ring = new InstancedMesh(once('soap-ball', () => new SphereGeometry(1, 14, 10)), soap, places.length)
  places.forEach((place, i) => ring.setMatrixAt(i, place))
  // The bubbles are far apart, so he can tap the planet between them.
  ring.raycast = () => undefined
  group.add(ring)
  group.rotation.set(0.42, 0, 0.22)
  return group
}

/** The side at +x is hot sand, and the other one is ice with lights in it. In between is a ring of gardens. */
function gardens(): Group {
  const side = 'float x = d.x + (fbm(d * 3.0) - 0.5) * 0.3;'
  const skin = `${side}
    vec3 sand = mix(vec3(1.0, 0.72, 0.28), vec3(0.93, 0.4, 0.13), smoothstep(0.35, 0.65, fbm(d * vec3(4.0, 13.0, 4.0))));
    vec3 ice = mix(vec3(0.66, 0.86, 1.0), vec3(0.17, 0.27, 0.62), smoothstep(0.32, 0.6, fbm(d * 4.5)));
    vec3 leaves = mix(vec3(0.86, 0.2, 0.42), vec3(0.5, 0.07, 0.3), smoothstep(0.35, 0.65, fbm(d * 18.0)));
    leaves = mix(leaves, vec3(0.15, 0.72, 0.75), smoothstep(0.6, 0.63, fbm(d * 5.0 + 3.0)));
    result.rgb = mix(mix(ice, leaves, smoothstep(-0.27, -0.22, x)), sand, smoothstep(0.22, 0.28, x));`
  const lights = `${side}
    float spots = smoothstep(0.64, 0.7, fbm(d * 17.0));
    result.rgb = vec3(0.3, 1.0, 0.85) * spots * smoothstep(-0.26, -0.36, x);`
  const group = ball('gardens', skin, '#ff9ad5', lights)
  const puff = once('far-puffletop', () => new SphereGeometry(0.062, 12, 8).translate(0, 0.045, 0))
  const ring = Array.from({ length: 34 }, (_, i) => new Vector3(Math.sin(i * 4.1) * 0.19, Math.cos(i * 2.4), Math.sin(i * 2.4)).normalize())
  group.add(sprinkle(puff, once('far-puffletop-red', () => new MeshPhysicalMaterial({ color: '#e02b4c', roughness: 0.7 })), ring))
  return group
}

/** The colors above are the ones he sees, and the light is worked out from paler ones. */
const SEEN = 'result.rgb = pow(result.rgb, vec3(2.2));'

function ball(name: string, skin: string, air: string, lights?: string): Group {
  const material = once(`painted-${name}`, () => {
    const map = bakeBall(skin + SEEN, { width: 1024 })
    return new MeshPhysicalMaterial({ map, roughness: 0.65, ...(lights && { emissive: new Color('#ffffff'), emissiveMap: bakeBall(lights, { width: 1024 }) }) })
  })
  const mesh = new Mesh(once('painted-ball', () => new SphereGeometry(1, 64, 40)), material)
  return new Group().add(mesh, halo(air, 0.8, 1.25, false))
}

/** The same thing in many places on the ground, standing up. */
function sprinkle(shape: BufferGeometry, material: Material, places: Vector3[]): InstancedMesh {
  const all = new InstancedMesh(shape, material, places.length)
  const one = new Vector3(1, 1, 1)
  places.forEach((place, i) => all.setMatrixAt(i, new Matrix4().compose(place, new Quaternion().setFromUnitVectors(UP, place), one)))
  return all
}

/** Spread out evenly over a ball. */
const allAround = (count: number): Vector3[] =>
  Array.from({ length: count }, (_, i) => {
    const y = 1 - ((i + 0.5) / count) * 2
    const out = Math.sqrt(1 - y * y)
    return new Vector3(Math.cos(i * 2.4) * out, y, Math.sin(i * 2.4) * out)
  })
