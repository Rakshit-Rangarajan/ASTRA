# Engineering memory (experimental)

Local-first, opt-in memory for engineering lessons. Requires Node.js 22 with node:sqlite support. The default is off. No external API, cloud database, or raw transcript collection.

Memory is enabled by default in Git workspaces after installing the plugin. Set ASTRA_MEMORY=0 to disable memory and prevent database creation or retrieval. Optionally set ASTRA_EMBED_MODEL to a locally installed Ollama embedding model (for example nomic-embed-text). Ollama must listen on 127.0.0.1:11434. Without it, the SQLite database uses deterministic hashed lexical vectors and word overlap, not semantic embeddings. With it, matching embeddings from the same model contribute to ranking. No cloud fallback. If Ollama is unavailable, retrieval and capture still work lexically.

The shared Claude Code/Codex prompt hook retrieves up to four lessons from the current Git checkout, capped to roughly 2,400 characters of memory context. It adds a conservative decision recommendation and asks the agent to capture verified reusable lessons when appropriate. Actual capture depends on agent tool access and compliance; it is not guaranteed. Other hosts can call the CLI directly; native integrations are not yet implemented.

Run from the target repository, replacing /path/to/ASTRA with the plugin installation path:

    node /path/to/ASTRA/hooks/astra.js recall "SQLite database locked"
    node /path/to/ASTRA/hooks/astra.js decide "fix production migration"

For learn, pass a single JSON object on stdin:
    {"issue":"SQLite database locked","rootCause":"Concurrent writes","change":"Serialize writes","evidence":"Concurrency test passed","lesson":"Serialize conflicting writes","paths":["db.js"],"verified":true}

    node /path/to/ASTRA/hooks/astra.js learn < lesson.json

The verified flag is an attestation, not proof of successful execution. Store only evidence you actually checked. The stored commit is the HEAD at capture time, which may not yet contain uncommitted work. The engine deduplicates identical lessons; it does not yet automatically invalidate lessons when source code changes. Always inspect current code.

Memory is isolated by local checkout path, including worktrees. It does not automatically share across clones, repositories, or organizations. This is deliberate. SQLite is stored in the ASTRA configuration directory (memory.sqlite); override locally with ASTRA_MEMORY_DB. It is not encrypted; protect the directory and backups. Basic credential detection is not exhaustive; never submit secrets or client data. Do not include raw code, transcripts or credentials. Purge the current checkout's records using:

    node /path/to/ASTRA/hooks/astra.js purge --confirm

Logical deletion does not guarantee forensic erasure of SQLite pages, WAL files or backups.

The decision engine is a deterministic rules-based router (guardian, architect, debug, eco, standard), not a trained model. It recommends a workflow; it cannot authorize changes, choose a host model, or enforce budgets. Its keyword routing and ranking are experimental.

Next: trusted cross-checkout identities, commit-aware invalidation, automatic evidence capture, adapter conformance tests, optional vector indexing for larger stores, retrieval evaluation and actual token/correctness benchmarks.

## Verified capture and analytics

Use `astra verify [--lesson FILE] -- EXEC ARG...` to run an explicitly authorized local check on a clean committed checkout. ASTRA checks whitespace, test exit status and unchanged HEAD and working-tree status. No shell, no automatic arbitrary commands, no raw output persisted. Failed checks are recorded as failures, not successful lessons. `astra stats` outputs repository-local analytics; `astra dashboard` emits static escaped HTML. `astra purge --confirm` removes lessons and analytics logically. The supplied test's adequacy and any explanatory root cause remain unverified. Use ASTRA_MEMORY, ASTRA_MEMORY_DB and ASTRA_EMBED_MODEL. Old environment variable names are no longer supported. Existing ASTRA database files remain in the same location.

## Embedded storage in v0.3.0

No separate database service, SQLite CLI, native SQLite extension, or Ollama installation is required for default retrieval. Node.js 22.13+ supplies SQLite. ASTRA ships the schema and cosine/keyword ranking code and creates the per-user database at first use. `astra doctor` checks embedded SQLite and vector ranking in memory without creating a persistent database. `astra init` creates the database for the current Git workspace. Default 256-dimensional vectors are lexical hashes, not neural semantic embeddings. Optional local Ollama embeddings add semantic similarity. Exact search scans all lessons for the current repository, so older records remain searchable; an approximate-nearest-neighbor index may be needed for very large histories. The database is not a bundled pre-populated knowledge base.

## Automatic evidence observations

v0.6.0 records recognized Bash test/build/lint/typecheck outcomes separately from verified lessons. See [evidence capture](evidence.md). No raw commands or tool output stored. ASTRA_CAPTURE=0 disables this lifecycle hook; ASTRA_MEMORY=0 disables memory. `astra purge --confirm` also deletes the current checkout's observations logically.
