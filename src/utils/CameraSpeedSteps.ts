/**
 * CameraSpeedSteps - helper for discrete camera speed steps
 *
 * Provides a canonical ordered list of speed multipliers and helpers
 * to step up/down from a current factor.
 */
export const SPEED_STEPS = [0.1, 0.2, 0.5, 1, 2, 3, 5];

export function getNextFactor(current: number): number {
  let idx = SPEED_STEPS.indexOf(current);
  if (idx === -1) {
    idx = SPEED_STEPS.indexOf(1);
    if (idx === -1) idx = 0;
  }
  const next = Math.min(SPEED_STEPS.length - 1, idx + 1);
  return SPEED_STEPS[next];
}

export function getPrevFactor(current: number): number {
  let idx = SPEED_STEPS.indexOf(current);
  if (idx === -1) {
    idx = SPEED_STEPS.indexOf(1);
    if (idx === -1) idx = 0;
  }
  const prev = Math.max(0, idx - 1);
  return SPEED_STEPS[prev];
}

