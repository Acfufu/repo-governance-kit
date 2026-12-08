---
name: gov-verify
description: >-
  Anti-false-green verification discipline for bug fixes, high-risk guards, and
  stateful/UI verification. Enforces Red checks, Break checks, mutation 3-checks,
  sibling sweeps, and symmetric Ran / Not run reporting. Use before declaring any
  fix or guardrail complete, or when auditing verification quality.
---

# Anti-False-Green Verification Protocol

Passing tests prove nothing if the assertion never exercised the failure mode or the test fixture lied. Run this protocol before claiming completion.

## 1. Bug Fixes: Red Check + Siblings Sweep

- **Red check**: Run the new or strengthened test against the **unfixed code** (or a temporary surgical revert of the fix) and confirm it fails **specifically on the expected behavioral assertion** — syntax errors, missing setup, or skipped tests do not count.
- **Siblings sweep**: Search the repository for sibling call sites, parallel platform handlers, or counterpart UI surfaces sharing the same pattern, fix them together, and cover them with tests.

## 2. High-Risk Feature Guards: Break Check

Whenever adding or modifying:
- security / path traversal / input allowlist filters,
- process / lifecycle / concurrency / generation isolation locks, or
- cache invalidation / TTL / freshness boundaries,

temporarily break the guard branch and verify the new test turns red on the exact guard assertion.

## 3. Mutation Self-Verification (3 Checks)

When performing a Red check or Break check by temporarily mutating code:
1. **Confirm the mutation actually landed**: `grep` for your sentinel edit before running the test (regex/script edits that silently match nothing test the unmutated code = false green).
2. **Verify predicate direction**: Make sure the mutation turns an allow branch into a reject (or changes output into an impossible value), rather than loosening a condition in a direction tests already tolerate.
3. **Clean restore 3-step**: Restore the source file -> rebuild any generated artifacts -> confirm byte/hash parity (do not rely solely on `git status`).

## 4. Manufactured-State & UI Verification

If a test manufactures a state (light/dark theme, narrow viewport, fault/empty state, reduced motion, folded container) before asserting, read [references/ui-manufactured-state.md](./references/ui-manufactured-state.md) for the **Three-Part Manufactured-State Rule** (true source, true landing/no-op gate, honest `not evaluated` / structural `SKIP`).

## 5. Symmetric Final Reporting (`Ran:` / `Not run:`)

- Only quote test counts printed by the suite's final `SUMMARY` (never count streamed `PASS` lines mid-pipe).
- Report **every** check executed under `Ran:` and **every** skipped/uncovered surface under `Not run:` (`None` only when 100% covered).
