import { BackSide, Group, Mesh, MeshBasicMaterial, SphereGeometry, type Texture } from 'three'
import { once } from '../core/once'
import { bakeBall } from '../world/bake'

/** Inside the cloud: a blue glow, and red, orange and green threads all around. Drawn once, so it costs nothing while he plays. */
const cloud = (): Texture =>
  once('sky-crab', () =>
    bakeBall(
      `
      vec3 bend = vec3(fbm(d * 2.2), fbm(d * 2.2 + 5.0), fbm(d * 2.2 + 9.0)) - 0.5;
      vec3 q = d + bend * 1.1;
      float web = pow(1.0 - abs(fbm(q * 3.4) - 0.5) * 2.0, 13.0);
      float fine = pow(1.0 - abs(fbm(q * 7.0 + 3.0) - 0.5) * 2.0, 15.0);
      float patchy = smoothstep(0.32, 0.62, fbm(d * 1.9 + 11.0));
      float haze = fbm(q * 1.7 + 4.0);
      vec3 color = mix(vec3(0.012, 0.012, 0.05), vec3(0.04, 0.09, 0.27), smoothstep(0.3, 0.72, haze));
      vec3 thread = mix(vec3(0.85, 0.16, 0.08), vec3(1.0, 0.55, 0.16), fbm(d * 4.0 + 2.0) * 1.6 - 0.3);
      thread = mix(thread, vec3(0.18, 0.75, 0.55), smoothstep(0.56, 0.72, fbm(d * 2.6 + 17.0)) * 0.75);
      color += thread * (web * 0.42 + fine * 0.3) * (0.12 + patchy * 0.88);
      result.rgb = color;`,
    ),
  )

export function crabSky(distance: number): Group {
  const dome = new Mesh(new SphereGeometry(distance, 48, 32), new MeshBasicMaterial({ map: cloud(), color: '#b4b4c4', side: BackSide, depthWrite: false, fog: false }))
  dome.renderOrder = -10
  dome.frustumCulled = false
  dome.raycast = () => undefined
  return new Group().add(dome)
}
