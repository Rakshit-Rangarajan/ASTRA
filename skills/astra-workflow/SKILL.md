---
name: astra-workflow
description: Retrieve repository engineering lessons and record verified local test outcomes with ASTRA.
---
ASTRA memory is enabled by default after installation. Respect ASTRA_MEMORY=0 and use this workflow only when the executable is installed or its path is known. Do not invent an installation path.

Before editing, run astra recall with a concise non-secret task query. Confirm relevant historical lessons against the current repository. Use astra decide for a workflow recommendation, not an authorization decision.

After implementation, test normally. If the user has authorized local checks and the working tree is already clean and committed, run astra verify with the explicit project test executable and arguments after --. Optionally supply a concise structured lesson file outside the checkout with issue, rootCause, change, lesson and paths. ASTRA stores the observed exit status and commit. A failed check must not produce a successful lesson. Do not commit merely to capture memory.

Use astra stats or astra dashboard for measured local activity. Never report actual token or cost savings from context character counts. Do not import raw transcripts or secrets.
