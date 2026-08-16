/**
 * TextureLoader - Load and manage textures for celestial bodies
 * 
 * This module handles loading texture files and applying them as spherical textures
 * to celestial body meshes. It checks for texture existence and gracefully falls
 * back to color-based materials if textures are unavailable.
 */

import { Scene, Texture } from '@babylonjs/core';
import { Logger } from '../core/Logger';

export class TextureLoader {
  private loadedTextures = new Map<string, Texture>();
  private loadingPromises = new Map<string, Promise<Texture | null>>();

  constructor(private scene: Scene) {
    Logger.info('TextureLoader', 'Initialized');
  }

  /**
   * Load a texture from a file path
   * Returns null if the texture cannot be loaded
   * 
   * @param texturePath - Path to texture file (e.g., "/assets/2k_earth.jpg")
   * @param name - Name identifier for the texture (usually body name)
   * @returns Promise resolving to Texture or null if loading fails
   */
  async loadTexture(texturePath: string, name: string): Promise<Texture | null> {
    // Check if already loaded
    if (this.loadedTextures.has(texturePath)) {
      Logger.debug('TextureLoader', `Texture already loaded: ${texturePath}`);
      return this.loadedTextures.get(texturePath)!;
    }

    // Check if currently loading
    if (this.loadingPromises.has(texturePath)) {
      Logger.debug('TextureLoader', `Texture already loading: ${texturePath}`);
      return this.loadingPromises.get(texturePath)!;
    }

    // Start loading
    const loadPromise = this.loadTextureInternal(texturePath, name);
    this.loadingPromises.set(texturePath, loadPromise);

    try {
      const texture = await loadPromise;
      if (texture) {
        this.loadedTextures.set(texturePath, texture);
      }
      return texture;
    } catch (error) {
      Logger.warn('TextureLoader', `Failed to load texture ${texturePath}: ${error}`);
      return null;
    } finally {
      this.loadingPromises.delete(texturePath);
    }
  }

  /**
   * Internal method to load texture with error handling
   */
  private async loadTextureInternal(texturePath: string, name: string): Promise<Texture | null> {
    return new Promise((resolve) => {
      try {
        Logger.info('TextureLoader', `Loading texture: ${texturePath} for ${name}`);

        // Create texture with error handling
        const texture = new Texture(
          texturePath,
          this.scene,
          false, // noMipmap
          false, // invertY - IMPORTANT: Set to false for correct orientation
          Texture.TRILINEAR_SAMPLINGMODE, // sampling mode
          () => {
            // onLoad callback
            Logger.info('TextureLoader', `✓ Texture loaded successfully: ${texturePath} for ${name}`);
            // Verify texture is actually loaded
            if (texture.getSize().width === 0 || texture.getSize().height === 0) {
              Logger.warn('TextureLoader', `Texture ${texturePath} has invalid size, treating as failed`);
              resolve(null);
            } else {
              resolve(texture);
            }
          },
          (message, exception) => {
            // onError callback
            Logger.warn('TextureLoader', `✗ Texture load failed: ${texturePath} for ${name} - ${message}`);
            if (exception) {
              Logger.debug('TextureLoader', `Exception: ${exception}`);
            }
            resolve(null);
          }
        );

        // Set texture properties for spherical mapping
        texture.wrapU = Texture.WRAP_ADDRESSMODE;
        texture.wrapV = Texture.WRAP_ADDRESSMODE;
        texture.anisotropicFilteringLevel = 4; // Better quality for distant objects
        
        // Add timeout check - if texture doesn't load within 5 seconds, consider it failed
        setTimeout(() => {
          if (!texture.getSize() || texture.getSize().width === 0) {
            Logger.warn('TextureLoader', `Texture ${texturePath} load timeout for ${name}`);
            // Don't resolve here - let the error callback handle it
          }
        }, 5000);

      } catch (error) {
        Logger.error('TextureLoader', `Exception while creating texture ${texturePath}: ${error}`);
        resolve(null);
      }
    });
  }

  /**
   * Check if a texture is already loaded
   */
  isTextureLoaded(texturePath: string): boolean {
    return this.loadedTextures.has(texturePath);
  }

  /**
   * Get a loaded texture by path
   */
  getTexture(texturePath: string): Texture | undefined {
    return this.loadedTextures.get(texturePath);
  }

  /**
   * Dispose all loaded textures
   */
  dispose(): void {
    Logger.info('TextureLoader', `Disposing ${this.loadedTextures.size} textures`);
    this.loadedTextures.forEach((texture, path) => {
      texture.dispose();
      Logger.debug('TextureLoader', `Disposed texture: ${path}`);
    });
    this.loadedTextures.clear();
    this.loadingPromises.clear();
  }
}

