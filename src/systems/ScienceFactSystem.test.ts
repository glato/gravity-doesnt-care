import { describe, it, expect } from 'vitest';
import { ScienceFactSystem } from './ScienceFactSystem';

describe('ScienceFactSystem', () => {
  it('returns null for an unknown body', () => {
    const system = new ScienceFactSystem({ Earth: ['fact one'] });
    expect(system.getRandomFact('Mars')).toBeNull();
  });

  it('ignores bodies with an empty fact list', () => {
    const system = new ScienceFactSystem({ Earth: [] });
    expect(system.hasFacts('Earth')).toBe(false);
    expect(system.getRandomFact('Earth')).toBeNull();
  });

  it('reports hasFacts correctly for a populated body', () => {
    const system = new ScienceFactSystem({ Earth: ['fact one', 'fact two'] });
    expect(system.hasFacts('Earth')).toBe(true);
  });

  it('cycles through every fact exactly once before repeating (shuffle-bag)', () => {
    const facts = ['a', 'b', 'c', 'd', 'e'];
    const system = new ScienceFactSystem({ Earth: facts });

    const firstCycle = Array.from({ length: facts.length }, () => system.getRandomFact('Earth'));
    expect(new Set(firstCycle)).toEqual(new Set(facts));

    const secondCycle = Array.from({ length: facts.length }, () => system.getRandomFact('Earth'));
    expect(new Set(secondCycle)).toEqual(new Set(facts));
  });

  it('always returns the single known fact for a body with only one', () => {
    const system = new ScienceFactSystem({ Mars: ['the only fact'] });
    for (let i = 0; i < 20; i++) {
      expect(system.getRandomFact('Mars')).toBe('the only fact');
    }
  });

  it('keeps separate shuffle bags per body', () => {
    const system = new ScienceFactSystem({
      Earth: ['e1', 'e2'],
      Mars: ['m1', 'm2', 'm3'],
    });

    const earthDraws = Array.from({ length: 4 }, () => system.getRandomFact('Earth'));
    const marsDraws = Array.from({ length: 3 }, () => system.getRandomFact('Mars'));

    expect(earthDraws.every((f) => f === 'e1' || f === 'e2')).toBe(true);
    expect(new Set(marsDraws)).toEqual(new Set(['m1', 'm2', 'm3']));
  });
});
