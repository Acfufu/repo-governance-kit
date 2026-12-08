---
name: gov-retro
description: >-
  Run a repository engineering retrospective using retro-digest.mjs, surface rework
  clusters, multi-fix hotspots, missing Not-run disclosures, and manage the
  L1 -> L2 -> L3 LESSONS.md dual-axis promotion funnel. Use when the user asks for
  a "retro", "retro-digest", "update LESSONS.md", or "review rework patterns".
---

# Engineering Retrospective & Lesson Funnel

Follow this workflow to turn recent git churn into lasting engineering guardrails without bloating `LESSONS.md`.

## Steps

1. **Collect read-only signals**:
   ```bash
   node tools/gov/retro-digest.mjs
   # Or JSON / custom window:
   node tools/gov/retro-digest.mjs --days 14 --json
   ```
2. **Inspect the four signal buckets**:
   - **Same-scope rework pairs (`<= 72h`)**: Identify why a `fix(scope)` quickly followed `feat/fix/perf(scope)`. Was a sibling path missed? Was verification shallow?
   - **Multi-fix file hotspots**: Files repeatedly patched often lack an invariant test or clear seam.
   - **Verification / `Not run` gaps**: Flag commits modifying source roots without stating what ran and what did not.
   - **`LESSONS.md` queue**: Check missing/malformed `Seen` lines, chronic items (`D >= 3`), acute items (`N >= 3` on `< 3` days), and line budget (`warnLines=135`, `maxLines=150`).
3. **Update `LESSONS.md` (L1)**:
   - For a new failure pattern, add a concise entry (root cause + concrete rule + `Done right:` ref) and `- Seen 1× / 1d (YYYY-MM-DD).`.
   - For a recurrence on the **same day**, increment `N` only (`Seen 2× / 1d (YYYY-MM-DD)`).
   - For a recurrence on a **new date**, increment both `N` and `D` and append the date (`Seen 2× / 2d (2026-12-01, 2026-12-05)`).
   - Move purely factual external quirks into `docs/FACTS.md` instead of consuming `LESSONS.md` lines.
4. **Execute promotions (L2 & L3)**:
   - **Chronic (`D >= 3`)**: Mandatory promotion — move the rule into `AGENTS.md` (or a subdirectory `AGENTS.md`) OR automate it as an L3 check/test (invoke `gov-ratchet-author`), then **remove** it from `LESSONS.md`.
   - **Acute (`N >= 3 && D < 3`)**: Present to the maintainer to decide whether to promote now or watch.
5. **Verify governance closure**:
   ```bash
   node tools/gov/check-runner.mjs --fast
   ```
   Report `Ran:` and `Not run:` explicitly.
