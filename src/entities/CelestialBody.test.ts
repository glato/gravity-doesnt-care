/**
 * CelestialBody Tests - Positions, sizes, orbital data
 */

import { describe, it, expect } from 'vitest';
import { CelestialBody, CelestialBodyType } from './CelestialBody';
import { Color } from '../config/AppConfig';
import { Vector3 } from '@babylonjs/core';

describe('CelestialBody', () => {
  describe('Position Calculations', () => {
    it('should initialize with zero position', () => {
      const body = createTestBody('Test', 1.0);
      expect(body.position.x).toBe(0);
      expect(body.position.y).toBe(0);
      expect(body.position.z).toBe(0);
    });

    it('should update orbital position correctly', () => {
      const body = createTestBody('Test', 1.0);
      body.setOrbitalData(100, 0.01, 0); // radius=100, angularVel=0.01, startAngle=0

      body.updateOrbitalPosition(1.0);

      // After 1 second, angle should be 0.01
      expect(body.orbitalData!.currentAngle).toBeCloseTo(0.01, 5);
      expect(body.position.x).toBeCloseTo(100 * Math.cos(0.01), 5);
      expect(body.position.z).toBeCloseTo(100 * Math.sin(0.01), 5);
      expect(body.position.y).toBe(0);
    });

    it('should maintain circular orbit', () => {
      const body = createTestBody('Test', 1.0);
      body.setOrbitalData(100, 0.01, 0);

      for (let i = 0; i < 10; i++) {
        body.updateOrbitalPosition(1.0);
        const distance = Math.sqrt(body.position.x ** 2 + body.position.z ** 2);
        expect(distance).toBeCloseTo(100, 5);
      }
    });

    it('should calculate position at different angles', () => {
      const body = createTestBody('Test', 1.0);
      const radius = 100;

      // Test at angle 0
      body.setOrbitalData(radius, 0.01, 0);
      body.updateOrbitalPosition(0);
      expect(body.position.x).toBeCloseTo(radius, 5);
      expect(body.position.z).toBeCloseTo(0, 5);

      // Test at angle π/2
      body.setOrbitalData(radius, 0.01, Math.PI / 2);
      body.updateOrbitalPosition(0);
      expect(body.position.x).toBeCloseTo(0, 5);
      expect(body.position.z).toBeCloseTo(radius, 5);

      // Test at angle π
      body.setOrbitalData(radius, 0.01, Math.PI);
      body.updateOrbitalPosition(0);
      expect(body.position.x).toBeCloseTo(-radius, 5);
      expect(body.position.z).toBeCloseTo(0, 5);
    });

    it('should handle zero orbit radius', () => {
      const body = createTestBody('Test', 1.0);
      body.setOrbitalData(0, 0.01, 0);

      body.updateOrbitalPosition(1.0);

      expect(body.position.x).toBe(0);
      expect(body.position.z).toBe(0);
    });

    it('should handle zero angular velocity', () => {
      const body = createTestBody('Test', 1.0);
      body.setOrbitalData(100, 0, 0);

      const initialAngle = body.orbitalData!.currentAngle;
      body.updateOrbitalPosition(1.0);

      expect(body.orbitalData!.currentAngle).toBe(initialAngle);
    });

    it('should not update position without orbital data', () => {
      const body = createTestBody('Test', 1.0);
      body.orbitalData = null;

      const initialPos = body.position.clone();
      body.updateOrbitalPosition(1.0);

      expect(body.position.x).toBe(initialPos.x);
      expect(body.position.z).toBe(initialPos.z);
    });
  });

  describe('World Position Calculations', () => {
    it('should return position directly when no parent', () => {
      const body = createTestBody('Test', 1.0);
      body.position = new Vector3(10, 20, 30);

      const worldPos = body.getWorldPosition();

      expect(worldPos.x).toBe(10);
      expect(worldPos.y).toBe(20);
      expect(worldPos.z).toBe(30);
      expect(worldPos).not.toBe(body.position); // Should be a clone
    });

    it('should calculate world position with parent', () => {
      const parent = createTestBody('Parent', 1.0);
      parent.position = new Vector3(100, 0, 0);

      const child = createTestBody('Child', 1.0, parent);
      child.position = new Vector3(50, 0, 0);

      const worldPos = child.getWorldPosition();

      expect(worldPos.x).toBe(150); // 100 + 50
      expect(worldPos.y).toBe(0);
      expect(worldPos.z).toBe(0);
    });

    it('should handle nested hierarchy', () => {
      const grandparent = createTestBody('Grandparent', 1.0);
      grandparent.position = new Vector3(200, 0, 0);

      const parent = createTestBody('Parent', 1.0, grandparent);
      parent.position = new Vector3(100, 0, 0);

      const child = createTestBody('Child', 1.0, parent);
      child.position = new Vector3(50, 0, 0);

      const worldPos = child.getWorldPosition();

      expect(worldPos.x).toBe(350); // 200 + 100 + 50
    });
  });

  describe('Size Calculations', () => {
    it('should calculate radius correctly', () => {
      const body = createTestBody('Test', 10.0);
      expect(body.getRadius()).toBe(5.0);
    });

    it('should handle zero diameter', () => {
      const body = createTestBody('Test', 0.0);
      expect(body.getRadius()).toBe(0.0);
    });

    it('should handle very large diameter', () => {
      const body = createTestBody('Test', 1e10);
      expect(body.getRadius()).toBe(5e9);
    });

    it('should handle very small diameter', () => {
      const body = createTestBody('Test', 0.001);
      expect(body.getRadius()).toBeCloseTo(0.0005, 10);
    });
  });

  describe('Orbital Data Management', () => {
    it('should set orbital data correctly', () => {
      const body = createTestBody('Test', 1.0);
      body.setOrbitalData(100, 0.01, Math.PI / 4);

      expect(body.orbitalData).not.toBeNull();
      expect(body.orbitalData!.orbitRadius).toBe(100);
      expect(body.orbitalData!.angularVelocity).toBe(0.01);
      expect(body.orbitalData!.currentAngle).toBe(Math.PI / 4);
    });

    it('should use default start angle of 0', () => {
      const body = createTestBody('Test', 1.0);
      body.setOrbitalData(100, 0.01);

      expect(body.orbitalData!.currentAngle).toBe(0);
    });

    it('should update orbital data', () => {
      const body = createTestBody('Test', 1.0);
      body.setOrbitalData(100, 0.01, 0);
      body.setOrbitalData(200, 0.02, Math.PI);

      expect(body.orbitalData!.orbitRadius).toBe(200);
      expect(body.orbitalData!.angularVelocity).toBe(0.02);
      expect(body.orbitalData!.currentAngle).toBe(Math.PI);
    });
  });

  describe('Rotation Data Management', () => {
    it('should set rotation data correctly', () => {
      const body = createTestBody('Test', 1.0);
      body.setRotationData(24 * 3600); // 24 hours

      expect(body.rotationData.period).toBe(24 * 3600);
    });

    it('should initialize with zero rotation period', () => {
      const body = createTestBody('Test', 1.0);
      expect(body.rotationData.period).toBe(0);
      expect(body.rotationData.currentAngle).toBe(0);
    });

    it('should update rotation correctly', () => {
      const body = createTestBody('Test', 1.0);
      body.setRotationData(10); // 10 second period

      body.updateRotation(1.0);

      const expectedAngularVelocity = (2 * Math.PI) / 10;
      expect(body.rotationData.currentAngle).toBeCloseTo(expectedAngularVelocity, 5);
    });

    it('should not rotate when period is 0', () => {
      const body = createTestBody('Test', 1.0);
      body.setRotationData(0);

      const initialAngle = body.rotationData.currentAngle;
      body.updateRotation(1.0);

      expect(body.rotationData.currentAngle).toBe(initialAngle);
    });

    it('should update mesh rotation when mesh exists', () => {
      const mesh = { rotation: { y: 0 } } as any;
      const body = createTestBody('Test', 1.0);
      body.mesh = mesh;
      body.setRotationData(10);

      body.updateRotation(1.0);

      expect(mesh.rotation.y).toBe(body.rotationData.currentAngle);
    });

    it('should not crash when mesh is null', () => {
      const body = createTestBody('Test', 1.0);
      body.mesh = null;
      body.setRotationData(10);

      expect(() => body.updateRotation(1.0)).not.toThrow();
      expect(body.rotationData.currentAngle).toBeGreaterThan(0);
    });
  });

  describe('Size Comparisons', () => {
    it('should compare sizes correctly', () => {
      const small = createTestBody('Small', 1.0);
      const large = createTestBody('Large', 10.0);

      expect(large.getRadius()).toBeGreaterThan(small.getRadius());
      expect(large.diameter).toBeGreaterThan(small.diameter);
    });

    it('should maintain size ratios', () => {
      const body1 = createTestBody('Body1', 2.0);
      const body2 = createTestBody('Body2', 4.0);

      expect(body2.diameter / body1.diameter).toBe(2.0);
      expect(body2.getRadius() / body1.getRadius()).toBe(2.0);
    });
  });

  describe('Edge Cases', () => {
    it('should handle negative time in orbital update', () => {
      const body = createTestBody('Test', 1.0);
      body.setOrbitalData(100, 0.01, 0);

      const initialAngle = body.orbitalData!.currentAngle;
      body.updateOrbitalPosition(-1.0);

      expect(body.orbitalData!.currentAngle).toBeLessThan(initialAngle);
    });

    it('should handle very large time values', () => {
      const body = createTestBody('Test', 1.0);
      body.setOrbitalData(100, 0.01, 0);

      body.updateOrbitalPosition(1e10);

      // Should still calculate correctly (might wrap around)
      const distance = Math.sqrt(body.position.x ** 2 + body.position.z ** 2);
      expect(distance).toBeCloseTo(100, 5);
    });

    it('should handle very small time values', () => {
      const body = createTestBody('Test', 1.0);
      body.setOrbitalData(100, 0.01, 0);

      const initialAngle = body.orbitalData!.currentAngle;
      body.updateOrbitalPosition(1e-10);

      expect(body.orbitalData!.currentAngle).toBeGreaterThan(initialAngle);
      expect(body.orbitalData!.currentAngle - initialAngle).toBeLessThan(1e-9);
    });
  });
});

const TEST_COLOR: Color = { r: 1, g: 1, b: 1 };

/**
 * CelestialBody is abstract and adds no behavior beyond its own base
 * mechanics (position, orbital/rotation math, parent hierarchy) - this
 * minimal subclass exists purely to instantiate it for these tests, in
 * isolation from domain-specific subclasses (Planet/Moon/Sun), which
 * narrow or override constructor/update behavior in ways not relevant
 * here (e.g. Moon requires a non-null parent, Sun pins position to the
 * origin every update).
 */
class TestBody extends CelestialBody {
  constructor(name: string, diameter: number, parent: CelestialBody | null = null) {
    super(name, CelestialBodyType.PLANET, diameter, TEST_COLOR, parent);
  }
}

// Helper function to create test bodies
function createTestBody(name: string, diameter: number, parent: CelestialBody | null = null): CelestialBody {
  return new TestBody(name, diameter, parent);
}

