# ASTRA

**Adaptive Software Task Reasoning & Augmentation**

Learn from the past. Reason in the present. Engineer the future.

Local-first engineering intelligence for AI coding agents, derived from [Ponytail](https://github.com/DietrichGebert/ponytail) under MIT. Original copyright retained in [LICENSE](LICENSE).

## Install and start

Prerequisites: Node.js 22.13+ and Git. No separate SQLite installation, database server, native extension, API key or Ollama required.

Clone this private repository with your authorized GitHub account and use the stage branch while the PR is under review:

```sh
git clone --branch stage https://github.com/Rakshit-Rangarajan/ASTRA.git
cd ASTRA
npm link
astra doctor
```

The package includes runtime hooks, skills, SQLite schema and vector ranking code. For a local Claude Code plugin trial, load the checked-out ASTRA directory with the host's local plugin mechanism (e.g. `claude --plugin-dir /absolute/path/to/ASTRA`). Codex manifest and hook source are supplied; native installation remains to be validated in the actual host. Do not load alongside Ponytail until all legacy skill names have migrated.

Memory initializes automatically when an active plugin session starts in a Git workspace. No manual database setup is needed. Use `ASTRA_MEMORY=0` to disable local memory. Use `ASTRA_EMBED_MODEL` only if you opt into a locally running Ollama embedding model.

## CLI

Run from the target Git repository:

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

Development: `npm test`. See [roadmap](docs/roadmap.md). The stage branch is a draft integration release and full host validation is pending.
