/**
 * CameraController - Free-fly camera with WASD + mouse controls
 */

import { UniversalCamera, Scene, Vector3 } from '@babylonjs/core';
import { InputManager } from './InputManager';
import { Logger } from '../core/Logger';

export class CameraController {
  private camera: UniversalCamera;
  private baseSpeed = 250;    // logical base speed (1x)
  private speedFactor = 1;    // current multiplier (1x default)
  private speed = 250;        // effective speed = baseSpeed * speedFactor
  private rotationSpeed = 0.001;
  private enabled = false;  // Camera control disabled by default
  private canvas: HTMLCanvasElement;

  // Velocity-based movement so starting/stopping eases in/out instead of snapping,
  // and the camera keeps drifting briefly after a key is released.
  private velocity = Vector3.Zero();
  private lastRealTime = performance.now() / 1000;
  private readonly accelerationTime = 0.08; // seconds to ramp up to full speed (ease-in)
  private readonly decelerationTime = 0.15;  // seconds to coast to a stop (ease-out / drift)

  constructor(
    private scene: Scene,
    private inputManager: InputManager
  ) {
    this.canvas = this.inputManager.getCanvas();
    
    // Create camera at a good starting position - viewing solar system from above
    this.camera = new UniversalCamera(
      'FreeCamera',
      new Vector3(0, 500, -1000), // Far back and high to see multiple planets
      this.scene
    );

    // Look at origin
    this.camera.setTarget(Vector3.Zero());

    // Configure camera
    this.camera.minZ = 0.1;
    this.camera.maxZ = 100000;
    // ensure camera uses baseSpeed * factor
    this.baseSpeed = 250;
    this.speedFactor = 1;
    this.setSpeed(this.baseSpeed * this.speedFactor);
    this.camera.angularSensibility = 1000;

    // IMPORTANT: Disable default inputs - we handle them manually
    this.camera.inputs.clear();

    // Attach to canvas (required for Babylon.js)
    this.camera.attachControl(this.canvas, true);

    Logger.info('CameraController', 'Camera initialized', {
      position: this.camera.position.toString()
    });
  }

  /**
   * Update camera based on input
   */
  update(deltaTime: number): void {
    const state = this.inputManager.getState();

    // Only update camera if enabled AND pointer is locked
    if (!this.enabled || !state.pointerLocked) return;

    // Mouse rotation (invert X for correct left/right)
    if (state.mouseDeltaX !== 0 || state.mouseDeltaY !== 0) {
      this.camera.rotation.y -= state.mouseDeltaX * this.rotationSpeed; // Negated for correct direction
      this.camera.rotation.x += state.mouseDeltaY * this.rotationSpeed;

      // Clamp vertical rotation
      this.camera.rotation.x = Math.max(
        -Math.PI / 2,
        Math.min(Math.PI / 2, this.camera.rotation.x)
      );

      this.inputManager.resetMouseDeltas();
    }

    // Build the desired world-space direction from currently held keys
    // (W = forward, S = backward - swap the directions, camera looks at -Z)
    const inputDirection = Vector3.Zero();
    if (state.forward) {
      inputDirection.addInPlace(this.camera.getDirection(Vector3.Backward())); // SWAPPED!
    }
    if (state.backward) {
      inputDirection.addInPlace(this.camera.getDirection(Vector3.Forward())); // SWAPPED!
    }
    if (state.left) {
      inputDirection.addInPlace(this.camera.getDirection(Vector3.Left()));
    }
    if (state.right) {
      inputDirection.addInPlace(this.camera.getDirection(Vector3.Right()));
    }
    if (state.up) {
      inputDirection.y += 1;
    }
    if (state.down) {
      inputDirection.y -= 1;
    }

    const hasInput = inputDirection.lengthSquared() > 0.0001;
    if (hasInput) {
      inputDirection.normalize();
    }
    const targetVelocity = inputDirection.scale(this.speed);

    // Ease toward the target velocity: quick ease-in while a key is held,
    // slower ease-out (a brief drift) once every key is released. Uses real
    // wall-clock time so the feel doesn't change with the simulation time scale.
    const now = performance.now() / 1000;
    const realDeltaTime = Math.min(now - this.lastRealTime, 0.1); // clamp huge gaps (tab switch, etc.)
    this.lastRealTime = now;

    const timeConstant = hasInput ? this.accelerationTime : this.decelerationTime;
    const smoothing = 1 - Math.exp(-realDeltaTime / timeConstant);
    this.velocity = Vector3.Lerp(this.velocity, targetVelocity, smoothing);

    // Snap the last bit of drift to a full stop once it's a small fraction of
    // the current speed - a fixed tiny threshold would take much longer to
    // reach here, since position moves by velocity * deltaTime and deltaTime
    // is scaled by the simulation time scale (large), amplifying any leftover velocity.
    const stopThreshold = Math.max(0.5, this.speed * 0.02);
    if (!hasInput && this.velocity.lengthSquared() < stopThreshold * stopThreshold) {
      this.velocity.setAll(0);
    }

    this.camera.position.addInPlace(this.velocity.scale(deltaTime));
  }

  /**
   * Get the camera
   */
  getCamera(): UniversalCamera {
    return this.camera;
  }

  /**
   * Enable/disable camera control
   */
  setEnabled(enabled: boolean): void {
    const wasEnabled = this.enabled;
    this.enabled = enabled;
    
    if (enabled && !wasEnabled) {
      Logger.info('CameraController', 'Enabling camera control...');

      // Avoid a large realDeltaTime jump on the first frame after being re-enabled
      this.lastRealTime = performance.now() / 1000;

      // CRITICAL: Focus canvas first!
      this.canvas.focus();
      
      // Request pointer lock (requires user interaction)
      const requestLock = () => {
        this.canvas.requestPointerLock()
          .then(() => {
            Logger.info('CameraController', '✓ Pointer lock activated');
          })
          .catch((err) => {
            Logger.warn('CameraController', 'Pointer lock failed (modern API)', err);
            // Fallback for older browsers
            try {
              (this.canvas as any).requestPointerLock();
              Logger.info('CameraController', '✓ Pointer lock activated (fallback)');
            } catch (e) {
              Logger.error('CameraController', '✗ Pointer lock completely failed', e);
            }
          });
      };

      // Try to request lock immediately
      requestLock();
      
      // BACKUP: If not locked after 100ms, add click listener
      setTimeout(() => {
        if (!document.pointerLockElement) {
          Logger.warn('CameraController', 'Pointer lock not active, adding click listener');
          const clickHandler = () => {
            if (this.enabled) {
              requestLock();
              this.canvas.removeEventListener('click', clickHandler);
            }
          };
          this.canvas.addEventListener('click', clickHandler, { once: true });
        }
      }, 100);
      
    } else if (!enabled && wasEnabled) {
      // Stop any in-progress drift so it doesn't resume on next enable
      this.velocity.setAll(0);

      // Release pointer lock when disabling
      if (document.pointerLockElement === this.canvas) {
        document.exitPointerLock();
        Logger.info('CameraController', 'Camera control disabled - pointer released');
      } else {
        Logger.info('CameraController', 'Camera control disabled - no pointer lock to release');
      }
    }
  }

  /**
   * Check if camera control is enabled
   */
  isEnabled(): boolean {
    return this.enabled;
  }

  /**
   * Set camera speed
   */
  setSpeed(speed: number): void {
    this.speed = speed;
    this.camera.speed = speed;
  }

  /**
   * Set camera speed factor (multiplier)
   * e.g. 1 = normal, 0.5 = half, 2 = double
   */
  setSpeedFactor(factor: number): void {
    this.speedFactor = factor;
    const effective = Math.max(1, Math.round(this.baseSpeed * this.speedFactor));
    this.setSpeed(effective);
    Logger.info('CameraController', `Speed factor set to ${factor}x (effective ${effective})`);
  }

  /**
   * Get current speed factor
   */
  getSpeedFactor(): number {
    return this.speedFactor;
  }

  /**
   * Set camera position
   */
  setPosition(position: Vector3): void {
    this.camera.position.copyFrom(position);
  }

  /**
   * Look at a target
   */
  lookAt(target: Vector3): void {
    this.camera.setTarget(target);
  }

  /**
   * Dispose camera
   */
  dispose(): void {
    this.camera.dispose();
    Logger.info('CameraController', 'Disposed');
  }
}

