# AS-95 — Secure release assessment (2026-12-11)

Decision: **NO-GO for proprietary or production data.** This is an author-side risk assessment, not independent security approval. Current candidate: PR #7, stacked on Atlas. The v0.6/v0.7 runtime gates remain open. The last reviewed feature head a36e9ee420ecc183d2678a16e5107fd7e8994edd had zero pull-request workflow runs. Package lockfile was not found. No dependency vulnerability scan, native Claude Code, native Secret Service or independent external security assessment was executed.

| Priority | Finding | Required evidence |
|---|---|---|
| High | Default hooks/events and Atlas retain plaintext; opt-in lessons only | protected store inventory, migration and canary checks for live paths, WAL, backups and rollback |
| High | Native keyring and recovery unverified | approved Linux keyring create/read/rotate/recovery and wrong-key checks; platform support matrix |
| High | Local enrollment is same-user controlled, not enterprise authorization | managed identity and distinct OS/process boundary tests |
| High | Host routing, direct tool egress and retention are outside plugin enforcement | independently observed managed host endpoint/retention agreement and external egress tests |
| High | Reviewer gate dispatch not native-tested; synthetic sandbox is not a real reviewer process | actual sandboxed reviewer file/network denial and local inference verification |
| High | Full native/regression/dependency assessment and independent review absent | clean full checkout, pinned dependencies/grammar provenance, vulnerability review, regression output, independent approval |
| High | No company authorization | documented company sign-off after risk closure |
| Medium | Manual expiry and mutable audit receipts | trusted persistent retention, managed backup lifecycle, audit integrity and interrupted recovery tests |
| Medium | Heuristic classification misses unlabelled IP/novel formats | measured synthetic secret suite, false positive analysis and full output path inventory |

Run npm run secure:gate. The checked-in evidence manifest is a progress report only. Missing/partial/malformed entries are blockers. Even all self-attested entries marked pass cannot authorize deployment; the command intentionally returns a nonzero status and releaseAuthorized:false until a separate verified company approval mechanism is designed. The command is not yet an enforced CI or host control. Keep PR draft; no version bump, stage/main merge or production data.

Current iteration: 10/10 focused Node tests passed (3 reviewer, 4 retention, 3 release gate), plus actual synthetic namespace probe and hook stdin/stdout denial. Retention backup adapter is injected; complete encrypted backup test registered but unrun. Verify exact new file blobs and review all prior acceptance evidence before an independent security reviewer can recommend release.
