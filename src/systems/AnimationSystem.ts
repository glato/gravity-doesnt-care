/**
 * AnimationSystem - Handle rotations and animations for celestial bodies
 */

import { CelestialBody } from '../entities/CelestialBody';
import { Logger } from '../core/Logger';

export class AnimationSystem {
  private bodies: CelestialBody[] = [];

  constructor() {
    Logger.info('AnimationSystem', 'Initialized');
  }

  /**
   * Initialize with celestial bodies
   */
  initialize(bodies: CelestialBody[]): void {
    this.bodies = bodies;
    Logger.info('AnimationSystem', `Initialized with ${bodies.length} bodies`);
  }

  /**
   * Update rotations for all bodies
   */
  update(deltaTime: number): void {
    if (deltaTime === 0) return;

    for (const body of this.bodies) {
      body.updateRotation(deltaTime);
    }
  }

  /**
   * Get all bodies
   */
  getBodies(): CelestialBody[] {
    return [...this.bodies];
  }

  /**
   * Add a body to the system
   */
  addBody(body: CelestialBody): void {
    this.bodies.push(body);
  }

  /**
   * Remove a body from the system
   */
  removeBody(body: CelestialBody): void {
    const index = this.bodies.indexOf(body);
    if (index !== -1) {
      this.bodies.splice(index, 1);
    }
  }

  /**
   * Clear all bodies
   */
  clear(): void {
    this.bodies = [];
  }
}



