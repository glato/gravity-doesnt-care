/**
 * LabelSystem Comprehensive Tests - Complete truth table and edge cases
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { LabelSystem } from './LabelSystem';
import { CelestialBody } from '../entities/CelestialBody';
import { Scene, Engine, NullEngine, Vector3, Matrix } from '@babylonjs/core';

describe('LabelSystem - Comprehensive Truth Table Tests', () => {
  let labelSystem: LabelSystem;
  let scene: Scene;
  let engine: Engine;
  let testBodies: CelestialBody[];

  beforeEach(() => {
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
    const mesh = {
      position: new Vector3(0, 0, 0),
      isVisible: true,
      dispose: () => {},
    } as any;

    return {
      name,
      type: 'planet' as const,
      diameter: 1.0,
      position: new Vector3(0, 0, 0),
      mesh,
      orbitalData: null,
      rotationPeriodHours: 24,
      density: 5500,
      rotationData: { period: 0, currentAngle: 0 },
      color: '#ffffff',
      parent: null,
      setOrbitalData: () => {},
      setRotationData: () => {},
      setParent: () => {},
      getMoons: () => [],
      getAllDescendants: () => [],
      getHierarchyDepth: () => 0,
      getWorldPosition: () => new Vector3(0, 0, 0),
      getRadius: () => 0.5,
    } as unknown as CelestialBody;
  }

  describe('Complete Truth Table - All State Combinations', () => {
    // Based on user requirements:
    // 1. Toggle "3": OFF, Camera Mode: OFF -> Nur gehovered Label wird angezeigt
    // 2. Toggle "3": OFF, Camera Mode: ON -> Keine Labels
    // 3. Toggle "3": ON, Camera Mode: OFF -> Alle Labels werden angezeigt
    // 4. Toggle "3": ON, Camera Mode: ON -> Alle Labels werden angezeigt

    it('should handle all truth table combinations', () => {
      const truthTable = [
        {
          name: 'Toggle OFF + Camera ON + No Hover',
          enabled: false,
          hoverMode: false,
          hoveredBodyIndex: null,
          expectedVisible: 0,
          expectedHidden: 3,
        },
        {
          name: 'Toggle OFF + Camera ON + Hover (should still hide all)',
          enabled: false,
          hoverMode: false,
          hoveredBodyIndex: 0,
          expectedVisible: 0,
          expectedHidden: 3,
        },
        {
          name: 'Toggle OFF + Camera OFF + No Hover',
          enabled: false,
          hoverMode: true,
          hoveredBodyIndex: null,
          expectedVisible: 0,
          expectedHidden: 3,
        },
        {
          name: 'Toggle OFF + Camera OFF + Hover',
          enabled: false,
          hoverMode: true,
          hoveredBodyIndex: 0,
          expectedVisible: 1, // Only hovered label
          expectedHidden: 2,
        },
        {
          name: 'Toggle ON + Camera ON + No Hover',
          enabled: true,
          hoverMode: false,
          hoveredBodyIndex: null,
          expectedVisible: 3, // All labels
          expectedHidden: 0,
        },
        {
          name: 'Toggle ON + Camera ON + Hover',
          enabled: true,
          hoverMode: false,
          hoveredBodyIndex: 0,
          expectedVisible: 3, // All labels (hover doesn\'t matter)
          expectedHidden: 0,
        },
        {
          name: 'Toggle ON + Camera OFF + No Hover',
          enabled: true,
          hoverMode: true,
          hoveredBodyIndex: null,
          expectedVisible: 3, // All labels
          expectedHidden: 0,
        },
        {
          name: 'Toggle ON + Camera OFF + Hover',
          enabled: true,
          hoverMode: true,
          hoveredBodyIndex: 0,
          expectedVisible: 3, // All labels (hover adds orbit, not label behavior)
          expectedHidden: 0,
        },
      ];

      // Mock camera and engine for update() - setup once before all test cases
      const mockCamera = {
        viewport: { toGlobal: () => ({ width: 1920, height: 1080 }) },
      };
      scene.activeCamera = mockCamera as any;
      vi.spyOn(scene, 'getEngine').mockReturnValue({
        getRenderWidth: () => 1920,
        getRenderHeight: () => 1080,
      } as any);
      
      // Mock getTransformMatrix() properly
      vi.spyOn(scene, 'getTransformMatrix').mockReturnValue(Matrix.Identity());

      truthTable.forEach((testCase) => {
        labelSystem.setEnabled(testCase.enabled);
        
        // Set hovered body if specified (before setHoverMode)
        if (testCase.hoveredBodyIndex !== null) {
          (labelSystem as any).hoveredBody = testBodies[testCase.hoveredBodyIndex];
        } else {
          (labelSystem as any).hoveredBody = null;
        }
        
        labelSystem.setHoverMode(testCase.hoverMode);

        // Update labels
        labelSystem.update();

        // Count visible/hidden labels
        const labels = Array.from((labelSystem as any).labels.values());
        const visible = labels.filter((l: any) => l.container.isVisible).length;
        const hidden = labels.filter((l: any) => !l.container.isVisible).length;

        expect(visible).toBe(testCase.expectedVisible);
        expect(hidden).toBe(testCase.expectedHidden);
      });
    });
  });

  describe('Edge Cases', () => {
    it('should handle rapid state changes', () => {
      // Rapidly toggle states
      for (let i = 0; i < 10; i++) {
        labelSystem.setEnabled(i % 2 === 0);
        labelSystem.setHoverMode(i % 3 === 0);
        labelSystem.update();
      }

      // Should end in a valid state
      expect(typeof labelSystem.isEnabled()).toBe('boolean');
      expect(typeof labelSystem.isHoverMode()).toBe('boolean');
    });

    it('should handle empty body list', () => {
      const emptySystem = new LabelSystem(scene);
      emptySystem.setEnabled(true);
      emptySystem.setHoverMode(false);
      
      // Should not crash
      expect(() => emptySystem.update()).not.toThrow();
    });

    it('should handle null hovered body correctly', () => {
      labelSystem.setEnabled(false);
      labelSystem.setHoverMode(true);
      (labelSystem as any).hoveredBody = null;

      const mockCamera = {
        viewport: { toGlobal: () => ({ width: 1920, height: 1080 }) },
      };
      scene.activeCamera = mockCamera as any;
      vi.spyOn(scene, 'getEngine').mockReturnValue({
        getRenderWidth: () => 1920,
        getRenderHeight: () => 1080,
      } as any);
      vi.spyOn(scene, 'getTransformMatrix').mockReturnValue({
        m: new Array(16).fill(0),
      } as any);

      labelSystem.update();

      // All labels should be hidden
      const labels = Array.from((labelSystem as any).labels.values());
      const visible = labels.filter((l: any) => l.container.isVisible).length;
      expect(visible).toBe(0);
    });

    it('should handle hovered body not in labels list', () => {
      labelSystem.setEnabled(false);
      labelSystem.setHoverMode(true);
      
      // Set hovered body to something not in the system
      const unknownBody = createTestBody('Unknown');
      (labelSystem as any).hoveredBody = unknownBody;

      const mockCamera = {
        viewport: { toGlobal: () => ({ width: 1920, height: 1080 }) },
      };
      scene.activeCamera = mockCamera as any;
      vi.spyOn(scene, 'getEngine').mockReturnValue({
        getRenderWidth: () => 1920,
        getRenderHeight: () => 1080,
      } as any);
      vi.spyOn(scene, 'getTransformMatrix').mockReturnValue({
        m: new Array(16).fill(0),
      } as any);

      labelSystem.update();

      // All labels should be hidden (unknown body not found)
      const labels = Array.from((labelSystem as any).labels.values());
      const visible = labels.filter((l: any) => l.container.isVisible).length;
      expect(visible).toBe(0);
    });
  });

  describe('State Consistency', () => {
    it('should maintain state consistency across multiple updates', () => {
      labelSystem.setEnabled(true);
      labelSystem.setHoverMode(false);

      // Update multiple times
      for (let i = 0; i < 5; i++) {
        labelSystem.update();
        expect(labelSystem.isEnabled()).toBe(true);
        expect(labelSystem.isHoverMode()).toBe(false);
      }
    });

    it('should correctly transition from any state to any other state', () => {
      const states = [
        { enabled: false, hoverMode: false },
        { enabled: false, hoverMode: true },
        { enabled: true, hoverMode: false },
        { enabled: true, hoverMode: true },
      ];

      for (const fromState of states) {
        for (const toState of states) {
          labelSystem.setEnabled(fromState.enabled);
          labelSystem.setHoverMode(fromState.hoverMode);
          
          labelSystem.setEnabled(toState.enabled);
          labelSystem.setHoverMode(toState.hoverMode);

          expect(labelSystem.isEnabled()).toBe(toState.enabled);
          expect(labelSystem.isHoverMode()).toBe(toState.hoverMode);
        }
      }
    });
  });
});

