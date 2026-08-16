/**
 * DetailPanel - Modular UI component for displaying detailed celestial body information
 */

import { Scene } from '@babylonjs/core';
import { AdvancedDynamicTexture, Rectangle, TextBlock, Control, StackPanel, Line } from '@babylonjs/gui';
import { CelestialBody } from '../entities/CelestialBody';
import { Logger } from '../core/Logger';

export class DetailPanel {
  private advancedTexture: AdvancedDynamicTexture;
  private container: Rectangle;
  private panel: StackPanel;
  private titleText: TextBlock;
  private detailsText: TextBlock;
  private isVisible = false;
  private currentBody: CelestialBody | null = null;

  constructor(_scene: Scene, sharedTexture?: AdvancedDynamicTexture) {
    // Use shared texture if provided, otherwise create/get 'UI'
    if (sharedTexture) {
      this.advancedTexture = sharedTexture;
      Logger.info('DetailPanel', `Using provided shared texture: ${this.advancedTexture.name}`);
    } else {
      // Fallback: try to get existing 'UI' texture
      this.advancedTexture = AdvancedDynamicTexture.CreateFullscreenUI('UI', true);
      Logger.info('DetailPanel', `Created/got texture: ${this.advancedTexture.name}`);
    }
    
    // CRITICAL: Disable bitmap cache to prevent blur from post-processing effects
    if (this.advancedTexture.layer) {
      this.advancedTexture.layer.layerMask = 0x10000000; // GUI layer, not affected by post-processing
    }

    // Create main container
    this.container = new Rectangle('detailPanelContainer');
    this.container.width = '280px';
    this.container.height = '320px';
    this.container.cornerRadius = 10;
    this.container.color = 'white';
    this.container.thickness = 2;
    this.container.background = 'rgba(0, 0, 0, 0.85)';
    this.container.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_LEFT;
    this.container.verticalAlignment = Control.VERTICAL_ALIGNMENT_TOP;
    this.container.left = '10px';
    this.container.top = '200px';  // Below HUD
    this.container.isVisible = false;

    // Create stack panel for content
    this.panel = new StackPanel('detailPanelStack');
    this.panel.width = '260px';
    this.panel.isVertical = true;
    this.panel.spacing = 8;
    this.panel.paddingTop = '15px';
    this.panel.paddingLeft = '15px';
    this.panel.paddingRight = '15px';

    // Title
    this.titleText = new TextBlock('detailTitle');
    this.titleText.text = '';
    this.titleText.color = 'white';
    this.titleText.fontSize = 16;
    this.titleText.fontWeight = 'bold';
    this.titleText.height = '24px';
    this.titleText.textHorizontalAlignment = Control.HORIZONTAL_ALIGNMENT_LEFT;

    // Divider line
    const divider = new Line('detailDivider');
    divider.lineWidth = 1;
    divider.color = 'rgba(255, 255, 255, 0.3)';
    divider.y1 = 0;
    divider.y2 = 0;
    divider.x1 = 0;
    divider.x2 = 240;
    divider.height = '2px';

    // Details text
    this.detailsText = new TextBlock('detailsText');
    this.detailsText.text = '';
    this.detailsText.color = '#cccccc';
    this.detailsText.fontSize = 12;
    this.detailsText.height = '250px';
    this.detailsText.textHorizontalAlignment = Control.HORIZONTAL_ALIGNMENT_LEFT;
    this.detailsText.textVerticalAlignment = Control.VERTICAL_ALIGNMENT_TOP;
    this.detailsText.textWrapping = true;

    // Add controls
    this.panel.addControl(this.titleText);
    this.panel.addControl(divider);
    this.panel.addControl(this.detailsText);
    this.container.addControl(this.panel);
    
    // CRITICAL: Add container to the GUI tree!
    this.advancedTexture.addControl(this.container);
    
    Logger.info('DetailPanel', 'Initialized');
    Logger.info('DetailPanel', `Container added to GUI tree: ${this.advancedTexture.getChildren().includes(this.container)}`);
  }

  /**
   * Show panel with celestial body details
   */
  show(body: CelestialBody): void {
    this.currentBody = body;
    this.isVisible = true;

    // Update title
    this.titleText.text = body.name;

    // Build details text
    const details: string[] = [];

    // Type
    details.push(`Type: ${this.formatType(body.type)}`);
    details.push('');

    // Diameter (reverse scaling to show real km)
    const realDiameterKm = body.diameter / 0.0001;
    details.push(`Diameter: ${this.formatNumber(Math.round(realDiameterKm))} km`);

    // Orbital data if available
    if (body.orbitalData) {
      details.push('');
      details.push('=== Orbital Data ===');
      
      if (body.parent) {
        details.push(`Parent: ${body.parent.name}`);
      }
      
      const realOrbitKm = body.orbitalData.orbitRadius / 0.0001;
      if (realOrbitKm > 0) {
        details.push(`Orbit Radius: ${this.formatLargeNumber(realOrbitKm)} km`);
      }
      
      if (body.orbitalData.angularVelocity > 0) {
        details.push(`Angular Velocity: ${body.orbitalData.angularVelocity.toExponential(2)} rad/s`);
        
        // Calculate orbital period from angular velocity
        // Period = 2π / angularVelocity (in simulation seconds)
        const periodSeconds = (2 * Math.PI) / body.orbitalData.angularVelocity;
        const periodDays = periodSeconds / 86400;  // Convert to Earth days
        
        if (periodDays < 1) {
          details.push(`Orbital Period: ${(periodDays * 24).toFixed(1)} hours`);
        } else if (periodDays < 365) {
          details.push(`Orbital Period: ${periodDays.toFixed(1)} days`);
        } else {
          details.push(`Orbital Period: ${(periodDays / 365.25).toFixed(1)} years`);
        }
      }
    }

    // Rotation data if available
    if (body.rotationData && body.rotationData.period > 0) {
      details.push('');
      details.push('=== Rotation ===');
      const rotationHours = body.rotationData.period / 3600;
      if (rotationHours < 48) {
        details.push(`Rotation Period: ${rotationHours.toFixed(1)} hours`);
      } else {
        details.push(`Rotation Period: ${(rotationHours / 24).toFixed(1)} days`);
      }
    }

    // Current position
    details.push('');
    details.push('=== Current Position ===');
    const pos = body.getWorldPosition();
    details.push(`X: ${pos.x.toFixed(1)} units`);
    details.push(`Y: ${pos.y.toFixed(1)} units`);
    details.push(`Z: ${pos.z.toFixed(1)} units`);

    this.detailsText.text = details.join('\n');
    
    Logger.info('DetailPanel', `About to set container visible...`);
    Logger.info('DetailPanel', `Container exists: ${!!this.container}`);
    Logger.info('DetailPanel', `Current visibility: ${this.container?.isVisible}`);
    
    this.container.isVisible = true;
    
    Logger.info('DetailPanel', `Showing details for ${body.name}`);
    Logger.info('DetailPanel', `Container isVisible NOW: ${this.container.isVisible}`);
    Logger.info('DetailPanel', `Container alpha: ${this.container.alpha}`);
    Logger.info('DetailPanel', `Container width: ${this.container.width}, height: ${this.container.height}`);
    Logger.info('DetailPanel', `Container left: ${this.container.left}, top: ${this.container.top}`);
    Logger.info('DetailPanel', `Panel in advancedTexture: ${this.advancedTexture.getChildren().includes(this.container)}`);
  }

  /**
   * Hide panel
   */
  hide(): void {
    this.isVisible = false;
    this.currentBody = null;
    this.container.isVisible = false;
    Logger.info('DetailPanel', 'Hidden');
  }

  /**
   * Check if visible
   */
  getIsVisible(): boolean {
    return this.isVisible;
  }

  /**
   * Get currently displayed body
   */
  getCurrentBody(): CelestialBody | null {
    return this.currentBody;
  }

  /**
   * Format celestial body type
   */
  private formatType(type: string): string {
    switch (type) {
      case 'star': return 'Star';
      case 'planet': return 'Planet';
      case 'moon': return 'Moon';
      case 'terrestrial': return 'Terrestrial Planet';
      case 'gas_giant': return 'Gas Giant';
      case 'ice_giant': return 'Ice Giant';
      default: return type;
    }
  }

  /**
   * Format numbers with thousand separators
   */
  private formatNumber(num: number): string {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  /**
   * Format very large numbers (millions/billions)
   */
  private formatLargeNumber(num: number): string {
    if (num >= 1_000_000) {
      return `${(num / 1_000_000).toFixed(2)} million`;
    } else if (num >= 1_000) {
      return `${(num / 1_000).toFixed(1)}K`;
    }
    return this.formatNumber(Math.round(num));
  }

  /**
   * Dispose panel
   */
  dispose(): void {
    this.container.dispose();
    this.advancedTexture.dispose();
    Logger.info('DetailPanel', 'Disposed');
  }
}

