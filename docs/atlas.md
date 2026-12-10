# ASTRA Atlas — v0.7.0–v0.7.9 implementation candidate

Status: draft on feature/atlas-v0.7.0, PR #5 targeting stage. Package and plugin version remain 0.6.0 until release validation. PR #4 remains a prerequisite.

## Setup and use
The inventory needs only Git and Node 22.13+. Structural commands additionally require the optional pinned web-tree-sitter 0.25.0 dependency and approved, compatible local WASM grammar assets. No grammar downloads occur automatically. Install dependencies from an approved package source, verify the grammar files and licenses, and set ASTRA_ATLAS_GRAMMARS to their absolute directory. Expected filenames: tree-sitter-javascript.wasm, tree-sitter-typescript.wasm, tree-sitter-tsx.wasm, tree-sitter-python.wasm, tree-sitter-c_sharp.wasm. Actual installation and all five grammars require runtime verification. Do not treat a skipped smoke test as a pass.

Commands:
- npm run atlas -- inventory
- npm run atlas -- find auth
- npm run atlas -- graph
- npm run atlas -- context "refreshToken"
- npm run atlas -- impact src/auth.ts
- npm run atlas -- tests src/auth.ts
- npm run atlas -- health
- npm run atlas:benchmark -- auth
- npm test

Structural commands read committed source blobs locally, extract names, line ranges and relative JS/TS static import/export specifiers, and return metadata only. No source bodies, prompts, API calls, embeddings, external databases or automatic hooks. Graph-guided ranking is deterministic, not semantic/vector GraphRAG. File-level impact does not prove symbol-level or dynamic call relationships. Python and C# symbol extraction is intended; their dependency mapping is not implemented. Unresolved imports, parse errors and scan limits are surfaced; missing edges can also reflect unsupported syntax and are not proof of independence.

Default CLI is ephemeral. Explicit --cache opts into a private SQLite file in the checkout Git directory, keyed by real checkout path hash, blob identity and parser/grammar fingerprint. Cache stores metadata only, invalidates changed blobs/grammars, replaces complete snapshots transactionally, and never caches failed scans. The cache can contain proprietary identifiers and paths; delete astra-atlas-v1.sqlite in the Git directory when no process uses it to discard stored metadata. This is not a full secret scanner or a hostile-local-user sandbox. Source blobs are bounded to 1 MiB and scan budget to 1,000 files/32 MiB. A skipped or partial index cannot establish complete impact or test coverage. Do not expose output to third parties without authorization.

## Jira fallback milestone log (2026-12-10)
No ASTRA Jira project is visible on the connected site; only NF and YARD. Jira project creation is not exposed by the connector. No actual Jira tickets were created or updated. This log is not a substitute for a Jira sync.

| Version | Scope | Status |
|---|---|---|
| v0.7.0 | Git metadata inventory, SQLite foundation | Implemented; prior isolated validation reported 2/2 |
| v0.7.1 | Local Tree-sitter WASM adapter and symbol extraction | Code committed; native grammar smoke test pending |
| v0.7.2 | File/symbol graph, conservative relative imports | Code committed; isolated logic passed |
| v0.7.3 | Graph-guided context ranking | Code committed; isolated logic passed |
| v0.7.4 | Bounded reverse dependency impact | Code committed; isolated logic passed |
| v0.7.5 | Opt-in incremental SQLite metadata cache | Code committed; real Git/SQLite cache regression pending |
| v0.7.6 | Candidate regression-test mapping | Code committed; isolated logic passed |
| v0.7.7 | Explicit CLI and Atlas skill | Code committed; native Claude Code dispatch pending |
| v0.7.8 | Cold/warm local benchmark harness | Code committed; measurements pending |
| v0.7.9 | Tests, optional dependency and release gates | Code committed; full acceptance pending |

## Verification evidence
Nine new JavaScript files compiled successfully in an isolated V8 harness, and five test cases from the committed tests passed with mocked Node path/assert/test modules and mock AST nodes. The real Git/SQLite cache test and native WASM grammar integration test were not executed in that harness. npm dependencies could not be installed in the network-restricted environment. No full repository regression, runtime coverage percentage, token savings, benchmark results, or native Claude Code verification has been established.

Before release: install and verify approved dependencies/grammars; execute all tests including unskipped native smoke tests; exercise cache and CLI in actual Git worktrees; confirm no secret leakage and document limitations; run cold/warm timing and paired LLM task benchmark; validate native plugin dispatch; resolve v0.6.0 PR #4; sync Jira once the project exists; verify stage before merging main. Do not tag or publish yet.
