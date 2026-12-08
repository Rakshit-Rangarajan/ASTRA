# ASTRA benchmark methodology

## Status

Upstream v5 metrics are upstream-reported results, not a local reproduction. ASTRA v0.6.0 has no measured efficiency results. This document defines planning scenarios, not confidence intervals or promises.

## Comparison source

Historical upstream v5 benchmark, credited to DietrichGebert (2026-10-07), preserved in the imported source snapshot `ebd8654c2c627f721eb8f9c0d1bd4090a29f9e10`, file `benchmarks/results/2026-10-07-agentic.md`: 39 tasks × 5 repetitions × 3 arms (585 sessions), headless Claude Code, default effort, fresh folders, host memory and Bash disabled. Results are normalized per task and aggregated by geometric mean.

## Projection assumptions

Apply illustrative incremental reductions to the upstream baseline's normalized resource ratios:

| Metric | Upstream ratio | Assumed additional reduction | ASTRA ratio (rounded) |
|---|---:|---:|---:|
| Output tokens | 55% | 10–20% | 44–50% |
| Wall time | 59% | 10–25% | 44–53% |
| API cost | 74% | 5–20% | 59–70% |
| New lines of code | 47% | 0–10% | 42–47% |
| Agent turns | 78% | 5–20% | 62–74% |

These assumptions are chosen as planning targets for repeat tasks with applicable verified lessons. They are not fitted from data. A cold start, incorrect retrieval, or additional verification could make ASTRA more expensive or slower than the upstream baseline. Actual cost depends on input, cache and output pricing; no total-token reduction is inferred from output tokens. Quality targets are parity or better than the upstream baseline, not projected improvements.

## Proposed experimental design

- Three arms: regular Claude Code, upstream v5, ASTRA. Pin model, effort, client version, permission policy and repository snapshot.
- Reproduce baseline on the same workloads; add longitudinal sequences of distinct but related fixes across sessions.
- Test ASTRA cold vs warm using controlled snapshots of verified lessons. Avoid seeding held-out answers or sharing data between arms. Separate same-repository repeat tasks and unrelated tasks.
- Keep tool permissions identical in the new experiment; enable authorized tests in all arms. Do not directly compare shell-enabled measurements to the old shell-disabled study.
- Track input, cached input, output, total tokens, list-price cost, wall time including hooks/tests, turns, code size, test coverage of risky logic, hidden checks, mutation score, retrieval precision, repeated mistakes and retrieval latency.
- Count all failures and timeouts. Report per-task medians, confidence intervals, task-level samples and quality non-inferiority.
- Require comparable correctness before claiming efficiency gains. Report regression cases as well as wins.
- Default local embeddings are lexical; separately test optional neural embeddings and measure their overhead.
- Use local controlled fixtures; do not expose client data or invoke paid model runs without approval.

## Release reporting

Replace targets with measured values only once reproducible runs, raw counters (redacted as needed), pinned versions and evaluation scripts exist. Do not equate context characters with tokens.

## v0.6.0 planning scenario (warm, relevant memory; independent review off)

Illustrative normalized targets only, not measurements: output tokens 42–50%, wall time 42–53%, cost 58–70%, new lines 42–47%, turns 60–74%. This modest shift assumes a small reduction in repeated debugging attempts versus the earlier warm-memory scenario. The failure store has no measured effect yet, and extra context may negate savings. For EGM-enabled work, add reviewer tokens/time separately; no defensible fixed overhead estimate exists. Track failed-check recurrence and false warnings before claiming improvements. Quality targets remain parity with the upstream baseline, not a claimed improvement.
