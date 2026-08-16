/**
 * CelestialBodyFactory Tests - Dwarf Planets
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { CelestialBodyFactory } from './CelestialBodyFactory';
import { AstronomicalData } from '../config/AppConfig';
import { ScalingStrategy } from '../utils/ScalingStrategy';
import { ScalingConfig } from '../config/AppConfig';
import { CelestialBodyType } from './CelestialBody';

describe('CelestialBodyFactory - Dwarf Planets', () => {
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

  describe('Dwarf Planet Creation', () => {
    it('should create dwarf planets from astronomical-data.json', () => {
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
        planets: [],
        dwarf_planets: [
          {
            name: 'Ceres',
            type: 'dwarf_planet',
            diameter_km: 939,
            density_kg_m3: 2162,
            distance_from_sun_km: 413700000,
            rotation_period_hours: 9.1,
            orbital_speed_km_s: 17.9,
            orbital_period_days: 1680.0,
            color: { r: 0.6, g: 0.6, b: 0.6 },
            hasAtmosphere: false,
          },
        ],
      };

      const bodies = factory.createSolarSystem(astronomicalData);

      // Should have Sun + Ceres = 2 bodies
      expect(bodies).toHaveLength(2);
      expect(bodies[0].name).toBe('Sun');
      expect(bodies[1].name).toBe('Ceres');
      expect(bodies[1].type).toBe(CelestialBodyType.PLANET); // DwarfPlanet uses PLANET type
      
      const dwarfPlanets = factory.getDwarfPlanets();
      expect(dwarfPlanets).toHaveLength(1);
      expect(dwarfPlanets[0].name).toBe('Ceres');
    });

    it('should create dwarf planets with moons', () => {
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
        planets: [],
        dwarf_planets: [
          {
            name: 'Pluto',
            type: 'dwarf_planet',
            diameter_km: 2377,
            density_kg_m3: 1854,
            distance_from_sun_km: 5906000000,
            rotation_period_hours: 153.3,
            orbital_speed_km_s: 4.7,
            orbital_period_days: 90560.0,
            color: { r: 0.7, g: 0.6, b: 0.5 },
            hasAtmosphere: true,
            atmosphereColor: { r: 0.85, g: 0.75, b: 0.65 },
            moons: [
              {
                name: 'Charon',
                diameter_km: 1212,
                distance_from_planet_km: 19596,
                orbital_period_days: 6.39,
                rotation_period_hours: 153.3,
                color: { r: 0.6, g: 0.6, b: 0.6 },
              },
            ],
          },
        ],
      };

      const bodies = factory.createSolarSystem(astronomicalData);

      // Should have Sun + Pluto + Charon = 3 bodies
      expect(bodies).toHaveLength(3);
      expect(bodies[0].name).toBe('Sun');
      expect(bodies[1].name).toBe('Pluto');
      expect(bodies[2].name).toBe('Charon');
      expect(bodies[2].type).toBe(CelestialBodyType.MOON);
      expect(bodies[2].parent?.name).toBe('Pluto');
      
      const dwarfPlanets = factory.getDwarfPlanets();
      expect(dwarfPlanets).toHaveLength(1);
      expect(dwarfPlanets[0].getMoons()).toHaveLength(1);
      expect(dwarfPlanets[0].getMoons()[0].name).toBe('Charon');
    });

    it('should handle multiple dwarf planets', () => {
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
        planets: [],
        dwarf_planets: [
          {
            name: 'Ceres',
            type: 'dwarf_planet',
            diameter_km: 939,
            density_kg_m3: 2162,
            distance_from_sun_km: 413700000,
            rotation_period_hours: 9.1,
            orbital_speed_km_s: 17.9,
            orbital_period_days: 1680.0,
            color: { r: 0.6, g: 0.6, b: 0.6 },
            hasAtmosphere: false,
          },
          {
            name: 'Pluto',
            type: 'dwarf_planet',
            diameter_km: 2377,
            density_kg_m3: 1854,
            distance_from_sun_km: 5906000000,
            rotation_period_hours: 153.3,
            orbital_speed_km_s: 4.7,
            orbital_period_days: 90560.0,
            color: { r: 0.7, g: 0.6, b: 0.5 },
            hasAtmosphere: true,
            atmosphereColor: { r: 0.85, g: 0.75, b: 0.65 },
          },
        ],
      };

      const bodies = factory.createSolarSystem(astronomicalData);

      // Should have Sun + 2 dwarf planets = 3 bodies
      expect(bodies).toHaveLength(3);
      
      const dwarfPlanets = factory.getDwarfPlanets();
      expect(dwarfPlanets).toHaveLength(2);
      expect(dwarfPlanets.map(d => d.name)).toContain('Ceres');
      expect(dwarfPlanets.map(d => d.name)).toContain('Pluto');
    });

    it('should handle dwarf planets without moons', () => {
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
        planets: [],
        dwarf_planets: [
          {
            name: 'Ceres',
            type: 'dwarf_planet',
            diameter_km: 939,
            density_kg_m3: 2162,
            distance_from_sun_km: 413700000,
            rotation_period_hours: 9.1,
            orbital_speed_km_s: 17.9,
            orbital_period_days: 1680.0,
            color: { r: 0.6, g: 0.6, b: 0.6 },
            hasAtmosphere: false,
            // No moons property
          },
        ],
      };

      const bodies = factory.createSolarSystem(astronomicalData);

      expect(bodies).toHaveLength(2);
      const dwarfPlanets = factory.getDwarfPlanets();
      expect(dwarfPlanets).toHaveLength(1);
      expect(dwarfPlanets[0].getMoons()).toHaveLength(0);
    });

    it('should handle empty dwarf_planets array', () => {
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
        planets: [],
        dwarf_planets: [],
      };

      const bodies = factory.createSolarSystem(astronomicalData);

      expect(bodies).toHaveLength(1); // Only Sun
      const dwarfPlanets = factory.getDwarfPlanets();
      expect(dwarfPlanets).toHaveLength(0);
    });

    it('should handle missing dwarf_planets property', () => {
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
        planets: [],
        // No dwarf_planets property
      };

      expect(() => factory.createSolarSystem(astronomicalData)).not.toThrow();
      const bodies = factory.createSolarSystem(astronomicalData);
      expect(bodies).toHaveLength(1); // Only Sun
      const dwarfPlanets = factory.getDwarfPlanets();
      expect(dwarfPlanets).toHaveLength(0);
    });
  });

  describe('Mixed System (Planets + Dwarf Planets)', () => {
    it('should create both planets and dwarf planets', () => {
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
          },
        ],
        dwarf_planets: [
          {
            name: 'Pluto',
            type: 'dwarf_planet',
            diameter_km: 2377,
            density_kg_m3: 1854,
            distance_from_sun_km: 5906000000,
            rotation_period_hours: 153.3,
            orbital_speed_km_s: 4.7,
            orbital_period_days: 90560.0,
            color: { r: 0.7, g: 0.6, b: 0.5 },
            hasAtmosphere: true,
            atmosphereColor: { r: 0.85, g: 0.75, b: 0.65 },
          },
        ],
      };

      const bodies = factory.createSolarSystem(astronomicalData);

      // Should have Sun + Earth + Pluto = 3 bodies
      expect(bodies).toHaveLength(3);
      
      const planets = factory.getPlanets();
      expect(planets).toHaveLength(1);
      expect(planets[0].name).toBe('Earth');
      
      const dwarfPlanets = factory.getDwarfPlanets();
      expect(dwarfPlanets).toHaveLength(1);
      expect(dwarfPlanets[0].name).toBe('Pluto');
    });
  });
});

