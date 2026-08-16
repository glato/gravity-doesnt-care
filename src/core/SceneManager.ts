/**
 * SceneManager - Manage Babylon.js scene lifecycle and coordination
 */

import { Scene, Engine, Color4 } from '@babylonjs/core';
import { WebGPUEngine } from '@babylonjs/core';
import { Logger } from './Logger';

export class SceneManager {
  private scene: Scene | null = null;

  createScene(engine: Engine | WebGPUEngine): Scene {
    Logger.info('SceneManager', 'Creating scene...');
    
    this.scene = new Scene(engine);
    
    // Configure scene
    this.scene.clearColor = new Color4(0, 0, 0, 1);
    this.scene.useRightHandedSystem = true; // Standard for space simulations
    
    // Enable collisions (for future features)
    this.scene.collisionsEnabled = false;
    
    Logger.info('SceneManager', 'Scene created successfully');
    
    return this.scene;
  }

  getScene(): Scene | null {
    return this.scene;
  }

  render(): void {
    if (this.scene) {
      this.scene.render();
    }
  }

  dispose(): void {
    if (this.scene) {
      Logger.info('SceneManager', 'Disposing scene');
      this.scene.dispose();
      this.scene = null;
    }
  }

  enableDebugLayer(): void {
    if (this.scene) {
      Logger.info('SceneManager', 'Debug layer enabled');
      this.scene.debugLayer.show({
        embedMode: true,
      });
    }
  }
}

