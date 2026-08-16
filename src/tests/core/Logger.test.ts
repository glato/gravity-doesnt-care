/**
 * Unit tests for Logger
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Logger, LogLevel } from '../../core/Logger';

describe('Logger', () => {
  beforeEach(() => {
    // Reset logger state
    Logger.clearHistory();
    Logger.configure({
      minLevel: LogLevel.DEBUG,
      outputToConsole: false, // Disable for tests
    });
    
    // Mock console methods
    vi.spyOn(console, 'debug').mockImplementation(() => {});
    vi.spyOn(console, 'info').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('logging levels', () => {
    it('should log debug messages', () => {
      Logger.debug('TestModule', 'Debug message');
      const history = Logger.getHistory();
      
      expect(history.length).toBe(1);
      expect(history[0].level).toBe(LogLevel.DEBUG);
      expect(history[0].module).toBe('TestModule');
      expect(history[0].message).toBe('Debug message');
    });

    it('should log info messages', () => {
      Logger.info('TestModule', 'Info message');
      const history = Logger.getHistory();
      
      expect(history[0].level).toBe(LogLevel.INFO);
    });

    it('should log warn messages', () => {
      Logger.warn('TestModule', 'Warn message');
      const history = Logger.getHistory();
      
      expect(history[0].level).toBe(LogLevel.WARN);
    });

    it('should log error messages', () => {
      Logger.error('TestModule', 'Error message');
      const history = Logger.getHistory();
      
      expect(history[0].level).toBe(LogLevel.ERROR);
    });

    it('should include data when provided', () => {
      const testData = { key: 'value' };
      Logger.info('TestModule', 'Message with data', testData);
      
      const history = Logger.getHistory();
      expect(history[0].data).toEqual(testData);
    });
  });

  describe('level filtering', () => {
    it('should filter messages below minimum level', () => {
      Logger.setLevel(LogLevel.WARN);
      
      Logger.debug('TestModule', 'Debug message');
      Logger.info('TestModule', 'Info message');
      Logger.warn('TestModule', 'Warn message');
      Logger.error('TestModule', 'Error message');
      
      const history = Logger.getHistory();
      expect(history.length).toBe(2); // Only WARN and ERROR
      expect(history[0].level).toBe(LogLevel.WARN);
      expect(history[1].level).toBe(LogLevel.ERROR);
    });
  });

  describe('module filtering', () => {
    it('should only log enabled modules', () => {
      Logger.configure({
        minLevel: LogLevel.DEBUG,
        enabledModules: ['Module1'],
        outputToConsole: false,
      });
      
      Logger.info('Module1', 'Should be logged');
      Logger.info('Module2', 'Should not be logged');
      
      const history = Logger.getHistory();
      expect(history.length).toBe(1);
      expect(history[0].module).toBe('Module1');
    });

    it('should log all modules when enabledModules is undefined', () => {
      Logger.configure({
        minLevel: LogLevel.DEBUG,
        enabledModules: undefined,
        outputToConsole: false,
      });
      
      Logger.info('Module1', 'Message 1');
      Logger.info('Module2', 'Message 2');
      
      const history = Logger.getHistory();
      expect(history.length).toBe(2);
    });
  });

  describe('history management', () => {
    it('should maintain history of logs', () => {
      Logger.info('TestModule', 'Message 1');
      Logger.info('TestModule', 'Message 2');
      Logger.info('TestModule', 'Message 3');
      
      const history = Logger.getHistory();
      expect(history.length).toBe(3);
    });

    it('should clear history', () => {
      Logger.info('TestModule', 'Message');
      expect(Logger.getHistory().length).toBe(1);
      
      Logger.clearHistory();
      expect(Logger.getHistory().length).toBe(0);
    });

    it('should include timestamps', () => {
      Logger.info('TestModule', 'Message');
      const history = Logger.getHistory();
      
      expect(history[0].timestamp).toBeInstanceOf(Date);
    });
  });
});



