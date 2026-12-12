import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import nanolog from '../src/index.ts';

type ConsoleMethod = 'debug' | 'log' | 'warn' | 'error';

interface Captured {
  debug: unknown[][];
  log: unknown[][];
  warn: unknown[][];
  error: unknown[][];
}

const captured: Captured = {debug: [], log: [], warn: [], error: []};

const installConsoleSpies = (): void => {
  captured.debug = [];
  captured.log = [];
  captured.warn = [];
  captured.error = [];

  vi.spyOn(console, 'debug').mockImplementation((...args: unknown[]): void => {
    captured.debug.push(args);
  });
  vi.spyOn(console, 'log').mockImplementation((...args: unknown[]): void => {
    captured.log.push(args);
  });
  vi.spyOn(console, 'warn').mockImplementation((...args: unknown[]): void => {
    captured.warn.push(args);
  });
  vi.spyOn(console, 'error').mockImplementation((...args: unknown[]): void => {
    captured.error.push(args);
  });
};

const stripAnsi = (value: string): string => value.replace(/\u001b\[\d+m/g, '');

/** Every line printed through one console method, with colors removed. */
const printed = (method: ConsoleMethod): string =>
  stripAnsi(
    captured[method]
      .map((args) => args.map((arg) => String(arg)).join(' '))
      .join('\n')
  );

beforeEach(installConsoleSpies);
afterEach(() => {
  vi.restoreAllMocks();
});

describe('logger', () => {
  it('is a function whose deprecated helpers are no-ops', () => {
    expect(typeof nanolog).toBe('function');
    expect(() => nanolog.enable()).not.toThrow();
    expect(() => nanolog.disable()).not.toThrow();
  });

  it('routes every level to the matching console method', () => {
    const log = nanolog('app');
    log.debug('a-debug');
    log.log('a-log');
    log.info('a-info');
    log.warn('a-warn');
    log.warning('a-warning');
    log.error('a-error');

    expect(captured.debug).toHaveLength(2);
    expect(captured.log).toHaveLength(1);
    expect(captured.warn).toHaveLength(2);
    expect(captured.error).toHaveLength(1);

    expect(printed('debug')).toContain('app debug a-debug');
    expect(printed('debug')).toContain('app debug a-log');
    expect(printed('log')).toContain('app info a-info');
    expect(printed('warn')).toContain('app warn a-warn');
    expect(printed('warn')).toContain('app warn a-warning');
    expect(printed('error')).toContain('app error a-error');
  });

  it('prefixes child namespaces onto the parent namespace', () => {
    const root = nanolog();
    const child = root('child');
    child.info('message');
    expect(printed('log')).toContain('child info message');
  });
});

describe('level filtering', () => {
  it('defaults to the debug level and emits everything', () => {
    const log = nanolog('app');
    expect(log.level).toBe('debug');
    log.debug('visible');
    log.info('visible');
    expect(printed('debug')).toContain('visible');
    expect(printed('log')).toContain('visible');
  });

  it('silent suppresses every level', () => {
    const log = nanolog('quiet', 'silent');
    expect(log.level).toBe('silent');
    log.debug('hidden');
    log.log('hidden');
    log.info('hidden');
    log.warn('hidden');
    log.warning('hidden');
    log.error('hidden');

    expect(captured.debug).toHaveLength(0);
    expect(captured.log).toHaveLength(0);
    expect(captured.warn).toHaveLength(0);
    expect(captured.error).toHaveLength(0);
  });

  it('info hides debug and log but keeps info, warn and error', () => {
    const log = nanolog('app', 'info');
    log.debug('hidden');
    log.log('hidden');
    log.info('shown-info');
    log.warn('shown-warn');
    log.error('shown-error');

    expect(captured.debug).toHaveLength(0);
    expect(printed('log')).toContain('shown-info');
    expect(printed('warn')).toContain('shown-warn');
    expect(printed('error')).toContain('shown-error');
  });

  it('error only emits errors', () => {
    const log = nanolog('app', 'error');
    log.debug('hidden');
    log.info('hidden');
    log.warn('hidden');
    log.error('shown');
    expect(captured.debug).toHaveLength(0);
    expect(captured.log).toHaveLength(0);
    expect(captured.warn).toHaveLength(0);
    expect(printed('error')).toContain('shown');
  });

  it('applies level changes made at runtime', () => {
    const log = nanolog('app');
    log.info('before');
    log.level = 'silent';
    log.info('during');
    expect(captured.log).toHaveLength(1);

    log.level = 'debug';
    log.info('after');
    expect(captured.log).toHaveLength(2);
    expect(printed('log')).toContain('before');
    expect(printed('log')).toContain('after');
    expect(printed('log')).not.toContain('during');
  });

  it('child loggers inherit the level of their parent at creation time', () => {
    const parent = nanolog('app', 'info');
    const child = parent('child');
    expect(child.level).toBe('info');
    child.debug('hidden');
    child.info('shown');
    expect(captured.debug).toHaveLength(0);
    expect(printed('log')).toContain('app child info shown');
  });
});
