# Secure lesson store (experimental, Linux only)

AS-89 adds a separate opt-in encrypted live store for repository-scoped engineering lessons. It does not replace the default ASTRA hooks, events, Atlas cache, logs or legacy database. Native Linux Secret Service integration remains unverified (AS-88), and no proprietary production data is approved until AS-95 passes.

## Explicit usage

From a committed Git checkout, run the installed ASTRA script with Node 22.13+ and an absolute normalized snapshot path in a directory owned by you with mode 0700. The OS keyring must already be available and unlocked; no insecure fallback is supported. Use synthetic data until security approval. The following commands use a placeholder path you must replace:

    node /path/to/ASTRA/hooks/secure/cli.js init /private/absolute/memory.enc
    node /path/to/ASTRA/hooks/secure/cli.js learn /private/absolute/memory.enc < approved-lesson.json
    node /path/to/ASTRA/hooks/secure/cli.js recall /private/absolute/memory.enc "query"
    node /path/to/ASTRA/hooks/secure/cli.js purge /private/absolute/memory.enc --confirm

To migrate existing lessons, stop legacy writers first, approve the exact source database, and create a new snapshot (never overwrite):

    node /path/to/ASTRA/hooks/secure/cli.js migrate /private/absolute/new.enc /absolute/legacy.sqlite --confirm

The source remains intact. Read-only SQLite can create WAL/SHM sidecars; legacy plaintext database, sidecars and backups are not removed or encrypted automatically. Plan controlled disposal/retention separately. Do not send recalled plaintext to unapproved hosts. CLI output is intended for the authorized local user. ASTRA_MEMORY=0 disables CLI operations.

## Storage and interruption

Lessons are authenticated/decrypted into in-memory SQLite for local lexical retrieval, and changes are sealed into a new ciphertext-only temporary file before atomic replacement. The file and parent directory are fsynced. The private directory, symlink, ownership and mode checks are defense in depth; they do not protect against same-user malware or filesystem path races by an attacker with directory control. Concurrent writers fail closed using an exclusive lock. After a killed writer, first confirm no process is using the store, authenticate the surviving snapshot, inspect/remove only the specific orphan ciphertext temporary files and stale lock, and retry. Never break a lock automatically. Interrupted initial hard-link creation may leave two links to the same ciphertext; resolve only after inspection and authentication. Keep approved encrypted backups with matching OS keys. This does not prove durability under sudden power loss or all filesystems, nor prevent rollback to older valid data, memory dumps, swap exposure or forensic recovery from legacy plaintext. Key rotation into a separate artifact exists in the earlier snapshot implementation; native keyring recovery and live hook integration remain separate gates.

## Evidence

Linux Node 22.16.0, real Git/SQLite/AES-GCM with synthetic in-memory key provider: 18/18 combined memory, vector-store, secure, secure-recovery and secure-store test cases passed. Six new tests cover live learn/recall/purge, fail-closed writer/path checks, actual child-process SIGKILL before and after publication, explicit CLI behavior and scoped migration. New source/test blobs were checked against the tested local versions. New store tests skip outside Linux; no macOS/Windows claim. No actual OS keyring, native Claude Code, complete regression, live default-store migration, or power-loss verification was performed. Keep PR #7 draft until prerequisite review and security acceptance.
