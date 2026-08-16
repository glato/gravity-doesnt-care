/**
 * Logger - Structured logging system with multiple levels
 * Supports DEBUG, INFO, WARN, ERROR levels with module tagging
 */

export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
}

export interface LogEntry {
  timestamp: Date;
  level: LogLevel;
  module: string;
  message: string;
  data?: unknown;
}

export interface LoggerConfig {
  minLevel: LogLevel;
  enabledModules?: string[];
  outputToConsole: boolean;
}

export class Logger {
  private static config: LoggerConfig = {
    minLevel: LogLevel.INFO,
    enabledModules: undefined, // undefined means all modules
    outputToConsole: true,
  };

  private static history: LogEntry[] = [];
  private static maxHistorySize = 1000;

  static configure(config: Partial<LoggerConfig>): void {
    this.config = { ...this.config, ...config };
  }

  static debug(module: string, message: string, data?: unknown): void {
    this.log(LogLevel.DEBUG, module, message, data);
  }

  static info(module: string, message: string, data?: unknown): void {
    this.log(LogLevel.INFO, module, message, data);
  }

  static warn(module: string, message: string, data?: unknown): void {
    this.log(LogLevel.WARN, module, message, data);
  }

  static error(module: string, message: string, data?: unknown): void {
    this.log(LogLevel.ERROR, module, message, data);
  }

  private static log(
    level: LogLevel,
    module: string,
    message: string,
    data?: unknown
  ): void {
    // Filter by level
    if (level < this.config.minLevel) return;

    // Filter by module
    if (
      this.config.enabledModules &&
      !this.config.enabledModules.includes(module)
    ) {
      return;
    }

    const entry: LogEntry = {
      timestamp: new Date(),
      level,
      module,
      message,
      data,
    };

    // Add to history
    this.history.push(entry);
    if (this.history.length > this.maxHistorySize) {
      this.history.shift();
    }

    // Output to console
    if (this.config.outputToConsole) {
      this.outputToConsole(entry);
    }
  }

  private static outputToConsole(entry: LogEntry): void {
    const timestamp = entry.timestamp.toISOString();
    const levelStr = LogLevel[entry.level];
    const prefix = `[${timestamp}] [${levelStr}] [${entry.module}]`;
    const message = `${prefix} ${entry.message}`;

    switch (entry.level) {
      case LogLevel.DEBUG:
        console.debug(message, entry.data ?? '');
        break;
      case LogLevel.INFO:
        console.info(message, entry.data ?? '');
        break;
      case LogLevel.WARN:
        console.warn(message, entry.data ?? '');
        break;
      case LogLevel.ERROR:
        console.error(message, entry.data ?? '');
        break;
    }
  }

  static getHistory(): LogEntry[] {
    return [...this.history];
  }

  static clearHistory(): void {
    this.history = [];
  }

  static setLevel(level: LogLevel): void {
    this.config.minLevel = level;
  }
}



