/**
 * Sun - The star at the center of the solar system
 */

import { CelestialBody, CelestialBodyType } from './CelestialBody';
import { Color } from '../config/AppConfig';

export class Sun extends CelestialBody {
  public readonly luminosity: number;
  public readonly emissive: boolean = true;

  constructor(
    name: string,
    diameter: number,
    color: Color,
    luminosity = 1.0
  ) {
    super(name, CelestialBodyType.STAR, diameter, color, null);
    this.luminosity = luminosity;
    
    // Sun doesn't orbit, it's at the center
    this.position.set(0, 0, 0);
  }

  // Override to prevent orbital updates for the sun
  updateOrbitalPosition(_time: number): void {
    // Sun stays at origin
    this.position.set(0, 0, 0);
    if (this.mesh) {
      this.mesh.position.copyFrom(this.position);
    }
  }
}



