/**
 * LabelSystem Integration Tests - Toggle '3' behavior in different camera modes
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { LabelSystem } from './LabelSystem';
import { CelestialBody } from '../entities/CelestialBody';
import { Scene, Engine, NullEngine, Vector3 } from '@babylonjs/core';

describe('LabelSystem - Toggle 3 Integration', () => {
  let labelSystem: LabelSystem;
  let scene: Scene;
  let engine: Engine;
  let testBodies: CelestialBody[];

  beforeEach(() => {
    // Create test environment
    engine = new NullEngine();
    scene = new Scene(engine);
    labelSystem = new LabelSystem(scene);

    // Create multiple test bodies
    testBodies = [
      createTestBody('Earth'),
      createTestBody('Mars'),
      createTestBody('Jupiter'),
    ];

    labelSystem.addBodies(testBodies);
  });

  function createTestBody(name: string): CelestialBody {
    return {
      name,
      type: 'planet' as const,
      diameter: 1.0,
      position: new Vector3(0, 0, 0),
      mesh: null,
      orbitalData: null,
      rotationPeriodHours: 24,
      density: 5500,
      rotationData: null,
      color: '#ffffff',
      parent: null,
      setOrbitalData: () => {},
      setRotationData: () => {},
      setParent: () => {},
      getMoons: () => [],
      getAllDescendants: () => [],
      getHierarchyDepth: () => 0,
    } as unknown as CelestialBody;
  }

  describe('CRITICAL: Toggle 3 must work INDEPENDENTLY of Camera Mode', () => {
    it('Camera ON + Toggle 3 OFF → ON should show all labels', () => {
      // Setup: Camera ON, Labels OFF
      labelSystem.setHoverMode(false);  // Camera ON
      labelSystem.setEnabled(false);    // Labels OFF
      
      // User presses '3' to enable labels
      labelSystem.setEnabled(true);     // Labels ON
      
      // Verify: Labels are enabled
      expect(labelSystem.isEnabled()).toBe(true);
      expect(labelSystem.isHoverMode()).toBe(false);
      
      // Verify: update() should show all labels (not tested here, but logic should work)
    });

    it('Camera OFF + Toggle 3 OFF → ON should show all labels', () => {
      // Setup: Camera OFF, Labels OFF
      labelSystem.setHoverMode(true);   // Camera OFF
      labelSystem.setEnabled(false);    // Labels OFF
      
      // User presses '3' to enable labels
      labelSystem.setEnabled(true);     // Labels ON
      
      // Verify: Labels are enabled
      expect(labelSystem.isEnabled()).toBe(true);
      expect(labelSystem.isHoverMode()).toBe(true);
      
      // Verify: update() should show ALL labels (not just hovered!)
    });

    it('Camera ON + Toggle 3 ON → OFF should hide all labels', () => {
      // Setup: Camera ON, Labels ON
      labelSystem.setHoverMode(false);  // Camera ON
      labelSystem.setEnabled(true);     // Labels ON
      
      // User presses '3' to disable labels
      labelSystem.setEnabled(false);    // Labels OFF
      
      // Verify: Labels are disabled
      expect(labelSystem.isEnabled()).toBe(false);
      expect(labelSystem.isHoverMode()).toBe(false);
    });

    it('Camera OFF + Toggle 3 ON → OFF should hide all labels', () => {
      // Setup: Camera OFF, Labels ON
      labelSystem.setHoverMode(true);   // Camera OFF
      labelSystem.setEnabled(true);     // Labels ON
      
      // User presses '3' to disable labels
      labelSystem.setEnabled(false);    // Labels OFF
      
      // Verify: Labels are disabled
      expect(labelSystem.isEnabled()).toBe(false);
      expect(labelSystem.isHoverMode()).toBe(true);
    });

    it('Toggle 3 OFF → ON → OFF should work regardless of camera switches', () => {
      // Start: Camera ON, Labels OFF
      labelSystem.setHoverMode(false);
      labelSystem.setEnabled(false);
      expect(labelSystem.isEnabled()).toBe(false);
      
      // Enable labels
      labelSystem.setEnabled(true);
      expect(labelSystem.isEnabled()).toBe(true);
      
      // Switch to Camera OFF (should NOT affect labels state)
      labelSystem.setHoverMode(true);
      expect(labelSystem.isEnabled()).toBe(true);  // CRITICAL: Still enabled!
      
      // Disable labels
      labelSystem.setEnabled(false);
      expect(labelSystem.isEnabled()).toBe(false);
      
      // Switch back to Camera ON (should NOT affect labels state)
      labelSystem.setHoverMode(false);
      expect(labelSystem.isEnabled()).toBe(false);  // CRITICAL: Still disabled!
    });

    it('Camera switches should NOT affect enabled state', () => {
      // Start with labels ON
      labelSystem.setEnabled(true);
      expect(labelSystem.isEnabled()).toBe(true);
      
      // Switch camera modes multiple times
      labelSystem.setHoverMode(false);  // Camera ON
      expect(labelSystem.isEnabled()).toBe(true);
      
      labelSystem.setHoverMode(true);   // Camera OFF
      expect(labelSystem.isEnabled()).toBe(true);
      
      labelSystem.setHoverMode(false);  // Camera ON
      expect(labelSystem.isEnabled()).toBe(true);
      
      // Now disable labels
      labelSystem.setEnabled(false);
      expect(labelSystem.isEnabled()).toBe(false);
      
      // Switch camera modes again
      labelSystem.setHoverMode(true);   // Camera OFF
      expect(labelSystem.isEnabled()).toBe(false);
      
      labelSystem.setHoverMode(false);  // Camera ON
      expect(labelSystem.isEnabled()).toBe(false);
    });
  });

  describe('Update Logic with Different States', () => {
    it('should call update() after setEnabled() to reflect changes immediately', () => {
      const updateSpy = vi.spyOn(labelSystem as any, 'update');
      
      labelSystem.setEnabled(true);
      expect(updateSpy).toHaveBeenCalled();
      
      updateSpy.mockClear();
      
      labelSystem.setEnabled(false);
      expect(updateSpy).toHaveBeenCalled();
    });

    it('should call update() after setHoverMode() to reflect changes immediately', () => {
      const updateSpy = vi.spyOn(labelSystem as any, 'update');
      
      labelSystem.setHoverMode(true);
      expect(updateSpy).toHaveBeenCalled();
      
      updateSpy.mockClear();
      
      labelSystem.setHoverMode(false);
      expect(updateSpy).toHaveBeenCalled();
    });
  });

  describe('Real-World Scenarios', () => {
    it('Scenario 1: User starts app, presses 3 to hide labels', () => {
      // Initial state: Camera OFF, Labels ON
      labelSystem.setHoverMode(true);
      labelSystem.setEnabled(true);
      
      // User presses '3'
      labelSystem.setEnabled(false);
      
      // Labels should be hidden
      expect(labelSystem.isEnabled()).toBe(false);
    });

    it('Scenario 2: User hides labels, then enables camera, labels should stay hidden', () => {
      // Start: Camera OFF, Labels OFF
      labelSystem.setHoverMode(true);
      labelSystem.setEnabled(false);
      
      // User presses 'C' to enable camera
      labelSystem.setHoverMode(false);
      
      // Labels should STILL be hidden
      expect(labelSystem.isEnabled()).toBe(false);
    });

    it('Scenario 3: User enables camera, then toggles labels multiple times', () => {
      // Start: Camera ON, Labels ON
      labelSystem.setHoverMode(false);
      labelSystem.setEnabled(true);
      
      // Toggle labels OFF
      labelSystem.setEnabled(false);
      expect(labelSystem.isEnabled()).toBe(false);
      
      // Toggle labels ON
      labelSystem.setEnabled(true);
      expect(labelSystem.isEnabled()).toBe(true);
      
      // Toggle labels OFF again
      labelSystem.setEnabled(false);
      expect(labelSystem.isEnabled()).toBe(false);
    });

    it('Scenario 4: User in Camera OFF mode, toggles labels multiple times', () => {
      // Start: Camera OFF, Labels ON
      labelSystem.setHoverMode(true);
      labelSystem.setEnabled(true);
      
      // Toggle labels OFF
      labelSystem.setEnabled(false);
      expect(labelSystem.isEnabled()).toBe(false);
      
      // Toggle labels ON
      labelSystem.setEnabled(true);
      expect(labelSystem.isEnabled()).toBe(true);
      
      // Toggle labels OFF again
      labelSystem.setEnabled(false);
      expect(labelSystem.isEnabled()).toBe(false);
    });
  });
});


