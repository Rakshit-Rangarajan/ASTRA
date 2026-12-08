# Elephant-Goldfish integration

Selected upstream reviewer prompts from Google LLC, pinned at 41d5696aee3212f5e6ca7e4360a9d09e8d2333b5, are shipped with ASTRA. See third-party/egm/NOTICE.md and its Apache-2.0 license. ASTRA's orchestrator and adapters are independent additions, not the complete official EGM plugin.

## Use
- /astra:egm lite TASK — one fresh source reviewer, at most one review round.
- /astra:egm full TASK — architecture, codebase and readiness reviewers, at most two rounds.
- Without explicit EGM invocation the prompt hook recommends a review according to the deterministic task route, rather than launching additional model calls automatically.

## Trust boundaries
Claude Code >= 2.1.271; native Agent calls with fresh context, not forks or resumes. Goldfish adapters allow Read, Grep, Glob, omitClaudeMd:true, no persistent memory. ASTRA SubagentStart ignores reviewer types (including official EGM types) and unknown/malformed types. Parent recall stays in the Elephant; the sanitized packet contains only necessary requirements and scope. Read-only tools do not provide filesystem sandboxing: reviewers may still have access to files permitted by the host, and managed policy still applies. No raw recall or transcripts are passed or persisted. User and host permissions remain in force. Use non-sensitive test fixtures for live validation.

## Validation
Static definitions and deterministic routing are testable locally. Full native reviewer isolation must be checked in Claude Code, including registered names, tools, fresh conversation, omission of project instructions, and absence of ASTRA hook injection. If these cannot be verified, report review limitations. Independent review can increase token use and wall time; measure its contribution separately from retrieval. No performance improvements are claimed.
