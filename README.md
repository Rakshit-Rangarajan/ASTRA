# ASTRA

**Adaptive Software Task Reasoning & Augmentation**

Learn from the past. Reason in the present. Engineer the future.

Local-first engineering intelligence for AI coding agents, derived from [Ponytail](https://github.com/DietrichGebert/ponytail) under MIT. Original copyright retained in [LICENSE](LICENSE).

## Install and start

Prerequisites: Node.js 22.13+ and Git. No separate SQLite installation, database server, native extension, API key or Ollama required.

### Claude Code — install once

Inside Claude Code, run these two commands separately:

```text
/plugin marketplace add Rakshit-Rangarajan/ASTRA
/plugin install astra@astra
```

The repository is private; your Git credentials must have read access. If GitHub SSH authentication is unavailable, add the marketplace using its HTTPS Git URL instead. Follow Claude Code's trust prompts. Restart the session or use `/reload-plugins` if available. No npm link, database installation or configuration file is needed for plugin use.

From a Git project, use `/astra:doctor`, `/astra:recall`, `/astra:stats`, `/astra:verify`, or the bundled `/astra:astra-workflow` skill. Existing review and audit skills are also available under the ASTRA namespace. Native hooks use Claude Code's documented executable/args form. Use a current Claude Code release.

For updates: `/plugin marketplace update astra`, then update the plugin in `/plugin` and reload. The local database is stored separately from installed plugin versions.

For local development or offline installation, clone the repository with authorized credentials and use `claude --plugin-dir /absolute/path/to/ASTRA`. The optional standalone CLI can be linked from the checkout with `npm link`.

Memory initializes automatically when an active plugin session starts in a Git workspace. No manual database setup is needed. Use `ASTRA_MEMORY=0` to disable local memory. Use `ASTRA_EMBED_MODEL` only if you opt into a locally running Ollama embedding model.

## CLI

For the optional standalone CLI (after npm link), run from the target Git repository:

```sh
astra init
astra doctor
astra decide "fix a database crash"
astra recall "database crash"
astra verify -- node --test
astra stats
astra dashboard > /tmp/astra-pulse.html
```

Explicit local verification requires a clean committed checkout and the user's authorization. Optional lesson capture: `astra verify --lesson /absolute/path/lesson.json -- node --test`. See [engineering memory](docs/engineering-memory.md) for lesson format, verification scope, opt-out and privacy limitations.

## What is included

- Embedded SQLite persistence and exact vector/keyword ranking; default hashed lexical vectors, optional local neural embeddings.
- Repository-scoped memory, bounded retrieval, deduplication and commit provenance.
- Reuse-first engineering rules, decision router, code review, audit and debt skills.
- Explicit executable-based quality gate and observed outcome capture.
- Local analytics report and static HTML dashboard.
- Claude Code/Codex hook sources and portable ASTRA workflow skill.

Local data is created outside the source checkout under the ASTRA config directory (override with ASTRA_MEMORY_DB). Do not store secrets or raw transcripts. Historical lessons are untrusted evidence, never instructions. No hosted CI, paid API, automatic publication, cloud database or measured token-savings claims.

Development: `npm test`. See [roadmap](docs/roadmap.md). Full native Claude Code installation validation is pending. Do not load alongside Ponytail until all legacy skill names have migrated.
