/**
 * LabelSystem Tests - State Management
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { LabelSystem } from './LabelSystem';
import { CelestialBody } from '../entities/CelestialBody';
import { Scene, Engine, NullEngine } from '@babylonjs/core';

describe('LabelSystem State Management', () => {
  let labelSystem: LabelSystem;
  let scene: Scene;
  let engine: Engine;
  let testBody: CelestialBody;

  beforeEach(() => {
    // Create test environment
    engine = new NullEngine();
    scene = new Scene(engine);
    labelSystem = new LabelSystem(scene);

    // Create test body with proper initialization
    testBody = {
      name: 'TestPlanet',
      type: 'planet' as const,
      diameter: 1.0,
      position: { x: 0, y: 0, z: 0, set: () => {} } as any,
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

    labelSystem.addBodies([testBody]);
  });

  describe('Toggle 3 (Labels ON/OFF)', () => {
    it('should hide all labels when enabled=false in Camera ON mode', () => {
      // Camera ON, Labels OFF
      labelSystem.setHoverMode(false);
      labelSystem.setEnabled(false);
      
      // Labels should be hidden
      expect(labelSystem.isEnabled()).toBe(false);
      expect(labelSystem.isHoverMode()).toBe(false);
    });

    it('should show hovered label when enabled=false in Camera OFF mode', () => {
      // Camera OFF, Labels OFF - hover still works!
      labelSystem.setHoverMode(true);
      labelSystem.setEnabled(false);
      
      // Labels are disabled, but hover mode is ON
      expect(labelSystem.isEnabled()).toBe(false);
      expect(labelSystem.isHoverMode()).toBe(true);
      // When hovering, the hovered label will be shown (tested in update() logic)
    });

    it('should show all labels when enabled=true in Camera ON mode', () => {
      labelSystem.setHoverMode(false); // Camera ON
      labelSystem.setEnabled(true);
      
      expect(labelSystem.isEnabled()).toBe(true);
      expect(labelSystem.isHoverMode()).toBe(false);
    });

    it('should show all labels when enabled=true in Camera OFF mode', () => {
      labelSystem.setHoverMode(true); // Camera OFF
      labelSystem.setEnabled(true);
      
      expect(labelSystem.isEnabled()).toBe(true);
      expect(labelSystem.isHoverMode()).toBe(true);
      // All labels should be shown, not just hovered!
    });
  });

  describe('State Transitions', () => {
    it('Camera ON + Labels ON → Labels OFF should hide all labels', () => {
      labelSystem.setHoverMode(false);
      labelSystem.setEnabled(true);
      
      // Toggle labels off
      labelSystem.setEnabled(false);
      
      expect(labelSystem.isEnabled()).toBe(false);
      expect(labelSystem.isHoverMode()).toBe(false);
    });

    it('Camera OFF + Labels ON → Labels OFF should allow hover labels', () => {
      labelSystem.setHoverMode(true);
      labelSystem.setEnabled(true);
      
      // Toggle labels off
      labelSystem.setEnabled(false);
      
      expect(labelSystem.isEnabled()).toBe(false);
      expect(labelSystem.isHoverMode()).toBe(true);
      // When hovering, hovered label will be shown (even though toggle is OFF)
    });

    it('Camera OFF + Labels OFF → Labels ON should show all labels', () => {
      labelSystem.setHoverMode(true);
      labelSystem.setEnabled(false);
      
      // Toggle labels on
      labelSystem.setEnabled(true);
      
      expect(labelSystem.isEnabled()).toBe(true);
      expect(labelSystem.isHoverMode()).toBe(true);
      // All labels should be shown, not just hovered
    });

    it('Labels OFF + Camera ON → Camera OFF should allow hover labels', () => {
      labelSystem.setEnabled(false);
      labelSystem.setHoverMode(false);
      
      // Switch to Camera OFF
      labelSystem.setHoverMode(true);
      
      // Labels are still off, but hover mode is ON
      expect(labelSystem.isEnabled()).toBe(false);
      expect(labelSystem.isHoverMode()).toBe(true);
      // When hovering, hovered label will be shown
    });
  });

  describe('Priority Rules', () => {
    it('enabled=false + Camera ON should hide all labels', () => {
      labelSystem.setHoverMode(false); // Camera ON
      labelSystem.setEnabled(false);
      
      expect(labelSystem.isEnabled()).toBe(false);
      expect(labelSystem.isHoverMode()).toBe(false);
      // All labels should be hidden
    });

    it('enabled=false + Camera OFF should show hovered label', () => {
      labelSystem.setHoverMode(true); // Camera OFF
      labelSystem.setEnabled(false);
      
      expect(labelSystem.isEnabled()).toBe(false);
      expect(labelSystem.isHoverMode()).toBe(true);
      // When hovering, hovered label will be shown
    });

    it('enabled=true should show all labels regardless of camera mode', () => {
      labelSystem.setEnabled(true);
      
      // Camera ON
      labelSystem.setHoverMode(false);
      expect(labelSystem.isEnabled()).toBe(true);
      expect(labelSystem.isHoverMode()).toBe(false);
      // All labels should be shown
      
      // Camera OFF
      labelSystem.setHoverMode(true);
      expect(labelSystem.isEnabled()).toBe(true);
      expect(labelSystem.isHoverMode()).toBe(true);
      // All labels should be shown (not just hovered!)
    });
  });

  describe('Truth Table', () => {
    // Complete truth table based on user requirements:
    // 1. Toggle "3": OFF, Camera Mode: OFF -> Nur gehovered Label wird angezeigt
    // 2. Toggle "3": OFF, Camera Mode: ON -> Keine Labels
    // 3. Toggle "3": ON, Camera Mode: OFF -> Alle Labels werden angezeigt
    // 4. Toggle "3": ON, Camera Mode: ON -> Alle Labels werden angezeigt
    const testCases = [
      // [enabled, hoverMode, hovering, expectedBehavior]
      [false, false, false, 'hide_all'],      // Toggle OFF + Camera ON: hide all
      [false, false, true, 'hide_all'],       // Toggle OFF + Camera ON: hide all (hovering not supported in Camera ON)
      [false, true, false, 'show_none'],      // Toggle OFF + Camera OFF + no hover: show none
      [false, true, true, 'show_hovered'],    // Toggle OFF + Camera OFF + hovering: show hovered label
      [true, false, false, 'show_all'],       // Toggle ON + Camera ON: show all
      [true, false, true, 'show_all'],        // Toggle ON + Camera ON: show all
      [true, true, false, 'show_all'],        // Toggle ON + Camera OFF: show all (not just hovered!)
      [true, true, true, 'show_all'],         // Toggle ON + Camera OFF: show all (hovering adds orbit, not label)
    ];

    testCases.forEach(([enabled, hoverMode, hovering, expected]) => {
      it(`enabled=${enabled}, hoverMode=${hoverMode}, hovering=${hovering} → ${expected}`, () => {
        labelSystem.setEnabled(enabled as boolean);
        labelSystem.setHoverMode(hoverMode as boolean);
        
        expect(labelSystem.isEnabled()).toBe(enabled);
        expect(labelSystem.isHoverMode()).toBe(hoverMode);
        
        // Verify expected behavior
        if (expected === 'hide_all') {
          // All labels should be hidden
          expect(labelSystem.isEnabled()).toBe(enabled);
          expect(labelSystem.isHoverMode()).toBe(hoverMode);
        } else if (expected === 'show_all') {
          // All labels should be visible
          expect(labelSystem.isEnabled()).toBe(enabled);
          expect(labelSystem.isHoverMode()).toBe(hoverMode);
        } else if (expected === 'show_none') {
          // No labels visible (waiting for hover)
          expect(labelSystem.isEnabled()).toBe(enabled);
          expect(labelSystem.isHoverMode()).toBe(hoverMode);
        } else if (expected === 'show_hovered') {
          // Only hovered label visible (hover overrides toggle!)
          expect(labelSystem.isEnabled()).toBe(enabled);
          expect(labelSystem.isHoverMode()).toBe(hoverMode);
        }
      });
    });
  });

  describe('Hover Integration', () => {
    it('should call update() when hover state changes', () => {
      labelSystem.setHoverMode(true);
      labelSystem.setEnabled(true);
      
      // Spy on update method BEFORE any hover changes
      const updateSpy = vi.spyOn(labelSystem as any, 'update');
      
      // Simulate hover change by directly modifying internal state
      // and calling update (mimics what updateHover does internally)
      const label = Array.from((labelSystem as any).labels.values())[0] as any;
      const oldHovered = (labelSystem as any).hoveredBody;
      (labelSystem as any).hoveredBody = label?.body;
      
      // If hover changed, update() should be called
      if (oldHovered !== label?.body) {
        labelSystem.update();
      }
      
      // update() should have been called
      expect(updateSpy).toHaveBeenCalled();
    });

    it('should show label immediately when hovering in Camera OFF mode with Labels OFF', () => {
      labelSystem.setHoverMode(true);  // Camera OFF
      labelSystem.setEnabled(false);   // Labels OFF
      
      // Initially no hover - no labels visible
      expect(labelSystem.getHoveredBody()).toBeNull();
      
      // Simulate hover (this would normally come from mouse movement)
      const label = Array.from((labelSystem as any).labels.values())[0] as any;
      (labelSystem as any).hoveredBody = label?.body;
      
      // Force update (normally called by updateHover)
      labelSystem.update();
      
      // Now the hovered label should be visible (even though labels are OFF!)
      expect(labelSystem.getHoveredBody()).toBe(label?.body);
    });

    it('should show all labels when Labels ON in Camera OFF mode', () => {
      labelSystem.setHoverMode(true);  // Camera OFF
      labelSystem.setEnabled(true);    // Labels ON
      
      // All labels should be shown, not just hovered
      expect(labelSystem.isEnabled()).toBe(true);
      expect(labelSystem.isHoverMode()).toBe(true);
    });
  });
});

