# AS-94 — Tenant retention and audit controls

The opt-in Linux tenant CLI now accepts explicit maintenance commands against an already enrolled checkout and initialized encrypted scope. All mutations require --confirm. Example (substitute the approved registry and tenant; run from that checkout):

    npm run tenant -- /private/registry team-a expire 30 --confirm
    npm run tenant -- /private/registry team-a backup --confirm
    npm run tenant -- /private/registry team-a restore 30 --confirm
    npm run tenant -- /private/registry team-a discard-backup --confirm
    npm run tenant -- /private/registry team-a purge --confirm

Expiry removes records whose last-attested created timestamp is at or before the cutoff (1–3650 days). Restore replaces current lessons with authenticated same-scope backup rows newer than the specified cutoff. The cutoff is an explicit operator-selected window for that invocation, NOT a persistent enforced TTL; operators must run expiry on their approved cadence and use the approved retention window at restore. An expired record may remain in a backup until explicit discard; a different restore window or clock can reintroduce it. Production retention requires a trusted, persisted policy and managed backup expiry. The single managed backup is created without overwrite and encrypted using the scope's current key. Purge discards that managed backup before deleting current lessons under the store's writer lock; this intentionally prioritizes deletion, and the two artifacts are not a single filesystem transaction. A failure after backup deletion may leave current lessons intact. Backups copied elsewhere, old snapshots, legacy databases/WAL, other scopes and keyrings are not removed. Logical deletion is not forensic erasure.

Successful maintenance emits a private metadata-only receipt (0700 directory, 0600 file), containing version, operation, record count, selected retention window and time. No lesson text, path, commit, key or prompt is included. Receipts are not immutable/tamper-evident and can disclose operational metadata; a same-UID process can alter them. A failure to write the receipt is returned as auditRecorded:false even when the store change has committed. Crash/backup coordination and receipt retention policy require further acceptance. No automatic background deletion.

Verification: 4/4 Node 22.16.0 tests passed using real SQLite and filesystem permissions. Backup/restore operation routing was exercised with an injected backend and synthetic ciphertext placeholder, not a real encrypted backup integration. Exact retention.js and test Git blobs matched local copies. A full encrypted backup lifecycle test is registered but unrun because repository clone DNS is unavailable; native keyring, full regression and managed policy remain release blockers. No production data or deployment.
