/**
 * CelestialBodyFactory - Create celestial bodies from configuration data
 */

import { Sun } from './Sun';
import { Planet } from './Planet';
import { DwarfPlanet } from './DwarfPlanet';
import { Moon } from './Moon';
import { CelestialBody } from './CelestialBody';
import { AstronomicalData, CelestialBodyData, MoonData } from '../config/AppConfig';
import { ScalingStrategy } from '../utils/ScalingStrategy';
import { AstronomicalCalc } from '../utils/AstronomicalCalc';
import { Logger } from '../core/Logger';

export class CelestialBodyFactory {
  private sun: Sun | null = null;
  private planets: Planet[] = [];
  private dwarfPlanets: DwarfPlanet[] = [];
  private allBodies: CelestialBody[] = [];

  constructor(
    private scalingStrategy: ScalingStrategy
  ) {
    Logger.info('CelestialBodyFactory', 'Factory initialized');
  }

  /**
   * Create the entire solar system from configuration data
   */
  createSolarSystem(
    astronomicalData: AstronomicalData
  ): CelestialBody[] {
    Logger.info('CelestialBodyFactory', 'Creating solar system...');

    this.allBodies = [];
    this.planets = [];
    this.dwarfPlanets = [];

    // Create the Sun
    this.sun = this.createSun(astronomicalData.sun);
    this.allBodies.push(this.sun);

    // Create planets
    for (const planetData of astronomicalData.planets) {
      const planet = this.createPlanet(planetData, this.sun);
      this.planets.push(planet);
      this.allBodies.push(planet);

      // Create moons for this planet (now from planetData.moons)
      if (planetData.moons && planetData.moons.length > 0) {
        for (const moonData of planetData.moons) {
          const moon = this.createMoon(moonData, planet);
          planet.addMoon(moon);
          this.allBodies.push(moon);
        }
      }
    }

    // Create dwarf planets
    if (astronomicalData.dwarf_planets && astronomicalData.dwarf_planets.length > 0) {
      for (const dwarfPlanetData of astronomicalData.dwarf_planets) {
        const dwarfPlanet = this.createDwarfPlanet(dwarfPlanetData, this.sun);
        this.dwarfPlanets.push(dwarfPlanet);
        this.allBodies.push(dwarfPlanet);

        // Create moons for this dwarf planet
        if (dwarfPlanetData.moons && dwarfPlanetData.moons.length > 0) {
          for (const moonData of dwarfPlanetData.moons) {
            const moon = this.createMoon(moonData, dwarfPlanet);
            dwarfPlanet.addMoon(moon);
            this.allBodies.push(moon);
          }
        }
      }
    }

    Logger.info('CelestialBodyFactory', `Created ${this.allBodies.length} celestial bodies`);
    return this.allBodies;
  }

  /**
   * Create the Sun
   */
  private createSun(data: CelestialBodyData): Sun {
    const diameter = this.scalingStrategy.scalePlanetSize(data.diameter_km);
    
    const sun = new Sun(
      data.name,
      diameter,
      data.color,
      data.luminosity ?? 1.0
    );

    // Sun has rotation but no orbit
    const rotationPeriod = this.scalingStrategy.scaleRotationPeriod(data.rotation_period_hours);
    sun.setRotationData(rotationPeriod);

    Logger.info('CelestialBodyFactory', `Created Sun: diameter=${diameter.toFixed(2)}`);
    return sun;
  }

  /**
   * Create a Planet
   */
  private createPlanet(data: CelestialBodyData, sun: Sun): Planet {
    const diameter = this.scalingStrategy.scalePlanetSize(data.diameter_km);
    const orbitRadius = this.scalingStrategy.scaleDistance(data.distance_from_sun_km);

    const planet = new Planet(
      data.name,
      diameter,
      data.color,
      sun,
      data.hasAtmosphere ?? false,
      data.atmosphereColor,
      data.hasRings ?? false,
      data.ringInnerRadius_km 
        ? this.scalingStrategy.scalePlanetSize(data.ringInnerRadius_km)
        : undefined,
      data.ringOuterRadius_km
        ? this.scalingStrategy.scalePlanetSize(data.ringOuterRadius_km)
        : undefined
    );

    // Set orbital parameters
    const angularVelocity = AstronomicalCalc.calculateAngularVelocity(
      data.orbital_speed_km_s,
      data.distance_from_sun_km
    );
    
    // Scale angular velocity by time scale
    const scaledAngularVelocity = angularVelocity * this.scalingStrategy.getConfig().timeScale;

    // Random starting angle for visual variety
    const startAngle = Math.random() * 2 * Math.PI;

    // Real orbital tilt (falls back to a flat orbit if the data doesn't specify one)
    const planeOrientation = AstronomicalCalc.calculateOrbitalPlaneOrientation(
      data.orbital_inclination_deg ?? 0,
      data.longitude_of_ascending_node_deg ?? 0
    );
    planet.setOrbitalData(orbitRadius, scaledAngularVelocity, startAngle, planeOrientation);

    // Set rotation
    const rotationPeriod = this.scalingStrategy.scaleRotationPeriod(data.rotation_period_hours);
    planet.setRotationData(rotationPeriod);

    Logger.debug('CelestialBodyFactory', `Created Planet: ${data.name}`, {
      diameter: diameter.toFixed(2),
      orbitRadius: orbitRadius.toFixed(2),
      angularVelocity: scaledAngularVelocity.toExponential(2),
      inclinationDeg: data.orbital_inclination_deg ?? 0,
      ascendingNodeDeg: data.longitude_of_ascending_node_deg ?? 0,
    });
    Logger.info('CelestialBodyFactory', `✓ Planet: ${data.name} (${diameter.toFixed(1)} units, orbit ${orbitRadius.toFixed(0)} units)`);

    return planet;
  }

  /**
   * Create a Moon. Takes the generic `CelestialBody` type for its parent
   * (rather than `Planet`) since moons orbit dwarf planets too (e.g. Pluto,
   * Haumea) - narrowing this to `Planet` previously made every dwarf-planet
   * moon call site a type error.
   */
  private createMoon(data: MoonData, parent: CelestialBody): Moon {
    const diameter = this.scalingStrategy.scaleMoonSize(data.diameter_km);
    const orbitRadius = this.scalingStrategy.scaleMoonOrbitDistance(data.distance_from_planet_km); // Use moon-specific scaling

    const moon = new Moon(
      data.name,
      diameter,
      data.color,
      parent
    );

    // Calculate angular velocity from orbital period
    // omega = 2*pi / period
    const orbitalPeriodSeconds = data.orbital_period_days * 24 * 3600;
    const angularVelocity = (2 * Math.PI) / orbitalPeriodSeconds;
    
    // Scale by time scale
    const scaledAngularVelocity = angularVelocity * this.scalingStrategy.getConfig().timeScale;
    
    const startAngle = Math.random() * 2 * Math.PI;
    moon.setOrbitalData(orbitRadius, scaledAngularVelocity, startAngle);

    // Set rotation
    const rotationPeriod = this.scalingStrategy.scaleRotationPeriod(data.rotation_period_hours);
    moon.setRotationData(rotationPeriod);

    Logger.debug('CelestialBodyFactory', `Created Moon: ${data.name} (${parent.name})`, {
      diameter: diameter.toFixed(2),
      orbitRadius: orbitRadius.toFixed(2)
    });
    Logger.info('CelestialBodyFactory', `✓ Moon: ${data.name} orbiting ${parent.name} (${diameter.toFixed(1)} units, orbit ${orbitRadius.toFixed(1)} units)`);

    return moon;
  }

  /**
   * Get all bodies
   */
  getAllBodies(): CelestialBody[] {
    return [...this.allBodies];
  }

  /**
   * Get the Sun
   */
  getSun(): Sun | null {
    return this.sun;
  }

  /**
   * Get all planets
   */
  getPlanets(): Planet[] {
    return [...this.planets];
  }

  /**
   * Get all dwarf planets
   */
  getDwarfPlanets(): DwarfPlanet[] {
    return [...this.dwarfPlanets];
  }

  /**
   * Create a Dwarf Planet
   */
  private createDwarfPlanet(data: CelestialBodyData, sun: Sun): DwarfPlanet {
    const diameter = this.scalingStrategy.scalePlanetSize(data.diameter_km);
    const orbitRadius = this.scalingStrategy.scaleDistance(data.distance_from_sun_km);

    const dwarfPlanet = new DwarfPlanet(
      data.name,
      diameter,
      data.color,
      sun,
      data.hasAtmosphere ?? false,
      data.atmosphereColor
    );

    // Set orbital parameters
    const angularVelocity = AstronomicalCalc.calculateAngularVelocity(
      data.orbital_speed_km_s,
      data.distance_from_sun_km
    );
    
    // Scale angular velocity by time scale
    const scaledAngularVelocity = angularVelocity * this.scalingStrategy.getConfig().timeScale;

    // Random starting angle for visual variety
    const startAngle = Math.random() * 2 * Math.PI;

    // Real orbital tilt (falls back to a flat orbit if the data doesn't specify one)
    const planeOrientation = AstronomicalCalc.calculateOrbitalPlaneOrientation(
      data.orbital_inclination_deg ?? 0,
      data.longitude_of_ascending_node_deg ?? 0
    );
    dwarfPlanet.setOrbitalData(orbitRadius, scaledAngularVelocity, startAngle, planeOrientation);

    // Set rotation
    const rotationPeriod = this.scalingStrategy.scaleRotationPeriod(data.rotation_period_hours);
    dwarfPlanet.setRotationData(rotationPeriod);

    Logger.debug('CelestialBodyFactory', `Created Dwarf Planet: ${data.name}`, {
      diameter: diameter.toFixed(2),
      orbitRadius: orbitRadius.toFixed(2),
      angularVelocity: scaledAngularVelocity.toExponential(2),
      inclinationDeg: data.orbital_inclination_deg ?? 0,
      ascendingNodeDeg: data.longitude_of_ascending_node_deg ?? 0,
    });
    Logger.info('CelestialBodyFactory', `✓ Dwarf Planet: ${data.name} (${diameter.toFixed(1)} units, orbit ${orbitRadius.toFixed(0)} units)`);

    return dwarfPlanet;
  }

  /**
   * Dispose all bodies
   */
  dispose(): void {
    this.allBodies.forEach(body => body.dispose());
    this.allBodies = [];
    this.planets = [];
    this.dwarfPlanets = [];
    this.sun = null;
  }
}

