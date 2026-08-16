/**
 * Planet - A planet orbiting the sun
 */

import { CelestialBody, CelestialBodyType } from './CelestialBody';
import { Color } from '../config/AppConfig';
import { Moon } from './Moon';

export class Planet extends CelestialBody {
  public readonly hasAtmosphere: boolean;
  public readonly atmosphereColor?: Color;
  public readonly hasRings: boolean;
  public readonly ringInnerRadius?: number;
  public readonly ringOuterRadius?: number;
  public readonly moons: Moon[] = [];

  constructor(
    name: string,
    diameter: number,
    color: Color,
    parent: CelestialBody,
    hasAtmosphere = false,
    atmosphereColor?: Color,
    hasRings = false,
    ringInnerRadius?: number,
    ringOuterRadius?: number
  ) {
    super(name, CelestialBodyType.PLANET, diameter, color, parent);
    this.hasAtmosphere = hasAtmosphere;
    this.atmosphereColor = atmosphereColor;
    this.hasRings = hasRings;
    this.ringInnerRadius = ringInnerRadius;
    this.ringOuterRadius = ringOuterRadius;
  }

  /**
   * Add a moon to this planet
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
   * Dispose planet and all its moons
   */
  dispose(): void {
    this.moons.forEach(moon => moon.dispose());
    this.moons.length = 0;
    super.dispose();
  }
}



