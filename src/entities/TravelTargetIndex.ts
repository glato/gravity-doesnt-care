/**
 * TravelTargetIndex - Alphabetically sorted, name-indexed lookup of all
 * celestial bodies, built once at startup for the "Travel to" dropdown.
 */

import { CelestialBody, CelestialBodyType } from './CelestialBody';

export interface TravelTarget {
  readonly name: string;
  readonly displayLabel: string;
  readonly body: CelestialBody;
}

export class TravelTargetIndex {
  private readonly targets: readonly TravelTarget[];
  private readonly byName: ReadonlyMap<string, TravelTarget>;

  constructor(bodies: readonly CelestialBody[]) {
    const targets = bodies.map((body) => ({
      name: body.name,
      displayLabel: TravelTargetIndex.buildLabel(body),
      body,
    }));
    targets.sort((a, b) => a.name.localeCompare(b.name));

    this.targets = targets;
    this.byName = new Map(targets.map((target) => [target.name, target]));
  }

  /**
   * All targets, alphabetically sorted by name.
   */
  getAll(): readonly TravelTarget[] {
    return this.targets;
  }

  /**
   * O(1) lookup by body name.
   */
  getByName(name: string): TravelTarget | undefined {
    return this.byName.get(name);
  }

  private static buildLabel(body: CelestialBody): string {
    if (body.type === CelestialBodyType.MOON && body.parent) {
      return `${body.name} (${body.parent.name} moon)`;
    }
    return body.name;
  }
}
