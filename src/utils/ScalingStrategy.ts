/**
 * ScalingStrategy - Scale astronomical distances and sizes for 3D visualization
 */

import { ScalingConfig } from '../config/AppConfig';
import { Logger } from '../core/Logger';

export class ScalingStrategy {
  constructor(private config: ScalingConfig) {
    Logger.info('ScalingStrategy', 'Initialized with config', config);
  }

  /**
   * Scale a distance from km to scene units
   */
  scaleDistance(distanceKm: number): number {
    return distanceKm * this.config.distanceScale;
  }

  /**
   * Scale moon orbit distance - Uses size scale for astronomical accuracy
   * 
   * To maintain correct visual ratios between moon orbits and planet sizes,
   * moon orbits must use the SAME scale as planet sizes.
   * 
   * This ensures: visual_moon_orbit / visual_planet_radius = real_moon_orbit / real_planet_radius
   */
  scaleMoonOrbitDistance(distanceKm: number): number {
    // Use SIZE scale for moon orbits to maintain correct visual ratios
    const scaled = distanceKm * this.config.sizeScale;
    
    // Ensure minimum orbit radius so moons don't sit on the planet
    const minOrbitRadius = 2.0; // Minimum 2 units from planet center
    return Math.max(scaled, minOrbitRadius);
  }

  /**
   * Scale a diameter from km to scene units with minimum threshold
   */
  scalePlanetSize(diameterKm: number): number {
    const scaled = diameterKm * this.config.sizeScale;
    return Math.max(scaled, this.config.minPlanetDiameter);
  }

  /**
   * Scale a moon diameter from km to scene units with minimum threshold
   */
  scaleMoonSize(diameterKm: number): number {
    const scaled = diameterKm * this.config.sizeScale;
    return Math.max(scaled, this.config.minMoonDiameter);
  }

  /**
   * Scale time - converts real seconds to simulation seconds
   */
  scaleTime(realSeconds: number): number {
    return realSeconds * this.config.timeScale;
  }

  /**
   * Calculate scaled orbital period in scene time units
   */
  scaleOrbitalPeriod(periodDays: number): number {
    // Convert days to seconds, then scale
    const periodSeconds = periodDays * 24 * 3600;
    return this.scaleTime(periodSeconds);
  }

  /**
   * Calculate scaled rotation period in scene time units
   * 
   * IMPORTANT: Rotation should scale the same way as orbital motion.
   * If timeScale = 86400 (1 day = 1 second), then:
   * - Real: 24h rotation = 86400s
   * - Scaled: 86400s / 86400 = 1s (planet rotates once per simulation second)
   * 
   * This matches orbital motion scaling where angular velocity is multiplied by timeScale.
   * By dividing the period by timeScale, we effectively multiply the angular velocity.
   */
  scaleRotationPeriod(periodHours: number): number {
    // Convert hours to seconds
    const periodSeconds = periodHours * 3600;
    
    // Divide by timeScale to make rotation faster (consistent with orbital motion)
    // This is equivalent to multiplying angular velocity by timeScale
    return periodSeconds / this.config.timeScale;
  }

  getConfig(): ScalingConfig {
    return { ...this.config };
  }
}

