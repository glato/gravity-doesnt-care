/**
 * App - Main application orchestrator
 */

import { Engine, Scene, WebGPUEngine } from '@babylonjs/core';
import { EngineManager } from './core/EngineManager';
import { SceneManager } from './core/SceneManager';
import { ConfigLoader } from './core/ConfigLoader';
import { Logger, LogLevel } from './core/Logger';
import { CelestialBodyFactory } from './entities/CelestialBodyFactory';
import { CelestialBody, CelestialBodyType } from './entities/CelestialBody';
import { TravelTargetIndex } from './entities/TravelTargetIndex';
import { ScalingStrategy } from './utils/ScalingStrategy';
import { RenderSystem } from './systems/RenderSystem';
import { OrbitSystem } from './systems/OrbitSystem';
import { AnimationSystem } from './systems/AnimationSystem';
import { TimeManager } from './systems/TimeManager';
import { CameraController } from './systems/CameraController';
import { CameraTravelSystem } from './systems/CameraTravelSystem';
import { CinematicTourSystem, TourStopReason } from './systems/CinematicTourSystem';
import { TourLegKind } from './systems/TourRouteGenerator';
import { ScienceFactSystem } from './systems/ScienceFactSystem';
import { InputManager } from './systems/InputManager';
import { PerformanceOptimizer } from './systems/PerformanceOptimizer';
import { SunLightSystem } from './render/lighting/SunLightSystem';
import { BloomEffect } from './render/postprocessing/BloomEffect';
import { StarField } from './render/StarField';
import { OutlineEffect } from './render/OutlineEffect';
import { OrbitLineSystem } from './render/OrbitLineSystem';
import { LabelSystem } from './render/LabelSystem';
import { HTMLUI } from './render/HTMLUI';
import {
  AstronomicalData,
  ScalingConfig,
  RenderConfig,
  CinematicTourConfig,
  CelestialBodyData,
  ScienceFactsData,
} from './config/AppConfig';

export class App {
  private engineManager: EngineManager;
  private sceneManager: SceneManager;
  private engine: Engine | WebGPUEngine | null = null;
  private scene: Scene | null = null;

  // Systems
  private renderSystem: RenderSystem | null = null;
  private orbitSystem: OrbitSystem | null = null;
  private animationSystem: AnimationSystem | null = null;
  private timeManager: TimeManager | null = null;
  private cameraController: CameraController | null = null;
  private cameraTravelSystem: CameraTravelSystem | null = null;
  private cinematicTourSystem: CinematicTourSystem | null = null;
  private scienceFactSystem: ScienceFactSystem | null = null;
  private inputManager: InputManager | null = null;
  private performanceOptimizer: PerformanceOptimizer | null = null;
  private sunLightSystem: SunLightSystem | null = null;
  private bloomEffect: BloomEffect | null = null;
  private starField: StarField | null = null;
  private outlineEffect: OutlineEffect | null = null;
  private orbitLineSystem: OrbitLineSystem | null = null;
  private labelSystem: LabelSystem | null = null;
  private htmlUI: HTMLUI | null = null;

  // UI State tracking
  private uiState = {
    orbits: true,
    shapes: false,
    labels: true,
    camera: false,
    scienceFacts: true,
  };

  // Factory
  private factory: CelestialBodyFactory | null = null;
  
  // Store all bodies for click detection
  private allCelestialBodies: CelestialBody[] = [];

  // Sorted, name-indexed lookup for the "Travel to" dropdown - built once at startup
  private travelTargetIndex: TravelTargetIndex | null = null;

  constructor(private canvas: HTMLCanvasElement) {
    this.engineManager = new EngineManager();
    this.sceneManager = new SceneManager();
  }

  async initialize(): Promise<void> {
    Logger.info('App', '=== Pluto Got Demoted, But Gravity Doesn’t Care. — Starting ===');

    // Configure logging
    Logger.configure({
      minLevel: LogLevel.INFO,
      outputToConsole: true,
    });

    try {
      // Load configurations
      Logger.info('App', 'Loading configurations...');
      const [astronomicalData, scalingConfig, renderConfig, cinematicTourConfig, scienceFactsData] =
        await Promise.all([
          ConfigLoader.load<AstronomicalData>('/config/astronomical-data.json'),
          ConfigLoader.load<ScalingConfig>('/config/scaling-config.json'),
          ConfigLoader.load<RenderConfig>('/config/render-config.json'),
          ConfigLoader.load<CinematicTourConfig>('/config/cinematic-tour-config.json'),
          ConfigLoader.load<ScienceFactsData>('/config/science-facts.json'),
        ]);

      this.uiState.scienceFacts = renderConfig.enableScienceFacts;

      // Initialize engine
      Logger.info('App', 'Initializing engine...');
      this.engine = await this.engineManager.createEngine(this.canvas);

      // Create scene
      Logger.info('App', 'Creating scene...');
      this.scene = this.sceneManager.createScene(this.engine);

      // Initialize systems
      this.timeManager = new TimeManager();
      this.orbitSystem = new OrbitSystem();
      this.animationSystem = new AnimationSystem();
      this.renderSystem = new RenderSystem(this.scene);
      this.inputManager = new InputManager(this.scene, this.canvas);
      this.cameraController = new CameraController(this.scene, this.inputManager);
      this.cameraTravelSystem = new CameraTravelSystem(this.cameraController.getCamera(), this.inputManager);
      this.scienceFactSystem = new ScienceFactSystem(scienceFactsData);

      // Create solar system
      Logger.info('App', 'Creating solar system...');
      const scalingStrategy = new ScalingStrategy(scalingConfig);
      this.factory = new CelestialBodyFactory(scalingStrategy);
      const bodies = this.factory.createSolarSystem(astronomicalData);

      // Build the "Travel to" target index once (sorted list + O(1) name
      // lookup) - reused for every dropdown selection instead of re-deriving
      // it per interaction.
      this.travelTargetIndex = new TravelTargetIndex(bodies);

      // The cinematic tour needs the full body list (as fly-by waypoints)
      // and is otherwise wired up the same way as the CameraTravelSystem.
      this.cinematicTourSystem = new CinematicTourSystem(
        this.cameraController.getCamera(),
        this.inputManager,
        bodies,
        cinematicTourConfig,
        (target, kind) => this.handleTourLegStart(target, kind),
        (target) => this.handleTourLegEnding(target),
        (reason) => this.handleTourStopped(reason)
      );

      // Build body data map for texture lookup and detail panel
      const bodyDataMap = new Map<string, CelestialBodyData>();
      bodyDataMap.set(astronomicalData.sun.name, astronomicalData.sun);
      for (const planetData of astronomicalData.planets) {
        bodyDataMap.set(planetData.name, planetData);
        // Add moon data if available
        if (planetData.moons) {
          for (const moonData of planetData.moons) {
            // Convert MoonData to CelestialBodyData format for consistent access
            const moonBodyData: CelestialBodyData = {
              name: moonData.name,
              type: 'moon',
              diameter_km: moonData.diameter_km,
              density_kg_m3: 0, // Not typically in moon data
              distance_from_sun_km: 0, // Not applicable for moons
              rotation_period_hours: moonData.rotation_period_hours,
              orbital_speed_km_s: 0, // Calculated from orbital period
              orbital_period_days: moonData.orbital_period_days,
              color: moonData.color,
              // Extended attributes
              mass_kg: moonData.mass_kg,
              type_description: moonData.type_description,
              discovery_year: moonData.discovery_year,
              atmospheric_composition: moonData.atmospheric_composition,
              gravity: moonData.gravity,
              magnetic_field: moonData.magnetic_field,
              temperature_spectrum_kelvin: moonData.temperature_spectrum_kelvin,
              temperature_spectrum_degree: moonData.temperature_spectrum_degree,
              gravity_factor_compared_to_earth: moonData.gravity_factor_compared_to_earth,
              diameter_km_factor_compared_to_earth: moonData.diameter_km_factor_compared_to_earth,
              density_kg_m3_factor_compared_to_earth: moonData.density_kg_m3_factor_compared_to_earth,
              mass_kg_factor_compared_to_earth: moonData.mass_kg_factor_compared_to_earth,
            };
            bodyDataMap.set(moonData.name, moonBodyData);
          }
        }
      }
      if (astronomicalData.dwarf_planets) {
        for (const dwarfPlanetData of astronomicalData.dwarf_planets) {
          bodyDataMap.set(dwarfPlanetData.name, dwarfPlanetData);
          // Add moon data if available
          if (dwarfPlanetData.moons) {
            for (const moonData of dwarfPlanetData.moons) {
              // Convert MoonData to CelestialBodyData format
              const moonBodyData: CelestialBodyData = {
                name: moonData.name,
                type: 'moon',
                diameter_km: moonData.diameter_km,
                density_kg_m3: 0,
                distance_from_sun_km: 0,
                rotation_period_hours: moonData.rotation_period_hours,
                orbital_speed_km_s: 0,
                orbital_period_days: moonData.orbital_period_days,
                color: moonData.color,
                // Extended attributes
                mass_kg: moonData.mass_kg,
                type_description: moonData.type_description,
                discovery_year: moonData.discovery_year,
                atmospheric_composition: moonData.atmospheric_composition,
                gravity: moonData.gravity,
                magnetic_field: moonData.magnetic_field,
                temperature_spectrum_kelvin: moonData.temperature_spectrum_kelvin,
                temperature_spectrum_degree: moonData.temperature_spectrum_degree,
                gravity_factor_compared_to_earth: moonData.gravity_factor_compared_to_earth,
                diameter_km_factor_compared_to_earth: moonData.diameter_km_factor_compared_to_earth,
                density_kg_m3_factor_compared_to_earth: moonData.density_kg_m3_factor_compared_to_earth,
                mass_kg_factor_compared_to_earth: moonData.mass_kg_factor_compared_to_earth,
              };
              bodyDataMap.set(moonData.name, moonBodyData);
            }
          }
        }
      }
      this.renderSystem.setBodyDataMap(bodyDataMap);

      // Create meshes (async to load textures)
      await this.renderSystem.createMeshes(bodies);

      // Initialize systems with bodies
      this.orbitSystem.initialize(bodies);
      this.animationSystem.initialize(bodies);

      // Create lighting
      const sun = this.factory.getSun();
      if (sun) {
        this.sunLightSystem = new SunLightSystem(this.scene, sun);
      }

      // Add visual effects
      if (renderConfig.enableBloom) {
        this.bloomEffect = new BloomEffect(this.scene, true);
      }

      if (renderConfig.enableStarField) {
        this.starField = new StarField(this.scene, renderConfig.starFieldCount);
      }

      // Add orbit lines
      this.orbitLineSystem = new OrbitLineSystem(this.scene);
      this.orbitLineSystem.createOrbitLines(bodies);

      // Add label system for celestial body info
      this.labelSystem = new LabelSystem(this.scene);
      this.labelSystem.addBodies(bodies);

      // Setup hover callback to show orbit for hovered body (NOT outline!)
      let lastHoveredBodyName: string | null = null;  // Track last hovered body
      
      this.labelSystem.setHoverCallback((body: CelestialBody | null) => {
        if (body) {
          Logger.debug('App', `Hovering over: ${body.name}`);
          
          // Hide previous orbit if different body
          if (lastHoveredBodyName && lastHoveredBodyName !== body.name && this.orbitLineSystem) {
            this.orbitLineSystem.hideOrbitForBody(lastHoveredBodyName);
          }
          
          // Show orbit for current hovered body
          if (this.orbitLineSystem) {
            this.orbitLineSystem.showOrbitForBody(body.name);
          }
          
          lastHoveredBodyName = body.name;
          
          // DO NOT show outline on hover - only show label!
          // Outline is controlled by toggle '2' only
        } else {
          // No longer hovering - hide the last orbit
          Logger.debug('App', 'Hover cleared');
          if (lastHoveredBodyName && this.orbitLineSystem) {
            this.orbitLineSystem.hideOrbitForBody(lastHoveredBodyName);
            lastHoveredBodyName = null;
          }
        }
      });

      // Set initial hover mode to TRUE (camera starts OFF)
      this.labelSystem.setHoverMode(true);
      Logger.info('App', 'Initial state: Camera OFF, Hover mode ON');

      // Setup click handler for detail panel (only works when camera is OFF)
      const canvas = this.inputManager.getCanvas();
      canvas.addEventListener('click', (evt: MouseEvent) => {
        // Get mouse coordinates
        const mouseX = evt.clientX;
        const mouseY = evt.clientY;
        this.handleObjectClick(mouseX, mouseY);
      });
      Logger.info('App', 'Click handler registered for detail panel');

      // Initialize HTML-based UI
      this.htmlUI = new HTMLUI();
      
      // Set body data map for detail panel
      this.htmlUI.setBodyDataMap(bodyDataMap);

      // Populate and wire up the "Travel to" dropdown
      if (this.travelTargetIndex) {
        this.htmlUI.populateTravelTargets(this.travelTargetIndex.getAll());
      }
      this.htmlUI.setTravelSelectCallback((name) => this.handleTravelSelect(name));
      this.htmlUI.setTourToggleCallback(() => this.handleTourToggle());
      this.htmlUI.setFactsToggleCallback(() => this.handleFactsToggle());
      this.htmlUI.updateFactsButtonState(this.uiState.scienceFacts);

      // Calculate statistics
      const planetsCount = this.factory.getPlanets().length;
      const dwarfPlanetsCount = this.factory.getDwarfPlanets().length;
      const moonsCount = bodies.filter(b => b.type === CelestialBodyType.MOON).length;
      
      this.htmlUI.updateHUD({
        fps: 60,
        orbits: true,
        shapes: false,
        labels: true,
        camera: false,
        camControls: 'W, A, S, D',
        timeScale: scalingConfig.timeScale,
        planetsCount,
        dwarfPlanetsCount,
        moonsCount,
      });
      Logger.info('App', 'HTML UI initialized');

      // Add outline effect for better visibility
      this.outlineEffect = new OutlineEffect(this.scene);
      this.outlineEffect.setEnabled(this.uiState.shapes);
      this.outlineEffect.addBodies(bodies);

      // Store all bodies for click detection
      this.allCelestialBodies = bodies;

      // Setup performance optimizer
      this.performanceOptimizer = new PerformanceOptimizer(this.scene, renderConfig.lodDistances);

      // Hide loading screen
      const loadingElement = document.getElementById('loading');
      if (loadingElement) {
        loadingElement.classList.add('hidden');
      }

      // Setup mouse hover tracking for labels (when camera is disabled)
      this.canvas.addEventListener('mousemove', (evt) => {
        if (this.labelSystem && this.labelSystem.isHoverMode()) {
          this.labelSystem.updateHover(evt.clientX, evt.clientY);
        }
      });

      // NOTE: Click handler is registered earlier (after labelSystem setup)
      // to avoid duplicate registrations

      // Start render loop
      this.startRenderLoop();

      Logger.info('App', '=== Initialization Complete ===');
      Logger.info('App', `Using ${this.engineManager.isUsingWebGPU() ? 'WebGPU' : 'WebGL2'}`);
      Logger.info('App', 'Press C to enable camera control');
      Logger.info('App', 'Press O/S/L to toggle orbits/shapes/labels');

    } catch (error) {
      Logger.error('App', 'Failed to initialize application', error);
      throw error;
    }
  }

  private startRenderLoop(): void {
    if (!this.engine || !this.scene) return;

    Logger.info('App', 'Starting render loop...');

    this.engine.runRenderLoop(() => {
      if (!this.scene || !this.timeManager) return;

      // Update time
      const deltaTime = this.timeManager.update();

      // Update systems
      if (this.orbitSystem) {
        this.orbitSystem.update(deltaTime);
      }

      if (this.animationSystem) {
        this.animationSystem.update(deltaTime);
      }

      // CRITICAL: Update mesh positions after orbital updates
      if (this.renderSystem && this.orbitSystem) {
        this.renderSystem.updateMeshPositions(this.orbitSystem.getBodies());
      }

      // Advance any in-progress "Travel to" flight first - while it's active,
      // it owns the camera pose and manual WASD/mouse-look is suspended.
      if (this.cameraTravelSystem) {
        this.cameraTravelSystem.update();
      }

      // The cinematic tour owns the camera pose the same way a "Travel to"
      // flight does while it's active - suspend manual WASD/mouse-look.
      if (this.cinematicTourSystem) {
        this.cinematicTourSystem.update();
      }

      if (
        this.cameraController &&
        !this.cameraTravelSystem?.isActive() &&
        !this.cinematicTourSystem?.isActive()
      ) {
        this.cameraController.update(deltaTime);
      }

      // Handle input toggles - NEW HOTKEYS: 1, 2, 3, C
      if (this.inputManager && this.htmlUI) {
        const state = this.inputManager.getState();
        
        // Toggle orbits (1)
        if (state.toggle1 && this.orbitLineSystem) {
          this.uiState.orbits = !this.uiState.orbits;
          this.orbitLineSystem.setEnabled(this.uiState.orbits);
          this.htmlUI.updateHUD({ orbits: this.uiState.orbits });
          Logger.info('App', `Orbits ${this.uiState.orbits ? 'ON' : 'OFF'}`);
        }
        
        // Toggle shapes/outlines (2)
        if (state.toggle2 && this.outlineEffect) {
          this.uiState.shapes = !this.uiState.shapes;
          this.outlineEffect.setEnabled(this.uiState.shapes);
          this.htmlUI.updateHUD({ shapes: this.uiState.shapes });
          Logger.info('App', `Shapes ${this.uiState.shapes ? 'ON' : 'OFF'}`);
        }
        
        // Toggle labels (3)
        if (state.toggle3 && this.labelSystem) {
          this.uiState.labels = !this.uiState.labels;
          this.labelSystem.setEnabled(this.uiState.labels);
          this.htmlUI.updateHUD({ labels: this.uiState.labels });
          Logger.info('App', `Labels ${this.uiState.labels ? 'ON' : 'OFF'}`);
        }
        
        // Handle ESC key - directly disable camera mode (not a toggle)
        if (state.escapePressed) {
          if (this.cinematicTourSystem && this.cinematicTourSystem.isActive()) {
            Logger.info('App', 'ESC pressed - stopping cinematic tour');
            this.cinematicTourSystem.stop();
          } else if (this.cameraTravelSystem && this.cameraTravelSystem.isActive()) {
            Logger.info('App', 'ESC pressed - cancelling active travel');
            this.cameraTravelSystem.cancel();
          } else if (this.cameraController && this.cameraController.isEnabled()) {
            // Existing behavior: disable camera control and re-enable hover labels
            Logger.info('App', `ESC pressed - Camera is enabled, disabling it`);
            this.uiState.camera = false;
            this.cameraController.setEnabled(false);
            if (this.htmlUI) {
              this.htmlUI.updateHUD({ camera: false });
            }

            // Toggle label hover mode back ON
            if (this.labelSystem) {
              this.labelSystem.setHoverMode(true);
            }

            Logger.info('App', `ESC pressed - Camera disabled, Hover mode ON`);
          } else if (this.htmlUI && this.htmlUI.isDetailPanelVisible && this.htmlUI.isDetailPanelVisible()) {
            // NEW: when camera is OFF and detail panel is visible, ESC hides the panel
            Logger.info('App', 'ESC pressed - detail panel visible, hiding it');
            this.htmlUI.hideDetailPanel();
            this.labelSystem?.setSelectedBody(null);
          } else {
            Logger.debug('App', `ESC pressed but neither camera nor detail panel active`);
          }
        }
        
        // Toggle camera control (C)
        if (state.toggleC && this.cameraController) {
          this.cinematicTourSystem?.stop();
          this.uiState.camera = !this.uiState.camera;
          this.cameraController.setEnabled(this.uiState.camera);
          this.htmlUI.updateHUD({ camera: this.uiState.camera });
          
          // Toggle label hover mode (inverse of camera mode)
          if (this.labelSystem) {
            this.labelSystem.setHoverMode(!this.uiState.camera);
          }
          
          // Hide detail panel when camera is enabled
          if (this.uiState.camera && this.htmlUI) {
            this.htmlUI.hideDetailPanel();
            this.labelSystem?.setSelectedBody(null);
          }
          
          Logger.info('App', `Camera ${this.uiState.camera ? 'ON' : 'OFF'}, Hover mode ${!this.uiState.camera ? 'ON' : 'OFF'}`);
        }

        // Toggle cinematic tour (T) - same handler as the HUD button
        if (state.toggleT) {
          this.handleTourToggle();
        }

        // Toggle science facts (F) - same handler as the HUD button
        if (state.toggleF) {
          this.handleFactsToggle();
        }

        // Camera speed adjustments (Q = slower, E = faster)
        if (this.cameraController) {
          const speedSteps = [0.01, 0.05, 0.1, 0.2, 0.5, 1, 2, 3, 5, 10, 20];
          const currentFactor = this.cameraController.getSpeedFactor ? this.cameraController.getSpeedFactor() : 1;
          let idx = speedSteps.indexOf(currentFactor);
          if (idx === -1) idx = speedSteps.indexOf(1);

          if (state.speedUp) {
            const next = Math.min(speedSteps.length - 1, idx + 1);
            const newFactor = speedSteps[next];
            if (this.cameraController.setSpeedFactor) {
              this.cameraController.setSpeedFactor(newFactor);
            }
            this.htmlUI.updateHUD({ camSpeed: `${newFactor}x` });
            Logger.info('App', `Camera speed increased to ${newFactor}x`);
          }

          if (state.speedDown) {
            const prev = Math.max(0, idx - 1);
            const newFactor = speedSteps[prev];
            if (this.cameraController.setSpeedFactor) {
              this.cameraController.setSpeedFactor(newFactor);
            }
            this.htmlUI.updateHUD({ camSpeed: `${newFactor}x` });
            Logger.info('App', `Camera speed decreased to ${newFactor}x`);
          }
        }
        
        this.inputManager.resetToggles();
      }

      // Update labels (always)
      if (this.labelSystem) {
        this.labelSystem.update();
      }

      if (this.sunLightSystem) {
        this.sunLightSystem.update();
      }

      // Apply performance optimizations
      if (this.performanceOptimizer && this.cameraController && this.orbitSystem) {
        this.performanceOptimizer.applyLOD(
          this.orbitSystem.getBodies(),
          this.cameraController.getCamera().position
        );
      }

      // Render
      this.sceneManager.render();

      // Update HUD (FPS and statistics)
      if (this.htmlUI && this.engine && this.factory) {
        const planetsCount = this.factory.getPlanets().length;
        const dwarfPlanetsCount = this.factory.getDwarfPlanets().length;
        const moonsCount = this.allCelestialBodies.filter(b => b.type === CelestialBodyType.MOON).length;
        
        this.htmlUI.updateHUD({ 
          fps: this.engine.getFps(),
          planetsCount,
          dwarfPlanetsCount,
          moonsCount,
        });
      }
    });

    // Handle window resize
    window.addEventListener('resize', () => {
      if (this.engine) {
        this.engine.resize();
      }
    });
  }

  /**
   * Handle a "Travel to" dropdown selection: fly the camera to the chosen
   * body and, on arrival, open its detail panel (mirrors clicking the body
   * directly).
   */
  private handleTravelSelect(name: string): void {
    const target = this.travelTargetIndex?.getByName(name);
    if (!target || !this.cameraTravelSystem) return;

    Logger.info('App', `Travel requested to ${target.name}`);

    // A manually picked destination takes precedence over the cinematic tour.
    this.cinematicTourSystem?.stop();

    this.cameraTravelSystem.travelTo(target.body, () => {
      this.htmlUI?.showDetailPanel(target.body);
      this.labelSystem?.setSelectedBody(target.body);
    });
  }

  /**
   * Toggle the cinematic tour on/off - shared by the HUD button and the 'T'
   * hotkey. Starting the tour cancels any in-progress point travel and
   * suspends mouse hover picking so nothing fights the cinematic camera for
   * control; the detail panel and label selection are then driven by the
   * tour itself (see handleTourLegStart) instead of manual hover/click.
   */
  private handleTourToggle(): void {
    if (!this.cinematicTourSystem) return;

    if (this.cinematicTourSystem.isActive()) {
      this.cinematicTourSystem.stop();
      return;
    }

    this.cameraTravelSystem?.cancel();
    this.htmlUI?.hideDetailPanel();
    this.labelSystem?.setSelectedBody(null);
    this.labelSystem?.setHoverMode(false);

    this.cinematicTourSystem.start();
    this.htmlUI?.updateTourButtonState(true);
  }

  /**
   * Fired once per fly-by leg while the tour is running - shows a caption
   * naming the body currently being passed, and "selects" it exactly like
   * a manual click would (highlighted label + detail panel), so the tour
   * doubles as a guided walkthrough of each body's details. When the
   * Science Facts feature is on and the approached body has at least one
   * fact, also surfaces a "Did you know?" card alongside the caption.
   */
  private handleTourLegStart(target: CelestialBody, _kind: TourLegKind): void {
    const label = this.travelTargetIndex?.getByName(target.name)?.displayLabel ?? target.name;
    this.htmlUI?.showTourCaption(label);
    this.htmlUI?.showDetailPanel(target);
    this.labelSystem?.setSelectedBody(target);

    if (this.uiState.scienceFacts && this.scienceFactSystem) {
      const fact = this.scienceFactSystem.getRandomFact(target.name);
      if (fact) {
        this.htmlUI?.showScienceFact(fact);
      } else {
        this.htmlUI?.hideScienceFact();
      }
    }
  }

  /**
   * Fired by CinematicTourSystem ~2 estimated seconds before the current
   * leg ends - fades the science-fact card out slightly ahead of the next
   * leg's onLegStart, so consecutive facts don't abruptly swap at the exact
   * leg boundary. Harmless no-op if no fact is currently showing.
   */
  private handleTourLegEnding(_target: CelestialBody): void {
    this.htmlUI?.hideScienceFact();
  }

  /**
   * Toggle the Cinematic Tour "science facts" card on/off - shared by the
   * HUD button and the 'F' hotkey. Turning it off immediately hides any
   * fact currently on screen; turning it on takes effect from the next
   * tour leg onward (see handleTourLegStart).
   */
  private handleFactsToggle(): void {
    this.uiState.scienceFacts = !this.uiState.scienceFacts;
    this.htmlUI?.updateFactsButtonState(this.uiState.scienceFacts);
    if (!this.uiState.scienceFacts) {
      this.htmlUI?.hideScienceFact();
    }
    Logger.info('App', `Science Facts ${this.uiState.scienceFacts ? 'ON' : 'OFF'}`);
  }

  /**
   * Fired when the tour stops (button/key toggle, or a manual input
   * interrupt) - resets the HUD button and, unless the user has since
   * enabled manual camera control, restores hover-mode labels. Also hides
   * any lingering science fact immediately: its fallback timer is
   * deliberately long (see HTMLUI.showScienceFact), so without this it
   * could otherwise stay on screen for up to that long after leaving the
   * tour, describing a body the camera is no longer anywhere near.
   */
  private handleTourStopped(_reason: TourStopReason): void {
    this.htmlUI?.updateTourButtonState(false);
    this.htmlUI?.hideScienceFact();
    if (this.cameraController && !this.cameraController.isEnabled()) {
      this.labelSystem?.setHoverMode(true);
    }
  }

  /**
   * Handle object click to show detail panel
   */
  private handleObjectClick(mouseX: number, mouseY: number): void {
    if (!this.scene || !this.cameraController) return;

    // Only handle clicks when camera is OFF (hover mode)
    if (this.cameraController.isEnabled()) {
      Logger.debug('App', 'Click ignored - camera is ON');
      return;
    }

    Logger.info('App', `Click at (${mouseX}, ${mouseY}) - Camera OFF`);

    // ALTERNATIVE APPROACH: Use scene.pick() - more robust!
    const pickInfo = this.scene.pick(mouseX, mouseY, (mesh) => {
      // Only pick picking helpers OR visible meshes
      const isPicker = mesh.name.endsWith('_picker');
      const isBody = this.allCelestialBodies.some(b => b.name === mesh.name);
      
      Logger.debug('App', `Checking mesh: ${mesh.name}, isPicker=${isPicker}, isBody=${isBody}, pickable=${mesh.isPickable}`);
      
      return isPicker || isBody;
    });

    let closestBody: CelestialBody | null = null;

    if (pickInfo.hit && pickInfo.pickedMesh) {
      Logger.info('App', `HIT! Picked mesh: ${pickInfo.pickedMesh.name}`);
      
      // Extract body name (remove _picker suffix if present)
      let bodyName = pickInfo.pickedMesh.name;
      if (bodyName.endsWith('_picker')) {
        bodyName = bodyName.replace('_picker', '');
      }
      
      // Find the body
      closestBody = this.allCelestialBodies.find(b => b.name === bodyName) || null;
      
      if (closestBody) {
        Logger.info('App', `Found body: ${closestBody.name}`);
      } else {
        Logger.warn('App', `Body not found for name: ${bodyName}`);
      }
    } else {
      Logger.info('App', 'No hit - clicked empty space');
    }

    // Fall back to hit-testing visible labels (e.g. clicking the label box
    // itself rather than the tiny/occluded mesh it belongs to)
    if (!closestBody && this.labelSystem) {
      closestBody = this.labelSystem.getLabelBodyAt(mouseX, mouseY);
      if (closestBody) {
        Logger.info('App', `Label hit for body: ${closestBody.name}`);
      }
    }

    // Show detail panel if a body (or its label) was clicked
    if (closestBody && this.htmlUI) {
      this.htmlUI.showDetailPanel(closestBody);
      this.labelSystem?.setSelectedBody(closestBody);
      Logger.info('App', `Showing details for ${closestBody.name}`);
    } else if (this.htmlUI) {
      // Clicked on empty space - hide detail panel
      this.htmlUI.hideDetailPanel();
      this.labelSystem?.setSelectedBody(null);
      Logger.info('App', 'Hiding detail panel (clicked on empty space)');
    }
  }

  dispose(): void {
    Logger.info('App', 'Disposing application...');

    if (this.htmlUI) {
      this.htmlUI.dispose();
    }

    if (this.starField) {
      this.starField.dispose();
    }

    if (this.outlineEffect) {
      this.outlineEffect.dispose();
    }

    if (this.orbitLineSystem) {
      this.orbitLineSystem.dispose();
    }

    if (this.labelSystem) {
      this.labelSystem.dispose();
    }

    if (this.bloomEffect) {
      this.bloomEffect.dispose();
    }

    if (this.performanceOptimizer) {
      this.performanceOptimizer.dispose();
    }

    if (this.sunLightSystem) {
      this.sunLightSystem.dispose();
    }

    if (this.cameraController) {
      this.cameraController.dispose();
    }

    if (this.inputManager) {
      this.inputManager.dispose();
    }

    if (this.renderSystem) {
      this.renderSystem.dispose();
    }

    if (this.factory) {
      this.factory.dispose();
    }

    this.sceneManager.dispose();
    this.engineManager.dispose();

    Logger.info('App', 'Application disposed');
  }
}

