/**
 * DwarfPlanet - A dwarf planet orbiting the sun
 */

import { CelestialBody, CelestialBodyType } from './CelestialBody';
import { Color } from '../config/AppConfig';
import { Moon } from './Moon';

export class DwarfPlanet extends CelestialBody {
  public readonly hasAtmosphere: boolean;
  public readonly atmosphereColor?: Color;
  public readonly moons: Moon[] = [];

  constructor(
    name: string,
    diameter: number,
    color: Color,
    parent: CelestialBody,
    hasAtmosphere = false,
    atmosphereColor?: Color
  ) {
    super(name, CelestialBodyType.PLANET, diameter, color, parent); // Use PLANET type for compatibility
    this.hasAtmosphere = hasAtmosphere;
    this.atmosphereColor = atmosphereColor;
  }

  /**
   * Add a moon to this dwarf planet
   */
  addMoon(moon: Moon): void {
    this.moons.push(moon);
  }

  /**
   * Get all moons
   */
  getMoons(): Moon[] {
    return [...this.moons];
  }

  /**
   * Dispose dwarf planet and all its moons
   */
  dispose(): void {
    this.moons.forEach(moon => moon.dispose());
    this.moons.length = 0;
    super.dispose();
  }
}

