---
name: ponytail-help
description: ASTRA command and mode reference. Legacy skill identifier retained for compatibility.
---
# ASTRA help

Use /astra lite, /astra full, /astra ultra or /astra off (legacy /ponytail aliases). Review and audit use the imported skills; they are advisory.

With ASTRA_MEMORY=1 and the ASTRA CLI on PATH:
- astra recall QUERY: retrieve relevant repository lessons.
- astra decide QUERY: recommend a workflow.
- astra learn: read a structured attested lesson from stdin.
- astra verify [--lesson FILE] -- EXEC ARG...: explicitly run a local check on a clean committed checkout; record evidence on success.
- astra stats: repository-local activity report.
- astra dashboard: static HTML dashboard on stdout.
- astra purge --confirm: delete this checkout's logical memory and analytics.

No transcript import or external webhook. Do not claim token savings without benchmarking. Native host compatibility is not yet verified.
