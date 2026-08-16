/**
 * BloomEffect - Post-processing bloom for sun glow
 */

import { Scene, DefaultRenderingPipeline } from '@babylonjs/core';
import { Logger } from '../../core/Logger';

export class BloomEffect {
  private pipeline: DefaultRenderingPipeline;

  constructor(scene: Scene, enabled = true) {
    // Create default rendering pipeline
    this.pipeline = new DefaultRenderingPipeline(
      'defaultPipeline',
      true, // HDR
      scene,
      scene.cameras
    );

    // Configure bloom - ONLY for Sun, not planets!
    if (enabled) {
      this.pipeline.bloomEnabled = true;
      // CRITICAL: Extremely high threshold - ONLY the Sun should trigger bloom
      // Planets should NOT have bloom effect (it washes out textures)
      this.pipeline.bloomThreshold = 0.999;  // Almost maximum - only Sun's emissive material
      this.pipeline.bloomWeight = 0.12;      // Further reduced bloom intensity
      this.pipeline.bloomKernel = 64;         // Larger kernel for more spread-out glow
      this.pipeline.bloomScale = 0.3;         // Increased scale for more visible bloom
    }

    // Disable other effects for performance
    this.pipeline.fxaaEnabled = false;
    this.pipeline.imageProcessingEnabled = true;
    this.pipeline.imageProcessing.toneMappingEnabled = true;
    // Further reduced exposure to prevent overexposure of textures
    this.pipeline.imageProcessing.exposure = 0.5;  // Further reduced to preserve texture detail
    this.pipeline.imageProcessing.contrast = 1.0;

    Logger.info('BloomEffect', `Bloom effect ${enabled ? 'enabled' : 'disabled'}`);
  }

  /**
   * Enable/disable bloom
   */
  setBloomEnabled(enabled: boolean): void {
    this.pipeline.bloomEnabled = enabled;
  }

  /**
   * Set bloom intensity
   */
  setBloomIntensity(weight: number): void {
    this.pipeline.bloomWeight = weight;
  }

  /**
   * Set bloom threshold
   */
  setBloomThreshold(threshold: number): void {
    this.pipeline.bloomThreshold = threshold;
  }

  /**
   * Get pipeline for advanced configuration
   */
  getPipeline(): DefaultRenderingPipeline {
    return this.pipeline;
  }

  /**
   * Dispose bloom effect
   */
  dispose(): void {
    this.pipeline.dispose();
    Logger.info('BloomEffect', 'Disposed');
  }
}


