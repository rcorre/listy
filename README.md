# Listy

A lightweight shared household list app. This is the initial skeleton: a Go HTTP
server and a TypeScript/Preact frontend. Lists, SQLite persistence, synchronization,
and PWA/offline support are not implemented yet.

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
origin during development. The page checks `GET /api/health` on load.

Bun installs JavaScript dependencies and runs project commands. Vite transforms
TypeScript and bundles browser assets; `tsc` separately checks types. Preact is
our UI library. These tools are only needed on the development/build machine.
Dependency versions are recorded in `client/bun.lock`; commit that file.

```sh
make check   # Go vet + TypeScript type checking
make test    # Go tests + Bun tests
make build   # Type-check/build frontend, then compile Go
```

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

Storage, sync, and migrations directories will be added when implemented.
See [AGENTS.md](AGENTS.md) for architectural decisions and Projections guidance.
