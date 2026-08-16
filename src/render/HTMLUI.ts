/**
 * HTMLUI - Clean HTML-based UI system (replaces Babylon.js GUI)
 */

import { Logger } from '../core/Logger';
import { CelestialBody } from '../entities/CelestialBody';
import { TravelTarget } from '../entities/TravelTargetIndex';
import { CelestialBodyData } from '../config/AppConfig';

const TOUR_CAPTION_VISIBLE_MS = 4000;
// Safety-net only: normal dismissal happens via an explicit hideScienceFact()
// call ~2s before the Cinematic Tour leg ends (CinematicTourSystem's
// onLegEnding callback, wired in app.ts). This fallback timer just prevents
// the card from ever getting stuck on screen if that signal doesn't fire
// for some reason - set well beyond the longest configured leg duration
// (cinematic-tour-config.json's grand/sunFlyby legs cap at 27s).
const SCIENCE_FACT_FALLBACK_HIDE_MS = 40000;

export class HTMLUI {
  private detailPanel: HTMLElement;
  private detailTitle: HTMLElement;
  private detailContent: HTMLElement;
  private labelsContainer: HTMLElement;
  private cameraHint: HTMLElement;
  private detailHint: HTMLElement;
  private travelSelect: HTMLSelectElement;
  private onTravelSelect: ((name: string) => void) | null = null;
  private tourToggleButton: HTMLButtonElement;
  private onTourToggle: (() => void) | null = null;
  private tourCaption: HTMLElement;
  private tourCaptionHideTimer: number | null = null;
  private factsToggleButton: HTMLButtonElement;
  private onFactsToggle: (() => void) | null = null;
  private scienceFactCard: HTMLElement;
  private scienceFactText: HTMLElement;
  private scienceFactHideTimer: number | null = null;
  private labels: Map<string, HTMLElement> = new Map();
  private bodyDataMap: Map<string, CelestialBodyData> = new Map();

  // Status elements
  private fpsElement: HTMLElement;
  private orbitsStatus: HTMLElement;
  private shapesStatus: HTMLElement;
  private labelsStatus: HTMLElement;
  private cameraStatus: HTMLElement;
  private camControlsElement: HTMLElement;
  private camSpeedElement: HTMLElement;
  private timeScaleElement: HTMLElement;
  private planetsCountElement: HTMLElement;
  private dwarfPlanetsCountElement: HTMLElement;
  private moonsCountElement: HTMLElement;

  constructor() {
    // Get HUD elements
    this.fpsElement = document.getElementById('fps')!;
    this.orbitsStatus = document.getElementById('orbits-status')!;
    this.shapesStatus = document.getElementById('shapes-status')!;
    this.labelsStatus = document.getElementById('labels-status')!;
    this.cameraStatus = document.getElementById('camera-status')!;
    this.camControlsElement = document.getElementById('cam-controls')!;
    this.camSpeedElement = document.getElementById('cam-speed')!;
    this.timeScaleElement = document.getElementById('time-scale')!;
    this.planetsCountElement = document.getElementById('planets-count')!;
    this.dwarfPlanetsCountElement = document.getElementById('dwarf-planets-count')!;
    this.moonsCountElement = document.getElementById('moons-count')!;

    // Get detail panel elements
    this.detailPanel = document.getElementById('detailPanel')!;
    this.detailTitle = document.getElementById('detail-title')!;
    this.detailContent = document.getElementById('detail-content')!;

    // Get labels container
    this.labelsContainer = document.getElementById('labels-container')!;

    // Get camera hint
    this.cameraHint = document.getElementById('cameraHint')!;

    // Get detail hint
    this.detailHint = document.getElementById('detailHint')!;

    // Get "Travel to" dropdown and wire its change event once
    this.travelSelect = document.getElementById('travel-select') as HTMLSelectElement;
    this.travelSelect.addEventListener('change', () => {
      const selectedName = this.travelSelect.value;
      if (!selectedName) return;

      this.onTravelSelect?.(selectedName);

      // Reset to the placeholder so picking the same target again later
      // still fires a 'change' event.
      this.travelSelect.value = '';
    });

    // Get "Cinematic Tour" toggle button and caption overlay, wire the click once
    this.tourToggleButton = document.getElementById('tour-toggle') as HTMLButtonElement;
    this.tourToggleButton.addEventListener('click', () => this.onTourToggle?.());
    this.tourCaption = document.getElementById('tourCaption')!;

    // Get "Science Facts" toggle button and fact card overlay, wire the click once
    this.factsToggleButton = document.getElementById('facts-toggle') as HTMLButtonElement;
    this.factsToggleButton.addEventListener('click', () => this.onFactsToggle?.());
    this.scienceFactCard = document.getElementById('scienceFactCard')!;
    this.scienceFactText = document.getElementById('science-fact-text')!;

    Logger.info('HTMLUI', 'Initialized with native HTML elements');
  }

  /**
   * Populate the "Travel to" dropdown. Targets are expected to already be
   * alphabetically sorted (TravelTargetIndex does this once at startup) -
   * this just renders them, in one batched DOM update.
   */
  populateTravelTargets(targets: readonly TravelTarget[]): void {
    const fragment = document.createDocumentFragment();
    for (const target of targets) {
      const option = document.createElement('option');
      option.value = target.name;
      option.textContent = target.displayLabel;
      fragment.appendChild(option);
    }
    this.travelSelect.appendChild(fragment);
    Logger.info('HTMLUI', `Populated travel dropdown with ${targets.length} targets`);
  }

  /**
   * Set the callback fired when the user picks a body from the "Travel to" dropdown.
   */
  setTravelSelectCallback(callback: (name: string) => void): void {
    this.onTravelSelect = callback;
  }

  /**
   * Set the callback fired when the user clicks the "Cinematic Tour" button
   * (or presses its hotkey). The callback is responsible for toggling the
   * tour system and calling back into `updateTourButtonState`.
   */
  setTourToggleCallback(callback: () => void): void {
    this.onTourToggle = callback;
  }

  /**
   * Reflect whether the cinematic tour is currently running in the toggle
   * button's label/style.
   */
  updateTourButtonState(active: boolean): void {
    this.tourToggleButton.textContent = active ? '⏹ Stop Tour (T)' : '🎬 Cinematic Tour (T)';
    this.tourToggleButton.classList.toggle('active', active);
  }

  /**
   * Show a brief, auto-fading caption naming the body currently being
   * passed during the cinematic tour. Resets its own hide timer on every
   * call, so back-to-back captions never overlap.
   */
  showTourCaption(text: string): void {
    this.tourCaption.textContent = text;
    this.tourCaption.classList.add('visible');

    if (this.tourCaptionHideTimer !== null) {
      window.clearTimeout(this.tourCaptionHideTimer);
    }
    this.tourCaptionHideTimer = window.setTimeout(() => {
      this.tourCaption.classList.remove('visible');
      this.tourCaptionHideTimer = null;
    }, TOUR_CAPTION_VISIBLE_MS);
  }

  /**
   * Set the callback fired when the user clicks the "Science Facts" toggle
   * button (or presses its hotkey). The callback is responsible for
   * flipping the feature's on/off state and calling back into
   * `updateFactsButtonState`.
   */
  setFactsToggleCallback(callback: () => void): void {
    this.onFactsToggle = callback;
  }

  /**
   * Reflect whether the Cinematic Tour "science facts" card is currently
   * enabled in the toggle button's label/style.
   */
  updateFactsButtonState(active: boolean): void {
    this.factsToggleButton.textContent = active ? '🔬 Science Facts: ON (F)' : '🔬 Science Facts: OFF (F)';
    this.factsToggleButton.classList.toggle('active', active);
  }

  /**
   * Show a "Did you know?" science-fact card for the body currently being
   * passed during the Cinematic Tour. Normally dismissed explicitly via
   * hideScienceFact() shortly before the tour leg ends (see app.ts's
   * handleTourLegEnding); this only arms the long fallback timer as a
   * safety net. Resets that timer on every call (mirrors showTourCaption),
   * so back-to-back facts across consecutive tour legs never overlap.
   */
  showScienceFact(text: string): void {
    this.scienceFactText.textContent = text;
    this.scienceFactCard.classList.add('visible');

    if (this.scienceFactHideTimer !== null) {
      window.clearTimeout(this.scienceFactHideTimer);
    }
    this.scienceFactHideTimer = window.setTimeout(() => {
      this.scienceFactCard.classList.remove('visible');
      this.scienceFactHideTimer = null;
    }, SCIENCE_FACT_FALLBACK_HIDE_MS);
  }

  /**
   * Hide the science-fact card immediately - the normal dismissal path
   * (~2s before a Cinematic Tour leg ends), and also used when the feature
   * is toggled off or the tour stops.
   */
  hideScienceFact(): void {
    this.scienceFactCard.classList.remove('visible');
    if (this.scienceFactHideTimer !== null) {
      window.clearTimeout(this.scienceFactHideTimer);
      this.scienceFactHideTimer = null;
    }
  }

  /**
   * Set body data map for accessing extended attributes
   */
  setBodyDataMap(bodyDataMap: Map<string, CelestialBodyData>): void {
    this.bodyDataMap = bodyDataMap;
    Logger.info('HTMLUI', `Body data map set with ${bodyDataMap.size} entries`);
  }

  /**
   * Update HUD status
   */
  updateHUD(state: {
    fps?: number;
    orbits?: boolean;
    shapes?: boolean;
    labels?: boolean;
    camera?: boolean;
    camControls?: string;
    camSpeed?: string;
    timeScale?: number;
    planetsCount?: number;
    dwarfPlanetsCount?: number;
    moonsCount?: number;
  }): void {
    if (state.fps !== undefined) {
      this.fpsElement.textContent = Math.round(state.fps).toString();
    }

    if (state.orbits !== undefined) {
      this.orbitsStatus.textContent = state.orbits ? 'ON' : 'OFF';
      this.orbitsStatus.className = state.orbits ? 'stat-value on' : 'stat-value off';
    }

    if (state.shapes !== undefined) {
      this.shapesStatus.textContent = state.shapes ? 'ON' : 'OFF';
      this.shapesStatus.className = state.shapes ? 'stat-value on' : 'stat-value off';
    }

    if (state.labels !== undefined) {
      this.labelsStatus.textContent = state.labels ? 'ON' : 'OFF';
      this.labelsStatus.className = state.labels ? 'stat-value on' : 'stat-value off';
    }

    if (state.camera !== undefined) {
      this.cameraStatus.textContent = state.camera ? 'ON' : 'OFF';
      this.cameraStatus.className = state.camera ? 'stat-value on' : 'stat-value off';
      // Hint is only useful while camera mode is off (it tells you how to turn it on)
      this.cameraHint.classList.toggle('hidden', state.camera);
    }

    if (state.camControls !== undefined) {
      this.camControlsElement.textContent = state.camControls;
    }

    if (state.camSpeed !== undefined) {
      const speedText = typeof state.camSpeed === 'string' ? state.camSpeed : `${state.camSpeed}`;
      this.camSpeedElement.textContent = `Q, E (${speedText})`;
    }

    if (state.timeScale !== undefined) {
      const daysPerSecond = (state.timeScale / 86400).toFixed(1);
      this.timeScaleElement.textContent = `${daysPerSecond}d/s`;
    }

    if (state.planetsCount !== undefined) {
      this.planetsCountElement.textContent = state.planetsCount.toString();
    }

    if (state.dwarfPlanetsCount !== undefined) {
      this.dwarfPlanetsCountElement.textContent = state.dwarfPlanetsCount.toString();
    }

    if (state.moonsCount !== undefined) {
      this.moonsCountElement.textContent = state.moonsCount.toString();
    }
  }

  /**
   * Show detail panel for a celestial body
   */
  showDetailPanel(body: CelestialBody): void {
    this.detailTitle.textContent = body.name;

    // Get extended body data if available
    const bodyData = this.bodyDataMap.get(body.name);

    const details: string[] = [];

    // Type section
    details.push(`<div class="section">`);
    const typeDescription = bodyData?.type_description || this.getBodyType(body);
    details.push(`  <div class="detail-row">`);
    details.push(`    <span class="detail-label">Type:</span>`);
    details.push(`    <span class="detail-value">${typeDescription}</span>`);
    details.push(`  </div>`);
    
    // Discovery year if available
    if (bodyData?.discovery_year) {
      details.push(`  <div class="detail-row">`);
      details.push(`    <span class="detail-label">Discovery:</span>`);
      details.push(`    <span class="detail-value">${bodyData.discovery_year}</span>`);
      details.push(`  </div>`);
    }
    details.push(`</div>`);

    // Physical Properties section
    details.push(`<div class="section">`);
    details.push(`  <div class="section-title">Physical Properties</div>`);
    
    // Diameter - use from bodyData if available (more accurate), otherwise reverse scale
    let diameterKm: number;
    if (bodyData?.diameter_km) {
      // Use original value from data (most accurate)
      diameterKm = Math.round(bodyData.diameter_km);
    } else {
      // Fallback: reverse scale (less accurate, especially for small bodies with min diameter)
      // This assumes sizeScale = 0.0001, but may be inaccurate for bodies with min diameter constraints
      diameterKm = Math.round(body.diameter / 0.0001);
    }
    details.push(`  <div class="detail-row">`);
    details.push(`    <span class="detail-label">Diameter:</span>`);
    details.push(`    <span class="detail-value">${this.formatNumber(diameterKm)} km</span>`);
    details.push(`  </div>`);
    
    // Diameter factor (if available and not Earth/Sun)
    if (bodyData?.diameter_km_factor_compared_to_earth && body.name !== 'Earth' && body.name !== 'Sun') {
      details.push(`  <div class="detail-row">`);
      details.push(`    <span class="detail-label">Diameter (vs Earth):</span>`);
      details.push(`    <span class="detail-value">${(bodyData.diameter_km_factor_compared_to_earth * 100).toFixed(1)}%</span>`);
      details.push(`  </div>`);
    }
    
    // Mass if available
    if (bodyData?.mass_kg) {
      details.push(`  <div class="detail-row">`);
      details.push(`    <span class="detail-label">Mass:</span>`);
      details.push(`    <span class="detail-value">${this.formatScientific(bodyData.mass_kg)} kg</span>`);
      details.push(`  </div>`);
    }
    
    // Mass factor (if available and not Earth/Sun)
    if (bodyData?.mass_kg_factor_compared_to_earth && body.name !== 'Earth' && body.name !== 'Sun') {
      details.push(`  <div class="detail-row">`);
      details.push(`    <span class="detail-label">Mass (vs Earth):</span>`);
      details.push(`    <span class="detail-value">${(bodyData.mass_kg_factor_compared_to_earth * 100).toFixed(2)}%</span>`);
      details.push(`  </div>`);
    }
    
    // Density
    if (bodyData?.density_kg_m3) {
      details.push(`  <div class="detail-row">`);
      details.push(`    <span class="detail-label">Density:</span>`);
      details.push(`    <span class="detail-value">${this.formatNumber(Math.round(bodyData.density_kg_m3))} kg/m³</span>`);
      details.push(`  </div>`);
    }
    
    // Density factor (if available and not Earth/Sun)
    if (bodyData?.density_kg_m3_factor_compared_to_earth && body.name !== 'Earth' && body.name !== 'Sun') {
      details.push(`  <div class="detail-row">`);
      details.push(`    <span class="detail-label">Density (vs Earth):</span>`);
      details.push(`    <span class="detail-value">${(bodyData.density_kg_m3_factor_compared_to_earth * 100).toFixed(1)}%</span>`);
      details.push(`  </div>`);
    }
    
    // Gravity
    if (bodyData?.gravity !== undefined) {
      details.push(`  <div class="detail-row">`);
      details.push(`    <span class="detail-label">Gravity:</span>`);
      details.push(`    <span class="detail-value">${bodyData.gravity.toFixed(2)} m/s²</span>`);
      details.push(`  </div>`);
    }
    
    // Gravity factor (if available and not Earth/Sun)
    if (bodyData?.gravity_factor_compared_to_earth !== undefined && body.name !== 'Earth' && body.name !== 'Sun') {
      details.push(`  <div class="detail-row">`);
      details.push(`    <span class="detail-label">Gravity (vs Earth):</span>`);
      details.push(`    <span class="detail-value">${(bodyData.gravity_factor_compared_to_earth * 100).toFixed(1)}%</span>`);
      details.push(`  </div>`);
    }
    
    // Magnetic field
    if (bodyData?.magnetic_field !== undefined) {
      details.push(`  <div class="detail-row">`);
      details.push(`    <span class="detail-label">Magnetic Field:</span>`);
      details.push(`    <span class="detail-value">${bodyData.magnetic_field ? 'Yes' : 'No'}</span>`);
      details.push(`  </div>`);
    }
    
    details.push(`</div>`);
    
    // Atmospheric Properties section
    if (bodyData?.atmospheric_composition || bodyData?.temperature_spectrum_kelvin || bodyData?.temperature_spectrum_degree) {
      details.push(`<div class="section">`);
      details.push(`  <div class="section-title">Atmospheric Properties</div>`);
      
      if (bodyData.atmospheric_composition) {
        details.push(`  <div class="detail-row">`);
        details.push(`    <span class="detail-label">Composition:</span>`);
        details.push(`    <span class="detail-value">${bodyData.atmospheric_composition}</span>`);
        details.push(`  </div>`);
      }
      
      if (bodyData.temperature_spectrum_kelvin) {
        details.push(`  <div class="detail-row">`);
        details.push(`    <span class="detail-label">Temperature:</span>`);
        details.push(`    <span class="detail-value">${bodyData.temperature_spectrum_kelvin}</span>`);
        details.push(`  </div>`);
      }
      
      if (bodyData.temperature_spectrum_degree) {
        details.push(`  <div class="detail-row">`);
        details.push(`    <span class="detail-label">Temperature:</span>`);
        details.push(`    <span class="detail-value">${bodyData.temperature_spectrum_degree}</span>`);
        details.push(`  </div>`);
      }
      
      details.push(`</div>`);
    }

    // Orbital data
    if (body.orbitalData) {
      details.push(`<div class="section">`);
      details.push(`  <div class="section-title">Orbital Data</div>`);
      
      if (body.parent) {
        details.push(`  <div class="detail-row">`);
        details.push(`    <span class="detail-label">Parent:</span>`);
        details.push(`    <span class="detail-value">${body.parent.name}</span>`);
        details.push(`  </div>`);
      }

      const orbitKm = Math.round(body.orbitalData.orbitRadius / 0.0001);
      if (orbitKm > 0) {
        details.push(`  <div class="detail-row">`);
        details.push(`    <span class="detail-label">Orbit Radius:</span>`);
        details.push(`    <span class="detail-value">${this.formatLargeNumber(orbitKm)} km</span>`);
        details.push(`  </div>`);
      }
      
      // Distance factor (only for planets/dwarf planets, not moons)
      if (bodyData?.distance_from_sun_km_factor_compared_to_earth && body.parent?.name === 'Sun') {
        details.push(`  <div class="detail-row">`);
        details.push(`    <span class="detail-label">Distance (vs Earth):</span>`);
        details.push(`    <span class="detail-value">${(bodyData.distance_from_sun_km_factor_compared_to_earth * 100).toFixed(1)}%</span>`);
        details.push(`  </div>`);
      }

      if (body.orbitalData.angularVelocity > 0) {
        const periodSeconds = (2 * Math.PI) / body.orbitalData.angularVelocity;
        const periodDays = periodSeconds / 86400;
        let periodText = '';
        if (periodDays < 1) {
          periodText = `${(periodDays * 24).toFixed(1)} hours`;
        } else if (periodDays < 365) {
          periodText = `${periodDays.toFixed(1)} days`;
        } else {
          periodText = `${(periodDays / 365.25).toFixed(1)} years`;
        }
        details.push(`  <div class="detail-row">`);
        details.push(`    <span class="detail-label">Period:</span>`);
        details.push(`    <span class="detail-value">${periodText}</span>`);
        details.push(`  </div>`);
      }

      details.push(`</div>`);
    }

    // Rotation data
    if (body.rotationData && body.rotationData.period > 0) {
      details.push(`<div class="section">`);
      details.push(`  <div class="section-title">Rotation</div>`);
      const rotationHours = body.rotationData.period / 3600;
      const rotationText = rotationHours < 48 
        ? `${rotationHours.toFixed(1)} hours`
        : `${(rotationHours / 24).toFixed(1)} days`;
      details.push(`  <div class="detail-row">`);
      details.push(`    <span class="detail-label">Period:</span>`);
      details.push(`    <span class="detail-value">${rotationText}</span>`);
      details.push(`  </div>`);
      details.push(`</div>`);
    }

    // Current position
    const pos = body.getWorldPosition();
    details.push(`<div class="section">`);
    details.push(`  <div class="section-title">Current Position</div>`);
    details.push(`  <div class="detail-row">`);
    details.push(`    <span class="detail-label">X:</span>`);
    details.push(`    <span class="detail-value">${pos.x.toFixed(1)} units</span>`);
    details.push(`  </div>`);
    details.push(`  <div class="detail-row">`);
    details.push(`    <span class="detail-label">Y:</span>`);
    details.push(`    <span class="detail-value">${pos.y.toFixed(1)} units</span>`);
    details.push(`  </div>`);
    details.push(`  <div class="detail-row">`);
    details.push(`    <span class="detail-label">Z:</span>`);
    details.push(`    <span class="detail-value">${pos.z.toFixed(1)} units</span>`);
    details.push(`  </div>`);
    details.push(`</div>`);

    this.detailContent.innerHTML = details.join('\n');
    this.detailPanel.classList.add('visible');
    this.detailHint.classList.add('hidden');

    Logger.info('HTMLUI', `Showing detail panel for ${body.name}`);
  }

  /**
   * Hide detail panel
   */
  hideDetailPanel(): void {
    this.detailPanel.classList.remove('visible');
    this.detailHint.classList.remove('hidden');
    Logger.info('HTMLUI', 'Hiding detail panel');
  }

  /**
   * Return whether the detail panel is currently visible
   */
  isDetailPanelVisible(): boolean {
    return this.detailPanel.classList.contains('visible');
  }

  /**
   * Create or update a label for a celestial body
   */
  updateLabel(body: CelestialBody, screenX: number, screenY: number, visible: boolean): void {
    let label = this.labels.get(body.name);

    if (!label) {
      // Create new label
      // Get diameter from bodyData if available (more accurate), otherwise reverse scale
      const bodyData = this.bodyDataMap.get(body.name);
      let diameterKm: number;
      if (bodyData?.diameter_km) {
        diameterKm = Math.round(bodyData.diameter_km);
      } else {
        // Fallback: reverse scale (may be inaccurate for small bodies)
        diameterKm = Math.round(body.diameter / 0.0001);
      }
      
      label = document.createElement('div');
      label.className = 'celestial-label';
      label.innerHTML = `
        <div class="name">${body.name}</div>
        <div class="info">Ø ${this.formatNumber(diameterKm)} km</div>
      `;
      this.labelsContainer.appendChild(label);
      this.labels.set(body.name, label);
    }

    // Update position
    label.style.left = `${screenX + 10}px`;
    label.style.top = `${screenY - 10}px`;

    // Update visibility
    if (visible) {
      label.classList.add('visible');
    } else {
      label.classList.remove('visible');
    }
  }

  /**
   * Hide all labels
   */
  hideAllLabels(): void {
    for (const label of this.labels.values()) {
      label.classList.remove('visible');
    }
  }

  /**
   * Get body type string
   */
  private getBodyType(body: CelestialBody): string {
    if (body.name === 'Sun') return 'Star';
    if (body.parent?.name === 'Sun') {
      if (body.diameter > 10) return 'Gas Giant';
      return 'Rocky Planet';
    }
    return 'Moon';
  }

  /**
   * Format number with thousand separators
   */
  private formatNumber(num: number): string {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  /**
   * Format large numbers (millions/billions)
   */
  private formatLargeNumber(num: number): string {
    if (num >= 1000000000) {
      return `${(num / 1000000000).toFixed(1)} billion`;
    } else if (num >= 1000000) {
      return `${(num / 1000000).toFixed(1)} million`;
    } else {
      return this.formatNumber(num);
    }
  }

  /**
   * Format scientific notation for very large numbers
   */
  private formatScientific(num: number): string {
    if (num >= 1e24) {
      return `${(num / 1e24).toFixed(2)}×10²⁴`;
    } else if (num >= 1e21) {
      return `${(num / 1e21).toFixed(2)}×10²¹`;
    } else if (num >= 1e18) {
      return `${(num / 1e18).toFixed(2)}×10¹⁸`;
    } else if (num >= 1e15) {
      return `${(num / 1e15).toFixed(2)}×10¹⁵`;
    } else {
      return num.toExponential(2);
    }
  }

  /**
   * Dispose (cleanup)
   */
  dispose(): void {
    // Clear labels
    for (const label of this.labels.values()) {
      label.remove();
    }
    this.labels.clear();

    if (this.tourCaptionHideTimer !== null) {
      window.clearTimeout(this.tourCaptionHideTimer);
      this.tourCaptionHideTimer = null;
    }

    if (this.scienceFactHideTimer !== null) {
      window.clearTimeout(this.scienceFactHideTimer);
      this.scienceFactHideTimer = null;
    }

    Logger.info('HTMLUI', 'Disposed');
  }
}

