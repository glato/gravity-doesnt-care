/**
 * LabelSystem - 2D GUI tooltips for celestial bodies
 */

import { Scene, Vector3, Matrix } from '@babylonjs/core';
import { AdvancedDynamicTexture, Rectangle, TextBlock, Control } from '@babylonjs/gui';
import { CelestialBody } from '../entities/CelestialBody';
import { Logger } from '../core/Logger';

interface LabelData {
  body: CelestialBody;
  container: Rectangle;
  nameText: TextBlock;
  infoText: TextBlock;
}

export class LabelSystem {
  private advancedTexture: AdvancedDynamicTexture;
  private labels: Map<string, LabelData> = new Map();
  private enabled = true;
  private hoverMode = false;  // When true, only show label under mouse cursor
  private hoveredBody: CelestialBody | null = null;
  private onHoverChange: ((body: CelestialBody | null) => void) | null = null;
  private selectedBody: CelestialBody | null = null;

  // Label outline styling
  private static readonly DEFAULT_COLOR = 'white';
  private static readonly DEFAULT_THICKNESS = 1;
  private static readonly SELECTED_COLOR = '#ffd54a';
  private static readonly SELECTED_THICKNESS = 3;

  constructor(private scene: Scene) {
    // Create fullscreen GUI
    this.advancedTexture = AdvancedDynamicTexture.CreateFullscreenUI('UI');
    Logger.info('LabelSystem', 'Initialized');
  }

  /**
   * Set callback for hover changes
   */
  setHoverCallback(callback: (body: CelestialBody | null) => void): void {
    this.onHoverChange = callback;
  }

  /**
   * Add labels for celestial bodies
   */
  addBodies(bodies: CelestialBody[]): void {
    for (const body of bodies) {
      this.createLabel(body);
    }
    Logger.info('LabelSystem', `Created ${bodies.length} labels`);
  }

  /**
   * Create a label for a celestial body
   */
  private createLabel(body: CelestialBody): void {
    // Create container - SMALLER SIZE
    const container = new Rectangle();
    container.width = '120px';  // Reduced from 180px
    container.height = '40px';  // Reduced from 60px
    container.cornerRadius = 6;  // Reduced from 8
    container.color = 'white';
    container.thickness = 1;  // Reduced from 2
    container.background = 'rgba(0, 0, 0, 0.75)';  // Slightly more transparent
    container.alpha = 0.9;  // Reduced from 0.95
    container.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_LEFT;
    container.verticalAlignment = Control.VERTICAL_ALIGNMENT_TOP;

    // Name text - SMALLER
    const nameText = new TextBlock();
    nameText.text = body.name;
    nameText.color = 'white';
    nameText.fontSize = 11;  // Reduced from 14
    nameText.fontWeight = 'bold';
    nameText.textVerticalAlignment = Control.VERTICAL_ALIGNMENT_TOP;
    nameText.paddingTop = '4px';  // Reduced from 6px
    nameText.height = '14px';  // Reduced from 18px

    // Info text - SMALLER
    const infoText = new TextBlock();
    // Original diameter in km (reverse the scaling)
    const realDiameterKm = body.diameter / 0.0001; // Use sizeScale
    infoText.text = `Ø ${this.formatNumber(Math.round(realDiameterKm))} km`;
    infoText.color = '#cccccc';
    infoText.fontSize = 9;  // Reduced from 11
    infoText.textVerticalAlignment = Control.VERTICAL_ALIGNMENT_TOP;
    infoText.paddingTop = '18px';  // Adjusted for smaller container
    infoText.height = '12px';  // Reduced from 16px

    container.addControl(nameText);
    container.addControl(infoText);
    this.advancedTexture.addControl(container);

    // Initially hidden
    container.isVisible = false;

    this.labels.set(body.name, {
      body,
      container,
      nameText,
      infoText,
    });
  }

  /**
   * Format large numbers with thousand separators
   */
  private formatNumber(num: number): string {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  /**
   * Update label positions based on 3D positions
   */
  update(): void {
    const camera = this.scene.activeCamera;
    if (!camera) return;

    const engine = this.scene.getEngine();
    const screenWidth = engine.getRenderWidth();
    const screenHeight = engine.getRenderHeight();

    // CORRECT LOGIC based on user's truth table:
    //
    // 1. Toggle "3": OFF, Camera Mode: OFF -> Nur gehovered Label wird angezeigt
    // 2. Toggle "3": OFF, Camera Mode: ON -> Keine Labels
    // 3. Toggle "3": ON, Camera Mode: OFF -> Alle Labels werden angezeigt
    // 4. Toggle "3": ON, Camera Mode: ON -> Alle Labels werden angezeigt

    if (!this.enabled) {
      // Toggle '3' is OFF
      if (this.hoverMode) {
        // Camera OFF: Show ONLY hovered label (hover still works!)
        for (const [_name, label] of this.labels) {
          if (this.hoveredBody && label.body === this.hoveredBody) {
            // This is the hovered body - show its label
            this.updateLabelPosition(label, camera, screenWidth, screenHeight);
          } else {
            // Not hovered - hide label
            label.container.isVisible = false;
          }
        }
      } else {
        // Camera ON: Hide ALL labels
        for (const [_name, label] of this.labels) {
          label.container.isVisible = false;
        }
      }
      return;
    }

    // Toggle '3' is ON - show ALL labels (regardless of camera mode)
    for (const [_name, label] of this.labels) {
      this.updateLabelPosition(label, camera, screenWidth, screenHeight);
    }
  }

  /**
   * Update a single label's position
   */
  private updateLabelPosition(
    label: LabelData,
    camera: any,
    screenWidth: number,
    screenHeight: number
  ): void {
    if (!label.body.mesh) {
      label.container.isVisible = false;
      return;
    }

    const position = label.body.mesh.position;
    
    // Project 3D world position to 2D screen space
    const screenPos = Vector3.Project(
      position,
      Matrix.Identity(),
      this.scene.getTransformMatrix(),
      camera.viewport.toGlobal(screenWidth, screenHeight)
    );

    // Check if behind camera
    if (screenPos.z > 1 || screenPos.z < 0) {
      label.container.isVisible = false;
      return;
    }

    // Check if on screen
    if (screenPos.x < 0 || screenPos.x > screenWidth || 
        screenPos.y < 0 || screenPos.y > screenHeight) {
      label.container.isVisible = false;
      return;
    }

    // Update position
    label.container.left = `${Math.round(screenPos.x)}px`;
    label.container.top = `${Math.round(screenPos.y)}px`;
    label.container.isVisible = true;

    // Highlight the outline when this body is currently selected (detail panel open)
    const isSelected = this.selectedBody !== null && label.body === this.selectedBody;
    label.container.color = isSelected ? LabelSystem.SELECTED_COLOR : LabelSystem.DEFAULT_COLOR;
    label.container.thickness = isSelected ? LabelSystem.SELECTED_THICKNESS : LabelSystem.DEFAULT_THICKNESS;
  }

  /**
   * Set the currently selected body (e.g. detail panel is open for it).
   * Its label outline is highlighted while visible. Pass null to clear the
   * selection - previously highlighted labels revert to the default style
   * on the next update.
   */
  setSelectedBody(body: CelestialBody | null): void {
    this.selectedBody = body;
    Logger.info('LabelSystem', `Selected body set to ${body?.name ?? 'null'}`);
    // Force immediate update so the outline reflects the change without delay
    this.update();
  }

  /**
   * Get the currently selected body, if any
   */
  getSelectedBody(): CelestialBody | null {
    return this.selectedBody;
  }

  /**
   * Find the body whose label (if currently visible) contains the given
   * screen point. Used to let clicks on a label open its detail panel,
   * same as clicking the body's mesh directly.
   *
   * `x`/`y` are expected in CSS pixel space (e.g. straight from
   * MouseEvent.clientX/clientY), matching what scene.pick() takes. Label
   * containers are positioned in render-buffer pixel space (see update()),
   * which differs from CSS pixel space by devicePixelRatio whenever the
   * engine was created with adaptToDeviceRatio (as ours is). Babylon's own
   * GUI picking applies this exact conversion internally
   * (AdvancedDynamicTexture._doPicking); we replicate it here since we're
   * calling Control.contains() directly instead of going through it.
   */
  getLabelBodyAt(x: number, y: number): CelestialBody | null {
    const levelInv = 1 / this.scene.getEngine().getHardwareScalingLevel();
    const scaledX = x * levelInv;
    const scaledY = y * levelInv;

    for (const [_name, label] of this.labels) {
      if (label.container.isVisible && label.container.contains(scaledX, scaledY)) {
        return label.body;
      }
    }
    return null;
  }

  /**
   * Enable/disable hover mode
   */
  setHoverMode(enabled: boolean): void {
    this.hoverMode = enabled;
    if (!enabled) {
      // Clear hover when disabling hover mode
      if (this.hoveredBody !== null) {
        this.hoveredBody = null;
        if (this.onHoverChange) {
          this.onHoverChange(null);
        }
      }
    }
    Logger.info('LabelSystem', `Hover mode ${enabled ? 'enabled' : 'disabled'}`);
    
    // CRITICAL: When switching modes, immediately update to show/hide labels correctly
    // This prevents labels from disappearing when camera is turned off
    this.update();
  }

  /**
   * Check if in hover mode
   */
  isHoverMode(): boolean {
    return this.hoverMode;
  }

  /**
   * Update hovered body based on mouse position
   */
  updateHover(mouseX: number, mouseY: number): void {
    if (!this.hoverMode) {
      if (this.hoveredBody !== null) {
        this.hoveredBody = null;
        if (this.onHoverChange) {
          this.onHoverChange(null);
        }
      }
      return;
    }

    const camera = this.scene.activeCamera;
    if (!camera) return;

    // DEBUG: Log picking attempt
    Logger.debug('LabelSystem', `Hover check at (${mouseX}, ${mouseY})`);

    // ALTERNATIVE APPROACH: Use scene.pick() instead of manual ray casting
    // This is more robust and handles transforms correctly
    const pickInfo = this.scene.pick(mouseX, mouseY, (mesh) => {
      // Only pick picking helpers OR visible meshes
      const isPicker = mesh.name.endsWith('_picker');
      const isBody = this.labels.has(mesh.name);
      
      if (isPicker || isBody) {
        Logger.debug('LabelSystem', `Checking mesh: ${mesh.name}, pickable=${mesh.isPickable}, visible=${mesh.isVisible}`);
      }
      
      return isPicker || isBody;
    });

    let closestBody: CelestialBody | null = null;

    if (pickInfo.hit && pickInfo.pickedMesh) {
      Logger.info('LabelSystem', `HIT! Picked mesh: ${pickInfo.pickedMesh.name}`);
      
      // Extract body name (remove _picker suffix if present)
      let bodyName = pickInfo.pickedMesh.name;
      if (bodyName.endsWith('_picker')) {
        bodyName = bodyName.replace('_picker', '');
      }
      
      // Find the body
      const label = this.labels.get(bodyName);
      if (label) {
        closestBody = label.body;
        Logger.info('LabelSystem', `Found body: ${closestBody.name}`);
      } else {
        Logger.warn('LabelSystem', `Body not found for name: ${bodyName}`);
      }
    } else {
      Logger.debug('LabelSystem', 'No hit');
    }

    // Only trigger callback if hover changed
    if (this.hoveredBody !== closestBody) {
      Logger.info('LabelSystem', `Hover changed: ${this.hoveredBody?.name || 'null'} -> ${closestBody?.name || 'null'}`);
      
      this.hoveredBody = closestBody;
      
      if (this.onHoverChange) {
        this.onHoverChange(closestBody);
      }
      
      // CRITICAL FIX: Force immediate label update when hover changes!
      // Without this, labels won't appear/disappear until the next render frame
      this.update();
    }
  }

  /**
   * Get currently hovered body
   */
  getHoveredBody(): CelestialBody | null {
    return this.hoveredBody;
  }

  /**
   * Toggle labels on/off
   */
  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    Logger.info('LabelSystem', `Labels ${enabled ? 'enabled' : 'disabled'}`);
    // Force immediate update to reflect the change
    this.update();
  }

  /**
   * Check if enabled
   */
  isEnabled(): boolean {
    return this.enabled;
  }

  /**
   * Dispose label system
   */
  dispose(): void {
    for (const [_name, label] of this.labels) {
      label.container.dispose();
    }
    this.labels.clear();
    this.advancedTexture.dispose();
    Logger.info('LabelSystem', 'Disposed');
  }
}

