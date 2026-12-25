import {
  BufferGeometry,
  Color,
  DirectionalLight,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  Object3D,
  Quaternion,
  Scene,
  SphereGeometry,
  Vector3,
  type Material,
} from 'three'

/** The Toy Box look: shiny plastic, soft shadows, rounded shapes. */

const plastics = new Map<string, MeshPhysicalMaterial>()

/** Shared shiny plastic. Do not change the returned material: others are using it. */
export function plastic(color: string): MeshPhysicalMaterial {
  let m = plastics.get(color)
  if (!m) {
    m = new MeshPhysicalMaterial({ color, roughness: 0.34, clearcoat: 0.75, clearcoatRoughness: 0.18 })
    plastics.set(color, m)
  }
  return m
}

export function solid(geometry: BufferGeometry, material: Material | string): Mesh {
  const mesh = new Mesh(geometry, typeof material === 'string' ? plastic(material) : material)
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

/** Warm sunlight plus a cool glow from behind. `reach` is how much of the scene gets shadows. */
export function light(scene: Scene, reach: number, from = new Vector3(-7, 9, 9)): DirectionalLight {
  const sun = new DirectionalLight('#fff1d6', 2.6)
  sun.position.copy(from).setLength(reach * 3)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  const cam = sun.shadow.camera
  cam.left = cam.bottom = -reach
  cam.right = cam.top = reach
  cam.near = 0.1
  cam.far = reach * 6
  sun.shadow.bias = -0.0004
  sun.shadow.normalBias = 0.03
  const rim = new DirectionalLight('#8f7bff', 1.2)
  rim.position.set(8, 2, -8)
  scene.add(sun, sun.target, rim)
  return sun
}

/** A shell of round stars. Fade it with the returned material's opacity. */
export function stars(distance: number, count = 260): { mesh: InstancedMesh; material: MeshBasicMaterial } {
  const material = new MeshBasicMaterial({ transparent: true, depthWrite: false })
  const mesh = new InstancedMesh(new SphereGeometry(distance * 0.0032, 8, 6), material, count)
  const colors = ['#fff6d8', '#ffd27a', '#bfd4ff'].map((c) => new Color(c))
  const golden = Math.PI * (3 - Math.sqrt(5))
  const o = new Object3D()
  for (let i = 0; i < count; i++) {
    const y = 1 - (2 * (i + 0.5)) / count
    const r = Math.sqrt(1 - y * y)
    const jitter = Math.sin(i * 12.9898) * 0.35
    o.position.set(Math.cos(golden * i + jitter) * r, y, Math.sin(golden * i + jitter) * r).setLength(distance)
    o.scale.setScalar(0.45 + Math.abs(Math.sin(i * 78.233)) ** 3 * 1.4)
    o.updateMatrix()
    mesh.setMatrixAt(i, o.matrix)
    mesh.setColorAt(i, colors[i % 3])
  }
  mesh.frustumCulled = false
  mesh.renderOrder = -1
  return { mesh, material }
}

/** Little round knobs, like the top of a building brick. */
export function studs(geometry: BufferGeometry, color: string, spots: Vector3[], normals?: Vector3[]): InstancedMesh {
  const mesh = new InstancedMesh(geometry, plastic(color), spots.length)
  const m = new Matrix4()
  const q = new Quaternion()
  const one = new Vector3(1, 1, 1)
  const up = new Vector3(0, 1, 0)
  spots.forEach((p, i) => {
    if (normals) q.setFromUnitVectors(up, normals[i])
    mesh.setMatrixAt(i, m.compose(p, q, one))
  })
  mesh.receiveShadow = true
  return mesh
}
