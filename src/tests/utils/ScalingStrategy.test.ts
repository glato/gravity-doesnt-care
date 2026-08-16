/**
 * Unit tests for ScalingStrategy
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { ScalingStrategy } from '../../utils/ScalingStrategy';
import { ScalingConfig } from '../../config/AppConfig';

describe('ScalingStrategy', () => {
  let strategy: ScalingStrategy;
  let config: ScalingConfig;

  beforeEach(() => {
    config = {
      distanceScale: 0.00000002,
      sizeScale: 0.00005,
      timeScale: 864000,
      minPlanetDiameter: 0.3,
      minMoonDiameter: 0.1,
      maxViewDistance: 10000,
    };
    strategy = new ScalingStrategy(config);
  });

  describe('scaleDistance', () => {
    it('should scale distances correctly', () => {
      const distanceKm = 149600000; // Earth's distance from sun
      const scaled = strategy.scaleDistance(distanceKm);
      expect(scaled).toBe(distanceKm * config.distanceScale);
    });

    it('should handle zero distance', () => {
      const scaled = strategy.scaleDistance(0);
      expect(scaled).toBe(0);
    });
  });

  describe('scalePlanetSize', () => {
    it('should scale planet size correctly', () => {
      const diameterKm = 12756; // Earth's diameter
      const scaled = strategy.scalePlanetSize(diameterKm);
      expect(scaled).toBeGreaterThanOrEqual(config.minPlanetDiameter);
    });

    it('should enforce minimum diameter', () => {
      const tinyDiameter = 10;
      const scaled = strategy.scalePlanetSize(tinyDiameter);
      expect(scaled).toBe(config.minPlanetDiameter);
    });

    it('should scale large planets correctly', () => {
      const jupiterDiameter = 142984;
      const scaled = strategy.scalePlanetSize(jupiterDiameter);
      expect(scaled).toBeGreaterThan(config.minPlanetDiameter);
    });
  });

  describe('scaleMoonSize', () => {
    it('should scale moon size correctly', () => {
      const moonDiameter = 3474; // Earth's moon diameter
      const scaled = strategy.scaleMoonSize(moonDiameter);
      expect(scaled).toBeGreaterThanOrEqual(config.minMoonDiameter);
    });

    it('should enforce minimum moon diameter', () => {
      const tinyMoon = 5;
      const scaled = strategy.scaleMoonSize(tinyMoon);
      expect(scaled).toBe(config.minMoonDiameter);
    });
  });

  describe('scaleTime', () => {
    it('should scale time correctly', () => {
      const realSeconds = 1;
      const scaled = strategy.scaleTime(realSeconds);
      expect(scaled).toBe(config.timeScale);
    });

    it('should handle zero time', () => {
      const scaled = strategy.scaleTime(0);
      expect(scaled).toBe(0);
    });
  });

  describe('scaleOrbitalPeriod', () => {
    it('should scale orbital period correctly', () => {
      const periodDays = 365.26; // Earth's orbital period
      const scaled = strategy.scaleOrbitalPeriod(periodDays);
      const expectedSeconds = periodDays * 24 * 3600;
      const expectedScaled = expectedSeconds * config.timeScale;
      expect(scaled).toBe(expectedScaled);
    });
  });

  describe('scaleRotationPeriod', () => {
    it('should scale rotation period correctly (divide by timeScale)', () => {
      const periodHours = 23.9; // Earth's rotation period
      const scaled = strategy.scaleRotationPeriod(periodHours);
      const expectedSeconds = periodHours * 3600;
      // Rotation period should be DIVIDED by timeScale (not multiplied)
      // This makes rotation faster, consistent with orbital motion scaling
      const expectedScaled = expectedSeconds / config.timeScale;
      expect(scaled).toBeCloseTo(expectedScaled, 5);
    });
    
    it('should make rotation faster with higher timeScale', () => {
      const periodHours = 24; // 24 hour rotation
      const scaled = strategy.scaleRotationPeriod(periodHours);
      const expectedSeconds = periodHours * 3600;
      const expectedScaled = expectedSeconds / config.timeScale;
      
      // With timeScale = 864000 (from test config), 24h rotation should become ~0.1 second
      expect(scaled).toBeCloseTo(expectedScaled, 5);
      expect(scaled).toBeLessThan(expectedSeconds); // Should be faster (smaller period)
      expect(scaled).toBeGreaterThan(0); // Should be positive
    });
  });

  describe('getConfig', () => {
    it('should return a copy of config', () => {
      const returnedConfig = strategy.getConfig();
      expect(returnedConfig).toEqual(config);
      expect(returnedConfig).not.toBe(config); // Should be a copy
    });
  });
});



