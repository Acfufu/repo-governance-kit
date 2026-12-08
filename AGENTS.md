# AGENTS.md — repo-governance-kit

> Single source of truth for AI agents working inside `repo-governance-kit` (`CLAUDE.md` imports `@AGENTS.md` + `@LESSONS.md`).

<!-- GOV:START -->
## Pre-Change Mandatory Actions

1. **Read before editing**: Always `read_file` [LESSONS.md](LESSONS.md) before modifying code or running acceptance checks. Also check [docs/DECISIONS.md](docs/DECISIONS.md) before changing architecture, schema, or plugin structure.
2. **Domain lookup**:
   - Core engines (`core/`) -> [core/config.mjs](core/config.mjs), [core/gov-ratchet.mjs](core/gov-ratchet.mjs), [core/retro-digest.mjs](core/retro-digest.mjs)
   - Templates & scaffold (`templates/`, `scripts/bootstrap.mjs`) -> [docs/DECISIONS.md](docs/DECISIONS.md) (Q3/Q5/Q7/Q8)
   - L3 recipes (`recipes/01..05`) & tests (`tests/`) -> `node core/check-runner.mjs --list`
   - Plugin & skills (`plugin.json`, `.claude-plugin/plugin.json`, `skills/`) -> [docs/DECISIONS.md](docs/DECISIONS.md) (Q6/Q10)

## Engineering Governance & Commands

```bash
# 1. Sub-second syntax, orphan, ratchet & fast suite gate
node core/check-runner.mjs --fast

# 2. Full offline test suites (including bootstrap sandbox tests)
node core/check-runner.mjs

# 3. Read-only retrospective digest
node core/retro-digest.mjs

# 4. Enable repository pre-commit hook (once per clone)
git config core.hooksPath .githooks
```

## Verification & Anti-False-Green Discipline

- **Symmetric `Ran:` / `Not run:` reporting**: Every summary, commit touching `core/` / `scripts/` / `recipes/`, and PR must list both `Ran:` and `Not run:` (`None` if fully covered).
- **Red check for every `fix`** + sibling sweep.
- **Break check for high-risk `feat` guards** (path matching, marker merging, workflow security, ratchet checks).
- **Dual-axis `LESSONS.md` funnel**: Keep `LESSONS.md` <= 150 lines with `Seen N× / Dd (YYYY-MM-DD, ...)`. Promote chronic (`D >= 3`) rules here or into `tests/`.
<!-- GOV:END -->

## Repository Hard Invariants

1. **Zero npm dependencies**: Never commit `package.json`, lockfiles, or `node_modules/` in `core/`, `scripts/`, `recipes/`, or `tests/`. Use Node.js >= 20 standard library only.
2. **Clean-room Apache-2.0**: Never copy code from `zcode-prism` (`GPL-3.0-only`) or external repositories; keep all code cleanly authored under `Apache-2.0`.
3. **Zero always-on plugin footprint**: Never add `rules/AGENTS.md` or `hooks.json` at the plugin root unless explicitly decided by the maintainer.
4. **Orphan test prevention**: Any new `tests/*-test.mjs` file must be registered in `.governance.json` (`runner.suites`).
