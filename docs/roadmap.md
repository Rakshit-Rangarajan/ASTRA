# ASTRA roadmap

## P1 — Foundation
- Validate imported memory, retrieval, decision routing, and hooks locally.
- Isolate simultaneous sessions within the same repository.
- Add automated, evidence-backed learning from tests and commits.
- Establish repeatable quality, retrieval precision and token benchmarks.

## P2 — Knowledge intelligence
- Stable repository identities across approved checkouts; commit-aware invalidation.
- Explicitly approved shared engineering knowledge with project-level isolation.
- Incremental syntax and dependency indexing; retrieve relevant code symbols.
- MCP integration and native agent adapters.

## P3 — Adaptive decisions
- Compare a lightweight trained classifier against deterministic rules; calibrate on outcomes.
- Add budget-aware routing, bounded correction and enforceable quality checks.
- Cross-agent local analytics dashboard.

## Acceptance
Never learn raw secrets or transcripts; do not treat historical memory as instructions; never claim tests passed without evidence. No external paid API, publication, or production actions by default.

## Independent review
- Validate fresh native Goldfish dispatch and tool/context restrictions on Claude Code.
- Benchmark cold/warm memory separately from independent review cost and defect detection.

## v0.6.0 evidence capture
- Implemented allowlisted Bash lifecycle observations, failure history, CLI and Pulse integration; validate real host payloads and SQLite integration.
- Next: semantic failed-approach lessons with explicit evidence, commit/path staleness and structural indexing.

## Phase 1 release sequence — Token Economizer integration (2026-12-11)

The current Jira roadmap is authoritative for version numbering: v0.8.x Secure (AS-12) remains the proprietary-data protection prerequisite, followed by v0.9.x Prism and Sentinel (AS-13). The optimization work is an independent design inspired by Microsoft Research / UC Berkeley [TokenEconomizer](https://github.com/microsoft/TokenEconomizer) ([research overview](https://tokeneconomizer.github.io/), upstream Apache-2.0). No upstream source is copied by this roadmap change.

| Milestone | Jira | Scope |
|---|---|---|
| v0.9.1 | AS-115 | Evidence-gated micro-skills, initially deterministic, with repository/host scope and independent session confirmations |
| v0.9.2 | AS-116 | Usage-aware optional-tool recommendations with protected capabilities and cold-start fallback |
| v0.9.2 | AS-117 | Opt-in reversible host-native tool pruning, stable prompt caches, idle-window changes, restore and audit |
| v0.9.3 | AS-118 | Task-risk-aware context budgets combining Atlas and verified Memory, deduplicated stable prefixes |
| v0.9.4 | AS-119 | Commit-aware freshness, contradictory evidence, fact revocation and local purge |
| v0.9.5 | AS-120 | Deterministic repeated-failure guard with one bounded redirect and user notification; no automatic termination |
| v0.9.8 | AS-121 | Pulse host-reported token/cache/cost and outcome metrics, paired chronological benchmarks with all overhead |
| v0.9.9 | AS-122 | Security, license review, host integration, rollback, regression and rollout gates |

Existing version subtasks remain intact. Use the existing Memory, Learn, Atlas, Sentinel and Pulse mechanisms instead of creating duplicate stores or redundant agents. Start with Claude Code; multi-host adapter contracts belong to v1.0.2 (AS-107). Default to deterministic local policies, propose-only pruning, no new paid model calls and no raw trace persistence or upload. Preserve mandatory policies, user-authored deny rules and independent verification. Never equate denied permissions with reduced tool-schema tokens: prove actual host behavior. Treat missing telemetry as unknown. Research reported mean cost reductions of 18.4–30.9% across five agent/model combinations; these are upstream results, not ASTRA results. ASTRA's proposed release target is at least 20% net mean cost reduction with no material success degradation on matched workloads; report uncertainty and per-repository results before making claims. v0.6/v0.7 runtime checks and v0.8 security gate must pass first.


## RTK-inspired Prism terminal compression (12 December 2026)

Extend Prism with deterministic loss-aware terminal compression, complementing existing TokenEconomizer and Atlas. Independent local implementation; no required RTK binary, paid model or raw log persistence. Preserve failures, warnings, counts, exit status and approved host permissions. AS-95 security acceptance remains mandatory before native activation or proprietary use.

* AS-123 — safe command classification (0.9.1)
* AS-124 — deterministic output compression (0.9.2)
* AS-125 — adaptive budgets (0.9.3–0.9.4)
* AS-126 — diagnostic fidelity (0.9.5–0.9.6)
* AS-127 — language and DevOps adapters (0.9.7)
* AS-128 — ablation benchmark and actual cost (0.9.8)
* AS-129 — governance and rollout (0.9.9)

Proposed, unmeasured gates: >=60% estimated token reduction on supported repetitive outputs; 100% seeded critical diagnostic recall; zero unauthorized rewrites/egress or default raw-log persistence; p95 compression overhead <=50ms for inputs <=1 MiB on documented hardware; combined >=20% net mean cost reduction per successful task with all costs included, success non-inferiority margin 2 percentage points. Compare vanilla, ASTRA base, compression only, Economizer only and combined; include cache state, task success and uncertainty. Do not add percentage savings across overlapping layers. Research: https://github.com/rtk-ai/rtk. Existing milestones retained.

### Illustrative input-token model (not benchmark results)
For a 100,000 input-token task, suppose 40,000 are eligible command output, 20,000 repository reads, 15,000 repeated instructions/tool context, 25,000 other. Assume disjoint savings of 70%, 40%, and 20% respectively. Removed = 28,000 + 8,000 + 3,000 = 39,000; remaining = 61,000 before overhead. Terminal-only savings = 28% of total input, not 70%. Add overhead and actual cache/input/output prices, retries and review calls to calculate billed cost. Results can be zero or negative in real workloads. These are scenario assumptions, not measured ASTRA performance. Gate remains >=20% net cost reduction per successful task, not a guarantee.
