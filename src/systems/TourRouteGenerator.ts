/**
 * TourRouteGenerator - Decides the next waypoint for the infinite cinematic
 * tour.
 *
 * Picks a weighted-random "anchor" body (favoring rings/atmosphere/size for
 * visual interest), occasionally follows it with a short "detail cluster"
 * streak through a few of that anchor's moons (slow, lingering hops), and
 * periodically schedules an explicit Sun flyby as a dramatic beat. Recently
 * visited anchors are excluded for a short window so the tour doesn't loop
 * on the same handful of bodies.
 *
 * Pure decision logic - no Babylon Scene/Camera dependency - so it stays
 * independently unit-testable.
 */

import { CelestialBody, CelestialBodyType } from '../entities/CelestialBody';
import { Planet } from '../entities/Planet';
import { DwarfPlanet } from '../entities/DwarfPlanet';
import { Moon } from '../entities/Moon';

export type TourLegKind = 'grand' | 'cluster' | 'sunFlyby';

export interface TourLegPlan {
  readonly target: CelestialBody;
  readonly kind: TourLegKind;
}

const RECENT_HISTORY_SIZE = 5;
const MIN_LEGS_BETWEEN_SUN_FLYBY = 15;
const SUN_FLYBY_CHANCE_PER_LEG = 0.15;
const CLUSTER_START_CHANCE = 0.45;
const MAX_CLUSTER_SIBLINGS = 3;
const MAX_PICK_ATTEMPTS = 8;

export class TourRouteGenerator {
  private readonly pool: readonly CelestialBody[];
  private readonly weights: readonly number[];
  private readonly totalWeight: number;
  private readonly sun: CelestialBody | null;

  private readonly recentNames: string[] = [];
  private legsSinceSunFlyby = MIN_LEGS_BETWEEN_SUN_FLYBY;

  private clusterSiblings: Moon[] = [];
  private clusterIndex = 0;

  constructor(bodies: readonly CelestialBody[]) {
    this.sun = bodies.find((body) => body.type === CelestialBodyType.STAR) ?? null;
    this.pool = bodies.filter((body) => body.type !== CelestialBodyType.STAR);
    this.weights = this.pool.map((body) => TourRouteGenerator.computeWeight(body));
    this.totalWeight = this.weights.reduce((sum, weight) => sum + weight, 0);
  }

  /**
   * Decide the next waypoint. Requires at least one non-star body to have
   * been passed to the constructor.
   */
  next(): TourLegPlan {
    this.legsSinceSunFlyby++;

    if (
      this.sun &&
      this.legsSinceSunFlyby >= MIN_LEGS_BETWEEN_SUN_FLYBY &&
      Math.random() < SUN_FLYBY_CHANCE_PER_LEG
    ) {
      this.legsSinceSunFlyby = 0;
      return { target: this.sun, kind: 'sunFlyby' };
    }

    if (this.clusterIndex < this.clusterSiblings.length) {
      const moon = this.clusterSiblings[this.clusterIndex++];
      this.remember(moon.name);
      return { target: moon, kind: 'cluster' };
    }

    const anchor = this.pickWeighted();
    this.remember(anchor.name);
    this.startClusterIfEligible(anchor);
    return { target: anchor, kind: 'grand' };
  }

  private pickWeighted(): CelestialBody {
    if (this.pool.length === 0) {
      throw new Error('TourRouteGenerator requires at least one non-star body');
    }
    for (let attempt = 0; attempt < MAX_PICK_ATTEMPTS; attempt++) {
      const candidate = this.rollWeighted();
      if (!this.recentNames.includes(candidate.name)) {
        return candidate;
      }
    }
    return this.rollWeighted();
  }

  private rollWeighted(): CelestialBody {
    let roll = Math.random() * this.totalWeight;
    for (let i = 0; i < this.pool.length; i++) {
      roll -= this.weights[i];
      if (roll <= 0) return this.pool[i];
    }
    return this.pool[this.pool.length - 1];
  }

  private remember(name: string): void {
    this.recentNames.push(name);
    if (this.recentNames.length > RECENT_HISTORY_SIZE) {
      this.recentNames.shift();
    }
  }

  private startClusterIfEligible(anchor: CelestialBody): void {
    const moons = TourRouteGenerator.getMoons(anchor);
    if (moons.length > 0 && Math.random() < CLUSTER_START_CHANCE) {
      this.clusterSiblings = TourRouteGenerator.shuffle(moons).slice(
        0,
        Math.min(MAX_CLUSTER_SIBLINGS, moons.length)
      );
    } else {
      this.clusterSiblings = [];
    }
    this.clusterIndex = 0;
  }

  private static getMoons(body: CelestialBody): Moon[] {
    if (body instanceof Planet || body instanceof DwarfPlanet) {
      return body.getMoons();
    }
    return [];
  }

  /**
   * Base weight of 1, boosted for rings/atmosphere/planet status and
   * (capped, log-scaled) size, so a handful of large or visually striking
   * bodies don't completely dominate the selection.
   */
  private static computeWeight(body: CelestialBody): number {
    let weight = 1;
    if (body instanceof Planet) {
      weight += 0.5;
      if (body.hasRings) weight += 1.5;
      if (body.hasAtmosphere) weight += 0.75;
    } else if (body instanceof DwarfPlanet) {
      weight += 0.25;
      if (body.hasAtmosphere) weight += 0.5;
    }
    weight += Math.min(1.5, Math.log10(Math.max(body.getRadius(), 1)) * 0.5);
    return weight;
  }

  private static shuffle<T>(items: readonly T[]): T[] {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }
}
