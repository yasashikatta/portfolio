import gsap from 'gsap';
import * as THREE from 'three';

export interface SeatedCameraOptions {
  eyeHeight?: number;
  position?: THREE.Vector3;
  initialYaw?: number;
  initialPitch?: number;
  sensitivity?: number;
  damping?: number;
  minPitch?: number;
  maxPitch?: number;
}

export interface CameraOrientation {
  yaw: number;
  pitch: number;
}

/**
 * Normalize delta angle into [-PI, PI] for shortest-arc camera focus tweens.
 */
function shortestAngleDelta(from: number, to: number): number {
  let diff = (to - from) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

/**
 * Fixed seated first-person camera controller.
 * - Fixed world position (no walking, no flying, no WASD/arrow movement).
 * - Smooth, low-sensitivity mouse look supporting Pointer Lock + drag fallback.
 * - Reversible focus/restore GSAP tweens that always preserve the visitor's orientation.
 */
export class SeatedCameraController {
  public readonly camera: THREE.PerspectiveCamera;
  private readonly domElement: HTMLElement;

  private targetYaw: number;
  private targetPitch: number;
  private currentYaw: number;
  private currentPitch: number;

  private readonly sensitivity: number;
  private readonly damping: number;
  private readonly minPitch: number;
  private readonly maxPitch: number;
  private readonly restPosition: THREE.Vector3;

  private isDragging = false;
  private lastClientX = 0;
  private lastClientY = 0;
  private dragDistance = 0;
  private pointerLocked = false;
  private enabled = true;
  private activeTween: gsap.core.Tween | null = null;
  private fovTween: gsap.core.Tween | null = null;

  private onLockChangeCallback?: (locked: boolean) => void;

  constructor(
    camera: THREE.PerspectiveCamera,
    domElement: HTMLElement,
    options: SeatedCameraOptions = {}
  ) {
    this.camera = camera;
    this.domElement = domElement;

    const eyePos = options.position ?? new THREE.Vector3(0, options.eyeHeight ?? 1.25, 0.42);
    this.restPosition = eyePos.clone();
    this.camera.position.copy(eyePos);
    this.camera.rotation.order = 'YXZ';

    this.targetYaw = options.initialYaw ?? 0;
    this.targetPitch = options.initialPitch ?? -0.06;
    this.currentYaw = this.targetYaw;
    this.currentPitch = this.targetPitch;

    this.sensitivity = options.sensitivity ?? 0.0018;
    this.damping = options.damping ?? 10;
    this.minPitch = options.minPitch ?? THREE.MathUtils.degToRad(-54);
    this.maxPitch = options.maxPitch ?? THREE.MathUtils.degToRad(52);

    this.applyRotation();
    this.bindEvents();
  }

  public setOnLockChange(cb: (locked: boolean) => void): void {
    this.onLockChangeCallback = cb;
  }

  public isPointerLocked(): boolean {
    return this.pointerLocked;
  }

  public wasRecentDrag(): boolean {
    return this.dragDistance > 6;
  }

  public getOrientation(): CameraOrientation {
    return { yaw: this.targetYaw, pitch: this.targetPitch };
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.isDragging = false;
      this.releaseLock();
    }
  }

  public releaseLock(): void {
    if (document.pointerLockElement === this.domElement) {
      document.exitPointerLock?.();
    }
  }

  public requestLock(): void {
    if (!this.enabled) return;
    try {
      const promise = this.domElement.requestPointerLock?.() as unknown as Promise<void> | undefined;
      if (promise && typeof promise.catch === 'function') {
        promise.catch(() => {});
      }
    } catch {
      // Fallback drag-to-look remains active
    }
  }

  public tweenToOrientation(yaw: number, pitch: number, duration = 0.65): Promise<void> {
    this.activeTween?.kill();
    const clampedPitch = THREE.MathUtils.clamp(pitch, this.minPitch, this.maxPitch);
    const endYaw = this.currentYaw + shortestAngleDelta(this.currentYaw, yaw);
    const proxy = { yaw: this.currentYaw, pitch: this.currentPitch };

    return new Promise((resolve) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        this.activeTween = null;
        resolve();
      };
      this.activeTween = gsap.to(proxy, {
        yaw: endYaw,
        pitch: clampedPitch,
        duration,
        ease: 'power3.inOut',
        onUpdate: () => {
          this.targetYaw = proxy.yaw;
          this.targetPitch = proxy.pitch;
          this.currentYaw = proxy.yaw;
          this.currentPitch = proxy.pitch;
          this.applyRotation();
        },
        onComplete: done,
        onInterrupt: done,
      });
    });
  }

  public tweenToWorldPoint(worldPoint: THREE.Vector3, duration = 0.65): Promise<void> {
    const dir = new THREE.Vector3().subVectors(worldPoint, this.camera.position).normalize();
    const yaw = Math.atan2(-dir.x, -dir.z);
    const pitch = Math.asin(THREE.MathUtils.clamp(dir.y, -0.95, 0.95));
    return this.tweenToOrientation(yaw, pitch, duration);
  }

  /**
   * Moves the camera smoothly to a close-up inspection pose (e.g. above open drawer
   * cards or CD deck) while preserving shortest-arc orientation interpolation.
   */
  public tweenCameraPose(
    targetPos: THREE.Vector3,
    lookAtPoint: THREE.Vector3,
    duration = 0.62
  ): Promise<void> {
    this.activeTween?.kill();
    const dir = new THREE.Vector3().subVectors(lookAtPoint, targetPos).normalize();
    const goalYaw = Math.atan2(-dir.x, -dir.z);
    // Allow slightly steeper downward tilt when leaning directly over drawer cards
    const goalPitch = THREE.MathUtils.clamp(
      Math.asin(THREE.MathUtils.clamp(dir.y, -0.98, 0.98)),
      THREE.MathUtils.degToRad(-76),
      this.maxPitch
    );
    const endYaw = this.currentYaw + shortestAngleDelta(this.currentYaw, goalYaw);
    const proxy = {
      x: this.camera.position.x,
      y: this.camera.position.y,
      z: this.camera.position.z,
      yaw: this.currentYaw,
      pitch: this.currentPitch,
    };

    return new Promise((resolve) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        this.activeTween = null;
        resolve();
      };
      this.activeTween = gsap.to(proxy, {
        x: targetPos.x,
        y: targetPos.y,
        z: targetPos.z,
        yaw: endYaw,
        pitch: goalPitch,
        duration,
        ease: 'power3.inOut',
        onUpdate: () => {
          this.camera.position.set(proxy.x, proxy.y, proxy.z);
          this.targetYaw = proxy.yaw;
          this.targetPitch = proxy.pitch;
          this.currentYaw = proxy.yaw;
          this.currentPitch = proxy.pitch;
          this.applyRotation();
        },
        onComplete: done,
        onInterrupt: done,
      });
    });
  }

  public returnToRestPosition(
    orientation?: CameraOrientation | null,
    duration = 0.56
  ): Promise<void> {
    this.activeTween?.kill();
    const goalYaw = orientation ? orientation.yaw : this.currentYaw;
    const goalPitch = THREE.MathUtils.clamp(
      orientation ? orientation.pitch : this.currentPitch,
      this.minPitch,
      this.maxPitch
    );
    const endYaw = this.currentYaw + shortestAngleDelta(this.currentYaw, goalYaw);
    const proxy = {
      x: this.camera.position.x,
      y: this.camera.position.y,
      z: this.camera.position.z,
      yaw: this.currentYaw,
      pitch: this.currentPitch,
    };

    return new Promise((resolve) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        this.activeTween = null;
        resolve();
      };
      this.activeTween = gsap.to(proxy, {
        x: this.restPosition.x,
        y: this.restPosition.y,
        z: this.restPosition.z,
        yaw: endYaw,
        pitch: goalPitch,
        duration,
        ease: 'power3.inOut',
        onUpdate: () => {
          this.camera.position.set(proxy.x, proxy.y, proxy.z);
          this.targetYaw = proxy.yaw;
          this.targetPitch = proxy.pitch;
          this.currentYaw = proxy.yaw;
          this.currentPitch = proxy.pitch;
          this.applyRotation();
        },
        onComplete: done,
        onInterrupt: done,
      });
    });
  }

  public tweenFov(targetFov: number, duration = 0.65): Promise<void> {
    this.fovTween?.kill();
    const proxy = { fov: this.camera.fov };
    return new Promise((resolve) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        this.fovTween = null;
        this.camera.fov = targetFov;
        this.camera.updateProjectionMatrix();
        resolve();
      };
      this.fovTween = gsap.to(proxy, {
        fov: targetFov,
        duration,
        ease: 'power3.inOut',
        onUpdate: () => {
          this.camera.fov = proxy.fov;
          this.camera.updateProjectionMatrix();
        },
        onComplete: done,
        onInterrupt: done,
      });
    });
  }

  public update(deltaSeconds: number): void {
    if (this.activeTween) return;
    const dt = Math.min(deltaSeconds, 0.05);
    const alpha = 1 - Math.exp(-this.damping * dt);

    this.currentYaw += (this.targetYaw - this.currentYaw) * alpha;
    this.currentPitch += (this.targetPitch - this.currentPitch) * alpha;

    this.applyRotation();
  }

  private applyRotation(): void {
    this.camera.rotation.y = this.currentYaw;
    this.camera.rotation.x = this.currentPitch;
    this.camera.rotation.z = 0;
  }

  private applyMouseDelta(dx: number, dy: number): void {
    this.targetYaw -= dx * this.sensitivity;
    this.targetPitch = THREE.MathUtils.clamp(
      this.targetPitch - dy * this.sensitivity,
      this.minPitch,
      this.maxPitch
    );
  }

  private readonly handlePointerLockChange = () => {
    this.pointerLocked = document.pointerLockElement === this.domElement;
    this.onLockChangeCallback?.(this.pointerLocked);
  };

  private readonly handleMouseDown = (e: MouseEvent) => {
    if (!this.enabled || e.button !== 0) return;
    this.isDragging = true;
    this.lastClientX = e.clientX;
    this.lastClientY = e.clientY;
    this.dragDistance = 0;
  };

  private readonly handleMouseMove = (e: MouseEvent) => {
    if (!this.enabled || this.activeTween) return;

    if (this.pointerLocked) {
      this.applyMouseDelta(e.movementX, e.movementY);
      return;
    }

    if (this.isDragging) {
      const dx = e.clientX - this.lastClientX;
      const dy = e.clientY - this.lastClientY;
      this.lastClientX = e.clientX;
      this.lastClientY = e.clientY;
      this.dragDistance += Math.hypot(dx, dy);
      this.applyMouseDelta(-dx * 1.15, -dy * 1.15);
    }
  };

  private readonly handleMouseUp = () => {
    this.isDragging = false;
  };

  private readonly handleTouchStart = (e: TouchEvent) => {
    if (!this.enabled || e.touches.length !== 1) return;
    this.isDragging = true;
    this.lastClientX = e.touches[0].clientX;
    this.lastClientY = e.touches[0].clientY;
    this.dragDistance = 0;
  };

  private readonly handleTouchMove = (e: TouchEvent) => {
    if (!this.enabled || !this.isDragging || e.touches.length !== 1) return;
    const t = e.touches[0];
    const dx = t.clientX - this.lastClientX;
    const dy = t.clientY - this.lastClientY;
    this.lastClientX = t.clientX;
    this.lastClientY = t.clientY;
    this.dragDistance += Math.hypot(dx, dy);
    this.applyMouseDelta(-dx * 1.25, -dy * 1.25);
  };

  private readonly handleTouchEnd = () => {
    this.isDragging = false;
  };

  private bindEvents(): void {
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
    this.domElement.addEventListener('mousedown', this.handleMouseDown);
    window.addEventListener('mousemove', this.handleMouseMove);
    window.addEventListener('mouseup', this.handleMouseUp);
    this.domElement.addEventListener('touchstart', this.handleTouchStart, { passive: true });
    this.domElement.addEventListener('touchmove', this.handleTouchMove, { passive: true });
    window.addEventListener('touchend', this.handleTouchEnd);
  }

  public dispose(): void {
    this.activeTween?.kill();
    this.fovTween?.kill();
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    this.domElement.removeEventListener('mousedown', this.handleMouseDown);
    window.removeEventListener('mousemove', this.handleMouseMove);
    window.removeEventListener('mouseup', this.handleMouseUp);
    this.domElement.removeEventListener('touchstart', this.handleTouchStart);
    this.domElement.removeEventListener('touchmove', this.handleTouchMove);
    window.removeEventListener('touchend', this.handleTouchEnd);
    this.releaseLock();
  }
}
