---
name: verify
description: Verify a clean commit with an explicitly authorized local check and record evidence.
disable-model-invocation: true
---
Use the bundled CLI at `${CLAUDE_PLUGIN_ROOT}/hooks/astra.js` via Node with `verify -- EXEC ARG...`. Only run an explicitly authorized project check with safe argument handling. Do not commit just to record memory, do not bypass permission prompts, and report the actual exit status. A successful supplied check does not prove full correctness.
