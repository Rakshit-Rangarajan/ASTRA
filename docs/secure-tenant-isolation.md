# Local tenant and repository isolation — AS-91

## Design
The explicit Linux tenant CLI resolves a committed Git checkout using /usr/bin/git with GIT_* overrides removed. A namespace incorporates the OS account UID, canonical private registry and tenant directories, their filesystem identities, and the checkout and Git directory identities. Commit changes preserve enrollment; replacement checkouts, linked worktrees and relocated registries require separate enrollment. Tenant labels are restricted to simple slugs; the CLI derives storage paths and never accepts a caller-supplied snapshot path or scope ID.

Enrollment requires an explicit --confirm and creates a private, exclusive approval record. Every other operation checks the record and directory ownership/permissions. Copied approvals, approval symlinks, group/world-readable approvals, explicit symlink checkout aliases and foreign scope records fail closed. Shell invocations from a physically resolved checkout retain that checkout's identity. Each initialized scope uses its own key ID via the existing Secure provider; the existing AES-GCM envelope authenticates the derived scope. No cross-tenant transfer, legacy import or sharing operation is exposed. This is a new opt-in path; existing memory hooks are not migrated.

## Use (from the approved Git checkout)
Create an owned mode-0700 private registry directory outside the repository. Replace the sample path and label with the approved local registry and tenant.

    npm run tenant -- /absolute/private/registry team-a enroll --confirm
    npm run tenant -- /absolute/private/registry team-a init
    npm run tenant -- /absolute/private/registry team-a learn < approved-lesson.json
    npm run tenant -- /absolute/private/registry team-a recall "query"
    npm run tenant -- /absolute/private/registry team-a purge --confirm

Use the real OS keyring only when it is available and approved. Do not put secrets in shell history. The memory disable flag applies. Purge removes current lessons, not the enrollment or key, and is not forensic erasure. Do not delete approvals, keys or old stores to repair an access error without an approved recovery plan.

## Verification and boundaries
Six focused local Node 22.16.0 tests passed against exact Git blob copies of the new scope/CLI/test files and existing classifier, snapshot and key adapter. Actual temporary Git repositories/worktrees and filesystem checks were used. The CLI authorization routing test uses an injected backend; the independent authenticated-scope test uses real AES-GCM with a synthetic in-memory key. The seventh test is committed for full encrypted-store learn/recall/copy isolation. Its initial attempt was blocked by a missing local store module; the focused rerun selected the other six tests. The complete repository cannot be cloned in this runtime (DNS failure). Native Secret Service, full store integration, full regression and actual OS-account boundary tests remain required.

Local enrollment is NOT an enterprise identity provider, centralized authorization, a hostile same-UID security boundary or sandbox. A process running as the same OS user may enroll another checkout, alter local policy files, or access the keyring. Use distinct OS accounts/containers and managed access policy for mutually untrusted users. Registry paths and filesystem metadata may reveal labels; do not place them in shared locations. Path/ownership checks are defense in depth, not protection against directory-control races. No automatic sharing or migration. Current default hooks, legacy SQLite, Atlas caches and external host policies remain outside this scoped implementation. Real enterprise tenant authorization and security acceptance must be reviewed before AS-95; use synthetic data only.
