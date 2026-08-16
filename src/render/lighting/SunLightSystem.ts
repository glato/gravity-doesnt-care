/**
 * SunLightSystem - Central point light from the sun
 */

import { Scene, PointLight, HemisphericLight, Color3, Vector3 } from '@babylonjs/core';
import { Sun } from '../../entities/Sun';
import { Logger } from '../../core/Logger';

export class SunLightSystem {
  private light: PointLight;
  private ambientLight: HemisphericLight;

  constructor(private scene: Scene, private sun: Sun) {
    // Create point light at sun position (omnidirectional light source)
    this.light = new PointLight(
      'SunLight',
      sun.getWorldPosition(),
      this.scene
    );

    // Base intensity for the sun-facing side; the actual per-planet brightness
    // gradient comes from falloffType/range set below, not from this value alone.
    this.light.intensity = 300.0; // Slightly reduced (was 320) - softer highlight on the sun-facing side
    
    // Sun color (warm white-yellow, ~5778K blackbody)
    this.light.diffuse = new Color3(
      sun.color.r,
      sun.color.g,
      sun.color.b
    );
    this.light.specular = new Color3(1, 1, 1);

    // Disable shadows (sun should not block its own light)
    this.light.shadowEnabled = false;

    // NOTE: Babylon's FALLOFF_STANDARD is linear in distance/range
    // (attenuation = max(0, 1 - distance/range)), not a true inverse-square (1/r²)
    // falloff. True physical falloff (usePhysicalLightFalloff / FALLOFF_PHYSICAL)
    // would make Mercury nearly blinding and Neptune essentially black at this
    // scene's scale, so we approximate the *direction* of the real gradient instead.
    this.light.falloffType = PointLight.FALLOFF_STANDARD;

    // Range tuned (not just "big enough to cover Neptune") so the linear falloff
    // produces a clearly visible brightness gradient across the 8 planets:
    // Mercury ~99%, Earth ~97%, Jupiter ~86%, Saturn ~74%, Uranus ~48%, Neptune ~18%.
    // Pluto and Eris fall past this range and are lit by ambient light only (~0%)
    // - directionally fine, they are astronomically faint in reality too.
    this.light.range = 11000;
    
    // No attenuation radius (light starts from point source)
    this.light.radius = 0;

    // Increased ambient light for night side visibility
    // Allows textures to be visible on shadowed sides while maintaining day/night distinction
    // Real space has no ambient light, but we add moderate amount for gameplay visibility
    // This allows day/night cycles to be visible while showing textures on night side
    this.ambientLight = new HemisphericLight(
      'AmbientLight',
      new Vector3(0, 1, 0), // Direction from above
      this.scene
    );
    this.ambientLight.intensity = 0.2; // Slightly increased - better night side visibility
    this.ambientLight.diffuse = new Color3(0.12, 0.12, 0.14); // Slightly brighter space ambient
    this.ambientLight.specular = new Color3(0, 0, 0); // No specular from ambient
    this.ambientLight.groundColor = new Color3(0.06, 0.06, 0.09); // Slightly brighter ground reflection

    Logger.info('SunLightSystem', `Sun light created: intensity=${this.light.intensity}, range=${this.light.range}, falloff=STANDARD (1/r²)`);
    Logger.info('SunLightSystem', `Minimal ambient light: intensity=${this.ambientLight.intensity} (for day/night visibility)`);
  }

  /**
   * Update light position (if sun moves, which it doesn't, but for completeness)
   */
  update(): void {
    const sunPos = this.sun.getWorldPosition();
    this.light.position.copyFrom(sunPos);
  }

  /**
   * Get the light
   */
  getLight(): PointLight {
    return this.light;
  }

  /**
   * Set light intensity
   */
  setIntensity(intensity: number): void {
    this.light.intensity = intensity;
  }

  /**
   * Dispose light
   */
  dispose(): void {
    this.light.dispose();
    this.ambientLight.dispose();
    Logger.info('SunLightSystem', 'Disposed');
  }
}

