# Listy

A lightweight shared household list app. This is the initial skeleton: a Go HTTP
server and a TypeScript/Preact frontend. A single shopping list is stored on each
device; SQLite persistence, sharing, synchronization, and offline app loading
are not implemented yet.

## Requirements

- Go 1.26 or newer.
- Bun 1.4.5 (the version recorded in `client/package.json`).
- Make for the shortcuts below; each recipe can also be run directly.

## Development

```sh
make install
make dev-server
```

In another terminal:

```sh
make dev-client
```

Open <http://127.0.0.1:5173>. Vite serves the frontend and updates it as you edit.
It forwards `/api` requests to Go at `127.0.0.1:8080`, so the browser uses one
origin during development. `GET /api/health` is available as a server health check.

Bun installs JavaScript dependencies and runs project commands. Vite transforms
TypeScript and bundles browser assets; `tsc` separately checks types. Preact is
our UI library. These tools are only needed on the development/build machine.
Dependency versions are recorded in `client/bun.lock`; commit that file.

## Local list

Add and check items in the browser. Dexie wraps IndexedDB, the browser's local
structured database. Each edit saves the item and a pending operation together in
one transaction. Operations are retained in an outbox for future synchronization;
they are not sent anywhere yet. Each browser has a separate list, and clearing
browser storage can erase it. Changes are not backed up.

The app must still be loaded from the server: there is no service worker or
installable PWA yet. Secure contexts are needed for generating operation IDs:
localhost works for development, while accessing the server from another device
requires trusted HTTPS.

```sh
make check   # Go vet + TypeScript type checking
make test    # Go tests + Bun tests
make build   # Type-check/build frontend, then compile Go
```

## Executable requirements

Write user-visible behavior in [Gherkin feature files](client/e2e/features/):
`Given` describes the starting state, `When` describes what someone does, and
`Then` describes what they should see. The `.steps.ts` files under `client/e2e/`
match those sentences to browser actions and assertions. `playwright-bdd`
generates tests from the feature files; Playwright runs them in Chromium.
Edit the features and steps, not the generated tests.

```sh
make install
(cd client && bun run test:e2e:install)  # Download Chromium for Playwright
make test-e2e
```

This runs separately from `make test`. It builds the production frontend and Go
binary, starts a dedicated Go server on `127.0.0.1:4175`, and shuts the server down
when the run ends. If that port is occupied, use `LISTY_E2E_PORT=4176 make test-e2e`.
Each scenario starts with an isolated browser session. If a scenario fails,
Playwright saves a trace (browser actions and page snapshots) in
`client/test-results/` for debugging. This tooling is development-only and runs
using Bun; it does not change the deployed server.

The [first scenario](client/e2e/features/local-list.feature) checks that a checked
item survives a reload using the real browser database. Go serves the app, but
there is no list persistence or sync on the server yet. Once sync lands, add a
scenario in which a second, independent browser sees an item added by the first.

## Run the production build

From the repository root, after `make build`:

```sh
./bin/listy -addr 127.0.0.1:8080 -assets client/dist
```

Open <http://127.0.0.1:8080>. Go now serves both the API and frontend. Deploy the
`bin/listy` executable **and** `client/dist/`; the assets are not embedded in the
executable. No Bun or Node.js runtime is needed on the server. The asset path is
relative to the process working directory unless given as an absolute path.

The default server bind address is `:8080` (all interfaces). This skeleton has no
authentication or TLS; do not expose it to the public internet. Trusted HTTPS
will be required for future PWA/service-worker use on other LAN devices; the
browser's HTTP localhost exception applies only on the device running the server.

## Layout

- `cmd/listy/`: Go entry point and flags.
- `internal/server/`: HTTP routing and tests.
- `client/src/ui/`: Preact components.
- `client/src/api/`: API calls, response validation, and tests.
- `client/vite.config.ts`: frontend build and development proxy configuration.

`client/src/domain/` defines items and pending operations; `client/src/storage/`
contains the IndexedDB implementation and tests. Sync and migrations directories
will be added when implemented.
See [AGENTS.md](AGENTS.md) for architectural decisions and Projections guidance.
