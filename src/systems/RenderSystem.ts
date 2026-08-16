/**
 * RenderSystem - Create and manage meshes for celestial bodies
 */

import { Scene, MeshBuilder, Mesh } from '@babylonjs/core';
import { CelestialBody } from '../entities/CelestialBody';
import { Sun } from '../entities/Sun';
import { Planet } from '../entities/Planet';
import { DwarfPlanet } from '../entities/DwarfPlanet';
import { MaterialFactory } from '../render/materials/MaterialFactory';
import { TextureLoader } from '../render/TextureLoader';
import { Logger } from '../core/Logger';
import { CelestialBodyData } from '../config/AppConfig';

export class RenderSystem {
  private materialFactory: MaterialFactory;
  private textureLoader: TextureLoader;
  private pickingHelpers: Map<string, Mesh> = new Map(); // Store invisible picking spheres
  private bodyDataMap: Map<string, CelestialBodyData> = new Map(); // Map body names to their config data

  constructor(private scene: Scene) {
    this.materialFactory = new MaterialFactory(scene);
    this.textureLoader = new TextureLoader(scene);
    Logger.info('RenderSystem', 'Initialized');
  }

  /**
   * Set body data map for texture lookup
   */
  setBodyDataMap(bodyDataMap: Map<string, CelestialBodyData>): void {
    this.bodyDataMap = bodyDataMap;
  }

  /**
   * Create meshes for all celestial bodies
   */
  async createMeshes(bodies: CelestialBody[]): Promise<void> {
    Logger.info('RenderSystem', `Creating meshes for ${bodies.length} bodies`);

    // First, create all meshes with fallback materials
    for (const body of bodies) {
      await this.createMesh(body);
    }

    Logger.info('RenderSystem', 'All meshes created');
  }

  /**
   * Create mesh for a single celestial body
   */
  private async createMesh(body: CelestialBody): Promise<void> {
    const diameter = body.diameter;
    
    // Create sphere mesh
    const mesh = MeshBuilder.CreateSphere(
      body.name,
      {
        diameter,
        segments: this.calculateSegments(diameter),
      },
      this.scene
    );

    // Get texture path from body data if available
    const bodyData = this.bodyDataMap.get(body.name);
    const texturePath = bodyData?.texture;
    
    // Load texture if available
    let texture = null;
    if (texturePath) {
      Logger.info('RenderSystem', `Attempting to load texture for ${body.name}: ${texturePath}`);
      texture = await this.textureLoader.loadTexture(texturePath, body.name);
      if (texture) {
        Logger.info('RenderSystem', `✓ Texture loaded for ${body.name}`);
      } else {
        Logger.warn('RenderSystem', `✗ Texture not available for ${body.name} (${texturePath}), using color fallback`);
      }
    } else {
      Logger.debug('RenderSystem', `No texture path specified for ${body.name}, using color fallback`);
    }

    // Assign material based on body type
    if (body instanceof Sun) {
      mesh.material = this.materialFactory.createSunMaterial(body.name, body.color, 2.0, texture);
    } else if (body instanceof Planet || body instanceof DwarfPlanet) {
      mesh.material = await this.getMaterialForPlanet(body, texture);
    } else {
      // Moon
      mesh.material = this.materialFactory.createTerrestrialMaterial(body.name, body.color, texture);
    }

    // Ensure mesh is visible
    mesh.isVisible = true;
    mesh.visibility = 1.0;

    // Set initial position - IMPORTANT: must calculate world position first
    // Calculate initial orbital position if body has orbital data
    if (body.orbitalData) {
      const angle = body.orbitalData.currentAngle;
      body.position.x = body.orbitalData.orbitRadius * Math.cos(angle);
      body.position.z = body.orbitalData.orbitRadius * Math.sin(angle);
      body.position.y = 0;
    }
    
    const worldPos = body.getWorldPosition();
    mesh.position.copyFrom(worldPos);

    // CREATE INVISIBLE PICKING HELPER - 3x larger for easier clicking!
    const pickingMultiplier = body.name === 'Sun' ? 1.0 : 3.0; // Sun doesn't need help, small bodies do
    const pickingHelper = MeshBuilder.CreateSphere(
      `${body.name}_picker`,
      {
        diameter: diameter * pickingMultiplier,
        segments: 8, // Low poly for performance
      },
      this.scene
    );
    
    // Make picking helper invisible but still pickable
    pickingHelper.isVisible = false;
    pickingHelper.isPickable = true;
    
    // The visible mesh should NOT be pickable (we use the helper instead)
    mesh.isPickable = false;
    
    // CRITICAL: DO NOT set parent! We update position manually in updateMeshPositions()
    // Parent-child transforms can cause issues with ray picking!
    // pickingHelper.parent = mesh;  ← REMOVED!
    
    // Set initial position (same as visible mesh)
    pickingHelper.position.copyFrom(worldPos);
    
    // Store reference for disposal later
    this.pickingHelpers.set(body.name, pickingHelper);
    
    Logger.info('RenderSystem', `✓ Picking helper created for ${body.name}: ${(diameter * pickingMultiplier).toFixed(1)} units (${pickingMultiplier}x) at (${worldPos.x.toFixed(0)}, ${worldPos.y.toFixed(0)}, ${worldPos.z.toFixed(0)})`);

    // Link mesh to body
    body.mesh = mesh;

    Logger.info('RenderSystem', `✓ Mesh created: ${body.name} at position (${worldPos.x.toFixed(0)}, ${worldPos.y.toFixed(0)}, ${worldPos.z.toFixed(0)}) diameter=${diameter.toFixed(1)}`);
  }

  /**
   * Get appropriate material for planet based on its type
   */
  private async getMaterialForPlanet(planet: Planet | DwarfPlanet, texture: any): Promise<any> {
    const planetName = planet.name.toLowerCase();
    
    // Gas giants
    if (planetName === 'jupiter' || planetName === 'saturn') {
      return this.materialFactory.createGasGiantMaterial(planet.name, planet.color, texture);
    }
    
    // Ice giants
    if (planetName === 'uranus' || planetName === 'neptune') {
      return this.materialFactory.createIceGiantMaterial(planet.name, planet.color, texture);
    }
    
    // Terrestrial planets
    return this.materialFactory.createTerrestrialMaterial(planet.name, planet.color, texture);
  }

  /**
   * Calculate appropriate number of segments based on size
   */
  private calculateSegments(diameter: number): number {
    // More segments for larger bodies, fewer for smaller
    if (diameter > 10) return 64;
    if (diameter > 5) return 48;
    if (diameter > 2) return 32;
    if (diameter > 1) return 24;
    return 16;
  }

  /**
   * Update mesh positions (called every frame after orbital updates)
   */
  updateMeshPositions(bodies: CelestialBody[]): void {
    for (const body of bodies) {
      if (body.mesh) {
        const worldPos = body.getWorldPosition();
        body.mesh.position.copyFrom(worldPos);
        
        // CRITICAL: Also update picking helper position!
        const helper = this.pickingHelpers.get(body.name);
        if (helper) {
          helper.position.copyFrom(worldPos);  // Same position as visible mesh!
        }
        
        // Verbose position logging disabled - uncomment for debugging
        // Logger.debug('RenderSystem', `${body.name}: pos=${worldPos}`);
      }
    }
  }

  /**
   * Dispose all meshes and materials
   */
  dispose(): void {
    // Dispose all picking helpers
    for (const [_name, helper] of this.pickingHelpers) {
      helper.dispose();
    }
    this.pickingHelpers.clear();
    
    this.materialFactory.dispose();
    Logger.info('RenderSystem', 'Disposed');
  }
}

