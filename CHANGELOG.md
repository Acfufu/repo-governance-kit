# Changelog

## [Unreleased]

## [0.1.0] - 2026-12-09

- Initial `0.1.0` clean-room release of `repo-governance-kit` (`Apache-2.0`):
  - Zero-dependency `core/` modules (`config.mjs`, `baseline-ratchet.mjs`, `retro-digest.mjs`, `gov-ratchet.mjs`, `check-runner.mjs`).
  - `scripts/bootstrap.mjs` with heuristic stack detection, 3 profiles (`lite`, `standard`, `strict-oss`), `--lang en|zh|bilingual`, and idempotent `GOV:START/END` upgrades.
  - 5 runnable L3 ratchet recipes (`recipes/01..05`).
  - Dual plugin manifests (`plugin.json` + `.claude-plugin/plugin.json`) and 4 on-demand skills (`gov-bootstrap`, `gov-retro`, `gov-verify`, `gov-ratchet-author`).
  - Built-in Apache-2.0 attribution & provenance (`SPDX` source headers, vendored `tools/gov/NOTICE` & `LICENSE`, `.governance.json` `kit` metadata, managed-block & PR triage links, `CITATION.cff`, and optional README badge).
  - Pre-open-source hardening: verbatim Apache-2.0 `LICENSE` (Sections 1–9), glob-aware `pr-triage` `generatedPaths` matching, CI-polling `release.yml` with `CHANGELOG.md` release notes, inline `tags` YAML support in `inspectWorkflowSecurity`, and `standard + --with-pr-triage` / `--stack go` / `lite + --with-handoff` bootstrap edge-case fixes.
