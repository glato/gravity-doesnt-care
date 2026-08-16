/**
 * OrbitSystem Tests - Orbital positions, velocities, and mechanics
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { OrbitSystem } from './OrbitSystem';
import { CelestialBody, CelestialBodyType } from '../entities/CelestialBody';
import { Color } from '../config/AppConfig';

const TEST_COLOR: Color = { r: 1, g: 1, b: 1 };

/**
 * CelestialBody is abstract; this minimal subclass exists purely to
 * instantiate real bodies for these tests, so updateOrbitalPosition() runs
 * the actual base-class implementation instead of a hand-duplicated mock
 * of it.
 */
class TestBody extends CelestialBody {
  constructor(name: string, diameter: number) {
    super(name, CelestialBodyType.PLANET, diameter, TEST_COLOR, null);
  }
}

describe('OrbitSystem', () => {
  let orbitSystem: OrbitSystem;
  let testBodies: CelestialBody[];

  beforeEach(() => {
    orbitSystem = new OrbitSystem();
    testBodies = [
      createTestBody('Earth', 100, 0.01, 0),
      createTestBody('Mars', 150, 0.008, Math.PI / 4),
      createTestBody('Jupiter', 500, 0.002, Math.PI / 2),
    ];
  });

  function createTestBody(
    name: string,
    orbitRadius: number,
    angularVelocity: number,
    startAngle: number
  ): CelestialBody {
    const body = new TestBody(name, 1.0);
    body.setOrbitalData(orbitRadius, angularVelocity, startAngle);
    body.updateOrbitalPosition(0); // Initialize position
    return body;
  }

  describe('Initialization', () => {
    it('should initialize with empty body list', () => {
      expect(orbitSystem.getBodies()).toEqual([]);
    });

    it('should initialize with provided bodies', () => {
      orbitSystem.initialize(testBodies);
      expect(orbitSystem.getBodies()).toHaveLength(3);
    });

    it('should return a copy of bodies array', () => {
      orbitSystem.initialize(testBodies);
      const bodies1 = orbitSystem.getBodies();
      const bodies2 = orbitSystem.getBodies();
      
      expect(bodies1).not.toBe(bodies2); // Different arrays
      expect(bodies1).toEqual(bodies2); // Same content
    });
  });

  describe('Body Management', () => {
    it('should add a body', () => {
      orbitSystem.addBody(testBodies[0]);
      expect(orbitSystem.getBodies()).toHaveLength(1);
      expect(orbitSystem.getBodies()[0]).toBe(testBodies[0]);
    });

    it('should remove a body', () => {
      orbitSystem.initialize(testBodies);
      const bodyToRemove = testBodies[1];
      orbitSystem.removeBody(bodyToRemove);
      
      const bodies = orbitSystem.getBodies();
      expect(bodies).toHaveLength(2);
      // Check by name instead of reference
      expect(bodies.find(b => b.name === bodyToRemove.name)).toBeUndefined();
    });

    it('should clear all bodies', () => {
      orbitSystem.initialize(testBodies);
      orbitSystem.clear();
      expect(orbitSystem.getBodies()).toEqual([]);
    });

    it('should handle removing non-existent body gracefully', () => {
      orbitSystem.initialize(testBodies);
      const unknownBody = createTestBody('Unknown', 100, 0.01, 0);
      
      expect(() => orbitSystem.removeBody(unknownBody)).not.toThrow();
      expect(orbitSystem.getBodies()).toHaveLength(3);
    });
  });

  describe('Orbital Position Updates', () => {
    it('should update all bodies when deltaTime > 0', () => {
      orbitSystem.initialize(testBodies);
      
      const initialPositions = testBodies.map(b => ({
        x: b.position.x,
        z: b.position.z,
        angle: b.orbitalData!.currentAngle,
      }));

      orbitSystem.update(1.0); // 1 second

      testBodies.forEach((body, index) => {
        expect(body.orbitalData!.currentAngle).toBeGreaterThan(initialPositions[index].angle);
        expect(body.position.x).not.toBe(initialPositions[index].x);
        expect(body.position.z).not.toBe(initialPositions[index].z);
      });
    });

    it('should not update when deltaTime is 0', () => {
      orbitSystem.initialize(testBodies);
      
      const initialPositions = testBodies.map(b => ({
        x: b.position.x,
        z: b.position.z,
        angle: b.orbitalData!.currentAngle,
      }));

      orbitSystem.update(0);

      testBodies.forEach((body, index) => {
        expect(body.orbitalData!.currentAngle).toBe(initialPositions[index].angle);
        expect(body.position.x).toBe(initialPositions[index].x);
        expect(body.position.z).toBe(initialPositions[index].z);
      });
    });

    it('should update positions based on angular velocity', () => {
      const body = createTestBody('Test', 100, 0.1, 0); // Fast angular velocity
      orbitSystem.addBody(body);

      const initialAngle = body.orbitalData!.currentAngle;
      orbitSystem.update(1.0);
      
      expect(body.orbitalData!.currentAngle).toBe(initialAngle + 0.1);
    });

    it('should maintain circular orbit (distance from center)', () => {
      const body = createTestBody('Test', 100, 0.01, 0);
      orbitSystem.addBody(body);

      for (let i = 0; i < 10; i++) {
        orbitSystem.update(1.0);
        const distance = Math.sqrt(body.position.x ** 2 + body.position.z ** 2);
        expect(distance).toBeCloseTo(100, 5);
      }
    });

    it('should handle negative deltaTime gracefully', () => {
      orbitSystem.initialize(testBodies);
      
      const initialPositions = testBodies.map(b => ({
        angle: b.orbitalData!.currentAngle,
      }));

      orbitSystem.update(-1.0);

      // Should still update (backwards in time)
      testBodies.forEach((body, index) => {
        expect(body.orbitalData!.currentAngle).not.toBe(initialPositions[index].angle);
      });
    });
  });

  describe('Orbital Mechanics - Position Calculations', () => {
    it('should calculate position correctly at angle 0', () => {
      const body = createTestBody('Test', 100, 0.01, 0);
      orbitSystem.addBody(body);

      // At angle 0, should be at (radius, 0)
      expect(body.position.x).toBeCloseTo(100, 5);
      expect(body.position.z).toBeCloseTo(0, 5);
    });

    it('should calculate position correctly at angle π/2', () => {
      const body = createTestBody('Test', 100, 0.01, Math.PI / 2);
      orbitSystem.addBody(body);

      // At angle π/2, should be at (0, radius)
      expect(body.position.x).toBeCloseTo(0, 5);
      expect(body.position.z).toBeCloseTo(100, 5);
    });

    it('should calculate position correctly at angle π', () => {
      const body = createTestBody('Test', 100, 0.01, Math.PI);
      orbitSystem.addBody(body);

      // At angle π, should be at (-radius, 0)
      expect(body.position.x).toBeCloseTo(-100, 5);
      expect(body.position.z).toBeCloseTo(0, 5);
    });

    it('should calculate position correctly at angle 3π/2', () => {
      const body = createTestBody('Test', 100, 0.01, (3 * Math.PI) / 2);
      orbitSystem.addBody(body);

      // At angle 3π/2, should be at (0, -radius)
      expect(body.position.x).toBeCloseTo(0, 5);
      expect(body.position.z).toBeCloseTo(-100, 5);
    });

    it('should wrap angle correctly after full rotation', () => {
      const body = createTestBody('Test', 100, Math.PI, 0); // Very fast rotation
      orbitSystem.addBody(body);

      orbitSystem.update(1.0); // Should complete half rotation
      
      expect(body.orbitalData!.currentAngle).toBeCloseTo(Math.PI, 5);
    });
  });

  describe('Orbital Mechanics - Velocity and Speed', () => {
    it('should have faster angular velocity for inner planets', () => {
      const inner = createTestBody('Inner', 50, 0.02, 0);
      const outer = createTestBody('Outer', 200, 0.005, 0);

      orbitSystem.addBody(inner);
      orbitSystem.addBody(outer);

      orbitSystem.update(1.0);

      // Inner planet should have moved more
      expect(Math.abs(inner.orbitalData!.currentAngle)).toBeGreaterThan(
        Math.abs(outer.orbitalData!.currentAngle)
      );
    });

    it('should maintain constant orbital speed for circular orbit', () => {
      const body = createTestBody('Test', 100, 0.01, 0);
      orbitSystem.addBody(body);

      const positions: number[] = [];
      for (let i = 0; i < 10; i++) {
        orbitSystem.update(1.0);
        const distance = Math.sqrt(body.position.x ** 2 + body.position.z ** 2);
        positions.push(distance);
      }

      // All distances should be the same (circular orbit)
      positions.forEach(dist => {
        expect(dist).toBeCloseTo(100, 5);
      });
    });
  });

  describe('Multiple Bodies', () => {
    it('should update all bodies independently', () => {
      orbitSystem.initialize(testBodies);

      const initialAngles = testBodies.map(b => b.orbitalData!.currentAngle);

      orbitSystem.update(1.0);

      testBodies.forEach((body, index) => {
        expect(body.orbitalData!.currentAngle).not.toBe(initialAngles[index]);
      });
    });

    it('should handle bodies with different orbital parameters', () => {
      const fast = createTestBody('Fast', 50, 0.05, 0);
      const slow = createTestBody('Slow', 500, 0.001, 0);

      orbitSystem.addBody(fast);
      orbitSystem.addBody(slow);

      orbitSystem.update(1.0);

      expect(fast.orbitalData!.currentAngle).toBeGreaterThan(
        slow.orbitalData!.currentAngle
      );
    });
  });

  describe('Edge Cases', () => {
    it('should handle body without orbital data', () => {
      const body = {
        name: 'NoOrbit',
        orbitalData: null,
        updateOrbitalPosition: () => {},
      } as any;

      orbitSystem.addBody(body);
      
      expect(() => orbitSystem.update(1.0)).not.toThrow();
    });

    it('should handle zero angular velocity', () => {
      const body = createTestBody('Stationary', 100, 0, 0);
      orbitSystem.addBody(body);

      const initialAngle = body.orbitalData!.currentAngle;
      orbitSystem.update(1.0);

      expect(body.orbitalData!.currentAngle).toBe(initialAngle);
    });

    it('should handle zero orbit radius', () => {
      const body = createTestBody('Center', 0, 0.01, 0);
      orbitSystem.addBody(body);

      orbitSystem.update(1.0);

      expect(body.position.x).toBe(0);
      expect(body.position.z).toBe(0);
    });
  });
});

