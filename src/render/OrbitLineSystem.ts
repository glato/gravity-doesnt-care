/**
 * OrbitLineSystem - Draw orbital paths for planets and moons
 */

import { Scene, MeshBuilder, LinesMesh, Color3, Vector3 } from '@babylonjs/core';
import { CelestialBody } from '../entities/CelestialBody';
import { Planet } from '../entities/Planet';
import { Moon } from '../entities/Moon';
import { AstronomicalCalc } from '../utils/AstronomicalCalc';
import { Logger } from '../core/Logger';

export class OrbitLineSystem {
  private orbitLines: Map<string, LinesMesh> = new Map();
  private enabled = true;
  private hoveredBodyName: string | null = null;  // Track currently hovered body

  constructor(private scene: Scene) {
    Logger.info('OrbitLineSystem', 'Initialized');
  }

  /**
   * Create orbit lines for all bodies with orbital data
   */
  createOrbitLines(bodies: CelestialBody[]): void {
    for (const body of bodies) {
      if (body.orbitalData && body.orbitalData.orbitRadius > 0) {
        this.createOrbitLine(body);
      }
    }
    Logger.info('OrbitLineSystem', `Created ${this.orbitLines.size} orbit lines`);
  }

  /**
   * Create orbit line for a single body
   */
  private createOrbitLine(body: CelestialBody): void {
    const orbitRadius = body.orbitalData!.orbitRadius;
    const planeOrientation = body.orbitalData!.planeOrientation;
    const points: Vector3[] = [];
    const segments = 128; // Smooth circle

    // Create circle points, tilted the same way as the body's actual orbit
    // (see AstronomicalCalc.applyOrbitalPlaneOrientation) - otherwise the
    // drawn line wouldn't match where the body actually travels.
    for (let i = 0; i <= segments; i++) {
      const angle = (i / segments) * Math.PI * 2;
      const u = orbitRadius * Math.cos(angle);
      const v = orbitRadius * Math.sin(angle);
      const point = new Vector3();
      AstronomicalCalc.applyOrbitalPlaneOrientation(u, v, planeOrientation, point);
      points.push(point);
    }

    // Create line mesh
    const orbitLine = MeshBuilder.CreateLines(
      `orbit_${body.name}`,
      {
        points: points,
        updatable: false,
      },
      this.scene
    );

    // Set color based on body type - MORE BLUE, LESS INTENSE
    let color: Color3;
    if (body instanceof Planet) {
      color = new Color3(0.3, 0.5, 0.9); // More blue, less intense (was 0.4, 0.7, 1.0)
    } else if (body instanceof Moon) {
      color = new Color3(0.4, 0.5, 0.7); // Slightly more blue (was 0.6, 0.6, 0.8)
    } else {
      color = new Color3(0.4, 0.4, 0.5); // Gray default
    }

    orbitLine.color = color;
    orbitLine.alpha = 0.2; // Less intense (was 0.3) - more transparent

    // Position orbit relative to parent. Only moons need real Babylon
    // parenting - their parent planet actually moves, so the orbit line
    // must track its translation. Planets/dwarf planets orbit the Sun,
    // which never moves (always at the origin), so their lines are fixed
    // at (0,0,0) instead of being parented to the Sun's mesh - parenting
    // them would also inherit the Sun's own axial spin (mesh.rotation.y),
    // which silently rotates the drawn ellipse away from the real orbit
    // (invisible for flat circles, since those are rotationally symmetric
    // about Y, but very visible once the orbit is tilted).
    if (body instanceof Moon) {
      orbitLine.parent = body.parent!.mesh;
    } else {
      orbitLine.position.set(0, 0, 0);
    }

    orbitLine.isVisible = this.enabled;

    this.orbitLines.set(body.name, orbitLine);
  }

  /**
   * Toggle orbit lines visibility
   */
  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    this.updateVisibility();
    Logger.info('OrbitLineSystem', `Orbit lines ${enabled ? 'enabled' : 'disabled'}`);
  }

  /**
   * Update visibility of all orbit lines
   */
  private updateVisibility(): void {
    for (const [name, line] of this.orbitLines) {
      // Show if: globally enabled OR currently hovered
      line.isVisible = this.enabled || (this.hoveredBodyName === name);
    }
  }

  /**
   * Show orbit for a specific body (overrides global setting temporarily)
   */
  showOrbitForBody(bodyName: string): void {
    this.hoveredBodyName = bodyName;  // Track hovered body
    const line = this.orbitLines.get(bodyName);
    if (line) {
      line.isVisible = true;
    }
  }

  /**
   * Hide orbit for a specific body when no longer hovered
   */
  hideOrbitForBody(bodyName: string): void {
    // Clear hover tracking
    if (this.hoveredBodyName === bodyName) {
      this.hoveredBodyName = null;
    }
    
    const line = this.orbitLines.get(bodyName);
    if (line && !this.enabled) {
      // Only hide if global toggle is OFF
      line.isVisible = false;
    }
  }

  /**
   * Check if enabled
   */
  isEnabled(): boolean {
    return this.enabled;
  }

  /**
   * Dispose all orbit lines
   */
  dispose(): void {
    for (const [_name, line] of this.orbitLines) {
      line.dispose();
    }
    this.orbitLines.clear();
    Logger.info('OrbitLineSystem', 'Disposed');
  }
}

