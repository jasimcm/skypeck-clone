import './style.css';
import { PoseTracker } from './pose/PoseTracker';
import { Game } from './game/Game';

const video = document.getElementById('webcam') as HTMLVideoElement;
const overlay = document.getElementById('pose-overlay') as HTMLCanvasElement;
const gameCanvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const appleCountEl = document.getElementById('apple-count') as HTMLElement;
const endScreenEl = document.getElementById('end-screen') as HTMLElement;
const endTitleEl = document.getElementById('end-title') as HTMLElement;
const startOverlay = document.getElementById('start-overlay') as HTMLElement;
const startButton = document.getElementById('start-button') as HTMLButtonElement;
const restartButton = document.getElementById('restart-button') as HTMLButtonElement;

const pose = new PoseTracker(video, overlay);
const game = new Game(gameCanvas, appleCountEl, endScreenEl, endTitleEl);

window.addEventListener('resize', () => game.resize());
restartButton.addEventListener('click', () => game.reset());

let lastTime = performance.now();
function frame(): void {
  const now = performance.now();
  const dt = Math.min((now - lastTime) / 1000, 1 / 30);
  lastTime = now;
  game.update(pose.signal, dt);
  requestAnimationFrame(frame);
}

startButton.addEventListener('click', async () => {
  startButton.disabled = true;
  startButton.textContent = 'Loading...';
  try {
    await pose.init();
    await pose.start();
    startOverlay.classList.add('hidden');
    lastTime = performance.now();
    requestAnimationFrame(frame);
  } catch (err) {
    console.error(err);
    startButton.disabled = false;
    startButton.textContent = 'Camera access failed — try again';
  }
});
