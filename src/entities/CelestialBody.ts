/**
 * CelestialBody - Base class for all celestial objects
 */

import { Mesh, Vector3 } from '@babylonjs/core';
import { Color } from '../config/AppConfig';
import { AstronomicalCalc, OrbitalPlaneOrientation } from '../utils/AstronomicalCalc';

export enum CelestialBodyType {
  STAR = 'star',
  PLANET = 'planet',
  MOON = 'moon',
}

export interface OrbitalData {
  orbitRadius: number; // Scaled distance from parent
  angularVelocity: number; // Radians per second in simulation time
  currentAngle: number; // Current position in orbit
  planeOrientation: OrbitalPlaneOrientation; // Orbital tilt (inclination/ascending node); flat by default
}

export interface RotationData {
  period: number; // Rotation period in simulation seconds
  currentAngle: number; // Current rotation angle
}

export abstract class CelestialBody {
  public mesh: Mesh | null = null;
  public position: Vector3;
  public orbitalData: OrbitalData | null = null;
  public rotationData: RotationData;

  constructor(
    public readonly name: string,
    public readonly type: CelestialBodyType,
    public readonly diameter: number, // Scaled diameter
    public readonly color: Color,
    public readonly parent: CelestialBody | null = null
  ) {
    this.position = new Vector3(0, 0, 0);
    this.rotationData = {
      period: 0,
      currentAngle: 0,
    };
  }

  /**
   * Set orbital parameters. `planeOrientation` defaults to a flat orbit
   * (inclination = 0), so existing callers that don't pass it behave exactly
   * as before.
   */
  setOrbitalData(
    orbitRadius: number,
    angularVelocity: number,
    startAngle = 0,
    planeOrientation: OrbitalPlaneOrientation = AstronomicalCalc.FLAT_ORBITAL_PLANE
  ): void {
    this.orbitalData = {
      orbitRadius,
      angularVelocity,
      currentAngle: startAngle,
      planeOrientation,
    };
  }

  /**
   * Set rotation parameters
   */
  setRotationData(period: number): void {
    this.rotationData.period = period;
  }

  /**
   * Get world position (accounting for parent hierarchy)
   */
  getWorldPosition(): Vector3 {
    if (this.parent) {
      return this.parent.getWorldPosition().add(this.position);
    }
    return this.position.clone();
  }

  /**
   * Update position based on orbital mechanics
   */
  updateOrbitalPosition(time: number): void {
    if (!this.orbitalData) return;

    // IMPORTANT: time is deltaTime, not absolute time!
    // We increment the angle by the change in angle this frame
    this.orbitalData.currentAngle += this.orbitalData.angularVelocity * time;

    // Position within the orbital plane (u = along the ascending node,
    // v = perpendicular to it), then tilted into world space. For a flat
    // orbit (the default) this is exactly the original x=u, z=v, y=0.
    const u = this.orbitalData.orbitRadius * Math.cos(this.orbitalData.currentAngle);
    const v = this.orbitalData.orbitRadius * Math.sin(this.orbitalData.currentAngle);
    AstronomicalCalc.applyOrbitalPlaneOrientation(u, v, this.orbitalData.planeOrientation, this.position);

    // NOTE: Mesh position is updated by RenderSystem.updateMeshPositions()
    // to maintain separation between model (CelestialBody) and view (Mesh)
  }

  /**
   * Update rotation based on rotation period
   */
  updateRotation(time: number): void {
    if (this.rotationData.period === 0) return;

    const angularVelocity = (2 * Math.PI) / this.rotationData.period;
    this.rotationData.currentAngle += angularVelocity * time;

    if (this.mesh) {
      this.mesh.rotation.y = this.rotationData.currentAngle;
    }
  }

  /**
   * Get radius (half of diameter)
   */
  getRadius(): number {
    return this.diameter / 2;
  }

  /**
   * Dispose resources
   */
  dispose(): void {
    if (this.mesh) {
      this.mesh.dispose();
      this.mesh = null;
    }
  }
}

