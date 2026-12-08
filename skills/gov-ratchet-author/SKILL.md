---
name: gov-ratchet-author
description: >-
  Promote a recurring failure mode or text rule from LESSONS.md (L1/L2) into a
  mechanical L3 check (regex/AST/VM/unit test) using repo-governance-kit recipes.
  Use when promoting chronic lessons, creating a new static ratchet, or turning
  human review checklists into automated checks.
---

# L3 Ratchet Authoring Guide

Text rules get forgotten under context pressure; mechanical ratchets hold the line permanently and keep `LESSONS.md` under its 150-line budget.

## Locating `<KIT_ROOT>`

- Native plugin / repo checkout: two levels up from this `SKILL.md` (`../../recipes/`).
- Magpie skill router (`magpie-skills`): `$HOME/.config/magpie/library/plugins/repo-governance-kit` (or read `.source` from `magpie library plugin list --json`).

## Workflow

1. **Pick the closest recipe** in `<KIT_ROOT>/recipes/`:
   - `01-generated-artifact-freshness`: generated bundle/SDK must match source modules 1:1.
   - `02-numeric-baseline-ratchet`: cap legacy debt (`TODO`, bare colors, unsafe casts) using `core/baseline-ratchet.mjs` (`actual <= baseline`, tighten via `--update-baseline`).
   - `03-symmetric-cleanup-closure`: ensure two teardown/unmount paths cover identical registered resources.
   - `04-disclosure-inventory-sync`: keep code keys/endpoints synchronized with `SECURITY.md` / `README.md`.
   - `05-cross-platform-script-gates`: validate scripts with real host parsers (`bash -n`, PowerShell AST) and isolated temp-sandbox lifecycle tests.
2. **Avoid hollow lint rules**:
   - Only automate rules whose invariant is objectively decidable from files or runtime execution. Do not add shallow regex checks that incentivize gaming (e.g., adding a no-op call just to appease a linter).
3. **Register in `check-runner`**:
   - Add the new `*-test.mjs` suite to `.governance.json` (`runner.suites`) so orphan test detection passes and `--fast` / `--ci` runs it automatically.
4. **Include a self-test + Red/Break check**:
   - Embed a minimal synthetic positive/negative self-test inside the ratchet (so the scanner itself cannot silently rot) and prove the check fails when the guarded invariant is broken.
5. **Retire the lesson**:
   - Move/reference the automated check in `AGENTS.md` if helpful, delete the promoted entry from `LESSONS.md`, and run `node tools/gov/check-runner.mjs --fast`.
