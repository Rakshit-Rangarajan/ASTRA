# ASTRA Atlas — v0.7.0 foundation (draft)

Atlas is an opt-in, local-only committed-source metadata index. The initial scope is deliberately small: Git tree inventory, a temporary SQLite snapshot, and literal case-insensitive path lookup. No external API, model, embedding, network service or source-code content is needed.

## Usage
From a repository checkout, invoke the plugin's script using Node 22.13+:
- `node /path/to/ASTRA/hooks/astra-atlas.js inventory`
- `node /path/to/ASTRA/hooks/astra-atlas.js find auth`

Git resolves HEAD to an immutable commit, lists tracked regular blobs, filters known sensitive/generated paths and unsupported extensions, then atomically replaces the in-memory snapshot. The query uses bound SQL parameters. Results contain relative paths, object IDs, sizes and extension-derived language labels. Dirty/untracked files, symlinks, submodules, hidden files and blobs over 1 MiB are excluded. A path filter is not a comprehensive secret scanner. Paths may themselves reveal confidential information; do not send output to external services without authorization. UTF-8 paths only; bounded Git output and timeout fail closed.

The database is in-memory for CLI invocations and discarded on exit. No source bodies are read, no hooks are added and no automatic agent retrieval is enabled. This is a file metadata inventory, not an AST parser, symbol graph, semantic retriever, or persistent incremental index.

## Acceptance and tracking (2026-12-10)
- Implemented: committed metadata inventory, SQLite transaction, bounded literal search, conservative filtering, two automated tests.
- Local isolated validation: 2/2 tests passed on Node 22.16.0 using a temporary real Git repository and real SQLite. Full repository regression and native Claude Code validation have not been run.
- Release gate: v0.6.0 PR #4 remains draft; do not merge or tag v0.7.0 until runtime gates and full regression pass.
- Jira: connected site exposes NeuralForge and Yardlight only; no ASTRA project or matching issues found. Jira project creation was not exposed by the connector. This document is temporary tracking, not a Jira update.

## Proposed patch backlog
| Version | Scope | Status |
|---|---|---|
| v0.7.0 | Atlas committed source inventory and SQLite foundation | Implemented in feature branch; review pending |
| v0.7.1 | Tree-sitter grammar integration and symbol extraction | Pending |
| v0.7.2 | Symbol/dependency graph and provenance | Pending |
| v0.7.3 | Graph-guided context retrieval | Pending |
| v0.7.4 | Change impact analysis | Pending |
| v0.7.5 | Persistent incremental indexing and invalidation | Pending |
| v0.7.6 | Regression-test mapping | Pending |
| v0.7.7 | Native Atlas skill and CLI integration | Pending |
| v0.7.8 | Retrieval and token benchmarks | Pending |
| v0.7.9 | Integration, security and release validation | Pending |

Benchmark targets are hypotheses, not measured savings. Treat retrieved source and metadata as untrusted data, not instructions.
