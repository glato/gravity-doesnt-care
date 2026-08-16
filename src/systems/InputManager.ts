/**
 * InputManager - Abstract input handling for keyboard, mouse, and future controls
 */

import { Scene } from '@babylonjs/core';
import { Logger } from '../core/Logger';

export interface InputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  pointerLocked: boolean;
  mouseDeltaX: number;
  mouseDeltaY: number;
  toggle1: boolean;   // '1' key - Orbits
  toggle2: boolean;   // '2' key - Shapes
  toggle3: boolean;   // '3' key - Labels
  toggleC: boolean;   // 'C' key - Camera
  toggleT: boolean;   // 'T' key - Cinematic Tour
  toggleF: boolean;   // 'F' key - Science Facts
  escapePressed: boolean; // ESC key - to disable camera mode directly
  speedUp: boolean; // 'E' key - increase camera speed (one-shot)
  speedDown: boolean; // 'Q' key - decrease camera speed (one-shot)
}

export class InputManager {
  private state: InputState = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    up: false,
    down: false,
    pointerLocked: false,
    mouseDeltaX: 0,
    mouseDeltaY: 0,
    toggle1: false,
    toggle2: false,
    toggle3: false,
    toggleC: false,
    toggleT: false,
    toggleF: false,
    escapePressed: false,
    speedUp: false,
    speedDown: false,
  };

  private keyMap = new Map<string, boolean>();
  private keyPressHandled = new Map<string, boolean>(); // Track if key press was handled

  constructor(_scene: Scene, private canvas: HTMLCanvasElement) {
    this.setupKeyboardInput();
    this.setupMouseInput();
    Logger.info('InputManager', 'Initialized');
  }

  private setupKeyboardInput(): void {
    window.addEventListener('keydown', (evt) => {
      // Prevent default for specific keys to avoid conflicts
      if (['Digit1', 'Digit2', 'Digit3', 'KeyC', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(evt.code)) {
        evt.preventDefault();
      }
      
      this.keyMap.set(evt.code, true);
      
      // Handle toggle keys (one-time press) - DIGIT KEYS!
      if (evt.code === 'Digit1' && !this.keyPressHandled.get('Digit1')) {
        this.state.toggle1 = true;
        this.keyPressHandled.set('Digit1', true);
        Logger.info('InputManager', 'Toggle 1 (Orbits) pressed');
      }
      if (evt.code === 'Digit2' && !this.keyPressHandled.get('Digit2')) {
        this.state.toggle2 = true;
        this.keyPressHandled.set('Digit2', true);
        Logger.info('InputManager', 'Toggle 2 (Shapes) pressed');
      }
      if (evt.code === 'Digit3' && !this.keyPressHandled.get('Digit3')) {
        this.state.toggle3 = true;
        this.keyPressHandled.set('Digit3', true);
        Logger.info('InputManager', 'Toggle 3 (Labels) pressed');
      }
      if (evt.code === 'KeyC' && !this.keyPressHandled.get('KeyC')) {
        this.state.toggleC = true;
        this.keyPressHandled.set('KeyC', true);
        Logger.info('InputManager', 'Toggle C (Camera) pressed');
      }
      if (evt.code === 'KeyT' && !this.keyPressHandled.get('KeyT')) {
        this.state.toggleT = true;
        this.keyPressHandled.set('KeyT', true);
        Logger.info('InputManager', 'Toggle T (Cinematic Tour) pressed');
      }
      if (evt.code === 'KeyF' && !this.keyPressHandled.get('KeyF')) {
        this.state.toggleF = true;
        this.keyPressHandled.set('KeyF', true);
        Logger.info('InputManager', 'Toggle F (Science Facts) pressed');
      }
      // Camera speed controls (one-shot)
      if (evt.code === 'KeyE' && !this.keyPressHandled.get('KeyE')) {
        this.state.speedUp = true;
        this.keyPressHandled.set('KeyE', true);
        Logger.info('InputManager', 'Speed Up (E) pressed');
      }
      if (evt.code === 'KeyQ' && !this.keyPressHandled.get('KeyQ')) {
        this.state.speedDown = true;
        this.keyPressHandled.set('KeyQ', true);
        Logger.info('InputManager', 'Speed Down (Q) pressed');
      }

      // ESC to release pointer lock and stop movement
      if (evt.code === 'Escape') {
        // Mark escape pressed so consumers can react (e.g., App to close panels)
        this.state.escapePressed = true;
        document.exitPointerLock();
        this.clearAllKeys();
        Logger.debug('InputManager', 'ESC key detected - requesting pointer lock exit and setting escapePressed');
      }
      
      this.updateState();
    });

    window.addEventListener('keyup', (evt) => {
      this.keyMap.set(evt.code, false);
      this.keyPressHandled.set(evt.code, false);
      this.updateState();
    });

    // A held key never gets its matching keyup if the window loses focus
    // while physically pressed - alt-tabbing away, clicking another app,
    // switching tabs/virtual desktops, or even the pointer-lock request
    // itself momentarily interrupting event delivery. Without this,
    // keyMap keeps reporting that key as "held" indefinitely (e.g. Shift
    // stuck "down", making the camera drift downward on its own the next
    // time camera mode is enabled - see git history for the diagnosis).
    // 'blur' and 'visibilitychange' cover different, overlapping cases:
    // 'blur' fires when the whole window loses OS-level focus;
    // 'visibilitychange' additionally catches switching to another tab
    // within the same window (which doesn't always blur the window itself).
    window.addEventListener('blur', () => {
      Logger.debug('InputManager', 'Window lost focus - clearing held keys to avoid stuck-key drift');
      this.clearAllKeys();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        Logger.debug('InputManager', 'Tab hidden - clearing held keys to avoid stuck-key drift');
        this.clearAllKeys();
      }
    });
  }

  private setupMouseInput(): void {
    // Don't auto-lock on click anymore - controlled by 'C' key
    // Click to lock pointer only if camera control is enabled
    // (This will be managed by CameraController)

    // Pointer lock change - MOST RELIABLE for detecting ESC
    document.addEventListener('pointerlockchange', () => {
      const wasLocked = this.state.pointerLocked;
      this.state.pointerLocked = document.pointerLockElement === this.canvas;
      
      Logger.debug('InputManager', `Pointer locked: ${this.state.pointerLocked} (was: ${wasLocked})`);
      
      // When pointer lock is lost, set escapePressed flag (ESC was pressed)
      if (wasLocked && !this.state.pointerLocked) {
        this.state.escapePressed = true;
        Logger.info('InputManager', 'Pointer lock lost (ESC) - setting escapePressed flag');
        this.clearAllKeys();
      }
    });

    // Mouse movement
    document.addEventListener('mousemove', (evt) => {
      if (this.state.pointerLocked) {
        this.state.mouseDeltaX = evt.movementX || 0;
        this.state.mouseDeltaY = evt.movementY || 0;
      }
    });
  }

  private updateState(): void {
    // WASD controls
    this.state.forward = this.keyMap.get('KeyW') || false;
    this.state.backward = this.keyMap.get('KeyS') || false;
    this.state.left = this.keyMap.get('KeyA') || false;
    this.state.right = this.keyMap.get('KeyD') || false;
    
    // Space and Shift for up/down
    this.state.up = this.keyMap.get('Space') || false;
    this.state.down = this.keyMap.get('ShiftLeft') || this.keyMap.get('ShiftRight') || false;
  }

  /**
   * Get current input state
   */
  getState(): InputState {
    return { ...this.state };
  }

  /**
   * Reset mouse deltas (call after processing)
   */
  resetMouseDeltas(): void {
    this.state.mouseDeltaX = 0;
    this.state.mouseDeltaY = 0;
  }

  /**
   * Reset toggle states (call after handling)
   */
  resetToggles(): void {
    this.state.toggle1 = false;
    this.state.toggle2 = false;
    this.state.toggle3 = false;
    this.state.toggleC = false;
    this.state.toggleT = false;
    this.state.toggleF = false;
    this.state.escapePressed = false;
    this.state.speedUp = false;
    this.state.speedDown = false;
  }

  /**
   * Get canvas element (for pointer lock)
   */
  getCanvas(): HTMLCanvasElement {
    return this.canvas;
  }

  /**
   * Clear all movement keys (used when pointer lock is lost)
   */
  private clearAllKeys(): void {
    this.keyMap.clear();
    this.state.forward = false;
    this.state.backward = false;
    this.state.left = false;
    this.state.right = false;
    this.state.up = false;
    this.state.down = false;
    Logger.debug('InputManager', 'All keys cleared');
  }

  /**
   * Check if a specific key is pressed
   */
  isKeyPressed(keyCode: string): boolean {
    return this.keyMap.get(keyCode) || false;
  }

  /**
   * Whether the user is actively steering with WASD/mouse-look right now
   * (only meaningful while the pointer is locked). Shared by any system
   * that hands the camera pose over automatically (e.g. "Travel to" or the
   * cinematic tour) and needs to yield control back the instant the user
   * touches the controls.
   */
  isSteeringInput(): boolean {
    if (!this.state.pointerLocked) return false;
    return (
      this.state.forward ||
      this.state.backward ||
      this.state.left ||
      this.state.right ||
      this.state.up ||
      this.state.down ||
      this.state.mouseDeltaX !== 0 ||
      this.state.mouseDeltaY !== 0
    );
  }

  /**
   * Dispose input manager
   */
  dispose(): void {
    // Remove event listeners if needed
    Logger.info('InputManager', 'Disposed');
  }
}

