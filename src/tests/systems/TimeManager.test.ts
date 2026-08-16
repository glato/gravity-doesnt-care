/**
 * Unit tests for TimeManager
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { TimeManager } from '../../systems/TimeManager';

describe('TimeManager', () => {
  let timeManager: TimeManager;

  beforeEach(() => {
    // Mock performance.now()
    vi.useFakeTimers();
    timeManager = new TimeManager();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('initialization', () => {
    it('should start with simulation time at 0', () => {
      expect(timeManager.getSimulationTime()).toBe(0);
    });

    it('should start with time scale at 1.0', () => {
      expect(timeManager.getTimeScale()).toBe(1.0);
    });

    it('should not be paused initially', () => {
      expect(timeManager.getPaused()).toBe(false);
    });
  });

  describe('setTimeScale', () => {
    it('should set time scale correctly', () => {
      timeManager.setTimeScale(2.0);
      expect(timeManager.getTimeScale()).toBe(2.0);
    });

    it('should not allow negative time scale', () => {
      timeManager.setTimeScale(-1.0);
      expect(timeManager.getTimeScale()).toBe(0);
    });

    it('should allow zero time scale', () => {
      timeManager.setTimeScale(0);
      expect(timeManager.getTimeScale()).toBe(0);
    });
  });

  describe('pause and resume', () => {
    it('should pause simulation', () => {
      timeManager.pause();
      expect(timeManager.getPaused()).toBe(true);
    });

    it('should resume simulation', () => {
      timeManager.pause();
      timeManager.resume();
      expect(timeManager.getPaused()).toBe(false);
    });

    it('should toggle pause state', () => {
      expect(timeManager.getPaused()).toBe(false);
      timeManager.togglePause();
      expect(timeManager.getPaused()).toBe(true);
      timeManager.togglePause();
      expect(timeManager.getPaused()).toBe(false);
    });

    it('should return 0 deltaTime when paused', () => {
      timeManager.pause();
      const deltaTime = timeManager.update();
      expect(deltaTime).toBe(0);
    });
  });

  describe('reset', () => {
    it('should reset simulation time to 0', () => {
      // Simulate some time passing
      vi.advanceTimersByTime(1000);
      timeManager.update();
      
      expect(timeManager.getSimulationTime()).toBeGreaterThan(0);
      
      timeManager.reset();
      expect(timeManager.getSimulationTime()).toBe(0);
    });
  });
});



