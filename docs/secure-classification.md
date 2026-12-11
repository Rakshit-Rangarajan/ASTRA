# Secure classification (AS-90, v0.8.4 candidate)

## Scope
A deterministic, bounded heuristic classifier runs before lesson capture, optional embedding requests, recall output, assembled memory context and strict encrypted migration/recovery validation. It denies detected credentials, authorization headers, private key markers, signed URLs, email addresses, explicit confidentiality labels and sensitive/unsafe relative paths. Unicode normalization and selected invisible-character removal catch some obfuscation variants. Findings contain only category labels; the structured redaction helper omits non-allowlisted fields and replaces detected values wholesale. Invalid lesson JSON at the existing CLI and migration boundaries receives a generic diagnostic.

Historical records that fail classification are excluded from retrieval and context, not deleted or silently rewritten. Strict migration refuses a contaminated source rather than migrating stale embeddings alongside redacted data. Existing plaintext storage and sidecars remain subject to AS-89 and AS-94. The redaction helper is not a global logging interceptor.

## Limits
This is not comprehensive DLP, a secret scanner for arbitrary source trees, or a security boundary against a malicious same-user process. Short passwords, unknown token formats, split values, encoded data, unlabelled intellectual property and other personal data can escape heuristics. Benign email addresses, files named secrets.ts, or text that discusses confidentiality can be conservatively blocked. Classification cannot itself authorize external transmission. Native hooks, Atlas source paths, reviewer packets, host/network policy and complete log/diagnostic review require the remaining Secure stories. Filtering after ranking can reduce available recall results. Do not override a rejection by stripping labels or obfuscating content.

## Verification
Node 22.16.0: 10/10 focused test cases passed (7 classifier tests and 3 real SQLite tests for write rejection, historical recall/context filtering and migration preflight). Source/test Git blob hashes match the locally tested copies. The isolated fixture used fail-fast stubs for unused default-config lookup and snapshot operations; no native host, actual keyring, complete migration encryption or full repository regression was exercised in this run. Use synthetic inputs only until AS-95 passes. Run npm run test:classify in a complete checkout. Native host and full regression are pending; submitted for review rather than marked Done.

Rollback: revert scoped changes on the feature branch; do not bypass classification on a production system. Review false positives and existing records with approved local data owners.
