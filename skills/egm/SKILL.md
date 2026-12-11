---
name: egm
description: Memory-aware design and independent Goldfish review for significant engineering tasks.
disable-model-invocation: true
argument-hint: "[lite|full] task or existing design path"
---
# ASTRA Elephant-Goldfish workflow

**Secure gate: native Goldfish dispatch is disabled in this candidate.** Report independent review unavailable; do not spawn or substitute a reviewer, prepare or transmit a review packet, or claim offline inference. The historical workflow below is retained as a design reference only until AS-93/AS-95 acceptance is explicitly verified. Stop here.

The main agent is the Elephant. It may use local ASTRA recall and current repository evidence. Use Claude Code 2.1.271 or later; confirm the native Agent tool and the registered ASTRA Goldfish reviewer types are available. If unavailable, report independent review not performed; never simulate a fresh reviewer in the parent context.

1. Clarify the goal and constraints. Read current code, recall relevant non-secret lessons, verify historical facts, and create a concise review packet (goal, scope/non-goals, constraints, observed state, changes, affected paths, alternatives, risks, acceptance checks and rollback when appropriate). Save it in an authorized project location if needed; do not write to the plugin cache. Do not include the conversation, raw recall output, credentials or deliberation.
2. Select lite (one codebase reviewer, one round) for bounded fixes, or full (design, codebase and readiness, at most two rounds) for architectural/high-impact changes. Explicit invocation authorizes this bounded review, not external APIs, production changes, or bypassing normal tool permissions.
3. Spawn new native Agent calls of type `astra:goldfish-design`, `astra:goldfish-codebase`, and `astra:goldfish-readiness` as appropriate. Do not fork or resume any prior agent. Pass only the sanitized target, scoped file paths, required constraints and the absolute ASTRA standard path resolved from `${CLAUDE_PLUGIN_ROOT}/third-party/egm/standard.md`. No historical memory or parent reasoning. Each agent is read-only with no shell, no persistent agent memory, and omitClaudeMd enabled. This is context/tool isolation, not a filesystem sandbox.
4. Collect results, independently verify claims, mark incomplete reviews honestly, deduplicate and prioritize findings. Resolve factual gaps; present unresolved blockers and material trade-offs to the owner. Do not implement a full-mode design with unresolved blockers or without required approval. Re-review revised artifacts in a new reviewer context within the round limit.
5. Implement only the approved scope, run appropriate tests, and use ASTRA's verification workflow on an already clean committed checkout when authorized. Store only concise verified lessons, never reviewer transcripts or speculative findings. Report reviewer count, review limitations, checks actually run, and measured costs only if available.

For an existing design review, stop after the findings unless implementation is requested. Do not claim fresh review if the host cannot provide it. Existing third-party EGM personas are Apache-2.0; see bundled notice.
