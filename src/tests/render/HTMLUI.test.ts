/**
 * Unit tests for HTMLUI - camera HUD elements
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { HTMLUI } from '../../render/HTMLUI';

describe('HTMLUI - cam controls and speed display', () => {
  beforeEach(() => {
    // Prepare minimal DOM required by HTMLUI
    document.body.innerHTML = `
      <div id="hud">
        <select id="travel-select"></select>
        <button id="tour-toggle"></button>
        <div id="tourCaption"></div>
        <button id="facts-toggle"></button>
        <div id="scienceFactCard"><div id="science-fact-text"></div></div>
        <span id="fps"></span>
        <span id="orbits-status"></span>
        <span id="shapes-status"></span>
        <span id="labels-status"></span>
        <span id="camera-status"></span>
        <span id="time-scale"></span>
        <div id="detailPanel"><h2 id="detail-title"></h2><div id="detail-content"></div></div>
        <div id="labels-container"></div>
        <span id="planets-count"></span>
        <span id="dwarf-planets-count"></span>
        <span id="moons-count"></span>
        <span id="cam-controls"></span>
        <span id="cam-speed"></span>
      </div>
    `;
  });

  it('should update cam controls text via updateHUD', () => {
    const ui = new HTMLUI();
    ui.updateHUD({ camControls: 'W, A, S, D' });
    const el = document.getElementById('cam-controls')!;
    expect(el.textContent).toBe('W, A, S, D');
  });

  it('should update cam speed text via updateHUD', () => {
    const ui = new HTMLUI();
    ui.updateHUD({ camSpeed: '2x' });
    const el = document.getElementById('cam-speed')!;
    // updateHUD deliberately wraps the value with the "Q, E (...)" hotkey
    // hint, matching index.html's initial static "Q, E (1x)" content and
    // the same hint-embedded-in-value pattern used elsewhere in the HUD.
    expect(el.textContent).toBe('Q, E (2x)');
  });
});

describe('HTMLUI - science facts card and toggle', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <div id="hud">
        <select id="travel-select"></select>
        <button id="tour-toggle"></button>
        <div id="tourCaption"></div>
        <button id="facts-toggle"></button>
        <div id="scienceFactCard"><div id="science-fact-text"></div></div>
        <span id="fps"></span>
        <span id="orbits-status"></span>
        <span id="shapes-status"></span>
        <span id="labels-status"></span>
        <span id="camera-status"></span>
        <span id="time-scale"></span>
        <div id="detailPanel"><h2 id="detail-title"></h2><div id="detail-content"></div></div>
        <div id="labels-container"></div>
        <span id="planets-count"></span>
        <span id="dwarf-planets-count"></span>
        <span id="moons-count"></span>
        <span id="cam-controls"></span>
        <span id="cam-speed"></span>
      </div>
    `;
  });

  it('shows a fact\'s text and marks the card visible', () => {
    const ui = new HTMLUI();
    ui.showScienceFact('Saturn would float in a big enough bathtub.');
    expect(document.getElementById('science-fact-text')!.textContent).toBe(
      'Saturn would float in a big enough bathtub.'
    );
    expect(document.getElementById('scienceFactCard')!.classList.contains('visible')).toBe(true);
  });

  it('hides the card on hideScienceFact', () => {
    const ui = new HTMLUI();
    ui.showScienceFact('Some fact.');
    ui.hideScienceFact();
    expect(document.getElementById('scienceFactCard')!.classList.contains('visible')).toBe(false);
  });

  it('reflects on/off state and label via updateFactsButtonState', () => {
    const ui = new HTMLUI();
    ui.updateFactsButtonState(true);
    const button = document.getElementById('facts-toggle')!;
    expect(button.classList.contains('active')).toBe(true);
    expect(button.textContent).toContain('ON');

    ui.updateFactsButtonState(false);
    expect(button.classList.contains('active')).toBe(false);
    expect(button.textContent).toContain('OFF');
  });

  it('invokes the facts toggle callback on button click', () => {
    const ui = new HTMLUI();
    let called = false;
    ui.setFactsToggleCallback(() => {
      called = true;
    });
    document.getElementById('facts-toggle')!.dispatchEvent(new Event('click'));
    expect(called).toBe(true);
  });
});

