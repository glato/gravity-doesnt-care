/**
 * ConfigLoader - Load and validate JSON configuration files
 */

import { Logger } from './Logger';

export class ConfigLoader {
  private static cache = new Map<string, unknown>();

  static async load<T>(path: string): Promise<T> {
    if (this.cache.has(path)) {
      Logger.debug('ConfigLoader', `Loaded from cache: ${path}`);
      return this.cache.get(path) as T;
    }

    try {
      Logger.info('ConfigLoader', `Loading config: ${path}`);
      const response = await fetch(path);
      
      if (!response.ok) {
        throw new Error(`Failed to load config: ${response.statusText}`);
      }

      const data = await response.json();
      this.cache.set(path, data);
      Logger.info('ConfigLoader', `Successfully loaded: ${path}`);
      
      return data as T;
    } catch (error) {
      Logger.error('ConfigLoader', `Failed to load config: ${path}`, error);
      throw error;
    }
  }

  static clearCache(): void {
    this.cache.clear();
    Logger.debug('ConfigLoader', 'Cache cleared');
  }

  static getCached<T>(path: string): T | undefined {
    return this.cache.get(path) as T | undefined;
  }
}



