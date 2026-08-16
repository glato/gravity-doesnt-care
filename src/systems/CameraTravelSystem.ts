/**
 * CameraTravelSystem - Smooth, eased "fly to" camera transitions.
 *
 * Interpolates both position and look-direction from the camera's current
 * pose to a viewing position near a target body, using wall-clock time
 * (independent of the simulation time scale) and an ease-in/out curve so the
 * flight feels like a deliberate, piloted approach rather than a snap-cut or
 * a linear slide. The destination is re-derived from the target's live
 * world position every frame, so a moving target (a planet or moon still on
 * its orbit) is tracked correctly throughout the flight.
 */

import { UniversalCamera, Vector3, Quaternion, Scalar } from '@babylonjs/core';
import { CelestialBody } from '../entities/CelestialBody';
import { InputManager } from './InputManager';
import { Logger } from '../core/Logger';
import { FlightPathMath } from '../utils/FlightPathMath';

const MIN_DURATION_SECONDS = 1.8;
const MAX_DURATION_SECONDS = 4.5;
const DURATION_PER_UNIT_DISTANCE = 0.0025;

const MIN_VIEW_DISTANCE = 6;
const MAX_VIEW_DISTANCE = 400;
const VIEW_DISTANCE_RADIUS_MULTIPLIER = 5;

// The flight path bows away from the straight line between start and end via
// a quadratic Bezier control point, so consecutive trips don't all hug the
// Y=0 ecliptic plane. Offset direction is randomized per flight (always with
// a meaningful vertical component, plus a little sideways variety) and its
// magnitude scales with trip distance so short hops get a gentle bump and
// long hops get a real swoop.
const ARC_HEIGHT_DISTANCE_FRACTION = 0.18;
const MIN_ARC_HEIGHT = 4;
const MAX_ARC_HEIGHT = 250;
const ARC_VERTICAL_WEIGHT_MIN = 0.6; // never let the vertical component vanish
const ARC_SIDEWAYS_WEIGHT_MAX = 0.5;

// The parking spot (and thus the final look angle) is tilted slightly
// downward relative to a dead-level approach, so arrivals consistently read
// as "swooping in from just above" rather than a flat head-on stare - a
// permanent framing effect, independent of the mid-flight arc above.
const ARRIVAL_ELEVATION_BIAS_MIN = 0.12;
const ARRIVAL_ELEVATION_BIAS_MAX = 0.28;

export class CameraTravelSystem {
  private active = false;
  private target: CelestialBody | null = null;
  private onArrive: (() => void) | null = null;

  private startPosition = Vector3.Zero();
  private startRotation = Quaternion.Identity();
  private approachDirection = Vector3.Forward();
  private arcOffset = Vector3.Zero();
  private viewDistance = MIN_VIEW_DISTANCE;
  private duration = MIN_DURATION_SECONDS;
  private elapsed = 0;
  private lastRealTime = performance.now() / 1000;

  constructor(
    private readonly camera: UniversalCamera,
    private readonly inputManager: InputManager
  ) {}

  /**
   * Begin (or redirect, if already travelling) a flight to the given body.
   * `onArrive` fires once, only on a completed (non-interrupted) arrival.
   */
  travelTo(target: CelestialBody, onArrive?: () => void): void {
    const targetPosition = target.getWorldPosition();
    const startPosition = this.camera.position.clone();

    const toTarget = targetPosition.subtract(startPosition);
    const distance = toTarget.length();
    const rawDirection =
      distance > 1e-3 ? toTarget.scale(1 / distance) : this.camera.getDirection(Vector3.Forward());

    const elevationBias = Scalar.RandomRange(ARRIVAL_ELEVATION_BIAS_MIN, ARRIVAL_ELEVATION_BIAS_MAX);
    const direction = CameraTravelSystem.applyArrivalElevationBias(rawDirection, elevationBias);

    this.startPosition = startPosition;
    this.startRotation = this.captureCurrentRotation();
    this.approachDirection = direction;
    this.arcOffset = CameraTravelSystem.computeArcOffset(direction, distance);
    this.viewDistance = Scalar.Clamp(
      target.getRadius() * VIEW_DISTANCE_RADIUS_MULTIPLIER,
      MIN_VIEW_DISTANCE,
      MAX_VIEW_DISTANCE
    );
    this.duration = Scalar.Clamp(
      distance * DURATION_PER_UNIT_DISTANCE,
      MIN_DURATION_SECONDS,
      MAX_DURATION_SECONDS
    );
    this.elapsed = 0;
    this.lastRealTime = performance.now() / 1000;
    this.target = target;
    this.onArrive = onArrive ?? null;
    this.active = true;

    Logger.info('CameraTravelSystem', `Travelling to ${target.name}`, {
      distance: distance.toFixed(1),
      duration: this.duration.toFixed(2),
      viewDistance: this.viewDistance.toFixed(1),
      arcHeight: this.arcOffset.length().toFixed(1),
      elevationBias: elevationBias.toFixed(2),
    });
  }

  isActive(): boolean {
    return this.active;
  }

  /**
   * Advance the in-progress flight. No-op when no flight is active, so this
   * is safe to call unconditionally every frame.
   */
  update(): void {
    if (!this.active || !this.target) return;

    if (this.inputManager.isSteeringInput()) {
      Logger.info('CameraTravelSystem', 'Travel interrupted by manual camera input');
      this.finish(false);
      return;
    }

    const now = performance.now() / 1000;
    const realDeltaTime = Math.min(now - this.lastRealTime, 0.1); // clamp tab-switch style gaps
    this.lastRealTime = now;

    this.elapsed += realDeltaTime;
    const t = Scalar.Clamp(this.elapsed / this.duration, 0, 1);
    const eased = FlightPathMath.easeInOutCubic(t);

    const currentTargetPosition = this.target.getWorldPosition();
    const endPosition = currentTargetPosition.subtract(this.approachDirection.scale(this.viewDistance));

    // Quadratic Bezier through a control point bowed off the straight line
    // (see arcOffset) instead of a plain Lerp, so the flight visibly changes
    // altitude instead of hugging the Y=0 ecliptic plane. The control point
    // is re-derived from the live endPosition every frame, same as the
    // endpoint itself, so a moving target is still tracked smoothly.
    const controlPoint = Vector3.Lerp(this.startPosition, endPosition, 0.5).add(this.arcOffset);
    const position = FlightPathMath.quadraticBezierPoint(this.startPosition, controlPoint, endPosition, eased);

    const desiredRotation = CameraTravelSystem.lookRotation(position, currentTargetPosition);
    const rotation = Quaternion.Slerp(this.startRotation, desiredRotation, eased);

    this.camera.position.copyFrom(position);
    this.camera.rotationQuaternion = rotation;

    if (t >= 1) {
      this.finish(true);
    }
  }

  /**
   * Abort an in-progress flight immediately, leaving the camera at its
   * current interpolated pose (control returns to the user right away).
   */
  cancel(): void {
    if (this.active) {
      this.finish(false);
    }
  }

  private finish(arrived: boolean): void {
    this.active = false;

    // Hand rotation back to Euler mode: CameraController drives free-fly
    // look via camera.rotation.x/y directly, which only has any effect while
    // camera.rotationQuaternion is null. Babylon's .d.ts declares this field
    // as non-nullable even though the engine treats it as optional at
    // runtime (TargetCamera checks `if (this.rotationQuaternion)` internally
    // and falls back to Euler rotation) - null is the documented reset.
    if (this.camera.rotationQuaternion) {
      this.camera.rotation = this.camera.rotationQuaternion.toEulerAngles();
      (this.camera as unknown as { rotationQuaternion: Quaternion | null }).rotationQuaternion = null;
    }

    const target = this.target;
    const callback = this.onArrive;
    this.target = null;
    this.onArrive = null;

    Logger.info(
      'CameraTravelSystem',
      `Travel ${arrived ? 'complete' : 'interrupted'}${target ? `: ${target.name}` : ''}`
    );

    if (arrived && callback) {
      callback();
    }
  }

  private captureCurrentRotation(): Quaternion {
    if (this.camera.rotationQuaternion) {
      return this.camera.rotationQuaternion.clone();
    }
    return Quaternion.FromEulerAngles(this.camera.rotation.x, this.camera.rotation.y, this.camera.rotation.z);
  }

  private static lookRotation(from: Vector3, to: Vector3): Quaternion {
    const forward = to.subtract(from);
    if (forward.lengthSquared() < 1e-8) {
      return Quaternion.Identity();
    }
    forward.normalize();
    return Quaternion.FromLookDirectionRH(forward, Vector3.Up());
  }

  /**
   * Tilt the raw start->target direction slightly downward before it's used
   * as the parking/approach direction. Since the camera parks just short of
   * the target along this direction (see endPosition in update()), a
   * downward-tilted approach direction means the parking spot ends up
   * slightly above the target - so arrivals consistently look down at the
   * body a little instead of dead level, regardless of where the trip
   * started.
   */
  private static applyArrivalElevationBias(direction: Vector3, bias: number): Vector3 {
    const tilted = direction.add(Vector3.Down().scale(bias));
    return tilted.lengthSquared() > 1e-8 ? tilted.normalize() : direction;
  }

  /**
   * Random offset (perpendicular to the flight direction) for the Bezier
   * control point: always a meaningful up/down swing plus a smaller random
   * sideways component, magnitude scaled to trip distance.
   */
  private static computeArcOffset(direction: Vector3, distance: number): Vector3 {
    const magnitude = Scalar.Clamp(distance * ARC_HEIGHT_DISTANCE_FRACTION, MIN_ARC_HEIGHT, MAX_ARC_HEIGHT);
    return FlightPathMath.randomPerpendicularOffset(
      direction,
      magnitude,
      ARC_VERTICAL_WEIGHT_MIN,
      ARC_SIDEWAYS_WEIGHT_MAX
    );
  }
}
