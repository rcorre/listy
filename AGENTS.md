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

## Testing changes interactively

For each change, run or update the server and client as needed so the user can
try the current version. Verify the relevant endpoint or page is reachable and
provide its URL. Prefer reusing a suitable existing instance; rebuild or restart
when needed, and don't stop unrelated processes. If a port is in use, choose
another. State any limitations or blockers, including HTTPS needs for testing
from another device. Continue to run appropriate automated tests.

## Architecture reviews with Projections

Use Projections to review structural changes as the codebase grows:
https://github.com/githubnext/projections/blob/main/SETUP.md

- Before first use, follow that guide to install and verify the released CLI,
  then run `projections help agents explore` from the repository root.
- Adopt relevant projections once code exists; add custom projections only for
  repository-specific structures not covered by built-ins.
- For every change, inspect and show all relevant available projections against
  the agreed baseline using `projections view show -p <id>`. Give the user the
  viewer URL and explain what the views show and omit. If none applies, or a
  projection cannot run, say so rather than implying the change was visualized.
- Review repository-provided executable code and ask the user before `--trust`.
- Do not add or change CI integration without the user's approval.

Projections CLI 0.9.0 is installed. `client-dependencies` shows frontend
dependency changes without trust. `client-data-flow` shows inferred client list
and storage relationships; it requires trust and has documented limitations in
its projection directory. `go-request-flows` shows Go request flows and requires
trust. Review the executable code and ask before trusting it; re-run discovery
as storage and sync are added.
