# @sailfish/nanolog

Tiny namespaced logger, a `minilog` replacement.

- Extremely small: less than 1 KB, no dependencies
- Level filtering (`silent`, `debug`, `info`, `warn`, `error`)
- Does not interact with local storage, cookies, etc. (`minilog` does)
- Uses the default log styles from your browser; doesn't try to be smart
- Logs through bound console methods, so stack traces point at the caller

## Usage

```ts
import nanolog from '@sailfish/nanolog';

const log = nanolog('renderer');
log.debug('debug');
log.info('info');
log.warn('warn');
log.error('error');

// Child namespaces are joined to the parent namespace.
const child = log('webgl');
child.info('context created'); // printed as "renderer webgl"
```

The default level is `debug`, which emits everything. Pass a level when
creating a logger, or assign it later; child loggers inherit the level of their
parent at creation time.

```ts
const quiet = nanolog('renderer', 'silent'); // emits nothing
const warnings = nanolog('renderer', 'warn'); // only warn/error

quiet.level = 'error';
quiet.error('now visible');
```

`nanolog.enable()` and `nanolog.disable()` are deprecated no-ops kept for
compatibility with the `minilog` API.

## Scripts

```bash
bun run typecheck   # tsc --noEmit
bun run test        # vitest run
```

This package ships TypeScript source: `src/index.ts` is both the runtime entry
point and the type entry point, so consumers transpile it with their own
toolchain (Vite, Node's native type stripping, Bun) instead of receiving a
stale prebuilt bundle.
