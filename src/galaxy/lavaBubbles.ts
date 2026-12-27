import { Group, MathUtils, Mesh, MeshPhysicalMaterial, SphereGeometry, Vector3 } from 'three'
import { calm } from '../core/engine'
import { once } from '../core/once'
import type { Puffs } from '../world/effects'
import { edit } from '../world/shading'

const DROPS = ['#fff0b0', '#ffb347', '#ff6a2a']

interface Bubble {
  mesh: Mesh
  /** From 0 to 1. Below 0 it still waits. */
  age: number
  size: number
}

/** Dark on top, where the skin is thick, and bright where it stretches. */
const skin = (): MeshPhysicalMaterial =>
  once('lava-bubble', () =>
    edit(new MeshPhysicalMaterial({ color: '#4a1a30', roughness: 0.45, clearcoat: 0.4 }), 'lava-bubble', {
      vertex: ['varying vec3 vPart;', 'vPart = position;'],
      head: 'varying vec3 vPart;',
      color: 'totalEmissiveRadiance += mix(vec3(1.0, 0.6, 0.12), vec3(0.75, 0.05, 0.01), smoothstep(0.05, 0.85, vPart.y)) * (1.35 - 1.1 * smoothstep(0.55, 1.0, vPart.y));',
    }),
  )

/** Bubbles that swell up out of the lava and burst. */
export class LavaBubbles {
  readonly group = new Group()
  private readonly all: Bubble[]

  /** `place` gives a new spot for a bubble, or nothing if there is no room just now. */
  constructor(
    private readonly puffs: Puffs,
    private readonly place: () => Vector3 | undefined,
    count = 5,
  ) {
    const shape = once('lava-bubble-shape', () => new SphereGeometry(1, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2))
    this.all = Array.from({ length: count }, (_, i) => ({ mesh: new Mesh(shape, skin()), age: -i * 0.3, size: 0.3 }))
    this.group.add(...this.all.map(({ mesh }) => mesh))
  }

  update(dt: number): void {
    for (const bubble of this.all) {
      const before = bubble.age
      bubble.age += dt * (calm.matches ? 0.12 : 0.38)
      if (before < 0 && bubble.age >= 0) this.start(bubble)
      if (bubble.age >= 1) this.burst(bubble)
      const wide = bubble.size * MathUtils.smoothstep(bubble.age, 0, 0.8)
      bubble.mesh.visible = bubble.age > 0
      bubble.mesh.scale.set(wide, wide * (0.35 + 0.6 * bubble.age), wide)
    }
  }

  private start(bubble: Bubble): void {
    const at = this.place()
    bubble.age = at ? 0 : -0.5
    bubble.size = 0.24 + Math.random() * 0.34
    if (at) bubble.mesh.position.copy(at)
  }

  private burst(bubble: Bubble): void {
    this.puffs.burst(bubble.mesh.position.clone().setY(bubble.size * 0.6), 6, 1.5, bubble.size * 0.6, DROPS, 0.7)
    bubble.age = -Math.random() * 0.8
  }
}
