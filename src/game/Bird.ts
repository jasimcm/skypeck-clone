import * as THREE from 'three';
import type { SteeringSignal } from '../pose/PoseTracker';

const SMOOTHING = 0.06;
const BANK_ANGLE = Math.PI / 4;
const PITCH_ANGLE = Math.PI / 8;
const FLAP_SPEED = 9;
const FLAP_AMPLITUDE = 0.6;

export class Bird {
  readonly group: THREE.Group;
  readonly forwardSpeed = 4;
  readonly maxOffsetX = 3.8;
  readonly maxOffsetY = 1.8;
  readonly baseHeight = 1.8;

  private leftWing: THREE.Mesh;
  private rightWing: THREE.Mesh;
  private offsetX = 0;
  private offsetY = 0;
  private flapTime = 0;

  constructor() {
    this.group = new THREE.Group();

    const body = new THREE.Mesh(
      new THREE.SphereGeometry(0.9, 16, 16),
      new THREE.MeshStandardMaterial({ color: 0x4caf50 })
    );
    body.scale.set(1, 0.9, 1.3);
    this.group.add(body);

    const beak = new THREE.Mesh(
      new THREE.ConeGeometry(0.25, 0.7, 8),
      new THREE.MeshStandardMaterial({ color: 0xff9800 })
    );
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, -0.05, -1.2);
    this.group.add(beak);

    const wingGeometry = new THREE.BoxGeometry(1.6, 0.08, 0.7);
    const wingMaterial = new THREE.MeshStandardMaterial({ color: 0x388e3c });

    this.leftWing = new THREE.Mesh(wingGeometry, wingMaterial);
    this.leftWing.position.set(-1.1, 0, 0);
    this.group.add(this.leftWing);

    this.rightWing = new THREE.Mesh(wingGeometry, wingMaterial);
    this.rightWing.position.set(1.1, 0, 0);
    this.group.add(this.rightWing);

    this.group.position.set(0, this.baseHeight, 0);
  }

  get position(): THREE.Vector3 {
    return this.group.position;
  }

  reset(): void {
    this.offsetX = 0;
    this.offsetY = 0;
    this.flapTime = 0;
    this.group.position.set(0, this.baseHeight, 0);
    this.group.rotation.set(0, 0, 0);
  }

  update(signal: SteeringSignal, dt: number): void {
    this.flapTime += dt;

    const targetX = signal.roll * this.maxOffsetX;
    const targetY = signal.pitch * this.maxOffsetY;
    this.offsetX += (targetX - this.offsetX) * SMOOTHING;
    this.offsetY += (targetY - this.offsetY) * SMOOTHING;

    this.group.position.z -= this.forwardSpeed * dt;
    this.group.position.x = this.offsetX;
    this.group.position.y = this.baseHeight + this.offsetY;

    this.group.rotation.z = -signal.roll * BANK_ANGLE;
    this.group.rotation.x = signal.pitch * PITCH_ANGLE;

    const flap = Math.sin(this.flapTime * FLAP_SPEED) * FLAP_AMPLITUDE;
    this.leftWing.rotation.z = flap;
    this.rightWing.rotation.z = -flap;
  }
}
