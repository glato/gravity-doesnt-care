/**
 * OutlineEffect - Add glowing outlines to celestial bodies for better visibility
 */

import { Scene, HighlightLayer, Color3 } from '@babylonjs/core';
import { CelestialBody } from '../entities/CelestialBody';
import { Logger } from '../core/Logger';

export class OutlineEffect {
  private highlightLayer: HighlightLayer;
  private enabled = true;
  private bodies: CelestialBody[] = [];

  constructor(scene: Scene) {
    // Create highlight layer for outlines with ENHANCED settings
    this.highlightLayer = new HighlightLayer('outlineLayer', scene, {
      blurHorizontalSize: 1.5,   // Increased from 0.3 - larger glow radius
      blurVerticalSize: 1.5,     // Increased from 0.3 - larger glow radius
      isStroke: true,            // Keep as stroke for outer ring effect
      mainTextureRatio: 1.0,     // Full resolution - no downsampling!
    });
    
    Logger.info('OutlineEffect', 'Initialized with enhanced outline settings (5x larger blur, brighter colors)');
  }

  /**
   * Add outlines to celestial bodies
   */
  addBodies(bodies: CelestialBody[]): void {
    this.bodies = bodies;
    this.updateOutlines();
  }

  /**
   * Update outlines based on enabled state
   */
  private updateOutlines(): void {
    // Clear existing highlights
    this.highlightLayer.removeAllMeshes();

    if (!this.enabled) return;

    // Add highlights to all bodies EXCEPT the Sun
    for (const body of this.bodies) {
      if (body.mesh && body.name !== 'Sun') {  // ← SKIP SUN!
        this.addOutlineForBody(body);
      }
    }

    Logger.info('OutlineEffect', `Outlines ${this.enabled ? 'enabled' : 'disabled'} (Sun excluded)`);
  }

  /**
   * Add outline for a specific body
   */
  private addOutlineForBody(body: CelestialBody): void {
    if (!body.mesh) return;

    // Use BRIGHTER colors for better visibility
    let color: Color3;
    
    if (body.name === 'Sun') {
      color = new Color3(1, 0.9, 0.3); // Yellow for sun (not used, but kept)
    } else if (body.type === 'planet') {
      color = new Color3(0.5, 1.0, 1.5); // Brighter cyan for planets (boosted!)
    } else {
      color = new Color3(1.2, 1.2, 1.2); // Brighter white for moons (boosted!)
    }

    // Add mesh with HIGHER intensity for brighter, more visible outlines
    this.highlightLayer.addMesh(body.mesh, color, true); // emissive=true for extra brightness
  }

  /**
   * Show outline for a specific body (overrides global setting temporarily)
   */
  showOutlineForBody(bodyName: string): void {
    // Don't show outline for Sun
    if (bodyName === 'Sun') return;
    
    const body = this.bodies.find(b => b.name === bodyName);
    if (body && body.mesh) {
      this.addOutlineForBody(body);
    }
  }

  /**
   * Hide outline for a specific body (if global setting is off)
   */
  hideOutlineForBody(bodyName: string): void {
    const body = this.bodies.find(b => b.name === bodyName);
    if (body && body.mesh && !this.enabled) {
      this.highlightLayer.removeMesh(body.mesh);
    }
  }

  /**
   * Toggle outlines on/off
   */
  toggle(): void {
    this.enabled = !this.enabled;
    this.updateOutlines();
  }

  /**
   * Set enabled state
   */
  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    this.updateOutlines();
  }

  /**
   * Check if enabled
   */
  isEnabled(): boolean {
    return this.enabled;
  }

  /**
   * Dispose outline effect
   */
  dispose(): void {
    this.highlightLayer.dispose();
    Logger.info('OutlineEffect', 'Disposed');
  }
}

