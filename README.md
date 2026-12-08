# repo-governance-kit

[中文说明 (README.zh-CN.md)](./README.zh-CN.md)

**Zero-dependency cross-repository AI engineering governance toolkit & multi-agent skill bundle.**
Distilled from production workflows in `zcode-prism` and re-engineered cleanly under `Apache-2.0` for any language stack (Node/TS, Python, Go, Rust, Swift).

## What It Provides

1. **4-Tier Memory Architecture** (`AGENTS.md`, `CLAUDE.md`, `LESSONS.md`, `docs/DECISIONS.md`, `docs/FACTS.md`, `HANDOFF.md`):
   - Separates hard invariants, active failure lessons (`<= 150` lines), non-reversible human decisions (with rejected alternatives), and empirical facts to protect initial context windows.
2. **Dual-Axis `Seen` Funnel & Read-Only Retrospective (`core/retro-digest.mjs`)**:
   - Tracks `Seen N× / Dd (YYYY-MM-DD, ...)` to separate chronic (`D >= 3`, mandatory promotion) from acute (`N >= 3` on `< 3` days, maintainer decision) issues, while scanning git history for same-scope rework clusters, fix hotspots, and missing `Not run:` disclosures.
3. **Configuration-Driven Static Ratchet (`core/gov-ratchet.mjs` & `core/check-runner.mjs`)**:
   - Enforces `LESSONS.md` line budgets, memory wiring, tracked-file hygiene, version/license alignment, `pull_request_target` safety, CI-to-Draft-Release gates, and orphan test detection with zero npm dependencies (`Node >= 20`).
4. **Anti-False-Green Verification & 5 L3 Ratchet Recipes (`recipes/01..05`)**:
   - Red checks, Break checks, mutation 3-checks, Three-Part Manufactured-State rule, and runnable recipes for bundle freshness, numeric debt ratchets (`core/baseline-ratchet.mjs`), symmetric cleanup closures, disclosure inventory sync, and cross-platform script parser gates.
5. **Multi-Agent Plugin (`plugin.json` + `.claude-plugin/plugin.json` + 4 `gov-*` Skills)**:
   - Pure on-demand progressive disclosure (`gov-bootstrap`, `gov-retro`, `gov-verify`, `gov-ratchet-author`) with **zero** always-on global `rules/` or `hooks.json`.

## Quick Start

### Option 1: Bootstrap any repository via CLI

```bash
# Preview changes (lite | standard | strict-oss, en | zh | bilingual)
node /path/to/repo-governance-kit/scripts/bootstrap.mjs --target /path/to/repo --profile standard --lang en --dry-run

# Initialize repository
node /path/to/repo-governance-kit/scripts/bootstrap.mjs --target /path/to/repo --profile standard --lang en

# Enable local pre-commit hook & verify
git -C /path/to/repo config core.hooksPath .githooks
node /path/to/repo/tools/gov/check-runner.mjs --fast

# Later: upgrade vendored tools/gov/*.mjs & GOV:START/END blocks non-destructively
node /path/to/repo-governance-kit/scripts/bootstrap.mjs --target /path/to/repo --upgrade
```

### Option 2: Load as a Multi-Agent Plugin

- **Magpie Library Hub (Cross-Agent Router)**:
  ```bash
  magpie library plugin import /Users/acfufu/Codehub/repo-governance-kit
  # Optionally target a specific repo only:
  # magpie library plugin import /Users/acfufu/Codehub/repo-governance-kit agents=none
  # magpie library project plugin on /path/to/repo repo-governance-kit
  ```
- **Antigravity Native Plugin**:
  ```bash
  ln -s /Users/acfufu/Codehub/repo-governance-kit ~/.gemini/config/plugins/repo-governance-kit
  ```

## Self-Verification

```bash
node core/check-runner.mjs --fast
node core/check-runner.mjs
node core/retro-digest.mjs
```

## License

Apache License 2.0 ([LICENSE](./LICENSE), [NOTICE](./NOTICE)).
