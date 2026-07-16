import * as THREE from 'three';

const COLLECT_RADIUS = 1.3;

interface Apple {
  mesh: THREE.Mesh;
  collected: boolean;
}

export class Collectibles {
  readonly group: THREE.Group;
  readonly total: number;
  collectedCount = 0;

  private apples: Apple[] = [];

  constructor(waypoints: ReadonlyArray<readonly [number, number, number]>) {
    this.total = waypoints.length;
    this.group = new THREE.Group();

    const geometry = new THREE.SphereGeometry(0.35, 12, 12);
    const material = new THREE.MeshStandardMaterial({ color: 0xe53935 });

    for (const [x, y, z] of waypoints) {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x, y, z);
      this.group.add(mesh);
      this.apples.push({ mesh, collected: false });
    }
  }

  /** Returns true if this call collected a new apple. */
  checkCollisions(birdPosition: THREE.Vector3): boolean {
    let collectedOne = false;
    for (const apple of this.apples) {
      if (apple.collected) continue;
      if (apple.mesh.position.distanceTo(birdPosition) < COLLECT_RADIUS) {
        apple.collected = true;
        apple.mesh.visible = false;
        this.collectedCount++;
        collectedOne = true;
      }
    }
    return collectedOne;
  }

  get isComplete(): boolean {
    return this.collectedCount >= this.total;
  }
}
