/**
 * AstronomicalCalc - Orbital mechanics and astronomical calculations
 */

import { Vector3 } from '@babylonjs/core';

/**
 * Precomputed trig terms for tilting a flat (inclination=0) orbit into its
 * real 3D orientation. Cached once per body at creation time - inclination
 * and ascending node don't change over time (no precession modeled), so
 * there's no reason to recompute sin/cos every frame.
 */
export interface OrbitalPlaneOrientation {
  readonly cosInclination: number;
  readonly sinInclination: number;
  readonly cosAscendingNode: number;
  readonly sinAscendingNode: number;
}

export class AstronomicalCalc {
  /**
   * The identity orientation (inclination = 0, ascending node = 0). Plugging
   * this into applyOrbitalPlaneOrientation reduces exactly to the flat
   * y=0 orbit math, so bodies without known orbital elements (moons, dwarf
   * planets, for now) behave exactly as before.
   */
  static readonly FLAT_ORBITAL_PLANE: OrbitalPlaneOrientation = {
    cosInclination: 1,
    sinInclination: 0,
    cosAscendingNode: 1,
    sinAscendingNode: 0,
  };

  /**
   * Precompute the orientation trig terms for an orbital plane from its
   * Keplerian inclination (i) and longitude of the ascending node (Ω).
   */
  static calculateOrbitalPlaneOrientation(
    inclinationDeg: number,
    ascendingNodeDeg: number
  ): OrbitalPlaneOrientation {
    const inclinationRad = (inclinationDeg * Math.PI) / 180;
    const ascendingNodeRad = (ascendingNodeDeg * Math.PI) / 180;

    return {
      cosInclination: Math.cos(inclinationRad),
      sinInclination: Math.sin(inclinationRad),
      cosAscendingNode: Math.cos(ascendingNodeRad),
      sinAscendingNode: Math.sin(ascendingNodeRad),
    };
  }

  /**
   * Rotate a flat in-plane position (u, v) - u measured from the ascending
   * node, v perpendicular to it within the orbital plane - into world space
   * via the precomputed orientation. Writes into `result` instead of
   * allocating, so this is safe to call from a per-frame hot path.
   *
   * At the identity orientation this reduces to x=u, z=v, y=0 (verified
   * exactly, not just approximately: cosAscendingNode=1 and
   * sinInclination=0 make every term touching them vanish or pass through
   * unchanged), matching the original flat-orbit behavior bit for bit.
   */
  static applyOrbitalPlaneOrientation(
    u: number,
    v: number,
    orientation: OrbitalPlaneOrientation,
    result: Vector3
  ): void {
    const { cosInclination, sinInclination, cosAscendingNode, sinAscendingNode } = orientation;
    result.x = u * cosAscendingNode - v * sinAscendingNode * cosInclination;
    result.z = u * sinAscendingNode + v * cosAscendingNode * cosInclination;
    result.y = v * sinInclination;
  }

  /**
   * Calculate orbital position using circular orbit approximation
   * @param orbitRadius - Scaled orbit radius
   * @param orbitalSpeed - Orbital speed in km/s
   * @param time - Current simulation time
   * @returns Position [x, z] in orbital plane
   */
  static calculateOrbitalPosition(
    orbitRadius: number,
    angularVelocity: number,
    time: number
  ): { x: number; z: number } {
    const angle = angularVelocity * time;
    
    return {
      x: orbitRadius * Math.cos(angle),
      z: orbitRadius * Math.sin(angle),
    };
  }

  /**
   * Calculate angular velocity from orbital speed and radius
   * omega = v / r
   */
  static calculateAngularVelocity(
    orbitalSpeedKmS: number,
    orbitRadiusKm: number
  ): number {
    if (orbitRadiusKm === 0) return 0;
    return orbitalSpeedKmS / orbitRadiusKm;
  }

  /**
   * Calculate rotation angle based on rotation period
   */
  static calculateRotationAngle(
    rotationPeriodSeconds: number,
    time: number
  ): number {
    if (rotationPeriodSeconds === 0) return 0;
    const angularVelocity = (2 * Math.PI) / rotationPeriodSeconds;
    return angularVelocity * time;
  }

  /**
   * Calculate mass from density and volume (sphere)
   */
  static calculateMass(densityKgM3: number, diameterKm: number): number {
    const radiusM = (diameterKm * 1000) / 2;
    const volume = (4 / 3) * Math.PI * Math.pow(radiusM, 3);
    return densityKgM3 * volume;
  }

  /**
   * Calculate gravitational force between two bodies
   * F = G * m1 * m2 / r^2
   */
  static calculateGravitationalForce(
    mass1Kg: number,
    mass2Kg: number,
    distanceM: number
  ): number {
    const G = 6.67430e-11; // Gravitational constant
    if (distanceM === 0) return 0;
    return (G * mass1Kg * mass2Kg) / Math.pow(distanceM, 2);
  }
}



