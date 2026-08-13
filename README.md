# depthing

An interactive dependency explorer for your terminal.

![Dependency map](./dependency-map.svg)

## Installation

You can run `depthing` directly without installing it globally using `npx`:

```bash
npx depthing
```

Or you can install it globally:

```bash
npm install -g depthing
```

## Usage

Run `depthing` inside any npm project directory (it must contain a `package.json` and a `package-lock.json`):

```bash
depthing
```

### Keyboard Controls

- `j` / `↓` - Move down
- `k` / `↑` - Move up
- `/` - Search packages
- `Enter` - Inspect selected package
- `g` - View dependency graph for selected package
- `f` - Cycle through package filters (all, direct, dev, transitive, duplicate)
- `Esc` - Go back / close active mode
- `q` - Quit (from the list view) / back (from subviews)

## Snapshot Command

Generate a deterministic, README-ready SVG fingerprint of your dependency graph:

```bash
depthing snapshot
```

To specify an output path:

```bash
depthing snapshot --output docs/dependencies.svg
```

## Current Limitations

- Supports npm projects only (`package-lock.json` lockfileVersion 2 and 3).
- Does not support pnpm, Yarn, Bun, or other package managers.
- Read-only tool (no package management features).
- Does not scan `node_modules` dynamically (relies purely on lockfile).

## Development

```bash
# Start the CLI in dev mode
npm run dev

# Run the test suite
npm run test

# Run the typechecker
npm run typecheck

# Build the production bundle
npm run build
```
