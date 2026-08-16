/**
 * Unit tests for InputManager - speed up / down key handling
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { InputManager } from '../../systems/InputManager';

describe('InputManager - camera speed keys', () => {
  let inputManager: InputManager;
  let canvas: HTMLCanvasElement;

  beforeEach(() => {
    // Create a canvas element for InputManager
    canvas = document.createElement('canvas');
    document.body.appendChild(canvas);
    // Pass a minimal fake scene (not used by InputManager)
    inputManager = new InputManager({} as any, canvas);
  });

  afterEach(() => {
    // Clean up DOM
    canvas.remove();
  });

  it('should set speedUp on KeyE down and reset with resetToggles', () => {
    const ev = new KeyboardEvent('keydown', { code: 'KeyE' });
    window.dispatchEvent(ev);
    const state = inputManager.getState();
    expect(state.speedUp).toBe(true);

    inputManager.resetToggles();
    expect(inputManager.getState().speedUp).toBe(false);
  });

  it('should allow repeated KeyE after keyup', () => {
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE' }));
    expect(inputManager.getState().speedUp).toBe(true);

    // keyup should clear handled flag so next keydown works
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyE' }));
    inputManager.resetToggles();

    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE' }));
    expect(inputManager.getState().speedUp).toBe(true);
  });

  it('should set speedDown on KeyQ down and reset with resetToggles', () => {
    const ev = new KeyboardEvent('keydown', { code: 'KeyQ' });
    window.dispatchEvent(ev);
    expect(inputManager.getState().speedDown).toBe(true);

    inputManager.resetToggles();
    expect(inputManager.getState().speedDown).toBe(false);
  });

  it('should set toggleF on KeyF down and reset with resetToggles', () => {
    const ev = new KeyboardEvent('keydown', { code: 'KeyF' });
    window.dispatchEvent(ev);
    expect(inputManager.getState().toggleF).toBe(true);

    inputManager.resetToggles();
    expect(inputManager.getState().toggleF).toBe(false);
  });

  it('should allow repeated KeyF after keyup', () => {
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF' }));
    expect(inputManager.getState().toggleF).toBe(true);

    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyF' }));
    inputManager.resetToggles();

    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF' }));
    expect(inputManager.getState().toggleF).toBe(true);
  });
});

describe('InputManager - stuck-key recovery on focus loss', () => {
  let inputManager: InputManager;
  let canvas: HTMLCanvasElement;

  beforeEach(() => {
    canvas = document.createElement('canvas');
    document.body.appendChild(canvas);
    inputManager = new InputManager({} as any, canvas);
  });

  afterEach(() => {
    canvas.remove();
  });

  it('clears a held movement key on window blur (simulates a keyup lost to alt-tab)', () => {
    // Shift held down but never released - e.g. the window lost focus
    // before the keyup could arrive.
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ShiftLeft' }));
    expect(inputManager.getState().down).toBe(true);

    window.dispatchEvent(new Event('blur'));

    expect(inputManager.getState().down).toBe(false);
  });

  it('clears held movement keys when the tab becomes hidden', () => {
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW' }));
    expect(inputManager.getState().forward).toBe(true);

    const hiddenSpy = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    document.dispatchEvent(new Event('visibilitychange'));
    hiddenSpy.mockRestore();

    expect(inputManager.getState().forward).toBe(false);
  });
});

