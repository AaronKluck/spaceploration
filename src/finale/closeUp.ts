import { DirectionalLight, MathUtils, type Object3D, type PerspectiveCamera } from 'three'

const { clamp, degToRad, radToDeg } = MathUtils

/** Light for things close to the black hole: white from us, and orange from the glowing gas. They move with the camera. */
export function lightsAtHole(): Object3D[] {
  const key = new DirectionalLight('#fff0d8', 2.6)
  key.position.set(-3, 5, 6)
  const gas = new DirectionalLight('#ff8a3c', 1.8)
  gas.position.set(3, -3, -3)
  return [key, key.target, gas, gas.target]
}

/** A tall screen shows more above and below, so that enough fits across. */
export function widen(camera: PerspectiveCamera, fov: number): void {
  const tall = clamp(1 / camera.aspect, 1, 1.6)
  camera.fov = 2 * radToDeg(Math.atan(Math.tan(degToRad(fov / 2)) * tall))
  camera.updateProjectionMatrix()
}
