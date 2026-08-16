/**
 * AnimationSystem Tests - Rotations and animations
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { AnimationSystem } from './AnimationSystem';
import { CelestialBody, CelestialBodyType } from '../entities/CelestialBody';
import { Color } from '../config/AppConfig';

const TEST_COLOR: Color = { r: 1, g: 1, b: 1 };

/**
 * CelestialBody is abstract; this minimal subclass exists purely to
 * instantiate real bodies for these tests, so updateRotation() runs the
 * actual base-class implementation instead of a hand-duplicated mock of it.
 */
class TestBody extends CelestialBody {
  constructor(name: string, diameter: number) {
    super(name, CelestialBodyType.PLANET, diameter, TEST_COLOR, null);
  }
}

describe('AnimationSystem', () => {
  let animationSystem: AnimationSystem;
  let testBodies: CelestialBody[];

  beforeEach(() => {
    animationSystem = new AnimationSystem();
    testBodies = [
      createTestBody('Earth', 24 * 3600), // 24 hour rotation period
      createTestBody('Venus', 243 * 24 * 3600), // 243 day rotation period (slow)
      createTestBody('Jupiter', 9.9 * 3600), // 9.9 hour rotation period (fast)
    ];
  });

  function createTestBody(name: string, rotationPeriodSeconds: number): CelestialBody {
    const mesh = {
      rotation: { y: 0 },
      dispose: () => {},
    } as any;

    const body = new TestBody(name, 1.0);
    body.mesh = mesh;
    body.setRotationData(rotationPeriodSeconds);
    return body;
  }

  describe('Initialization', () => {
    it('should initialize with empty body list', () => {
      expect(animationSystem.getBodies()).toEqual([]);
    });

    it('should initialize with provided bodies', () => {
      animationSystem.initialize(testBodies);
      expect(animationSystem.getBodies()).toHaveLength(3);
    });

    it('should return a copy of bodies array', () => {
      animationSystem.initialize(testBodies);
      const bodies1 = animationSystem.getBodies();
      const bodies2 = animationSystem.getBodies();
      
      expect(bodies1).not.toBe(bodies2);
      expect(bodies1).toEqual(bodies2);
    });
  });

  describe('Body Management', () => {
    it('should add a body', () => {
      animationSystem.addBody(testBodies[0]);
      expect(animationSystem.getBodies()).toHaveLength(1);
    });

    it('should remove a body', () => {
      animationSystem.initialize(testBodies);
      animationSystem.removeBody(testBodies[1]);
      
      expect(animationSystem.getBodies()).toHaveLength(2);
    });

    it('should clear all bodies', () => {
      animationSystem.initialize(testBodies);
      animationSystem.clear();
      expect(animationSystem.getBodies()).toEqual([]);
    });
  });

  describe('Rotation Updates', () => {
    it('should update all bodies when deltaTime > 0', () => {
      animationSystem.initialize(testBodies);
      
      const initialAngles = testBodies.map(b => b.rotationData.currentAngle);

      animationSystem.update(1.0);

      testBodies.forEach((body, index) => {
        expect(body.rotationData.currentAngle).toBeGreaterThan(initialAngles[index]);
      });
    });

    it('should not update when deltaTime is 0', () => {
      animationSystem.initialize(testBodies);
      
      const initialAngles = testBodies.map(b => b.rotationData.currentAngle);

      animationSystem.update(0);

      testBodies.forEach((body, index) => {
        expect(body.rotationData.currentAngle).toBe(initialAngles[index]);
      });
    });

    it('should update mesh rotation', () => {
      const body = createTestBody('Test', 24 * 3600);
      animationSystem.addBody(body);

      const initialMeshRotation = body.mesh!.rotation.y;
      animationSystem.update(1.0);

      expect(body.mesh!.rotation.y).not.toBe(initialMeshRotation);
      expect(body.mesh!.rotation.y).toBe(body.rotationData.currentAngle);
    });
  });

  describe('Rotation Period Calculations', () => {
    it('should calculate angular velocity correctly', () => {
      const body = createTestBody('Test', 24 * 3600); // 24 hours = 86400 seconds
      animationSystem.addBody(body);

      // Angular velocity should be 2π / period
      const expectedAngularVelocity = (2 * Math.PI) / (24 * 3600);
      
      animationSystem.update(1.0);
      
      expect(body.rotationData.currentAngle).toBeCloseTo(expectedAngularVelocity, 5);
    });

    it('should rotate faster for shorter periods', () => {
      const fast = createTestBody('Fast', 1 * 3600); // 1 hour
      const slow = createTestBody('Slow', 24 * 3600); // 24 hours

      animationSystem.addBody(fast);
      animationSystem.addBody(slow);

      animationSystem.update(1.0);

      expect(fast.rotationData.currentAngle).toBeGreaterThan(
        slow.rotationData.currentAngle
      );
    });

    it('should complete full rotation after period time', () => {
      const period = 10; // 10 seconds
      const body = createTestBody('Test', period);
      animationSystem.addBody(body);

      animationSystem.update(period);

      // Should have rotated 2π radians
      expect(body.rotationData.currentAngle).toBeCloseTo(2 * Math.PI, 5);
    });
  });

  describe('Rotation Speed Comparisons', () => {
    it('should rotate Jupiter faster than Earth', () => {
      const earth = createTestBody('Earth', 24 * 3600); // 24 hours
      const jupiter = createTestBody('Jupiter', 9.9 * 3600); // 9.9 hours

      animationSystem.addBody(earth);
      animationSystem.addBody(jupiter);

      animationSystem.update(1.0);

      expect(jupiter.rotationData.currentAngle).toBeGreaterThan(
        earth.rotationData.currentAngle
      );
    });

    it('should rotate Venus slower than Earth', () => {
      const earth = createTestBody('Earth', 24 * 3600); // 24 hours
      const venus = createTestBody('Venus', 243 * 24 * 3600); // 243 days

      animationSystem.addBody(earth);
      animationSystem.addBody(venus);

      animationSystem.update(1.0);

      expect(earth.rotationData.currentAngle).toBeGreaterThan(
        venus.rotationData.currentAngle
      );
    });
  });

  describe('Multiple Bodies', () => {
    it('should update all bodies independently', () => {
      animationSystem.initialize(testBodies);

      const initialAngles = testBodies.map(b => b.rotationData.currentAngle);

      animationSystem.update(1.0);

      testBodies.forEach((body, index) => {
        expect(body.rotationData.currentAngle).not.toBe(initialAngles[index]);
      });
    });

    it('should handle bodies with different rotation periods', () => {
      const fast = createTestBody('Fast', 1 * 3600);
      const slow = createTestBody('Slow', 100 * 3600);

      animationSystem.addBody(fast);
      animationSystem.addBody(slow);

      animationSystem.update(1.0);

      expect(fast.rotationData.currentAngle).toBeGreaterThan(
        slow.rotationData.currentAngle
      );
    });
  });

  describe('Edge Cases', () => {
    it('should handle body without mesh', () => {
      const body = createTestBody('NoMesh', 24 * 3600);
      body.mesh = null;
      animationSystem.addBody(body);

      expect(() => animationSystem.update(1.0)).not.toThrow();
      expect(body.rotationData.currentAngle).toBeGreaterThan(0);
    });

    it('should handle zero rotation period', () => {
      const body = createTestBody('NoRotation', 0);
      animationSystem.addBody(body);

      const initialAngle = body.rotationData.currentAngle;
      animationSystem.update(1.0);

      expect(body.rotationData.currentAngle).toBe(initialAngle);
    });

    it('should handle negative deltaTime gracefully', () => {
      animationSystem.initialize(testBodies);
      
      const initialAngles = testBodies.map(b => b.rotationData.currentAngle);

      animationSystem.update(-1.0);

      // Should still update (backwards in time)
      testBodies.forEach((body, index) => {
        expect(body.rotationData.currentAngle).not.toBe(initialAngles[index]);
      });
    });

    it('should handle very large rotation periods', () => {
      const body = createTestBody('Slow', 1e10); // Very slow rotation
      animationSystem.addBody(body);

      animationSystem.update(1.0);

      // Should still rotate, just very slowly
      expect(body.rotationData.currentAngle).toBeGreaterThan(0);
      expect(body.rotationData.currentAngle).toBeLessThan(0.001);
    });

    it('should handle very small rotation periods', () => {
      const body = createTestBody('Fast', 0.001); // Very fast rotation
      animationSystem.addBody(body);

      animationSystem.update(1.0);

      // Should rotate very quickly
      expect(body.rotationData.currentAngle).toBeGreaterThan(1000);
    });
  });

  describe('Rotation Angle Wrapping', () => {
    it('should handle multiple full rotations', () => {
      const period = 1; // 1 second
      const body = createTestBody('Test', period);
      animationSystem.addBody(body);

      // Rotate for 5 periods
      animationSystem.update(5);

      // Should have rotated 5 * 2π radians
      expect(body.rotationData.currentAngle).toBeCloseTo(5 * 2 * Math.PI, 5);
    });

    it('should maintain rotation continuity', () => {
      const period = 10;
      const body = createTestBody('Test', period);
      animationSystem.addBody(body);

      // Rotate in steps
      for (let i = 0; i < 10; i++) {
        animationSystem.update(1.0);
      }

      // Should have completed full rotation
      expect(body.rotationData.currentAngle).toBeCloseTo(2 * Math.PI, 5);
    });
  });
});

