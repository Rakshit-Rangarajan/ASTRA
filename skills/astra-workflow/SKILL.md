---
name: astra-workflow
description: Retrieve repository engineering lessons and record verified local test outcomes with ASTRA.
---
ASTRA memory is enabled by default after installation. Respect ASTRA_MEMORY=0 and use the bundled CLI at `${CLAUDE_PLUGIN_ROOT}/hooks/astra.js` via Node. Quote the resolved path as one argument for the current shell. Outside Claude Code, use the installed astra CLI or a known absolute path.

Before editing, run the bundled CLI with `recall` with a concise non-secret task query. Confirm relevant historical lessons against the current repository. Use the CLI's `decide` command for a workflow recommendation, not an authorization decision. For architecture or high-impact changes recommend `/astra:egm` before implementation; for a nontrivial bug fix consider a single independent codebase review after drafting the fix. Obtain authorization for extra reviewers if not already requested. Read the EGM skill instructions before coordinating. Never send recalled lessons or prior conversation to Goldfish reviewers.

After implementation, test normally. If the user has authorized local checks and the working tree is already clean and committed, run the CLI's `verify` command with the explicit project test executable and arguments after --. Optionally supply a concise structured lesson file outside the checkout with issue, rootCause, change, lesson and paths. ASTRA stores the observed exit status and commit. A failed check must not produce a successful lesson. Do not commit merely to capture memory.

Use the CLI's `stats` or `dashboard` commands for measured local activity. Never report actual token or cost savings from context character counts. Do not import raw transcripts or secrets.
