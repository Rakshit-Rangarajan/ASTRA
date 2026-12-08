---
name: failures
description: Inspect recent observed failed or errored checks in the current repository.
disable-model-invocation: true
---
Run `node "${CLAUDE_PLUGIN_ROOT}/hooks/astra.js" failures` in the target checkout. Report observed check families, outcome and provenance. Do not infer root causes, run commands, or claim that a superseded failure is fixed without verification.
