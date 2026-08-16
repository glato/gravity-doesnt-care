/**
 * CelestialBodyFactory Tests - Moon data migration and factory logic
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { CelestialBodyFactory } from './CelestialBodyFactory';
import { AstronomicalData, CelestialBodyData } from '../config/AppConfig';
import { ScalingStrategy } from '../utils/ScalingStrategy';
import { ScalingConfig } from '../config/AppConfig';

describe('CelestialBodyFactory - Moon Data Migration', () => {
  let factory: CelestialBodyFactory;
  let scalingStrategy: ScalingStrategy;
  let testConfig: ScalingConfig;

  beforeEach(() => {
    testConfig = {
      distanceScale: 0.0001,
      sizeScale: 0.0001,
      timeScale: 864000,
      minPlanetDiameter: 0.5,
      minMoonDiameter: 0.1,
      maxViewDistance: 10000,
    };
    scalingStrategy = new ScalingStrategy(testConfig);
    factory = new CelestialBodyFactory(scalingStrategy);
  });

  describe('Moon Data from astronomical-data.json', () => {
    it('should create moons from planetData.moons array', () => {
      const astronomicalData: AstronomicalData = {
        sun: {
          name: 'Sun',
          type: 'star',
          diameter_km: 1392700,
          density_kg_m3: 1408,
          distance_from_sun_km: 0,
          rotation_period_hours: 609.12,
          orbital_speed_km_s: 0,
          color: { r: 1.0, g: 0.9, b: 0.6 },
          emissive: true,
          luminosity: 1.0,
        },
        planets: [
          {
            name: 'Earth',
            type: 'terrestrial',
            diameter_km: 12756,
            density_kg_m3: 5514,
            distance_from_sun_km: 149600000,
            rotation_period_hours: 23.9,
            orbital_speed_km_s: 29.8,
            orbital_period_days: 365.26,
            color: { r: 0.2, g: 0.4, b: 0.8 },
            hasAtmosphere: true,
            atmosphereColor: { r: 0.4, g: 0.6, b: 1.0 },
            moons: [
              {
                name: 'Moon',
                diameter_km: 3474,
                distance_from_planet_km: 384400,
                orbital_period_days: 27.32,
                rotation_period_hours: 655.7,
                color: { r: 0.8, g: 0.8, b: 0.8 },
              },
            ],
          },
        ],
      };

      const bodies = factory.createSolarSystem(astronomicalData);

      // Should have Sun + Earth + Moon = 3 bodies
      expect(bodies).toHaveLength(3);
      expect(bodies[0].name).toBe('Sun');
      expect(bodies[1].name).toBe('Earth');
      expect(bodies[2].name).toBe('Moon');
      expect(bodies[2].parent?.name).toBe('Earth');
    });

    it('should handle planets without moons', () => {
      const astronomicalData: AstronomicalData = {
        sun: {
          name: 'Sun',
          type: 'star',
          diameter_km: 1392700,
          density_kg_m3: 1408,
          distance_from_sun_km: 0,
          rotation_period_hours: 609.12,
          orbital_speed_km_s: 0,
          color: { r: 1.0, g: 0.9, b: 0.6 },
          emissive: true,
          luminosity: 1.0,
        },
        planets: [
          {
            name: 'Mercury',
            type: 'terrestrial',
            diameter_km: 4879,
            density_kg_m3: 5429,
            distance_from_sun_km: 57900000,
            rotation_period_hours: 1407.6,
            orbital_speed_km_s: 47.9,
            orbital_period_days: 87.97,
            color: { r: 0.7, g: 0.7, b: 0.7 },
            hasAtmosphere: false,
            // No moons property
          },
        ],
      };

      const bodies = factory.createSolarSystem(astronomicalData);

      // Should have Sun + Mercury = 2 bodies
      expect(bodies).toHaveLength(2);
      expect(bodies[0].name).toBe('Sun');
      expect(bodies[1].name).toBe('Mercury');
    });

    it('should handle planets with multiple moons', () => {
      const astronomicalData: AstronomicalData = {
        sun: {
          name: 'Sun',
          type: 'star',
          diameter_km: 1392700,
          density_kg_m3: 1408,
          distance_from_sun_km: 0,
          rotation_period_hours: 609.12,
          orbital_speed_km_s: 0,
          color: { r: 1.0, g: 0.9, b: 0.6 },
          emissive: true,
          luminosity: 1.0,
        },
        planets: [
          {
            name: 'Mars',
            type: 'terrestrial',
            diameter_km: 6792,
            density_kg_m3: 3934,
            distance_from_sun_km: 228000000,
            rotation_period_hours: 24.6,
            orbital_speed_km_s: 24.1,
            orbital_period_days: 686.98,
            color: { r: 0.8, g: 0.4, b: 0.2 },
            hasAtmosphere: true,
            atmosphereColor: { r: 0.9, g: 0.5, b: 0.3 },
            moons: [
              {
                name: 'Phobos',
                diameter_km: 22.5,
                distance_from_planet_km: 9376,
                orbital_period_days: 0.32,
                rotation_period_hours: 7.65,
                color: { r: 0.6, g: 0.5, b: 0.4 },
              },
              {
                name: 'Deimos',
                diameter_km: 12.4,
                distance_from_planet_km: 23463,
                orbital_period_days: 1.26,
                rotation_period_hours: 30.3,
                color: { r: 0.65, g: 0.55, b: 0.45 },
              },
            ],
          },
        ],
      };

      const bodies = factory.createSolarSystem(astronomicalData);

      // Should have Sun + Mars + Phobos + Deimos = 4 bodies
      expect(bodies).toHaveLength(4);
      expect(bodies[0].name).toBe('Sun');
      expect(bodies[1].name).toBe('Mars');
      expect(bodies[2].name).toBe('Phobos');
      expect(bodies[3].name).toBe('Deimos');
      expect(bodies[2].parent?.name).toBe('Mars');
      expect(bodies[3].parent?.name).toBe('Mars');
    });

    it('should handle empty moons array', () => {
      const astronomicalData: AstronomicalData = {
        sun: {
          name: 'Sun',
          type: 'star',
          diameter_km: 1392700,
          density_kg_m3: 1408,
          distance_from_sun_km: 0,
          rotation_period_hours: 609.12,
          orbital_speed_km_s: 0,
          color: { r: 1.0, g: 0.9, b: 0.6 },
          emissive: true,
          luminosity: 1.0,
        },
        planets: [
          {
            name: 'Venus',
            type: 'terrestrial',
            diameter_km: 12104,
            density_kg_m3: 5243,
            distance_from_sun_km: 108200000,
            rotation_period_hours: 5832.5,
            orbital_speed_km_s: 35.0,
            orbital_period_days: 224.70,
            color: { r: 0.9, g: 0.8, b: 0.5 },
            hasAtmosphere: true,
            atmosphereColor: { r: 0.95, g: 0.85, b: 0.5 },
            moons: [], // Empty array
          },
        ],
      };

      const bodies = factory.createSolarSystem(astronomicalData);

      // Should have Sun + Venus = 2 bodies
      expect(bodies).toHaveLength(2);
      expect(bodies[0].name).toBe('Sun');
      expect(bodies[1].name).toBe('Venus');
    });

    it('should create all moons for Jupiter correctly', () => {
      const astronomicalData: AstronomicalData = {
        sun: {
          name: 'Sun',
          type: 'star',
          diameter_km: 1392700,
          density_kg_m3: 1408,
          distance_from_sun_km: 0,
          rotation_period_hours: 609.12,
          orbital_speed_km_s: 0,
          color: { r: 1.0, g: 0.9, b: 0.6 },
          emissive: true,
          luminosity: 1.0,
        },
        planets: [
          {
            name: 'Jupiter',
            type: 'gas_giant',
            diameter_km: 142984,
            density_kg_m3: 1326,
            distance_from_sun_km: 778500000,
            rotation_period_hours: 9.9,
            orbital_speed_km_s: 13.1,
            orbital_period_days: 4332.59,
            color: { r: 0.8, g: 0.7, b: 0.6 },
            hasAtmosphere: true,
            atmosphereColor: { r: 0.85, g: 0.75, b: 0.65 },
            moons: [
              {
                name: 'Io',
                diameter_km: 3643,
                distance_from_planet_km: 421700,
                orbital_period_days: 1.77,
                rotation_period_hours: 42.5,
                color: { r: 0.95, g: 0.85, b: 0.3 },
              },
              {
                name: 'Europa',
                diameter_km: 3122,
                distance_from_planet_km: 671034,
                orbital_period_days: 3.55,
                rotation_period_hours: 85.2,
                color: { r: 0.9, g: 0.85, b: 0.8 },
              },
              {
                name: 'Ganymede',
                diameter_km: 5262,
                distance_from_planet_km: 1070412,
                orbital_period_days: 7.15,
                rotation_period_hours: 171.7,
                color: { r: 0.7, g: 0.65, b: 0.6 },
              },
              {
                name: 'Callisto',
                diameter_km: 4821,
                distance_from_planet_km: 1882709,
                orbital_period_days: 16.69,
                rotation_period_hours: 400.5,
                color: { r: 0.5, g: 0.45, b: 0.4 },
              },
            ],
          },
        ],
      };

      const bodies = factory.createSolarSystem(astronomicalData);

      // Should have Sun + Jupiter + 4 moons = 6 bodies
      expect(bodies).toHaveLength(6);
      expect(bodies[0].name).toBe('Sun');
      expect(bodies[1].name).toBe('Jupiter');
      
      const moonNames = bodies.slice(2).map(b => b.name);
      expect(moonNames).toContain('Io');
      expect(moonNames).toContain('Europa');
      expect(moonNames).toContain('Ganymede');
      expect(moonNames).toContain('Callisto');
      
      // All moons should have Jupiter as parent
      bodies.slice(2).forEach(moon => {
        expect(moon.parent?.name).toBe('Jupiter');
      });
    });
  });

  describe('Backward Compatibility', () => {
    it('should work with planets that have no moons property', () => {
      const astronomicalData: AstronomicalData = {
        sun: {
          name: 'Sun',
          type: 'star',
          diameter_km: 1392700,
          density_kg_m3: 1408,
          distance_from_sun_km: 0,
          rotation_period_hours: 609.12,
          orbital_speed_km_s: 0,
          color: { r: 1.0, g: 0.9, b: 0.6 },
          emissive: true,
          luminosity: 1.0,
        },
        planets: [
          {
            name: 'Mercury',
            type: 'terrestrial',
            diameter_km: 4879,
            density_kg_m3: 5429,
            distance_from_sun_km: 57900000,
            rotation_period_hours: 1407.6,
            orbital_speed_km_s: 47.9,
            orbital_period_days: 87.97,
            color: { r: 0.7, g: 0.7, b: 0.7 },
            hasAtmosphere: false,
            // No moons property at all
          } as CelestialBodyData,
        ],
      };

      expect(() => factory.createSolarSystem(astronomicalData)).not.toThrow();
      const bodies = factory.createSolarSystem(astronomicalData);
      expect(bodies).toHaveLength(2);
    });
  });
});

