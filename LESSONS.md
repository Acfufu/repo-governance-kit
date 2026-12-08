# LESSONS.md — Active Engineering Mistakes & Anti-Patterns

> **Read before modifying code.** Hard line cap: **<= 150 lines** (warn `HINT` at **>= 135 lines**).
> - **Boundaries**: Deliberate decisions belong in `docs/DECISIONS.md`; objective platform/tool facts belong in `docs/FACTS.md`; this file stores **active failure modes + `Done right` patterns**.
> - **3-Tier Promotion Funnel**: L1 `Seen N× / Dd (YYYY-MM-DD, ...)` -> L2 chronic (`D >= 3`) promotes to `AGENTS.md`, acute (`N >= 3 && D < 3`) surfaces hint -> L3 automatable rules graduate into `core/` or `tests/`.

## Active Lessons

1. **Strict-profile defaults must not reference files that bootstrap itself does not generate**
   - Enabling `licenseSync` or `LICENSE` in `requiredCommunityFiles` unconditionally breaks `check-runner --fast` on brand-new repos that have not chosen a license file yet. **Rule**: Auto-enable `licenseSync` and `LICENSE` checks only when `LICENSE` (with detectable SPDX) and `README.md` exist on disk, or let the maintainer opt in after adding them. Done right: `scripts/bootstrap.mjs` `buildGovernanceObject()`.
   - Seen 1× / 1d (2026-12-08).
