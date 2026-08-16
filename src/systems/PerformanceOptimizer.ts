/**
 * PerformanceOptimizer - LOD and performance optimization system
 */

import { 
  Scene, 
  SceneOptimizer, 
  SceneOptimizerOptions, 
  Mesh,
  HardwareScalingOptimization,
  TextureOptimization
} from '@babylonjs/core';
import { CelestialBody } from '../entities/CelestialBody';
import { Logger } from '../core/Logger';

export class PerformanceOptimizer {
  private optimizer: SceneOptimizer | null = null;
  private lodEnabled = true;
  private lodDistances = [50, 200, 1000]; // Near, medium, far

  constructor(
    private scene: Scene,
    lodDistances?: number[]
  ) {
    if (lodDistances) {
      this.lodDistances = lodDistances;
    }

    this.setupSceneOptimizer();
    Logger.info('PerformanceOptimizer', 'Initialized', {
      lodDistances: this.lodDistances
    });
  }

  /**
   * Setup automatic scene optimizer
   */
  private setupSceneOptimizer(): void {
    const options = new SceneOptimizerOptions(60, 2000); // Target 60 FPS

    // Add optimization passes
    options.addOptimization(new HardwareScalingOptimization(0, 2));
    options.addOptimization(new TextureOptimization(0, 1024));
    
    this.optimizer = new SceneOptimizer(this.scene, options);
    
    this.optimizer.onSuccessObservable.add(() => {
      Logger.debug('PerformanceOptimizer', 'Target FPS reached');
    });

    this.optimizer.onFailureObservable.add(() => {
      Logger.warn('PerformanceOptimizer', 'Failed to reach target FPS');
    });

    this.optimizer.start();
  }

  /**
   * Apply LOD to celestial bodies based on camera distance
   */
  applyLOD(bodies: CelestialBody[], cameraPosition: any): void {
    if (!this.lodEnabled) return;

    for (const body of bodies) {
      if (!body.mesh) continue;

      const distance = body.mesh.position.subtract(cameraPosition).length();

      // Adjust LOD based on distance
      if (distance < this.lodDistances[0]) {
        // Near - high detail
        this.setMeshLOD(body.mesh, 'high');
      } else if (distance < this.lodDistances[1]) {
        // Medium distance - medium detail
        this.setMeshLOD(body.mesh, 'medium');
      } else {
        // Far - low detail
        this.setMeshLOD(body.mesh, 'low');
      }
    }
  }

  /**
   * Set mesh LOD level
   */
  private setMeshLOD(mesh: Mesh, level: 'high' | 'medium' | 'low'): void {
    // For now, just adjust rendering properties
    // In a full implementation, we'd swap between different geometry meshes
    
    switch (level) {
      case 'high':
        mesh.isVisible = true;
        mesh.renderingGroupId = 0;
        break;
      case 'medium':
        mesh.isVisible = true;
        mesh.renderingGroupId = 0;
        break;
      case 'low':
        mesh.isVisible = true;
        mesh.renderingGroupId = 0;
        break;
    }
  }

  /**
   * Freeze world matrices for static objects
   */
  freezeStaticObjects(meshes: Mesh[]): void {
    for (const mesh of meshes) {
      if (mesh.name === 'starField') {
        mesh.freezeWorldMatrix();
        Logger.debug('PerformanceOptimizer', `Froze world matrix: ${mesh.name}`);
      }
    }
  }

  /**
   * Enable/disable LOD system
   */
  setLODEnabled(enabled: boolean): void {
    this.lodEnabled = enabled;
    Logger.info('PerformanceOptimizer', `LOD ${enabled ? 'enabled' : 'disabled'}`);
  }

  /**
   * Stop scene optimizer
   */
  stop(): void {
    if (this.optimizer) {
      this.optimizer.stop();
    }
  }

  /**
   * Dispose optimizer
   */
  dispose(): void {
    this.stop();
    this.optimizer = null;
    Logger.info('PerformanceOptimizer', 'Disposed');
  }
}

