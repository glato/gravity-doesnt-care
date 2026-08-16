/**
 * FlightPathMath - Pure curve/interpolation helpers shared by camera flight
 * systems (point-to-point "Travel to" and the infinite cinematic tour).
 * No Babylon Scene/Camera dependency beyond Vector3, so this stays
 * independently unit-testable and framework-agnostic.
 */

import { Vector3 } from '@babylonjs/core';

export class FlightPathMath {
  /**
   * Cubic ease-in/out: zero velocity at both t=0 and t=1. Chaining curves
   * end-to-end with this easing naturally avoids velocity discontinuities
   * at the seams, without needing full spline continuity.
   */
  static easeInOutCubic(t: number): number {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  /** Point on a quadratic Bezier curve at parameter t (0..1). */
  static quadraticBezierPoint(p0: Vector3, p1: Vector3, p2: Vector3, t: number): Vector3 {
    const a = Vector3.Lerp(p0, p1, t);
    const b = Vector3.Lerp(p1, p2, t);
    return Vector3.Lerp(a, b, t);
  }

  /** Unnormalized tangent (velocity) of a quadratic Bezier curve at parameter t. */
  static quadraticBezierTangent(p0: Vector3, p1: Vector3, p2: Vector3, t: number): Vector3 {
    return p1
      .subtract(p0)
      .scale(2 * (1 - t))
      .add(p2.subtract(p1).scale(2 * t));
  }

  /**
   * Second derivative (acceleration) of a quadratic Bezier curve - constant
   * at every t, so callers can compute it once per curve instead of every
   * frame and reuse it (e.g. to derive a banking/roll angle).
   */
  static quadraticBezierAcceleration(p0: Vector3, p1: Vector3, p2: Vector3): Vector3 {
    return p0.add(p2).subtract(p1.scale(2)).scale(2);
  }

  /** Point on a cubic Bezier curve at parameter t (0..1). */
  static cubicBezierPoint(p0: Vector3, p1: Vector3, p2: Vector3, p3: Vector3, t: number): Vector3 {
    const oneMinusT = 1 - t;
    return p0
      .scale(oneMinusT * oneMinusT * oneMinusT)
      .add(p1.scale(3 * oneMinusT * oneMinusT * t))
      .add(p2.scale(3 * oneMinusT * t * t))
      .add(p3.scale(t * t * t));
  }

  /** Unnormalized tangent (velocity) of a cubic Bezier curve at parameter t. */
  static cubicBezierTangent(p0: Vector3, p1: Vector3, p2: Vector3, p3: Vector3, t: number): Vector3 {
    const oneMinusT = 1 - t;
    return p1
      .subtract(p0)
      .scale(3 * oneMinusT * oneMinusT)
      .add(p2.subtract(p1).scale(6 * oneMinusT * t))
      .add(p3.subtract(p2).scale(3 * t * t));
  }

  /**
   * Second derivative (acceleration) of a cubic Bezier curve at parameter t.
   * Unlike the quadratic case this varies with t (it's linear in t), so
   * callers evaluate it per frame rather than caching a single value.
   */
  static cubicBezierSecondDerivative(p0: Vector3, p1: Vector3, p2: Vector3, p3: Vector3, t: number): Vector3 {
    const start = p0.subtract(p1.scale(2)).add(p2); // P0 - 2*P1 + P2
    const end = p1.subtract(p2.scale(2)).add(p3); // P1 - 2*P2 + P3
    return start.scale(6 * (1 - t)).add(end.scale(6 * t));
  }

  /**
   * Random offset perpendicular to `direction`, blending a dominant
   * vertical component with a smaller sideways component so consecutive
   * curves don't all bow the same way or hug a single plane.
   */
  static randomPerpendicularOffset(
    direction: Vector3,
    magnitude: number,
    verticalWeightMin = 0.6,
    sidewaysWeightMax = 0.5
  ): Vector3 {
    const reference = Math.abs(Vector3.Dot(direction, Vector3.Up())) > 0.98 ? Vector3.Right() : Vector3.Up();
    const sideAxis = Vector3.Cross(direction, reference).normalize();
    const upAxis = Vector3.Cross(sideAxis, direction).normalize();

    const verticalSign = Math.random() < 0.5 ? -1 : 1;
    const verticalWeight = verticalWeightMin + Math.random() * (1 - verticalWeightMin);
    const sidewaysWeight = (Math.random() * 2 - 1) * sidewaysWeightMax;

    const offsetDirection = upAxis.scale(verticalSign * verticalWeight).add(sideAxis.scale(sidewaysWeight));
    if (offsetDirection.lengthSquared() < 1e-8) {
      offsetDirection.copyFrom(upAxis);
    } else {
      offsetDirection.normalize();
    }

    return offsetDirection.scale(magnitude);
  }
}
