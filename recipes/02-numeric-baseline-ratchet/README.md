# Recipe 02 — Numeric Technical-Debt Baseline Ratchet

## When to Use

When adopting a strict rule on an existing codebase (e.g., limiting hardcoded colors outside semantic CSS tokens, `@ts-ignore`, `TODO`, or legacy API calls) where fixing every legacy site at once would block shipping, yet **no new debt** may be introduced.

## Enforced Invariants

1. **Scanner Self-Test**: run a synthetic fixture covering both allowed exemptions (comments, `var(--token, fallback)`, `:root { ... }`) and disallowed literals before scanning repo files.
2. **Ratchet (`actual <= baseline`)**: fail if any tracked file exceeds its baseline; pass with a `--update-baseline` tighten hint when debt decreases.
3. **Refuse Dirty Tighten**: never overwrite the baseline JSON when other checks fail.

## How to Verify (Red / Break Check)

- Insert one disallowed literal into a tracked file -> count exceeds baseline and fails.
- Place a literal inside `var(--color-accent, #ff00aa)` -> exempted by the self-tested stripper so valid fallbacks do not false-positive.
