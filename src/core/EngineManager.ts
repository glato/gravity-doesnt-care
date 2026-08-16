/**
 * EngineManager - Initialize and manage Babylon.js engine with WebGPU/WebGL2 fallback
 */

import { Engine, WebGPUEngine } from '@babylonjs/core';
import { Logger } from './Logger';

export class EngineManager {
  private engine: Engine | WebGPUEngine | null = null;
  private isWebGPU = false;

  async createEngine(canvas: HTMLCanvasElement): Promise<Engine | WebGPUEngine> {
    Logger.info('EngineManager', 'Initializing engine...');

    // Try WebGPU first
    if (await this.supportsWebGPU()) {
      try {
        Logger.info('EngineManager', 'Attempting WebGPU initialization...');
        const webGPUEngine = new WebGPUEngine(canvas, {
          adaptToDeviceRatio: true,
          antialias: true,
        });
        
        await webGPUEngine.initAsync();
        
        this.engine = webGPUEngine;
        this.isWebGPU = true;
        Logger.info('EngineManager', 'WebGPU initialized successfully');
        return this.engine;
      } catch (error) {
        Logger.warn('EngineManager', 'WebGPU initialization failed, falling back to WebGL2', error);
      }
    }

    // Fallback to WebGL2
    Logger.info('EngineManager', 'Initializing WebGL2...');
    this.engine = new Engine(canvas, true, {
      adaptToDeviceRatio: true,
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    
    this.isWebGPU = false;
    Logger.info('EngineManager', 'WebGL2 initialized successfully');
    
    return this.engine;
  }

  private async supportsWebGPU(): Promise<boolean> {
    if (!navigator.gpu) {
      Logger.debug('EngineManager', 'WebGPU not supported by browser');
      return false;
    }

    try {
      const adapter = await navigator.gpu.requestAdapter();
      if (!adapter) {
        Logger.debug('EngineManager', 'No WebGPU adapter available');
        return false;
      }
      return true;
    } catch {
      return false;
    }
  }

  getEngine(): Engine | WebGPUEngine | null {
    return this.engine;
  }

  isUsingWebGPU(): boolean {
    return this.isWebGPU;
  }

  dispose(): void {
    if (this.engine) {
      Logger.info('EngineManager', 'Disposing engine');
      this.engine.dispose();
      this.engine = null;
    }
  }
}

