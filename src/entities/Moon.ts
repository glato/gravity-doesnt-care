/**
 * Moon - A moon orbiting a planet
 */

import { CelestialBody, CelestialBodyType } from './CelestialBody';
import { Color } from '../config/AppConfig';

export class Moon extends CelestialBody {
  constructor(
    name: string,
    diameter: number,
    color: Color,
    parent: CelestialBody
  ) {
    super(name, CelestialBodyType.MOON, diameter, color, parent);
  }
}



