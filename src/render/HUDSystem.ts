/**
 * HUDSystem - Heads-Up Display for system status
 */

import { Scene } from '@babylonjs/core';
import { AdvancedDynamicTexture, Rectangle, TextBlock, Control, StackPanel } from '@babylonjs/gui';
import { Logger } from '../core/Logger';

interface HUDState {
  orbits: boolean;
  shapes: boolean;
  labels: boolean;
  camera: boolean;
  timeScale: number;
  fps: number;
}

export class HUDSystem {
  private advancedTexture: AdvancedDynamicTexture;
  private panel: StackPanel;
  private statusText: TextBlock;
  private state: HUDState = {
    orbits: true,
    shapes: true,
    labels: true,
    camera: false,
    timeScale: 86400,
    fps: 0,
  };

  constructor(_scene: Scene) {
    // Create fullscreen GUI for HUD
    this.advancedTexture = AdvancedDynamicTexture.CreateFullscreenUI('HUD');

    // Create container panel
    this.panel = new StackPanel();
    this.panel.width = '250px';
    this.panel.height = '180px';
    this.panel.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_LEFT;
    this.panel.verticalAlignment = Control.VERTICAL_ALIGNMENT_TOP;
    this.panel.top = '10px';
    this.panel.left = '10px';
    this.panel.isVertical = true;
    this.panel.spacing = 0;

    // Create background
    const background = new Rectangle();
    background.width = '250px';
    background.height = '180px';
    background.cornerRadius = 8;
    background.color = 'white';
    background.thickness = 1;
    background.background = 'rgba(0, 0, 0, 0.6)';
    background.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_LEFT;
    background.verticalAlignment = Control.VERTICAL_ALIGNMENT_TOP;
    background.top = '10px';
    background.left = '10px';

    // Create status text
    this.statusText = new TextBlock();
    this.statusText.color = 'white';
    this.statusText.fontSize = 12;
    this.statusText.textHorizontalAlignment = Control.HORIZONTAL_ALIGNMENT_LEFT;
    this.statusText.textVerticalAlignment = Control.VERTICAL_ALIGNMENT_TOP;
    this.statusText.paddingLeft = '12px';
    this.statusText.paddingTop = '12px';
    this.statusText.paddingRight = '12px';
    this.statusText.textWrapping = true;
    this.statusText.resizeToFit = true;

    this.panel.addControl(this.statusText);
    this.advancedTexture.addControl(background);
    this.advancedTexture.addControl(this.panel);

    this.updateDisplay();
    Logger.info('HUDSystem', 'Initialized');
  }

  /**
   * Update HUD display
   */
  private updateDisplay(): void {
    const { orbits, shapes, labels, camera, timeScale, fps } = this.state;

    const lines = [
      `FPS: ${fps}`,
      '',
      `[1] Orbits: ${orbits ? 'ON' : 'OFF'}`,
      `[2] Shapes: ${shapes ? 'ON' : 'OFF'}`,
      `[3] Labels: ${labels ? 'ON' : 'OFF'}`,
      `[C] Camera: ${camera ? 'ON' : 'OFF'}`,
      '',
      `Time: ${this.formatTimeScale(timeScale)}`,
      '',
      camera ? `WASD + Mouse` : `Hover to inspect`,
    ];

    this.statusText.text = lines.join('\n');
  }

  /**
   * Format time scale for display
   */
  private formatTimeScale(scale: number): string {
    const earthDaysPerSecond = scale / 86400;
    return `${earthDaysPerSecond.toFixed(1)}d/s`;
  }

  /**
   * Update state and refresh display
   */
  setState(updates: Partial<HUDState>): void {
    this.state = { ...this.state, ...updates };
    this.updateDisplay();
  }

  /**
   * Get current state
   */
  getState(): Readonly<HUDState> {
    return { ...this.state };
  }

  /**
   * Toggle a boolean state
   */
  toggle(key: 'orbits' | 'shapes' | 'labels' | 'camera'): boolean {
    this.state[key] = !this.state[key];
    this.updateDisplay();
    return this.state[key];
  }

  /**
   * Update FPS
   */
  updateFPS(fps: number): void {
    this.state.fps = Math.round(fps);
    this.updateDisplay();
  }

  /**
   * Update time scale
   */
  updateTimeScale(scale: number): void {
    this.state.timeScale = scale;
    this.updateDisplay();
  }

  /**
   * Get the shared AdvancedDynamicTexture for other GUI systems
   */
  getTexture(): AdvancedDynamicTexture {
    return this.advancedTexture;
  }

  /**
   * Dispose HUD system
   */
  dispose(): void {
    this.advancedTexture.dispose();
    Logger.info('HUDSystem', 'Disposed');
  }
}

