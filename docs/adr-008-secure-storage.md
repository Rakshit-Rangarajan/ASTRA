# ADR-008 — Secure local storage (AS-87)

Status: proposed for review, 2026-12-11. Prerequisite: Atlas and Learn runtime acceptance. Do not use proprietary data until AS-95 security gate passes.

## Decision
Use a versioned AES-256-GCM authenticated envelope for an explicitly exported repository-scoped snapshot of engineering lessons. Encrypt the entire serialized payload (including identifiers, lexical vectors and embeddings) using a fresh 96-bit random nonce, 128-bit tag and 256-bit key. Authenticate format, algorithm, key ID and repository scope as canonical AAD; reject unknown versions, malformed records and authentication failures. The header reveals format, key ID and opaque repo hash; length and filesystem metadata remain observable. Never derive a key from a repository ID. Keep plaintext only in process memory. A snapshot is an initial migration/recovery building block, NOT transparent encrypted SQLite or a production storage replacement.

## Alternatives
- SQLCipher: strong page-level encryption with an appropriate vetted build and key management; requires a new native dependency and compatibility, WAL, backup and key rotation testing across supported platforms.
- Per-record AEAD in SQLite: uses Node crypto, but indexes, identifiers, WAL, temp files, vectors and legacy pages can leak. Every sensitive column and access path must be audited; plaintext search cannot use ordinary persistent indexes.
- Whole encrypted snapshot: simplest bounded initial implementation, no new native dependency, protects serialized payload and avoids a plaintext staging database. No concurrent writers or efficient random lookup. Chosen for first increment, not yet final live-store architecture.

## Key lifecycle
Generate a random 32-byte DEK with Node crypto, separate opaque versioned key IDs. Linux Secret Service via secret-tool (stdin, no key in argv/env/config); provider unavailable, locked or malformed => fail closed, no file/env fallback. macOS and Windows require vetted native adapters and host tests; unsupported platforms must fail closed. Rotation creates a new key ID and separately authenticated new snapshot, verifies it before promoting, retains prior key and artifact for rollback. No automatic key deletion; recovery requires an approved OS-backed backup/recovery policy. Keys in process memory are best-effort cleared; no guarantees against memory dumps or same-user malware.

## Migration and rollback
Require explicit approval and quiesced writers. Read original memory DB read-only and select the exact repository's eligible lesson rows; bound record count and payload size; reject unexpected schema/values. Encrypt in memory; write a private ciphertext-only temporary file, fsync and publish no-overwrite in same directory; authenticate/read back and compare records. Original DB untouched. Do not delete originals automatically: legacy DB/WAL/SHM, backups and snapshots remain plaintext and require separately approved retention and disposal. Do not claim secure erasure. Rotation creates a new artifact and leaves the old one intact. Revert feature branch or restore authenticated approved backup; never silently downgrade.

## Threat coverage and remaining gates
Protect snapshot contents against passive disk readers without key and detect tampering; does not prevent deletion, rollback to earlier valid snapshots, malicious same-user processes, memory exposure, OS key-store compromise, host API/network disclosure or unencrypted live stores. Atlas cache, evidence/events, logs, temp/WAL, backups and reviewer/host data paths require separate protection before AS-95. Scope and permissions must be enforced independently from encryption. Tests: roundtrip, wrong key/scope, tampering, missing provider, interrupted publish, no plaintext canary in ciphertext, rotation and old-artifact preservation, actual OS adapters, integration and rollback. No production deployment or external paid services.
