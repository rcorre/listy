# Listy

Lightweight, shared household lists. Works across desktop and mobile browsers,
including offline use away from the home network.

## Stack

- Server: Go, standard `net/http`; SQLite for persistence.
- Client: TypeScript, Preact, Vite; installable PWA.
- Frontend tooling: Bun as package manager and runtime for Vite and build scripts.
  Commit `bun.lock`; use `bun install` and `bun run <script>`. Vite handles the
  frontend dev server and production builds; run `tsc` separately for type checks.
- Offline: IndexedDB via Dexie for lists and a persistent sync outbox;
  service worker for caching the app shell.
- Deployment: Go serves the built frontend and API. Bun is development/build-time
  only; no JavaScript runtime is required on the deployed server.
  Production access needs trusted HTTPS for service workers, including on the LAN.
- Native mobile packaging (possibly Tauri) is deferred. Server language does not
  constrain that choice.

## Communication

The user knows Go and Rust but is new to JavaScript/TypeScript and its ecosystem.
Explain JS/TS-related tools, terminology, code, and build/runtime behavior in
extra detail when introducing them. Do not assume familiarity with frontend
frameworks, package managers, or browser APIs; relate concepts to Go/Rust where
helpful.

## Planned layout

```text
cmd/listy/              Go entry point
internal/              Server HTTP handlers, domain logic, storage, sync
migrations/            SQLite schema migrations
client/
  src/
    ui/                Screens and components
    domain/            Models and validation
    sync/              Outbox, retries, conflict handling
    storage/           IndexedDB implementation
    api/               Server communication
```

This is a proposed layout; create directories as needed, not empty scaffolding.
Keep UI, storage, and sync concerns separate. Make local edits immediately,
persist pending operations, and sync when the server is reachable. Do not rely
on mobile background sync. Use idempotent operations and explicit conflict rules.
Prefer a small deployment over extra services or frameworks.

## Architecture reviews with Projections

Use Projections to review structural changes as the codebase grows:
https://github.com/githubnext/projections/blob/main/SETUP.md

- Before first use, follow that guide to install and verify the released CLI,
  then run `projections help agents explore` from the repository root.
- Adopt relevant projections once code exists; add custom projections only for
  repository-specific structures not covered by built-ins.
- For architecture-affecting work (dependencies, schemas, API/sync boundaries,
  or deployment), use adopted projections to inspect the diff against the
  agreed baseline and show results with `projections view show -p <id>`.
- Review repository-provided executable code and ask the user before `--trust`.
- Do not add or change CI integration without the user's approval.

Projections CLI 0.9.0 is installed; no projections are adopted yet. Skeleton
exploration found Go request flows (requires trust), Go dependencies (no external
modules yet), and TypeScript public API (needs explicit entrypoint configuration
and resolution of the client-local TypeScript install). Prefer evaluating Go
request flows once a Git baseline exists; review its extractor and ask before
trusting it. Re-run exploration as storage and sync are added.
