# ASTRA

**Adaptive Software Task Reasoning & Augmentation**

Learn from the past. Reason in the present. Engineer the future.

Local-first engineering intelligence for AI coding agents, derived from [Ponytail](https://github.com/DietrichGebert/ponytail) under MIT. Original copyright retained in [LICENSE](LICENSE). Imported prototype: https://github.com/Rakshit-Rangarajan/ponytail/commit/35d5235845490627ef07917ad5e61c9d82f03ba5.

## Experimental foundation

- Reuse-first engineering rules, code mapping, review, audit and debt skills.
- Repository-isolated SQLite lesson memory, lexical retrieval and optional local Ollama embeddings.
- Evidence-attested learning, bounded context, deterministic task routing.
- Claude Code/Codex hook source and experimental manifests. Native host installation still requires validation; do not load alongside Ponytail because some session flags and skill names remain shared.
- Analytics helper source retained, not an integrated ASTRA dashboard.

## Quick start

Node.js 22.13+ and Git required. Run from a target Git checkout:

```sh
export PONYTAIL_MEMORY=1
# Optional: run local Ollama and install an embedding model first.
# export PONYTAIL_MEMORY_EMBED_MODEL=nomic-embed-text
node /path/to/ASTRA/hooks/ponytail-memory.js decide "fix a database crash"
node /path/to/ASTRA/hooks/ponytail-memory.js recall "database crash"
```

See [memory documentation](docs/engineering-memory.md). Legacy environment variables are temporarily retained; ASTRA configuration uses its own directory. No paid API required. No automatic publishing or hosted CI configured.

Run `npm test` locally. Stage is integration; main is release. Do not merge until validation passes. See [roadmap](docs/roadmap.md). Token savings have not been measured yet.

## ASTRA workflow (v0.2.0)

Set `ASTRA_MEMORY=1` (legacy `PONYTAIL_MEMORY=1` also works). Use `ASTRA_EMBED_MODEL` to opt into a local Ollama model. From a target Git checkout:

```sh
node /path/to/ASTRA/hooks/astra.js recall 'database crash'
node /path/to/ASTRA/hooks/astra.js decide 'fix a crash'
node /path/to/ASTRA/hooks/astra.js verify -- node --test
node /path/to/ASTRA/hooks/astra.js stats
node /path/to/ASTRA/hooks/astra.js dashboard > /tmp/astra-pulse.html
```

Run verify only on a clean, committed checkout and with an explicitly approved executable/test command. It checks the current commit for whitespace errors, runs the executable with no shell, and verifies that HEAD and working-tree status remain unchanged. It records observed exit status, not proof that the tests are sufficient. Use `verify --lesson /absolute/path/lesson.json -- node --test` to add an evidence-backed lesson. A failed check is recorded without adding a successful lesson. On Windows choose a native executable (e.g. node.exe), not a shell script. The static dashboard is per-repository and contains no raw prompts or transcripts; it reports context characters, not actual token or cost savings. Use `purge --confirm` to remove current checkout lessons and analytics logically. Native host compatibility still needs real-host validation. Do not install alongside Ponytail until the remaining skill/command identifiers have been migrated.
