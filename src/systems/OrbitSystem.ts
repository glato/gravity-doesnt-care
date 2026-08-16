/**
 * OrbitSystem - Calculate and update orbital positions for celestial bodies
 */

import { CelestialBody } from '../entities/CelestialBody';
import { Logger } from '../core/Logger';

export class OrbitSystem {
  private bodies: CelestialBody[] = [];

  constructor() {
    Logger.info('OrbitSystem', 'Initialized');
  }

  /**
   * Initialize with celestial bodies
   */
  initialize(bodies: CelestialBody[]): void {
    this.bodies = bodies;
    Logger.info('OrbitSystem', `Initialized with ${bodies.length} bodies`);
  }

  /**
   * Update orbital positions for all bodies
   */
  update(deltaTime: number): void {
    if (deltaTime === 0) return;

    for (const body of this.bodies) {
      body.updateOrbitalPosition(deltaTime);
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



