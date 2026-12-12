/**
 * A tiny namespaced logger for Sailfish Studio.
 *
 * @module @sailfish/nanolog
 */

/** Log severity. `silent` suppresses every level. */
export type LogLevel = 'silent' | 'debug' | 'info' | 'warn' | 'error';

const LEVEL_ORDER: Readonly<Record<LogLevel, number>> = {
  silent: 0,
  debug: 1,
  info: 2,
  warn: 3,
  error: 4
};

/** A single log sink. Extra arguments are forwarded to the console untouched. */
export type LogMethod = (...args: unknown[]) => void;

/** A logger for one namespace. Call it with another name to get a child logger. */
export interface Logger {
  (childNamespace: string): Logger;
  /** Current threshold; assigning a new value takes effect immediately. */
  level: LogLevel;
  debug: LogMethod;
  log: LogMethod;
  info: LogMethod;
  warn: LogMethod;
  warning: LogMethod;
  error: LogMethod;
}

export interface CreateLog {
  (namespace?: string, level?: LogLevel): Logger;
  /**
   * @deprecated does nothing
   */
  enable: () => void;
  /**
   * @deprecated does nothing
   */
  disable: () => void;
}

// Only use colors in non-browser environments.
const addColors = typeof document === 'undefined';

const RESET = addColors ? '\u001b[0m' : '';
const GRAY = addColors ? '\u001b[90m' : '';
const BLUE = addColors ? '\u001b[34m' : '';
const CYAN = addColors ? '\u001b[36m' : '';
const YELLOW = addColors ? '\u001b[33m' : '';
const RED = addColors ? '\u001b[31m' : '';

const DEBUG = `${BLUE}debug${RESET}`;
const INFO = `${CYAN}info${RESET}`;
const WARN = `${YELLOW}warn${RESET}`;
const ERROR = `${RED}error${RESET}`;

const noop: LogMethod = (): void => {};

const createLog = ((namespace = '', level: LogLevel = 'debug'): Logger => {
  let currentLevel: LogLevel = level;

  const log = ((childNamespace: string): Logger =>
    createLog(
      namespace ? `${namespace} ${childNamespace}` : childNamespace,
      currentLevel
    )) as Logger;

  const formattedNamespace: string[] = namespace ? [`${GRAY}${namespace}${RESET}`] : [];

  // These are bound console methods rather than wrappers so that stack traces
  // point at the caller. Changing the level swaps the properties instead.
  const sinks: Readonly<Record<'debug' | 'info' | 'warn' | 'error', LogMethod>> = {
    debug: console.debug.bind(console, ...formattedNamespace, DEBUG),
    info: console.log.bind(console, ...formattedNamespace, INFO),
    warn: console.warn.bind(console, ...formattedNamespace, WARN),
    error: console.error.bind(console, ...formattedNamespace, ERROR)
  };

  const applyLevel = (): void => {
    const threshold = currentLevel === 'silent' ? Infinity : LEVEL_ORDER[currentLevel];
    log.debug = log.log = threshold <= LEVEL_ORDER.debug ? sinks.debug : noop;
    log.info = threshold <= LEVEL_ORDER.info ? sinks.info : noop;
    log.warn = log.warning = threshold <= LEVEL_ORDER.warn ? sinks.warn : noop;
    log.error = threshold <= LEVEL_ORDER.error ? sinks.error : noop;
  };

  Object.defineProperty(log, 'level', {
    enumerable: true,
    configurable: true,
    get: (): LogLevel => currentLevel,
    set: (next: LogLevel): void => {
      currentLevel = next;
      applyLevel();
    }
  });

  applyLevel();
  return log;
}) as CreateLog;

/**
 * @deprecated does nothing
 */
createLog.enable = createLog.disable = (): void => {};

export default createLog;
