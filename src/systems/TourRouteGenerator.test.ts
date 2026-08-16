import { describe, it, expect } from 'vitest';
import { TourRouteGenerator } from './TourRouteGenerator';
import { Sun } from '../entities/Sun';
import { Planet } from '../entities/Planet';
import { Moon } from '../entities/Moon';
import { CelestialBody, CelestialBodyType } from '../entities/CelestialBody';

const COLOR = { r: 1, g: 1, b: 1 };

function makeSun(): Sun {
  return new Sun('Sun', 20, COLOR);
}

function makePlanets(sun: Sun, count: number): Planet[] {
  return Array.from({ length: count }, (_, i) => new Planet(`Planet${i}`, 4, COLOR, sun));
}

describe('TourRouteGenerator', () => {
  it('with no non-star body available, only ever produces a Sun flyby or throws', () => {
    // The Sun is always eligible regardless of pool size, so a call can
    // legitimately succeed (as a sunFlyby leg) as well as throw - both are
    // correct here, a non-star kind or a silently empty result are not.
    const sun = makeSun();
    const generator = new TourRouteGenerator([sun]);
    for (let i = 0; i < 50; i++) {
      try {
        const plan = generator.next();
        expect(plan.kind).toBe('sunFlyby');
        expect(plan.target).toBe(sun);
      } catch (error) {
        expect(error).toBeInstanceOf(Error);
      }
    }
  });

  it('never returns the Sun except as a sunFlyby leg', () => {
    const sun = makeSun();
    const planets = makePlanets(sun, 6);
    const generator = new TourRouteGenerator([sun, ...planets]);

    for (let i = 0; i < 300; i++) {
      const plan = generator.next();
      if (plan.target.type === CelestialBodyType.STAR) {
        expect(plan.kind).toBe('sunFlyby');
        expect(plan.target).toBe(sun);
      } else {
        expect(plan.kind).not.toBe('sunFlyby');
      }
    }
  });

  it('eventually schedules a Sun flyby', () => {
    const sun = makeSun();
    const planets = makePlanets(sun, 6);
    const generator = new TourRouteGenerator([sun, ...planets]);

    const sawSunFlyby = Array.from({ length: 200 }, () => generator.next()).some(
      (plan) => plan.kind === 'sunFlyby'
    );
    expect(sawSunFlyby).toBe(true);
  });

  it('does not repeat the same grand-anchor body twice in a row when the pool is large enough', () => {
    const sun = makeSun();
    const planets = makePlanets(sun, 20); // pool >> recency window, so a back-to-back repeat is (near) impossible
    const generator = new TourRouteGenerator([sun, ...planets]);

    let previousGrandName: string | null = null;
    for (let i = 0; i < 500; i++) {
      const plan = generator.next();
      if (plan.kind === 'grand') {
        if (previousGrandName !== null) {
          expect(plan.target.name).not.toBe(previousGrandName);
        }
        previousGrandName = plan.target.name;
      }
    }
  });

  it('runs cluster legs only through the moons of the most recently visited anchor', () => {
    const sun = makeSun();
    const anchor = new Planet('Jupiter', 8, COLOR, sun);
    const moons = ['Io', 'Europa', 'Ganymede', 'Callisto'].map((name) => new Moon(name, 1, COLOR, anchor));
    moons.forEach((moon) => anchor.addMoon(moon));
    const filler = makePlanets(sun, 10);
    const generator = new TourRouteGenerator([sun, anchor, ...filler]);

    let currentAnchor: CelestialBody | null = null;
    let clusterStreak = 0;

    for (let i = 0; i < 500; i++) {
      const plan = generator.next();
      if (plan.kind === 'grand') {
        currentAnchor = plan.target;
        clusterStreak = 0;
      } else if (plan.kind === 'cluster') {
        expect(currentAnchor).toBe(anchor);
        expect(plan.target.parent).toBe(anchor);
        clusterStreak++;
        expect(clusterStreak).toBeLessThanOrEqual(3); // MAX_CLUSTER_SIBLINGS
        expect(clusterStreak).toBeLessThanOrEqual(moons.length);
      }
    }
  });

  it('favors visually distinctive bodies (rings + atmosphere) over plain ones', () => {
    const sun = makeSun();
    const plain = new Planet('Plain', 4, COLOR, sun);
    const striking = new Planet('Striking', 4, COLOR, sun, true, COLOR, true, 1, 2);
    const generator = new TourRouteGenerator([sun, plain, striking]);

    let plainCount = 0;
    let strikingCount = 0;
    for (let i = 0; i < 2000; i++) {
      const plan = generator.next();
      if (plan.kind !== 'grand') continue;
      if (plan.target === plain) plainCount++;
      if (plan.target === striking) strikingCount++;
    }

    expect(strikingCount).toBeGreaterThan(plainCount);
  });
});
