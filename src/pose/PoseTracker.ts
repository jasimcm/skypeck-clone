import {
  FilesetResolver,
  PoseLandmarker,
  type PoseLandmarkerResult,
} from '@mediapipe/tasks-vision';

export interface SteeringSignal {
  /** -1 (dive) .. 1 (climb) */
  pitch: number;
  /** -1 (bank left) .. 1 (bank right) */
  roll: number;
}

const LANDMARK = {
  leftShoulder: 11,
  rightShoulder: 12,
  leftWrist: 15,
  rightWrist: 16,
} as const;

const SKELETON_PAIRS: Array<[number, number]> = [
  [11, 13],
  [13, 15],
  [12, 14],
  [14, 16],
  [11, 12],
];

const SMOOTHING = 0.2;

export class PoseTracker {
  readonly signal: SteeringSignal = { pitch: 0, roll: 0 };
  /** true once at least one person has been detected */
  tracking = false;

  private landmarker: PoseLandmarker | null = null;
  private video: HTMLVideoElement;
  private overlay: HTMLCanvasElement;
  private overlayCtx: CanvasRenderingContext2D;
  private rafId = 0;

  constructor(video: HTMLVideoElement, overlay: HTMLCanvasElement) {
    this.video = video;
    this.overlay = overlay;
    const ctx = overlay.getContext('2d');
    if (!ctx) throw new Error('Could not get 2d context for pose overlay canvas');
    this.overlayCtx = ctx;
  }

  async init(): Promise<void> {
    const vision = await FilesetResolver.forVisionTasks(
      'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.17/wasm'
    );
    this.landmarker = await PoseLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath:
          'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
        delegate: 'GPU',
      },
      runningMode: 'VIDEO',
      numPoses: 1,
    });
  }

  async start(): Promise<void> {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { width: 640, height: 480 },
      audio: false,
    });
    this.video.srcObject = stream;
    await new Promise<void>((resolve) => {
      this.video.onloadeddata = () => resolve();
    });
    await this.video.play();
    this.loop();
  }

  stop(): void {
    cancelAnimationFrame(this.rafId);
    const stream = this.video.srcObject as MediaStream | null;
    stream?.getTracks().forEach((track) => track.stop());
  }

  private loop = (): void => {
    if (!this.landmarker) return;
    const now = performance.now();
    const result = this.landmarker.detectForVideo(this.video, now);
    this.processResult(result);
    this.rafId = requestAnimationFrame(this.loop);
  };

  private processResult(result: PoseLandmarkerResult): void {
    this.resizeOverlayIfNeeded();
    this.overlayCtx.clearRect(0, 0, this.overlay.width, this.overlay.height);

    const landmarks = result.landmarks[0];
    this.tracking = !!landmarks;
    if (!landmarks) return;

    this.drawSkeleton(landmarks);
    this.updateSteeringSignal(landmarks);
  }

  private resizeOverlayIfNeeded(): void {
    if (
      this.overlay.width !== this.video.videoWidth ||
      this.overlay.height !== this.video.videoHeight
    ) {
      this.overlay.width = this.video.videoWidth;
      this.overlay.height = this.video.videoHeight;
    }
  }

  private toPixel(point: { x: number; y: number }): [number, number] {
    // Mirror horizontally to match the mirrored <video> display.
    return [(1 - point.x) * this.overlay.width, point.y * this.overlay.height];
  }

  private drawSkeleton(landmarks: PoseLandmarkerResult['landmarks'][number]): void {
    const ctx = this.overlayCtx;
    ctx.strokeStyle = '#6ee1ff';
    ctx.lineWidth = 3;
    for (const [a, b] of SKELETON_PAIRS) {
      const pa = landmarks[a];
      const pb = landmarks[b];
      if (!pa || !pb) continue;
      const [ax, ay] = this.toPixel(pa);
      const [bx, by] = this.toPixel(pb);
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffd166';
    for (const idx of Object.values(LANDMARK)) {
      const p = landmarks[idx];
      if (!p) continue;
      const [x, y] = this.toPixel(p);
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private updateSteeringSignal(landmarks: PoseLandmarkerResult['landmarks'][number]): void {
    const leftShoulder = landmarks[LANDMARK.leftShoulder];
    const rightShoulder = landmarks[LANDMARK.rightShoulder];
    const leftWrist = landmarks[LANDMARK.leftWrist];
    const rightWrist = landmarks[LANDMARK.rightWrist];
    if (!leftShoulder || !rightShoulder || !leftWrist || !rightWrist) return;

    const shoulderWidth = Math.hypot(
      leftShoulder.x - rightShoulder.x,
      leftShoulder.y - rightShoulder.y
    );
    if (shoulderWidth < 1e-3) return;

    const shoulderY = (leftShoulder.y + rightShoulder.y) / 2;
    // Image y grows downward, so a raised arm produces a negative delta; flip sign.
    const leftRaise = (shoulderY - leftWrist.y) / shoulderWidth;
    const rightRaise = (shoulderY - rightWrist.y) / shoulderWidth;

    const targetRoll = clamp((leftRaise - rightRaise) / 1.5, -1, 1);
    const targetPitch = clamp((leftRaise + rightRaise) / 2 / 1.2, -1, 1);

    this.signal.roll += (targetRoll - this.signal.roll) * SMOOTHING;
    this.signal.pitch += (targetPitch - this.signal.pitch) * SMOOTHING;
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
