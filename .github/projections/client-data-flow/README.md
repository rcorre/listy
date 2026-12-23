# Client data-flow projection

This experimental projection compares the list UI, `ListStore` methods, Dexie
transactions, and IndexedDB tables. It parses the examined revisions' source;
it does not execute application code. Edges are syntactic inferences, not a
verified runtime call graph. In particular, the extractor recognizes the current
`App`, `ListStore`, direct store calls, Dexie `stores()` declarations, direct
`this.table.method()` calls, and transaction callbacks. It can miss aliases,
indirect calls, refactoring, or new data flows; its absence of an edge is not
proof that a flow does not exist. It does not display operation payloads or
prove atomicity.

Projections invokes `extract.mjs` with Node.js and injects its extractor SDK.
The script loads `typescript-parser` (a TypeScript 5.9 package alias) from the
client checkout's installed packages, reads the examined revision's UI and
storage source, and writes JSON to stdout. The separate parser is necessary
because the application's TypeScript 7 package does not expose the same parser
API; it does not replace the application's type checker. It does not intentionally write files or access the network. Node.js
is therefore needed to run this optional projection, but not to build or deploy
Listy. Projections may prepare or borrow dependencies when comparing revisions;
review its environment behavior before using `--trust`.

After reviewing the script and authorizing execution:

```sh
projections check -p client-data-flow --trust
projections view show -p client-data-flow --choice uncommitted --trust --open
```

The trusted viewer can run repository extractor code. Stop it with
`projections view stop` when done; don't treat `--trust` as a sandbox.
