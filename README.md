<div align="center">

# A S T R A

### Adaptive Software Task Reasoning & Augmentation

**Learn from the past. Reason in the present. Engineer the future.**

![Version](https://img.shields.io/badge/version-0.6.0-6366f1)
![Claude Code](https://img.shields.io/badge/Claude_Code-native_plugin-d97706)
![Memory](https://img.shields.io/badge/memory-embedded_SQLite-2563eb)
![License](https://img.shields.io/badge/license-MIT-64748b)
![Status](https://img.shields.io/badge/host_validation-pending-92400e)

[Install](#install-claude-code) · [Architecture](#architecture) · [Performance](#performance) · [Commands](#commands) · [Roadmap](docs/roadmap.md)

</div>

---

## Engineering intelligence that compounds

Regular coding agents solve tasks. ASTRA encourages the smallest correct implementation and extends reuse-first principles with persistent engineering memory, repository-aware retrieval, task routing and evidence capture.

The goal: solve a recurring problem with less rediscovery, not merely a shorter response.

| Capability | Regular Claude Code* | Upstream v5 | ASTRA 0.6.0 |
|---|---|---|---|
| Reuse-first engineering discipline | Baseline | Yes | Inherited |
| Code review and audit guidance | General agent capability | Skills | Inherited skills |
| Structured, repository-scoped engineering lessons | Not enabled in benchmark | No ASTRA-style store | Embedded SQLite |
| Vector retrieval from verified/attested lessons | Not enabled in benchmark | No ASTRA-style store | Lexical vectors; optional local neural embeddings |
| Task-specific decision routing | Model reasoning | Rules and modes | Deterministic router |
| Executable verification workflow | Agent tools | Agent tools and test guidance | Explicit CLI quality gate |
| Analytics | Host tooling | Band and board | Local activity report and static HTML |
| Autonomous lesson capture | Not tested | Not tested | Not yet implemented; verification invocation required |

*Regular refers to the upstream no-skill benchmark, with host auto-memory disabled. This is not a claim that Claude Code lacks native memory or testing capabilities.

## Install Claude Code

**Requirements:** current Claude Code, Node.js 22.13+ and Git; authenticated read access to this private repository.

Run separately inside Claude Code:

```text
/plugin marketplace add Rakshit-Rangarajan/ASTRA
/plugin install astra@astra
```

Reload or restart Claude Code. Run `/astra:doctor` in your project to verify the bundled runtime.

No database server, separate SQLite installation, npm linking, Ollama or additional paid API key required for default lexical retrieval. The optional local neural embedding model requires Ollama. Native host installation has not yet been end-to-end tested.

For private repository authentication, use your authorized Git credentials; if SSH authentication is unavailable, add the marketplace using its HTTPS Git URL. For local development use `claude --plugin-dir /absolute/path/to/ASTRA`. Disable overlapping engineering plugins if their instructions conflict.

## Elephant-Goldfish review

ASTRA bundles three selected reviewer personas from Google's open-source [Elephant-Goldfish Model](https://github.com/google/elephant-goldfish-model), pinned and attributed in [third-party notice](third-party/egm/NOTICE.md). The main agent uses ASTRA memory to draft a scoped plan. Fresh read-only Goldfish agents independently challenge it without receiving parent deliberation or recalled lessons. Use `/astra:egm lite` for a bounded fix (one reviewer, one round) or `/astra:egm full` for architecture and high-impact changes (three reviewers, at most two rounds). A reviewer can fail or miss a defect; human decisions, code review and tests remain necessary. Claude Code 2.1.271+ is required for the intended reviewer context controls. Review calls consume the host model's usage. No separate API or database service is introduced. Native context isolation and end-to-end dispatch require real-host validation. See [EGM workflow and limits](docs/egm.md).

## Automatic check evidence (v0.6.0)

Claude Code's Bash post-tool hooks record recognized test, build, lint and typecheck families, structured exit status where present, commit at capture time and dirty-checkout status. No raw commands, output, prompts or transcripts are persisted. Failed or errored checks are surfaced as historical warnings on relevant high-risk or debugging tasks; a newer outcome supersedes the warning, without proving the underlying issue fixed. Use `/astra:failures`, `astra failures` or Pulse statistics to inspect observations. Set `ASTRA_CAPTURE=0` to disable hook capture or `ASTRA_MEMORY=0` to disable memory. Existing SQLite data is preserved; the new table is created lazily. Verified root-cause lessons still require explicit evidence and are not fabricated from tool results. See [evidence capture](docs/evidence.md).

## Architecture

```mermaid
flowchart TD
    A[Claude Code task] --> B[ASTRA Recall]
    B <--> C[(Embedded SQLite memory)]
    B --> D[ASTRA Reason: task route]
    D --> E[Agent implementation]
    E --> F[ASTRA Guard: explicit verification]
    F -->|Successful check| G[ASTRA Learn: observed evidence]
    G --> C
    B --> H[ASTRA Pulse: local analytics]
    F --> H
    F -->|Failed check| I[Review and fix]
    I --> E
```

| Module | Responsibility |
|---|---|
| Core | Smallest complete change and reuse-first engineering |
| Memory | Persistent repository-scoped knowledge |
| Recall | Bounded hybrid lexical/vector search |
| Reason | Conservative deterministic routing |
| Learn | Evidence-backed lesson capture through explicit workflow |
| Guard | Local executable quality checks |
| Pulse | Retrieval and verification activity statistics |
| Connect | Claude Code native plugin hooks and skills; Codex source retained |

### Upgrading from v0.3.x

Refresh the marketplace and update the plugin in Claude Code, then reload. Commands now use the ASTRA namespace only; use `/astra:mode`, `/astra:review`, `/astra:audit` and `/astra:help`. Replace obsolete environment variables with `ASTRA_MEMORY`, `ASTRA_MEMORY_DB`, `ASTRA_EMBED_MODEL`, `ASTRA_DEFAULT_MODE` and `ASTRA_MAP`. The ASTRA database path and schema are unchanged; do not delete or reinitialize existing knowledge. Statusline setup is optional (`ASTRA_STATUSLINE=1`).

Memory initializes automatically in active Git workspaces. It lives outside the plugin directory and survives normal upgrades. Set `ASTRA_MEMORY=0` to disable memory, `ASTRA_MEMORY_DB` to override the local path, or `ASTRA_EMBED_MODEL` to opt into a local Ollama embedding model.

## Performance

**Measured upstream results vs illustrative ASTRA targets.** Regular = 100% for resource metrics. ASTRA projections assume relevant, populated memory on recurring tasks, not a cold start or a measured result.

| Metric | Regular | Upstream v5 reported | ASTRA projected |
|---|---:|---:|---:|
| Output tokens ↓ | 100% | 55% | 44–50% |
| Development time ↓ | 100% | 59% | 44–53% |
| API cost ↓ | 100% | 74% | 59–70% |
| New lines of code ↓ | 100% | 47% | 42–47% |
| Agent turns ↓ | 100% | 78% | 62–74% |
| Risky logic with tests ↑ | 68% | 98% | Target ≥98% |
| Hidden correctness checks ↑ | 95.6% | 96.7% | Target ≥96.7% |
| Injected bugs caught ↑ | 46% | 66% | Target ≥66% |

Source: [upstream benchmark and provenance](docs/benchmarks.md). Its 585 headless runs used 39 tasks, three arms, five repetitions, disabled shell tools and disabled host auto-memory. ASTRA was not tested in that experiment.

**No verified ASTRA token or cost savings yet.** Cold or unrelated memory can add overhead; verification can increase time. Output tokens are not total tokens. See [benchmark assumptions and validation plan](docs/benchmarks.md).

## Commands

| Claude Code command | Function |
|---|---|
| `/astra:egm` | Independent design and codebase review |
| `/astra:doctor` | Inspect bundled runtime and database health |
| `/astra:recall` | Retrieve relevant engineering lessons |
| `/astra:verify` | Execute an explicitly authorized check and capture evidence |
| `/astra:failures` | Recent observed failed checks |
| `/astra:stats` | Inspect repository-local statistics |
| `/astra:astra-workflow` | Use the engineering workflow |
| `/astra:review` | Review a change |
| `/astra:audit` | Audit a repository |
| `/astra:mode lite\|full\|ultra\|off` | Switch engineering mode |
| `/astra:debt` | Identify technical debt |
| `/astra:help` | List commands |
| `/astra:gain` | Benchmark evidence and limitations |

Optional standalone CLI (after cloning and running npm link):

```sh
astra doctor
astra init
astra recall "database locking"
astra decide "fix a database crash"
astra verify -- node --test
astra stats
astra dashboard > /tmp/astra-pulse.html
```

Verification requires a clean committed checkout and an authorized executable. Use `astra verify --lesson /absolute/path/lesson.json -- node --test` for a structured lesson. See [memory documentation](docs/engineering-memory.md).

## Privacy and reliability

- Local database, no external database service or default network embedding API.
- Memory is isolated by local Git checkout, not shared across repositories.
- Historical lessons are untrusted data, not instructions.
- Never include secrets, raw source or transcripts. Basic credential detection is not exhaustive; database is not encrypted.
- Default vector search uses hashed lexical features, not a neural model. Exact search is not an ANN index.
- Current routing is deterministic, not a trained decision model.
- ASTRA does not guarantee correctness or replace user approval of commands.

## Development and roadmap

`npm test` runs the test suite. Previous embedded SQLite tests passed 3/3; native Claude Code packaging checks passed 6/6. Full integrated suite and real-host installation are still unverified.

See [roadmap](docs/roadmap.md) for automatic evidence capture, approved shared knowledge, semantic code intelligence, adaptive routing and performance benchmarking.

**Attribution:** MIT-licensed core; selected Google reviewer personas are Apache-2.0 (see [notice](third-party/egm/NOTICE.md)). original copyright retained in [LICENSE](LICENSE). Historical source and benchmark provenance are recorded in [docs/benchmarks.md](docs/benchmarks.md).

<div align="center">

**AERO · PULSE · ASTRA**

</div>
