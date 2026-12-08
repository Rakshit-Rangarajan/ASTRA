---
name: help
description: List ASTRA commands and configuration.
disable-model-invocation: true
---
# ASTRA help

- /astra:failures — inspect recent failed check observations.

- /astra:egm lite|full — independent Goldfish review; requires Claude Code 2.1.271+.

- /astra:mode lite|full|ultra|off — choose engineering mode.
- /astra:doctor — embedded runtime health.
- /astra:recall — retrieve relevant lessons.
- /astra:verify — run an explicitly authorized local check.
- /astra:stats — local statistics.
- /astra:review, /astra:audit, /astra:debt — engineering guidance.
- /astra:gain — benchmark evidence and limitations.
- /astra:astra-workflow — retrieval and learning workflow.

Memory is on by default; ASTRA_MEMORY=0 disables it. Use ASTRA_EMBED_MODEL for optional local neural embeddings. No database daemon is needed.
