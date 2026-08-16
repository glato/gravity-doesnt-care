import { describe, it, expect } from 'vitest';
import { Vector3 } from '@babylonjs/core';
import { FlightPathMath } from '../../utils/FlightPathMath';

function expectVectorClose(actual: Vector3, expected: Vector3, precision = 4): void {
  expect(actual.x).toBeCloseTo(expected.x, precision);
  expect(actual.y).toBeCloseTo(expected.y, precision);
  expect(actual.z).toBeCloseTo(expected.z, precision);
}

describe('FlightPathMath', () => {
  describe('easeInOutCubic', () => {
    it('starts at 0 and ends at 1', () => {
      expect(FlightPathMath.easeInOutCubic(0)).toBeCloseTo(0);
      expect(FlightPathMath.easeInOutCubic(1)).toBeCloseTo(1);
    });

    it('is symmetric around t=0.5', () => {
      expect(FlightPathMath.easeInOutCubic(0.5)).toBeCloseTo(0.5);
    });

    it('is monotonically increasing', () => {
      let previous = -Infinity;
      for (let t = 0; t <= 1; t += 0.05) {
        const value = FlightPathMath.easeInOutCubic(t);
        expect(value).toBeGreaterThanOrEqual(previous);
        previous = value;
      }
    });
  });

  describe('quadraticBezierPoint', () => {
    const p0 = new Vector3(0, 0, 0);
    const p1 = new Vector3(5, 10, 0);
    const p2 = new Vector3(10, 0, 0);

    it('starts exactly at p0 and ends exactly at p2', () => {
      expectVectorClose(FlightPathMath.quadraticBezierPoint(p0, p1, p2, 0), p0);
      expectVectorClose(FlightPathMath.quadraticBezierPoint(p0, p1, p2, 1), p2);
    });

    it('bows toward the control point without passing through it', () => {
      const midpoint = FlightPathMath.quadraticBezierPoint(p0, p1, p2, 0.5);
      // At t=0.5 a quadratic Bezier sits exactly halfway between the
      // straight-line midpoint and the control point.
      const straightMidpoint = Vector3.Lerp(p0, p2, 0.5);
      const expected = Vector3.Lerp(straightMidpoint, p1, 0.5);
      expectVectorClose(midpoint, expected);
      expect(midpoint.y).toBeGreaterThan(0);
      expect(midpoint.equals(p1)).toBe(false);
    });
  });

  describe('quadraticBezierTangent', () => {
    it('points from p0 toward p1 at t=0', () => {
      const p0 = new Vector3(0, 0, 0);
      const p1 = new Vector3(1, 0, 0);
      const p2 = new Vector3(2, 5, 0);
      const tangent = FlightPathMath.quadraticBezierTangent(p0, p1, p2, 0);
      expectVectorClose(tangent.normalizeToNew(), new Vector3(1, 0, 0));
    });
  });

  describe('quadraticBezierAcceleration', () => {
    it('is constant across all t (matches the analytic second derivative)', () => {
      const p0 = new Vector3(0, 0, 0);
      const p1 = new Vector3(5, 20, 0);
      const p2 = new Vector3(10, 0, 0);
      const acceleration = FlightPathMath.quadraticBezierAcceleration(p0, p1, p2);
      // acceleration = 2 * (p0 - 2*p1 + p2)
      expectVectorClose(acceleration, new Vector3(0, -80, 0));
    });
  });

  describe('cubicBezierPoint', () => {
    const p0 = new Vector3(0, 0, 0);
    const p1 = new Vector3(2, 0, 0);
    const p2 = new Vector3(8, 5, 0);
    const p3 = new Vector3(10, 0, 0);

    it('starts exactly at p0 and ends exactly at p3', () => {
      expectVectorClose(FlightPathMath.cubicBezierPoint(p0, p1, p2, p3, 0), p0);
      expectVectorClose(FlightPathMath.cubicBezierPoint(p0, p1, p2, p3, 1), p3);
    });
  });

  describe('cubicBezierTangent', () => {
    it('points from p0 toward p1 at t=0 (continuity handle direction)', () => {
      const p0 = new Vector3(0, 0, 0);
      const p1 = new Vector3(1, 0, 0);
      const p2 = new Vector3(5, 5, 0);
      const p3 = new Vector3(10, 0, 0);
      const tangent = FlightPathMath.cubicBezierTangent(p0, p1, p2, p3, 0);
      expectVectorClose(tangent.normalizeToNew(), new Vector3(1, 0, 0));
    });

    it('points from p2 toward p3 at t=1', () => {
      const p0 = new Vector3(0, 0, 0);
      const p1 = new Vector3(1, 0, 0);
      const p2 = new Vector3(5, 5, 0);
      const p3 = new Vector3(6, 5, 0);
      const tangent = FlightPathMath.cubicBezierTangent(p0, p1, p2, p3, 1);
      expectVectorClose(tangent.normalizeToNew(), new Vector3(1, 0, 0));
    });
  });

  describe('cubicBezierSecondDerivative', () => {
    it('matches the analytic value at t=0 and t=1', () => {
      const p0 = new Vector3(0, 0, 0);
      const p1 = new Vector3(2, 0, 0);
      const p2 = new Vector3(4, 10, 0);
      const p3 = new Vector3(10, 0, 0);

      // B''(0) = 6*(P0 - 2*P1 + P2)
      const expectedAtZero = p0.subtract(p1.scale(2)).add(p2).scale(6);
      expectVectorClose(FlightPathMath.cubicBezierSecondDerivative(p0, p1, p2, p3, 0), expectedAtZero);

      // B''(1) = 6*(P1 - 2*P2 + P3)
      const expectedAtOne = p1.subtract(p2.scale(2)).add(p3).scale(6);
      expectVectorClose(FlightPathMath.cubicBezierSecondDerivative(p0, p1, p2, p3, 1), expectedAtOne);
    });
  });

  describe('randomPerpendicularOffset', () => {
    it('produces a vector perpendicular to the given direction, with the requested magnitude', () => {
      const direction = new Vector3(1, 0, 0).normalize();
      for (let i = 0; i < 20; i++) {
        const offset = FlightPathMath.randomPerpendicularOffset(direction, 42);
        expect(offset.length()).toBeCloseTo(42, 4);
        expect(Math.abs(Vector3.Dot(offset.normalizeToNew(), direction))).toBeLessThan(1e-6);
      }
    });

    it('does not collapse when direction is parallel to world-up', () => {
      const offset = FlightPathMath.randomPerpendicularOffset(Vector3.Up(), 10);
      expect(offset.length()).toBeCloseTo(10, 4);
    });
  });
});
