/**
 * StarField - Create background star field
 */

import { Scene, StandardMaterial, VertexData, Mesh, Color3 } from '@babylonjs/core';
import { MathUtils } from '@/utils/MathUtils';
import { Logger } from '@/core/Logger';

export class StarField {
  private mesh: Mesh | null = null;

  constructor(scene: Scene, starCount = 5000, radius = 50000) {
    Logger.info('StarField', `Creating star field with ${starCount} stars`);

    // Create particle system using points
    // We'll assign a non-linear brightness distribution so there are many dim stars
    // and a few bright ones. Use per-vertex colors (RGBA) so brightness can be faked
    // via the alpha channel and color intensity.
    const positions: number[] = [];
    const colors: number[] = [];

    // exponent > 1 biases towards dimmer stars; tweak for aesthetic
    const brightnessExponent = 1.6;
    const minBrightness = 0.15; // ensure faint stars remain visible
    const minColorFactor = 0.25; // ensure RGB not completely black

    for (let i = 0; i < starCount; i++) {
      // Random position on sphere
      const point = MathUtils.randomPointOnSphere(radius);
      positions.push(point.x, point.y, point.z);

      // Brightness biased distribution: many dim, few bright
      const raw = Math.random();
      const brightness = Math.pow(raw, brightnessExponent); // 0..1

      // Base color temperature selection
      const colorVariation = Math.random();
      let r = 1, g = 1, b = 1;
      if (colorVariation < 0.7) {
        // White stars
        r = 1; g = 1; b = 1;
      } else if (colorVariation < 0.85) {
        // Slightly yellow
        r = 1; g = 0.95; b = 0.9;
      } else {
        // Slightly blue
        r = 0.9; g = 0.95; b = 1;
      }

      // Apply brightness to color and alpha (alpha used as intensity hint)
      const rFinal = Math.max(minColorFactor, r * brightness);
      const gFinal = Math.max(minColorFactor, g * brightness);
      const bFinal = Math.max(minColorFactor, b * brightness);
      const alpha = Math.max(minBrightness, brightness);
      colors.push(rFinal, gFinal, bFinal, alpha);
    }

    // Create custom mesh
    const vertexData = new VertexData();
    vertexData.positions = positions;
    vertexData.colors = colors;

    this.mesh = new Mesh('starField', scene);
    vertexData.applyToMesh(this.mesh);

    // Create point cloud material
    const material = new StandardMaterial('starFieldMaterial', scene);
    // Bring back a white emissive base so faint per-vertex values are visible
    material.emissiveColor = new Color3(1, 1, 1);
    material.disableLighting = true;
    material.pointsCloud = true;
    material.pointSize = 2.5; // increase size for visibility
    // Enable vertex colors so the RGBA in VertexData.colors is used
    // Note: StandardMaterial uses useVertexColor to enable vertex colors
    (material as any).useVertexColor = true;

    this.mesh.material = material;

    // Freeze matrix for performance
    this.mesh.freezeWorldMatrix();

    Logger.info('StarField', 'Star field created');
  }

  /**
   * Get the star field mesh
   */
  getMesh(): Mesh | null {
    return this.mesh;
  }

  /**
   * Dispose star field
   */
  dispose(): void {
    if (this.mesh) {
      this.mesh.dispose();
      this.mesh = null;
    }
    Logger.info('StarField', 'Disposed');
  }
}

