/**
 * Unit tests for CameraSpeedSteps helper
 */
import { describe, it, expect } from 'vitest';
import { getNextFactor, getPrevFactor, SPEED_STEPS } from '../../utils/CameraSpeedSteps';

describe('CameraSpeedSteps', () => {
  it('should have 1x present', () => {
    expect(SPEED_STEPS).toContain(1);
  });

  it('next factor from 1 should be 2', () => {
    expect(getNextFactor(1)).toBe(2);
  });

  it('prev factor from 1 should be 0.5', () => {
    expect(getPrevFactor(1)).toBe(0.5);
  });

  it('next factor at max remains max', () => {
    const max = SPEED_STEPS[SPEED_STEPS.length - 1];
    expect(getNextFactor(max)).toBe(max);
  });

  it('prev factor at min remains min', () => {
    const min = SPEED_STEPS[0];
    expect(getPrevFactor(min)).toBe(min);
  });

  it('unknown current factor falls back to 1x base', () => {
    expect(getNextFactor(0.33)).toBe(2); // next after 1x
    expect(getPrevFactor(0.33)).toBe(0.5); // prev before 1x
  });
});

