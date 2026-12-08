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
