---
name: gov-bootstrap
description: >-
  Initialize or upgrade zero-dependency repository engineering governance
  (AGENTS.md, CLAUDE.md, LESSONS.md, DECISIONS.md, pre-commit hook, GitHub triage/CI,
  and .governance.json) in any new or existing codebase. Use when the user asks to
  "set up repo governance", "bootstrap AGENTS.md/LESSONS.md", or "upgrade tools/gov".
---

# Governance Bootstrap & Upgrade

Use this skill to adopt or upgrade `repo-governance-kit` in a target repository without overwriting existing human-authored rules.

## Locating `<KIT_ROOT>`

- Native plugin / repo checkout: two levels up from this `SKILL.md` (`../../scripts/bootstrap.mjs`).
- Magpie skill router (`magpie-skills`): `$HOME/.config/magpie/library/plugins/repo-governance-kit` (or read `.source` from `magpie library plugin list --json`).

## Workflow

1. **Inspect the target repository** first (read directory layout, existing `AGENTS.md`, `CLAUDE.md`, `.githooks/`, `.github/workflows/`, and language markers).
2. **Choose profile & language** (see [references/profiles.md](./references/profiles.md)):
   - `lite`: personal tools / small utilities (`AGENTS.md`, `CLAUDE.md`, `LESSONS.md`, `retro-digest`, read-only `pre-commit`).
   - `standard` (default): multi-module engineering repos (adds `docs/DECISIONS.md`, `docs/FACTS.md`, `check-runner.mjs`, lightweight PR template & CI).
   - `strict-oss`: public open-source repos (adds `HANDOFF.md`, AI-disclosure & `Not run` PR triage without checkout, CI-to-Draft-Release gate, `CONTRIBUTING.md`, `SECURITY.md`, `CODEOWNERS`).
   - Pick `--lang en|zh|bilingual` based on the repository's existing docs/language.
3. **Preview with `--dry-run`** before writing:
   ```bash
   node <KIT_ROOT>/scripts/bootstrap.mjs --target <TARGET_REPO> --profile <PROFILE> --lang <LANG> --dry-run
   ```
4. **Apply bootstrap or upgrade**:
   ```bash
   # Initial install:
   node <KIT_ROOT>/scripts/bootstrap.mjs --target <TARGET_REPO> --profile <PROFILE> --lang <LANG>
   # Existing repo upgrade (refreshes tools/gov/*.mjs and GOV:START/END blocks only):
   node <KIT_ROOT>/scripts/bootstrap.mjs --target <TARGET_REPO> --upgrade
   ```
   Use `--with-agent-install`, `--with-pr-triage`, `--zero-dep`, or `--source-roots` as needed.
5. **Tailor domain lookup & config**:
   - Edit `AGENTS.md` **outside** `<!-- GOV:START --> ... <!-- GOV:END -->` to add project invariants and domain lookup entries.
   - Review `.governance.json` (`sourceRoots`, `generatedPaths`, `runner.suites`).
6. **Verify baseline immediately**:
   ```bash
   git -C <TARGET_REPO> config core.hooksPath .githooks
   node <TARGET_REPO>/tools/gov/check-runner.mjs --fast
   node <TARGET_REPO>/tools/gov/retro-digest.mjs
   ```
   Report both `Ran:` and `Not run:`.
