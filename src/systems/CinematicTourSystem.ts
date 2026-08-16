/**
 * CinematicTourSystem - Infinite, unattended "screensaver" flight through
 * the solar system.
 *
 * Chains an endless sequence of fly-by legs (never parking on a body, only
 * swooping past it) generated on the fly by `TourRouteGenerator`. Only the
 * current leg and one prefetched next leg are ever held in memory, so
 * memory use stays flat no matter how long the tour runs.
 *
 * The flight is built to read as ONE continuous flight, not a chain of
 * discrete hops, via two deliberate choices:
 *  - Position follows a cubic Bezier per leg whose first control point is
 *    derived from the *previous* leg's exit tangent (or, for the very
 *    first leg, the camera's current facing). That makes every leg start
 *    tangent-continuous with how the camera was already moving - the path
 *    only bends toward the new target as the leg progresses, instead of
 *    snapping to a fresh random heading at every waypoint.
 *  - Speed is a persistent "cruise speed" (units/sec) that only ever
 *    smoothly approaches a target speed (which varies by leg kind - grand
 *    jumps are fast, cluster hops are slow and lingering, Sun flybys are a
 *    brisk dramatic pass) via exponential smoothing. It is never forced to
 *    zero at a leg boundary; only the very first launch (from a standing
 *    start) ever ramps up from zero. The curve parameter itself is
 *    advanced via arc-length-normalized marching (dt_param = cruiseSpeed *
 *    dt / |tangent|), so real-world speed stays consistent across a curve
 *    regardless of how "stretched" the Bezier parametrization is locally.
 *
 * Orientation is layered on top of - and decoupled from - the position
 * path: it normally faces the flight direction (with a light banked roll
 * derived from the curve's local curvature), but is periodically blended
 * toward the Sun for a few seconds via an independent gaze state machine,
 * so the "look" can drift to the Sun without ever disturbing the flight
 * path itself. On top of that, the camera's *visual* facing is itself
 * smoothed toward the path's raw direction (heading.smoothingPerSecond) -
 * independent of how sharply the underlying curve bends - so turns read as
 * gradual, deliberate direction changes rather than a snap to the new
 * heading.
 *
 * Cruise speed also isn't flat across a leg: a proximity factor
 * (proximitySlowdown) smoothly throttles it down as the camera nears its
 * target and lets it climb back up while moving away, layered on top of
 * the per-kind target speed via the same smoothing used for inter-leg
 * tempo changes.
 *
 * Like `CameraTravelSystem`, all timing is wall-clock based (independent of
 * the simulation time scale) and any manual WASD/mouse input immediately
 * hands control back to the user.
 *
 * Besides `onLegStart` (fired the instant a new leg begins), `onLegEnding`
 * fires once per leg a few estimated seconds before it completes - a cheap,
 * approximate remaining-time check (see LEG_ENDING_LEAD_SECONDS) that lets
 * UI consumers (e.g. the science-fact card) fade out before the next leg's
 * onLegStart replaces their content, instead of an abrupt swap right at the
 * leg boundary.
 */

import { UniversalCamera, Vector3, Quaternion, Scalar } from '@babylonjs/core';
import { CelestialBody, CelestialBodyType } from '../entities/CelestialBody';
import { InputManager } from './InputManager';
import { TourRouteGenerator, TourLegKind, TourLegPlan } from './TourRouteGenerator';
import { FlightPathMath } from '../utils/FlightPathMath';
import { CinematicTourConfig, CinematicTourLegRangeConfig } from '../config/AppConfig';
import { Logger } from '../core/Logger';

export type TourStopReason = 'stopped' | 'interrupted';

// Arc-length marching safety: never let a near-zero local tangent magnitude
// (a near-degenerate spot on the curve) blow up the per-frame parameter
// step. Internal numerical-stability guards, not meaningful tuning knobs -
// deliberately not part of CinematicTourConfig.
const MIN_TANGENT_MAGNITUDE = 1e-3;
const MAX_PARAM_STEP_PER_FRAME = 0.25;

// The continuity handle (first control point) is placed along the entry
// tangent, sized relative to the leg's own scale, so consecutive legs bend
// into their swoop at a comparable rate regardless of how far apart their
// waypoints are.
const HANDLE_LENGTH_FRACTION = 0.35;
const MIN_HANDLE_LENGTH = 10;
const MAX_HANDLE_LENGTH = 400;

// Generate the next leg once the current one is mostly done, so the
// hand-off is seamless (no stall while a new leg is computed).
const PREFETCH_AT_PROGRESS = 0.75;

// How far ahead of a leg's actual end (in estimated seconds) onLegEnding
// fires - gives UI consumers (e.g. the science-fact card) a moment to fade
// out before the next leg's onLegStart replaces it, instead of an abrupt
// swap right at the boundary.
const LEG_ENDING_LEAD_SECONDS = 2;
// Guards the remaining-time estimate's division against a near-zero
// cruise speed (e.g. right at tour start, before it has ramped up) without
// producing NaN/Infinity - a genuinely slow-moving camera is correctly far
// from "ending soon" regardless.
const MIN_SPEED_FOR_REMAINING_ESTIMATE = 1e-3;

type GazeState = 'FORWARD' | 'TO_SUN' | 'HOLDING' | 'TO_FORWARD';

interface TourLeg {
  readonly p0: Vector3;
  readonly p1: Vector3; // continuity handle - keeps entry tangent-continuous with the previous leg
  readonly p2: Vector3; // near-body swoop control point
  readonly p3: Vector3; // runout/end point - becomes the next leg's p0
  readonly chordLength: number;
  readonly flybyDistance: number; // closest-approach distance to the target, used by the proximity slowdown
  readonly targetSpeed: number; // cruise-speed target for this leg, units/sec
  readonly target: CelestialBody;
  readonly kind: TourLegKind;
  t: number; // current curve parameter (0..1), advanced via arc-length marching
  endingNotified: boolean; // whether onLegEnding has already fired for this leg
}

export class CinematicTourSystem {
  private active = false;
  private router: TourRouteGenerator | null = null;
  private sun: CelestialBody | null = null;

  private currentLeg: TourLeg | null = null;
  private nextLeg: TourLeg | null = null;

  private cruiseSpeed = 0;
  private roll = 0;
  private previousTangent = Vector3.Forward();

  // The camera's actual visual facing, damped toward the path's raw
  // direction each frame (see composeCameraPose) - decoupled from
  // `previousTangent`, which stays the exact geometric curve tangent used
  // for path continuity between legs.
  private smoothedForwardRotation: Quaternion = Quaternion.Identity();

  private gazeState: GazeState = 'FORWARD';
  private gazeTimer = 0;
  private gazeHoldDuration = 0;
  private nextGazeDelay = 0;
  private gazeBlend = 0;

  private lastRealTime = performance.now() / 1000;

  private readonly maxRollRadians: number;

  constructor(
    private readonly camera: UniversalCamera,
    private readonly inputManager: InputManager,
    private readonly bodies: readonly CelestialBody[],
    private readonly config: CinematicTourConfig,
    private readonly onLegStart: (target: CelestialBody, kind: TourLegKind) => void,
    private readonly onLegEnding: (target: CelestialBody) => void,
    private readonly onStopped: (reason: TourStopReason) => void
  ) {
    this.maxRollRadians = (config.banking.maxRollDegrees * Math.PI) / 180;
  }

  start(): void {
    if (this.active) return;

    this.sun = this.bodies.find((body) => body.type === CelestialBodyType.STAR) ?? null;
    this.router = new TourRouteGenerator(this.bodies);

    this.cruiseSpeed = 0; // ramps up smoothly via the same speed-smoothing used between legs
    this.roll = 0;
    this.previousTangent = this.camera.getDirection(Vector3.Forward()).normalize();
    this.smoothedForwardRotation = this.captureCameraRotation();
    this.resetGazeSchedule();

    this.lastRealTime = performance.now() / 1000;
    this.currentLeg = this.buildLeg(this.camera.position.clone(), this.previousTangent, this.router.next());
    this.nextLeg = null;
    this.active = true;

    Logger.info('CinematicTourSystem', 'Tour started', { firstTarget: this.currentLeg.target.name });
    this.onLegStart(this.currentLeg.target, this.currentLeg.kind);
  }

  stop(): void {
    if (!this.active) return;
    this.finish('stopped');
  }

  isActive(): boolean {
    return this.active;
  }

  /**
   * Advance the tour. No-op when inactive, so this is safe to call
   * unconditionally every frame.
   */
  update(): void {
    if (!this.active || !this.currentLeg) return;

    if (this.inputManager.isSteeringInput()) {
      Logger.info('CinematicTourSystem', 'Tour interrupted by manual camera input');
      this.finish('interrupted');
      return;
    }

    const now = performance.now() / 1000;
    const dt = Math.min(now - this.lastRealTime, 0.1); // clamp tab-switch style gaps
    this.lastRealTime = now;

    this.advanceLeg(dt);
    this.updateGaze(dt);
    this.composeCameraPose(dt);
  }

  private advanceLeg(dt: number): void {
    const leg = this.currentLeg;
    if (!leg || !this.router) return;

    // speedSmoothingSeconds only governs the *base* cruising tempo (the
    // slow, relaxed ramp between a leg's own target speed and the next
    // leg's) - it deliberately does NOT also gate the proximity slowdown
    // below. The proximity factor already varies continuously with live
    // distance to the target (see computeProximityFactor's eased curve),
    // so it needs no extra lag; routing it through the same multi-second
    // smoothing made it nearly imperceptible, since at typical cruise
    // speeds the camera can cross the whole slowdown zone in well under a
    // second - long before a several-second time constant has caught up.
    const speedSmoothing = 1 - Math.exp(-dt / this.config.speedSmoothingSeconds);
    this.cruiseSpeed = Scalar.Lerp(this.cruiseSpeed, leg.targetSpeed, speedSmoothing);
    const effectiveSpeed = this.cruiseSpeed * this.computeProximityFactor(leg);

    // Arc-length-normalized marching: advance the curve parameter so
    // real-world speed matches effectiveSpeed regardless of how the
    // Bezier's parameter-to-distance mapping varies locally.
    const tangentMagnitude = FlightPathMath.cubicBezierTangent(leg.p0, leg.p1, leg.p2, leg.p3, leg.t).length();
    const paramStep = (effectiveSpeed * dt) / Math.max(tangentMagnitude, MIN_TANGENT_MAGNITUDE);
    leg.t = Math.min(1, leg.t + Math.min(paramStep, MAX_PARAM_STEP_PER_FRAME));

    // Cheap, approximate "are we about to finish this leg?" check: remaining
    // straight-line distance to the leg's own endpoint divided by the
    // current effective speed. Not exact (chordLength is the P0->P3 chord,
    // not the true curve arc length, and effectiveSpeed keeps changing), but
    // good enough for a soft UI lead-time - a few scalar ops per frame,
    // negligible next to the Bezier/quaternion math already done here.
    if (!leg.endingNotified && leg.t < 1) {
      const remainingDistance = (1 - leg.t) * leg.chordLength;
      const remainingTime = remainingDistance / Math.max(effectiveSpeed, MIN_SPEED_FOR_REMAINING_ESTIMATE);
      if (remainingTime <= LEG_ENDING_LEAD_SECONDS) {
        leg.endingNotified = true;
        this.onLegEnding(leg.target);
      }
    }

    if (!this.nextLeg && leg.t >= PREFETCH_AT_PROGRESS) {
      this.nextLeg = this.buildLeg(leg.p3, this.currentExitTangent(), this.router.next());
    }

    if (leg.t >= 1) {
      this.currentLeg = this.nextLeg ?? this.buildLeg(leg.p3, this.currentExitTangent(), this.router.next());
      this.nextLeg = null;
      Logger.info('CinematicTourSystem', `Now passing ${this.currentLeg.target.name}`, {
        kind: this.currentLeg.kind,
      });
      this.onLegStart(this.currentLeg.target, this.currentLeg.kind);
    }
  }

  /**
   * Direction the current leg's curve is heading at its current parameter -
   * used both to prefetch the next leg's entry tangent (a close-enough
   * approximation once the leg is mostly flown) and to seed a fallback leg
   * built on the spot if nothing was prefetched in time.
   */
  private currentExitTangent(): Vector3 {
    const leg = this.currentLeg;
    if (!leg) return this.previousTangent;
    const tangent = FlightPathMath.cubicBezierTangent(leg.p0, leg.p1, leg.p2, leg.p3, leg.t);
    return tangent.lengthSquared() > 1e-8 ? tangent.normalize() : this.previousTangent;
  }

  /**
   * How much to throttle the leg's target speed based on live distance to
   * its target: 1 (no throttle) beyond the slowdown radius, easing down to
   * `minSpeedFactor` right at closest approach (flyby distance), and back
   * up again as the camera moves past the target toward the runout point.
   * Distance is measured against the target's live world position (it may
   * be orbiting), same as the rest of the tour's live-tracking approach.
   *
   * Two adjustments on top of the raw distance ratio, both leaving
   * `easeInOutCubic` itself untouched:
   *  - The zone radius is capped to a fraction of the leg's own chord
   *    length, so a short leg (e.g. a cluster hop between nearby moons)
   *    can't have its entire duration swallowed by an oversized zone.
   *  - The full proximity range is mapped onto a *narrower* slice of
   *    easeInOutCubic's own [0,1] domain (skipping edgeMarginFraction off
   *    each end), instead of evaluating the curve over its whole domain.
   *    easeInOutCubic is flat at both ends by design; evaluated over its
   *    full domain, that flatness eats a large chunk of the *physical*
   *    zone on each side, making the slowdown/recovery feel late and
   *    compressed into a short middle stretch. Skipping past the flat
   *    margins pulls the curve's steep, responsive part out to (almost)
   *    the true zone boundaries instead, at the cost of a small, in
   *    practice imperceptible jump right at the very edge (factor is
   *    ~99% of full speed there instead of exactly 100%).
   */
  private computeProximityFactor(leg: TourLeg): number {
    const config = this.config.proximitySlowdown;
    if (!config.enabled) return 1;

    const position = FlightPathMath.cubicBezierPoint(leg.p0, leg.p1, leg.p2, leg.p3, leg.t);
    const distance = Vector3.Distance(position, leg.target.getWorldPosition());

    const uncappedRadius = leg.flybyDistance * config.radiusMultiplier;
    const slowdownRadius = Math.min(uncappedRadius, leg.chordLength * config.maxRadiusFractionOfLeg);
    if (slowdownRadius <= leg.flybyDistance) return 1; // degenerate config/geometry guard

    const ratio = (distance - leg.flybyDistance) / (slowdownRadius - leg.flybyDistance);
    if (ratio >= 1) return 1; // clearly outside the zone - full speed, no remap involved at all

    // Map the full [0,1] proximity range onto a *narrower* slice of
    // easeInOutCubic's own domain (skipping its flat outer margins),
    // instead of stretching a subset of proximity onto the full domain -
    // that's what actually pulls the curve's steep, responsive part
    // toward the true zone boundaries instead of leaving it stranded in
    // the middle. Only the lower bound is clamped here (distance can
    // dip below flybyDistance on an especially tight pass) - the upper
    // bound was already handled by the early return above, so a point
    // genuinely outside the zone gets exactly 1, not a permanent ~1%
    // remap artifact that would otherwise apply at every distance, not
    // just at the boundary.
    const rawProximity = Math.max(0, ratio);
    const margin = Scalar.Clamp(config.edgeMarginFraction, 0, 0.45);
    const remapped = margin + rawProximity * (1 - 2 * margin);

    const eased = FlightPathMath.easeInOutCubic(remapped);
    return config.minSpeedFactor + (1 - config.minSpeedFactor) * eased;
  }

  private composeCameraPose(dt: number): void {
    const leg = this.currentLeg;
    if (!leg) return;

    const position = FlightPathMath.cubicBezierPoint(leg.p0, leg.p1, leg.p2, leg.p3, leg.t);
    const tangent = FlightPathMath.cubicBezierTangent(leg.p0, leg.p1, leg.p2, leg.p3, leg.t);
    const forward = tangent.lengthSquared() > 1e-8 ? tangent.normalize() : this.previousTangent;
    this.previousTangent = forward;

    const acceleration = FlightPathMath.cubicBezierSecondDerivative(leg.p0, leg.p1, leg.p2, leg.p3, leg.t);
    const rollTarget = this.computeBankRoll(acceleration, leg.chordLength, forward);
    const rollSmoothing = 1 - Math.exp(-dt * this.config.banking.smoothingPerSecond);
    this.roll = Scalar.Lerp(this.roll, rollTarget, rollSmoothing);

    const rawForwardRotation = Quaternion.RotationAxis(forward, this.roll).multiply(
      Quaternion.FromLookDirectionRH(forward, Vector3.Up())
    );

    // Heading damping: let the camera's actual facing lag gently behind the
    // path's raw direction, independent of how sharply the curve itself
    // bends - this is what makes turns read as a gradual, deliberate
    // change of course instead of a snap to the new heading.
    const headingSmoothing = 1 - Math.exp(-dt * this.config.heading.smoothingPerSecond);
    this.smoothedForwardRotation = Quaternion.Slerp(this.smoothedForwardRotation, rawForwardRotation, headingSmoothing);
    const forwardRotation = this.smoothedForwardRotation;

    let finalRotation = forwardRotation;
    if (this.gazeBlend > 1e-4 && this.sun) {
      const sunDirection = this.sun.getWorldPosition().subtract(position);
      if (sunDirection.lengthSquared() > 1e-6) {
        sunDirection.normalize();
        const sunRotation = Quaternion.FromLookDirectionRH(sunDirection, Vector3.Up());
        finalRotation = Quaternion.Slerp(forwardRotation, sunRotation, this.gazeBlend);
      }
    }

    this.camera.position.copyFrom(position);
    this.camera.rotationQuaternion = finalRotation;
  }

  private resetGazeSchedule(): void {
    this.gazeState = 'FORWARD';
    this.gazeTimer = 0;
    this.gazeBlend = 0;
    this.nextGazeDelay = Scalar.RandomRange(
      this.config.sunGaze.intervalMinSeconds,
      this.config.sunGaze.intervalMaxSeconds
    );
  }

  private updateGaze(dt: number): void {
    if (!this.config.sunGaze.enabled) return;

    // Don't schedule a gaze window during a Sun flyby leg itself - the
    // flight already delivers the "looking toward the Sun" beat.
    if (this.currentLeg?.kind === 'sunFlyby' && this.gazeState === 'FORWARD') {
      return;
    }

    this.gazeTimer += dt;
    const blendSeconds = this.config.sunGaze.blendSeconds;

    switch (this.gazeState) {
      case 'FORWARD':
        this.gazeBlend = 0;
        if (this.gazeTimer >= this.nextGazeDelay) {
          this.gazeState = 'TO_SUN';
          this.gazeTimer = 0;
        }
        break;
      case 'TO_SUN': {
        const t = Scalar.Clamp(this.gazeTimer / blendSeconds, 0, 1);
        this.gazeBlend = FlightPathMath.easeInOutCubic(t);
        if (t >= 1) {
          this.gazeState = 'HOLDING';
          this.gazeTimer = 0;
          this.gazeHoldDuration = Scalar.RandomRange(
            this.config.sunGaze.holdMinSeconds,
            this.config.sunGaze.holdMaxSeconds
          );
        }
        break;
      }
      case 'HOLDING':
        this.gazeBlend = 1;
        if (this.gazeTimer >= this.gazeHoldDuration) {
          this.gazeState = 'TO_FORWARD';
          this.gazeTimer = 0;
        }
        break;
      case 'TO_FORWARD': {
        const t = Scalar.Clamp(this.gazeTimer / blendSeconds, 0, 1);
        this.gazeBlend = 1 - FlightPathMath.easeInOutCubic(t);
        if (t >= 1) {
          this.gazeState = 'FORWARD';
          this.gazeTimer = 0;
          this.nextGazeDelay = Scalar.RandomRange(
            this.config.sunGaze.intervalMinSeconds,
            this.config.sunGaze.intervalMaxSeconds
          );
        }
        break;
      }
    }
  }

  private buildLeg(startPosition: Vector3, entryTangent: Vector3, plan: TourLegPlan): TourLeg {
    const target = plan.target;
    const targetPosition = target.getWorldPosition();

    const toTarget = targetPosition.subtract(startPosition);
    const distance = toTarget.length();
    const approachDirection = distance > 1e-3 ? toTarget.scale(1 / distance) : entryTangent;

    const flybyDistance = Scalar.Clamp(
      target.getRadius() * this.config.flyby.radiusMultiplier,
      this.config.flyby.minDistance,
      this.config.flyby.maxDistance
    );
    // The near-body point is used as a Bezier *control* point (not an
    // endpoint), so the curve bows close to the body without ever passing
    // through it - a swoop, not a collision course.
    const nearBodyPoint = targetPosition.add(FlightPathMath.randomPerpendicularOffset(approachDirection, flybyDistance));

    // Continuity handle: start the curve exactly tangent to how the
    // previous leg (or, for the very first leg, the camera's current
    // facing) was already moving, so consecutive legs never "snap" to a
    // new heading - the curve only bends toward the new target as t
    // increases.
    const handleDistance = Scalar.Clamp(
      Vector3.Distance(startPosition, nearBodyPoint) * HANDLE_LENGTH_FRACTION,
      MIN_HANDLE_LENGTH,
      MAX_HANDLE_LENGTH
    );
    const continuityHandle = startPosition.add(entryTangent.scale(handleDistance));

    const { durationMinSeconds, durationMaxSeconds, speedMin, speedMax, runoutMin, runoutMax } =
      this.rangesForKind(plan.kind);
    const continuation = nearBodyPoint.subtract(continuityHandle);
    const continuationDirection =
      continuation.lengthSquared() > 1e-6 ? continuation.normalize() : approachDirection;
    const runoutDistance = Scalar.RandomRange(runoutMin, runoutMax);
    const endPosition = nearBodyPoint.add(continuationDirection.scale(runoutDistance));

    // Control-polygon length (P0->P1->P2->P3) is an upper bound on the
    // curve's true arc length - dividing it by a desired duration gives a
    // speed target that keeps typical-distance legs close to that pacing,
    // while the per-kind clamp below prevents a rare, very long jump (or a
    // very short one) from implying an absurd crawl or warp speed.
    const pathLengthEstimate =
      Vector3.Distance(startPosition, continuityHandle) +
      Vector3.Distance(continuityHandle, nearBodyPoint) +
      Vector3.Distance(nearBodyPoint, endPosition);
    const desiredDuration = Scalar.RandomRange(durationMinSeconds, durationMaxSeconds);
    const targetSpeed = Scalar.Clamp(pathLengthEstimate / desiredDuration, speedMin, speedMax);

    return {
      p0: startPosition,
      p1: continuityHandle,
      p2: nearBodyPoint,
      p3: endPosition,
      chordLength: Vector3.Distance(startPosition, endPosition),
      flybyDistance,
      targetSpeed,
      target,
      kind: plan.kind,
      t: 0,
      endingNotified: false,
    };
  }

  /**
   * Camera's current orientation as a Quaternion, regardless of whether
   * it's presently driven in Euler mode (free-fly, `rotationQuaternion ===
   * null`) or Quaternion mode (mirrors `CameraTravelSystem`'s equivalent).
   */
  private captureCameraRotation(): Quaternion {
    if (this.camera.rotationQuaternion) {
      return this.camera.rotationQuaternion.clone();
    }
    return Quaternion.FromEulerAngles(this.camera.rotation.x, this.camera.rotation.y, this.camera.rotation.z);
  }

  private finish(reason: TourStopReason): void {
    this.active = false;

    // Hand rotation back to Euler mode: CameraController drives free-fly
    // look via camera.rotation.x/y directly, which only has any effect
    // while camera.rotationQuaternion is null (see CameraTravelSystem for
    // the same reset and its rationale).
    if (this.camera.rotationQuaternion) {
      this.camera.rotation = this.camera.rotationQuaternion.toEulerAngles();
      (this.camera as unknown as { rotationQuaternion: Quaternion | null }).rotationQuaternion = null;
    }

    this.currentLeg = null;
    this.nextLeg = null;
    this.router = null;
    this.sun = null;
    this.cruiseSpeed = 0;

    Logger.info('CinematicTourSystem', `Tour ${reason}`);
    this.onStopped(reason);
  }

  private computeBankRoll(acceleration: Vector3, chordLength: number, forward: Vector3): number {
    const right = Vector3.Cross(Vector3.Up(), forward);
    if (right.lengthSquared() < 1e-8 || chordLength < 1e-3) return 0;
    right.normalize();

    const lateral = Vector3.Dot(acceleration, right);
    const normalized = lateral / chordLength;
    return Scalar.Clamp(normalized * this.config.banking.sensitivity, -this.maxRollRadians, this.maxRollRadians);
  }

  private rangesForKind(kind: TourLegKind): CinematicTourLegRangeConfig {
    switch (kind) {
      case 'cluster':
        return this.config.cluster;
      case 'sunFlyby':
        return this.config.sunFlyby;
      case 'grand':
      default:
        return this.config.grand;
    }
  }
}

export type { TourLegKind };
