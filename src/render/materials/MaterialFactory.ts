/**
 * MaterialFactory - Create PBR materials for celestial bodies
 */

import { Scene, PBRMaterial, Color3, Texture } from '@babylonjs/core';
import { Color } from '../../config/AppConfig';
import { Logger } from '../../core/Logger';

export class MaterialFactory {
  private materials = new Map<string, PBRMaterial>();

  constructor(private scene: Scene) {
    Logger.info('MaterialFactory', 'Initialized');
  }

  /**
   * Create a PBR material for a planet or moon
   * @param name - Name of the celestial body
   * @param color - Base color (used as fallback if no texture)
   * @param metallic - Metallic value (0-1)
   * @param roughness - Roughness value (0-1)
   * @param texture - Optional texture to apply
   */
  createPlanetMaterial(
    name: string, 
    color: Color, 
    metallic = 0, 
    roughness = 0.8,
    texture?: Texture | null
  ): PBRMaterial {
    const materialName = `mat_${name}`;
    
    if (this.materials.has(materialName)) {
      return this.materials.get(materialName)!;
    }

    const material = new PBRMaterial(materialName, this.scene);
    
    // Apply texture if available, otherwise use base color
    if (texture) {
      material.albedoTexture = texture;
      // NO emissive - planets only reflect sunlight, they don't emit light
      material.emissiveColor = new Color3(0, 0, 0);
      material.emissiveIntensity = 0;
      Logger.info('MaterialFactory', `Applied texture to material: ${name}`);
    } else {
      // Base color - planets reflect sunlight
      material.albedoColor = new Color3(color.r, color.g, color.b);
      // CRITICAL: NO emissive glow - planets don't emit light!
      // This allows day/night cycles to be visible
      material.emissiveColor = new Color3(0, 0, 0);
      material.emissiveIntensity = 0;
    }
    
    // PBR properties
    material.metallic = metallic;
    material.roughness = roughness;
    
    // SCIENTIFICALLY ACCURATE: Optimized for texture visibility and day/night cycles
    // This ensures:
    // - Day side (facing sun): Well-lit but not too bright, textures clearly visible
    // - Night side (away from sun): Dark but visible, textures still recognizable
    // - Day/night boundary: Gradual transition (terminator)
    material.directIntensity = 0.35;       // Further reduced - less intense day side
    material.specularIntensity = 0.05;      // Very low specular to avoid washing out textures
    material.environmentIntensity = 0.2;    // Slightly increased ambient - better night side visibility
    
    // CRITICAL: Ensure textures are not overexposed
    // Tone mapping will handle HDR, but we want natural-looking textures
    material.usePhysicalLightFalloff = false; // Use standard falloff for more control
    
    // Ensure material receives light properly
    material.backFaceCulling = true;
    material.twoSidedLighting = false;
    
    this.materials.set(materialName, material);
    Logger.debug('MaterialFactory', `Created planet material: ${name} ${texture ? 'with texture' : 'with color fallback'}`);
    
    return material;
  }

  /**
   * Create an emissive material for the Sun
   * @param name - Name of the sun
   * @param color - Base color (used as fallback if no texture)
   * @param intensity - Emissive intensity
   * @param texture - Optional texture to apply
   */
  createSunMaterial(
    name: string, 
    color: Color, 
    intensity = 2.0,
    texture?: Texture | null
  ): PBRMaterial {
    const materialName = `mat_${name}`;
    
    if (this.materials.has(materialName)) {
      return this.materials.get(materialName)!;
    }

    const material = new PBRMaterial(materialName, this.scene);
    
    // Always set emissive color as fallback (even if texture is present, this ensures visibility)
    material.emissiveColor = new Color3(color.r, color.g, color.b);
    material.emissiveIntensity = intensity * 2.0; // Further increased brightness for more intense sun glow
    
    // Apply texture if available
    if (texture) {
      material.emissiveTexture = texture;
      // Also set as albedoTexture for better visibility
      material.albedoTexture = texture;
      Logger.info('MaterialFactory', `Applied texture to sun material: ${name}`);
    } else {
      Logger.warn('MaterialFactory', `No texture for sun ${name}, using emissive color fallback`);
    }
    
    // Make it self-illuminated
    material.disableLighting = true;
    
    // No metallic/roughness for sun
    material.metallic = 0;
    material.roughness = 1;
    
    this.materials.set(materialName, material);
    Logger.info('MaterialFactory', `Created sun material: ${name} ${texture ? 'with texture' : 'with color fallback'}`);
    
    return material;
  }

  /**
   * Create a material for gas giants (slightly different properties)
   */
  createGasGiantMaterial(name: string, color: Color, texture?: Texture | null): PBRMaterial {
    // Gas giants are less rocky, more atmospheric looking
    return this.createPlanetMaterial(name, color, 0.1, 0.9, texture);
  }

  /**
   * Create a material for ice giants
   */
  createIceGiantMaterial(name: string, color: Color, texture?: Texture | null): PBRMaterial {
    // Ice giants have some specular reflection
    return this.createPlanetMaterial(name, color, 0.2, 0.7, texture);
  }

  /**
   * Create a material for rocky/terrestrial planets
   */
  createTerrestrialMaterial(name: string, color: Color, texture?: Texture | null): PBRMaterial {
    return this.createPlanetMaterial(name, color, 0, 0.85, texture);
  }

  /**
   * Get existing material by name
   */
  getMaterial(name: string): PBRMaterial | undefined {
    return this.materials.get(`mat_${name}`);
  }

  /**
   * Dispose all materials
   */
  dispose(): void {
    this.materials.forEach(mat => mat.dispose());
    this.materials.clear();
    Logger.info('MaterialFactory', 'Disposed all materials');
  }
}

