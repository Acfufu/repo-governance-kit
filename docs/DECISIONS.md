# docs/DECISIONS.md — Deliberate Product & Architecture Decisions

> **Human Sovereignty Zone — Do not reverse deliberate decisions without explicit user instruction.**

## Settled Design Ledger (2026-12-08 `/grill-me`)

- **Q1 Dual Positioning**: Serve both as an Apache-2.0 open-source governance template/toolkit and a personal cross-agent skill bundle.
- **Q2 Naming & License**: Named `repo-governance-kit` under **Apache-2.0** (clean-room authored from scratch; never copy `GPL-3.0-only` code from `zcode-prism`). **Rejected**: `MIT` (maintainer preferred Apache-2.0 patent/compliance clarity), `GPL-3.0-only` (friction for downstream non-GPL repos vendoring scripts).
- **Q3 Language Strategy**: Core engines, skills, and primary README in English (`README.zh-CN.md` companion), while `bootstrap.mjs --lang en|zh|bilingual` generates localized repo templates and regexes accept both English and Chinese verification keywords.
- **Q4 Runtime & Distribution**: Vendor zero-dependency **Node >= 20** scripts into target repos (`tools/gov/`) with `--upgrade` support so CI runs offline with zero external packages. **Rejected**: external-only global execution (breaks CI and external contributors), dual Python+Node engine maintenance (rule drift risk).
- **Q5 Brownfield Merge**: `--upgrade` refreshes `tools/gov/*.mjs`; missing docs are created; existing `AGENTS.md`/`CLAUDE.md`/`.githooks/pre-commit` merge idempotently via `GOV:START`..`GOV:END` markers without altering user prose.
- **Q6 Zero Always-On Global Plugin Footprint**: Plugin ships **only** 4 on-demand `skills/` and **never** ships global `rules/AGENTS.md` or `hooks.json` (persistent rules live solely inside each governed repo's `AGENTS.md`).
- **Q7 Configuration Detection**: `bootstrap.mjs` heuristically pre-fills `.governance.json` (overridable via CLI flags), while runtime tools execute strictly according to `.governance.json` without guessing paths.
- **Q8 Three-Tier Strictness**: `lite` (memory + `retro-digest` + read-only `pre-commit`) -> `standard` (+ `DECISIONS`/`FACTS` + `check-runner` + light PR template/CI) -> `strict-oss` (+ `HANDOFF` + community health files + `pull_request_target` no-checkout triage + CI-to-Draft-Release gate).
- **Q9 Recipes & Modularization**: All 5 L3 recipes (`recipes/01..05`) ship runnable `example.mjs` + positive/negative tests; `baseline-ratchet.mjs` lives in `core/`; browser manufactured-state verification details sit under `skills/gov-verify/references/`; `AGENT-INSTALL.md` is opt-in (`--with-agent-install`).
- **Q10 Local Hub Distribution**: Ship both root `plugin.json` (Antigravity) and `.claude-plugin/plugin.json` (Magpie/Claude) with 4 separate `gov-*` skills; locally import into `magpie library` (`skillRouter` / per-project targeting) rather than creating manual `~/.agents/skills/` symlinks.
- **Q11 Acceptance Baseline**: Full self-contained tests (with Red/Break checks and 3-profile sandbox bootstrap) plus a **read-only** parity check against `zcode-prism` without modifying `zcode-prism`'s existing governance scripts.
