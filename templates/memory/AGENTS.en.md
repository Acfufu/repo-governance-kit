# AGENTS.md — {{PROJECT_NAME}}

> Single source of truth for AI agents working in `{{PROJECT_NAME}}`.
> `CLAUDE.md` is a thin compatibility pointer (`@AGENTS.md` + `@LESSONS.md`).

<!-- GOV:START -->
> Governed with [repo-governance-kit](https://github.com/Acfufu/repo-governance-kit) (Apache-2.0) · upgrade via `bootstrap.mjs --upgrade`.

## Pre-Change Mandatory Actions

1. **Read before editing**: Always `read_file` [LESSONS.md](LESSONS.md) before modifying code or running acceptance checks (do not rely on memory).{{DECISIONS_READ_LINE}}
2. **Domain lookup table** (read the targeted reference before touching that domain):
{{DOMAIN_ROUTING_ROWS}}

## Engineering Governance & Commands

```bash
# 1. Sub-second static, hygiene & governance gate
{{FAST_CMD}}

# 2. Full offline test suite
{{CHECK_CMD}}

# 3. Read-only retrospective digest (rework clusters, hotspots, Not-run audit, LESSONS promotion queue)
{{RETRO_CMD}}

# 4. Enable repository pre-commit hook (once per clone)
git config core.hooksPath .githooks
```

## Verification & Anti-False-Green Discipline

- **Symmetric `Ran:` / `Not run:` reporting**: Every task summary, commit modifying `{{SOURCE_ROOTS_LABEL}}`, and PR must list both `Ran:` and `Not run:` (`None` if fully covered). Never report green checks while omitting untested surfaces.
- **Red check for every `fix`**: Verify new or strengthened assertions fail precisely on the unfixed behavior (not due to syntax/skip errors) and sweep sibling entry points for the same bug class.
- **Break check for high-risk `feat` guards**: When adding security/path filters, isolation/lifecycle locks, or cache-invalidation guards, temporarily break the guard branch to confirm assertions fail as intended.
- **Dual-axis `LESSONS.md` funnel**: Track recurring failure modes as `Seen N× / Dd (YYYY-MM-DD, ...)` within the hard line cap; promote chronic (`D >= 3`) patterns here or into automated ratchet checks (`{{TOOLS_DIR}}/gov-ratchet.mjs`) and remove them from `LESSONS.md`.
<!-- GOV:END -->

## Project-Specific Invariants & Architecture

<!-- Add project-specific hard rules, directory map, and build commands outside GOV:START/END so --upgrade preserves them. -->
- Source roots: `{{SOURCE_ROOTS_LABEL}}`
- Primary stack: `{{STACK_LABEL}}`
