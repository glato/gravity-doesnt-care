/**
 * Unit tests for AstronomicalCalc
 */

import { describe, it, expect } from 'vitest';
import { AstronomicalCalc } from '../../utils/AstronomicalCalc';

describe('AstronomicalCalc', () => {
  describe('calculateOrbitalPosition', () => {
    it('should calculate position at angle 0', () => {
      const orbitRadius = 100;
      const angularVelocity = 0.1;
      const time = 0;
      
      const pos = AstronomicalCalc.calculateOrbitalPosition(orbitRadius, angularVelocity, time);
      
      expect(pos.x).toBeCloseTo(100);
      expect(pos.z).toBeCloseTo(0);
    });

    it('should calculate position after time', () => {
      const orbitRadius = 100;
      const angularVelocity = Math.PI / 2; // 90 degrees per time unit
      const time = 1;
      
      const pos = AstronomicalCalc.calculateOrbitalPosition(orbitRadius, angularVelocity, time);
      
      // After 90 degrees, x should be ~0 and z should be orbitRadius
      expect(pos.x).toBeCloseTo(0, 5);
      expect(pos.z).toBeCloseTo(100, 5);
    });

    it('should handle zero radius', () => {
      const pos = AstronomicalCalc.calculateOrbitalPosition(0, 0.1, 1);
      expect(pos.x).toBe(0);
      expect(pos.z).toBe(0);
    });
  });

  describe('calculateAngularVelocity', () => {
    it('should calculate angular velocity correctly', () => {
      const orbitalSpeedKmS = 29.8; // Earth's orbital speed
      const orbitRadiusKm = 149600000; // Earth's orbit radius
      
      const angularVelocity = AstronomicalCalc.calculateAngularVelocity(orbitalSpeedKmS, orbitRadiusKm);
      
      expect(angularVelocity).toBeCloseTo(orbitalSpeedKmS / orbitRadiusKm);
    });

    it('should return 0 for zero radius', () => {
      const angularVelocity = AstronomicalCalc.calculateAngularVelocity(29.8, 0);
      expect(angularVelocity).toBe(0);
    });
  });

  describe('calculateRotationAngle', () => {
    it('should calculate rotation angle correctly', () => {
      const rotationPeriodSeconds = 86400; // 24 hours
      const time = 43200; // 12 hours
      
      const angle = AstronomicalCalc.calculateRotationAngle(rotationPeriodSeconds, time);
      
      // After 12 hours (half period), angle should be PI
      expect(angle).toBeCloseTo(Math.PI, 5);
    });

    it('should return 0 for zero period', () => {
      const angle = AstronomicalCalc.calculateRotationAngle(0, 100);
      expect(angle).toBe(0);
    });

    it('should complete full rotation after one period', () => {
      const rotationPeriodSeconds = 86400;
      const angle = AstronomicalCalc.calculateRotationAngle(rotationPeriodSeconds, rotationPeriodSeconds);
      
      expect(angle).toBeCloseTo(2 * Math.PI, 5);
    });
  });

  describe('calculateMass', () => {
    it('should calculate mass from density and diameter', () => {
      const densityKgM3 = 5514; // Earth's density
      const diameterKm = 12756; // Earth's diameter
      
      const mass = AstronomicalCalc.calculateMass(densityKgM3, diameterKm);
      
      // Mass should be positive and reasonable
      expect(mass).toBeGreaterThan(0);
      
      // Verify calculation
      const radiusM = (diameterKm * 1000) / 2;
      const volume = (4 / 3) * Math.PI * Math.pow(radiusM, 3);
      const expectedMass = densityKgM3 * volume;
      
      expect(mass).toBeCloseTo(expectedMass);
    });
  });

  describe('calculateGravitationalForce', () => {
    it('should calculate gravitational force between two bodies', () => {
      const mass1 = 5.972e24; // Earth mass in kg
      const mass2 = 7.342e22; // Moon mass in kg
      const distance = 384400000; // Earth-Moon distance in meters
      
      const force = AstronomicalCalc.calculateGravitationalForce(mass1, mass2, distance);
      
      // Force should be positive
      expect(force).toBeGreaterThan(0);
    });

    it('should return 0 for zero distance', () => {
      const force = AstronomicalCalc.calculateGravitationalForce(1e24, 1e22, 0);
      expect(force).toBe(0);
    });

    it('should follow inverse square law', () => {
      const mass1 = 1e24;
      const mass2 = 1e22;
      
      const force1 = AstronomicalCalc.calculateGravitationalForce(mass1, mass2, 1000);
      const force2 = AstronomicalCalc.calculateGravitationalForce(mass1, mass2, 2000);
      
      // Force at 2x distance should be 1/4 of force at 1x distance
      expect(force2).toBeCloseTo(force1 / 4, 5);
    });
  });
});



