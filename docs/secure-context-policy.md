# AS-92 — Context policy and host endpoints (v0.8.6 candidate)

## Default behavior
ASTRA cannot currently independently verify a native agent's effective upstream endpoint, proxy, retention policy, reviewer handoff or external egress controls. Until a verified managed adapter exists, automatic workspace-derived host context is denied, regardless of host label or environment flags. UserPromptSubmit exits before opening engineering memory or injecting lessons, failure hints or review recommendations. SessionStart preserves static bundled engineering rules but suppresses automatic memory initialization, codebase map and statusline setup/path nudges. Cursor's already-active rule notice omits its local path. This intentionally changes earlier automatic recall/map behavior. The explicit local CLI still operates; its output may be shared by the caller, so do not use it to bypass policy. Native host, direct tools, separately configured skills and other processes are not sandboxed by this hook.

## Direct ASTRA network path
Default embedding falls back to lexical retrieval: no network request without approval. For synthetic-only testing, an operator may explicitly set ASTRA_CONTEXT_POLICY to a normalized absolute path to a private, regular mode-0600 policy file in an owned mode-0700 directory outside the checkout. The file must have exactly the following fields:
- version: 1
- checkout: exact scope.identity(cwd).fingerprint from the current committed Linux checkout
- endpoint: http://127.0.0.1:11434/api/embed
- dataClass: synthetic-only
- retention: operator-attested-no-retention
- expiresAt: ISO-8601 UTC expiration no more than 30 days ahead

The repository scope must match the current checkout before the policy is loaded. Inherited GIT_* overrides are rejected at the network boundary. The request uses a fixed numeric loopback address, fixed port and path, Node HTTP with agent:false, no redirect following, bounded request and response size and timeout. No cloud fallback. Missing, invalid, expired, wrong-scope or permissive/symlinked policy is denied. Existing classification rejects detected restricted strings before sending. Policy metadata is operator attestation, not proof of actual retention or a signed enterprise agreement. It does not establish that the model server is local-only or cannot forward traffic. Approve only a known synthetic checkout, known local model and externally egress-restricted process; never enable this path for proprietary or production data on the strength of a local file.

## Verification
Six policy tests passed in actual Node 22.16.0 against real Git and filesystem fixtures, with an injected HTTP transport (no real network request). Three additional tests passed in an isolated JavaScript harness using exact fetched committed hook/test source and mocked Node/process dependencies: early prompt denial, static-only startup, mismatched repository and inherited Git override rejection. The new policy and its six-test file Git blob hashes matched locally tested copies. Hook tests are committed and registered in npm run test:policy; existing startup map expectations adjusted. Full native Node hook subprocess/regression suite, native agent dispatch, actual local model network behavior, enterprise retention agreement and managed egress enforcement not verified. The current implementation denies automatic dynamic context rather than pretend those controls exist. AS-93 and AS-95 remain open. No production deployment.

Rollback must not weaken a deployed security policy. Review the isolated feature branch and retain denial until an independently verified managed adapter is approved.
