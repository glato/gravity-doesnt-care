/**
 * TimeManager - Manage simulation time and speed
 */

import { Logger } from '../core/Logger';

export class TimeManager {
  private simulationTime = 0;
  private timeScale = 1.0;
  private isPaused = false;
  private lastUpdateTime = 0;

  constructor() {
    this.lastUpdateTime = performance.now() / 1000;
    Logger.info('TimeManager', 'Initialized');
  }

  /**
   * Update simulation time
   * @returns deltaTime in seconds (scaled)
   */
  update(): number {
    const currentTime = performance.now() / 1000;
    const realDeltaTime = currentTime - this.lastUpdateTime;
    this.lastUpdateTime = currentTime;

    if (this.isPaused) {
      return 0;
    }

    const scaledDeltaTime = realDeltaTime * this.timeScale;
    this.simulationTime += scaledDeltaTime;

    return scaledDeltaTime;
  }

  /**
   * Get current simulation time
   */
  getSimulationTime(): number {
    return this.simulationTime;
  }

  /**
   * Set time scale (1.0 = normal, 2.0 = double speed, etc.)
   */
  setTimeScale(scale: number): void {
    this.timeScale = Math.max(0, scale);
    Logger.info('TimeManager', `Time scale set to ${this.timeScale}x`);
  }

  /**
   * Get current time scale
   */
  getTimeScale(): number {
    return this.timeScale;
  }

  /**
   * Pause simulation
   */
  pause(): void {
    this.isPaused = true;
    Logger.info('TimeManager', 'Simulation paused');
  }

  /**
   * Resume simulation
   */
  resume(): void {
    this.isPaused = false;
    this.lastUpdateTime = performance.now() / 1000; // Reset to avoid time jump
    Logger.info('TimeManager', 'Simulation resumed');
  }

  /**
   * Toggle pause
   */
  togglePause(): void {
    if (this.isPaused) {
      this.resume();
    } else {
      this.pause();
    }
  }

  /**
   * Check if paused
   */
  getPaused(): boolean {
    return this.isPaused;
  }

  /**
   * Reset simulation time
   */
  reset(): void {
    this.simulationTime = 0;
    this.lastUpdateTime = performance.now() / 1000;
    Logger.info('TimeManager', 'Simulation time reset');
  }
}



