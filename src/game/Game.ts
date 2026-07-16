import * as THREE from 'three';
import type { SteeringSignal } from '../pose/PoseTracker';
import { Bird } from './Bird';
import { Collectibles } from './Collectibles';
import { buildTinkerHubLevel, APPLE_WAYPOINTS, HALL_LENGTH } from './TinkerHubLevel';

export class Game {
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private canvas: HTMLCanvasElement;

  private bird: Bird;
  private collectibles: Collectibles;

  private appleCountEl: HTMLElement;
  private endScreenEl: HTMLElement;
  private endTitleEl: HTMLElement;

  private finished = false;

  constructor(
    canvas: HTMLCanvasElement,
    appleCountEl: HTMLElement,
    endScreenEl: HTMLElement,
    endTitleEl: HTMLElement
  ) {
    this.canvas = canvas;
    this.appleCountEl = appleCountEl;
    this.endScreenEl = endScreenEl;
    this.endTitleEl = endTitleEl;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xe4e1d8);
    this.scene.fog = new THREE.Fog(0xe4e1d8, 14, 30);

    this.camera = new THREE.PerspectiveCamera(65, 1, 0.1, 500);

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    this.addLights();
    buildTinkerHubLevel(this.scene);

    this.bird = new Bird();
    this.scene.add(this.bird.group);

    this.collectibles = new Collectibles(APPLE_WAYPOINTS);
    this.scene.add(this.collectibles.group);

    this.updateHud();
    this.resize();
  }

  private addLights(): void {
    const ambient = new THREE.AmbientLight(0xfff2de, 0.85);
    this.scene.add(ambient);
    const entryLight = new THREE.DirectionalLight(0xffffff, 0.6);
    entryLight.position.set(2, 8, 6);
    this.scene.add(entryLight);
    const pendant = new THREE.PointLight(0xffdca8, 0.9, 12);
    pendant.position.set(0, 3.4, -2);
    this.scene.add(pendant);
  }

  resize(): void {
    const parent = this.canvas.parentElement;
    const width = parent ? parent.clientWidth : window.innerWidth;
    const height = parent ? parent.clientHeight : window.innerHeight;
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  update(signal: SteeringSignal, dt: number): void {
    if (!this.finished) {
      this.bird.update(signal, dt);

      if (this.collectibles.checkCollisions(this.bird.position)) {
        this.updateHud();
      }

      if (this.collectibles.isComplete) {
        this.finish(true);
      } else if (this.bird.position.z < -HALL_LENGTH) {
        this.finish(false);
      }
    }

    this.updateCamera();
    this.renderer.render(this.scene, this.camera);
  }

  private updateCamera(): void {
    const desired = new THREE.Vector3(
      this.bird.position.x * 0.4,
      this.bird.position.y + 1.0,
      this.bird.position.z + 6
    );
    this.camera.position.lerp(desired, 0.08);
    const lookTarget = new THREE.Vector3(
      this.bird.position.x,
      this.bird.position.y,
      this.bird.position.z - 6
    );
    this.camera.lookAt(lookTarget);
  }

  private updateHud(): void {
    this.appleCountEl.textContent = `🍎 ${this.collectibles.collectedCount}/${this.collectibles.total}`;
  }

  private finish(won: boolean): void {
    this.finished = true;
    this.endTitleEl.textContent = won
      ? "You've toured TinkerHub! 🎉"
      : `Reached the back wall — ${this.collectibles.collectedCount}/${this.collectibles.total} found. Fly again?`;
    this.endScreenEl.classList.remove('hidden');
  }

  reset(): void {
    this.finished = false;
    this.bird.reset();
    this.scene.remove(this.collectibles.group);
    this.collectibles = new Collectibles(APPLE_WAYPOINTS);
    this.scene.add(this.collectibles.group);
    this.updateHud();
    this.endScreenEl.classList.add('hidden');
  }
}
