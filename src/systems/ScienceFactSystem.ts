/**
 * ScienceFactSystem - Holds the loaded pool of "did you know?" science facts
 * per celestial body and picks a random one per approach without repeating
 * until that body's whole pool has been shown once (a per-body shuffle
 * bag), so a long-running Cinematic Tour session doesn't quickly start
 * repeating the same fact for a frequently-visited body.
 *
 * Pure data/selection logic - no Babylon dependency - so it stays
 * independently unit-testable, same as TourRouteGenerator.
 */

import { ScienceFactsData } from '../config/AppConfig';
import { Logger } from '../core/Logger';

export class ScienceFactSystem {
  private readonly facts: Map<string, string[]> = new Map();
  private readonly shuffledQueues: Map<string, string[]> = new Map();

  constructor(data: ScienceFactsData) {
    for (const [name, list] of Object.entries(data)) {
      if (list.length > 0) {
        this.facts.set(name, list);
      }
    }
    Logger.info('ScienceFactSystem', `Loaded facts for ${this.facts.size} bodies`);
  }

  /**
   * Whether any facts are known for the given body name.
   */
  hasFacts(bodyName: string): boolean {
    return (this.facts.get(bodyName)?.length ?? 0) > 0;
  }

  /**
   * Returns a random fact for the given body name, drawing from a per-body
   * shuffle bag so the same fact can't repeat until every other fact for
   * that body has been shown once (the bag is then reshuffled and refilled
   * transparently). Returns null if no facts are known for the body (e.g. a
   * body-name mismatch, or a deliberately empty pool).
   */
  getRandomFact(bodyName: string): string | null {
    const pool = this.facts.get(bodyName);
    if (!pool || pool.length === 0) return null;

    let queue = this.shuffledQueues.get(bodyName);
    if (!queue || queue.length === 0) {
      queue = ScienceFactSystem.shuffle(pool);
      this.shuffledQueues.set(bodyName, queue);
    }

    return queue.pop() ?? null;
  }

  private static shuffle<T>(items: readonly T[]): T[] {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }
}
