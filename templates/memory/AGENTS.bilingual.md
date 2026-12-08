# AGENTS.md — {{PROJECT_NAME}}

> Single source of truth for AI agents / 唯一 Agent 规范真源 (`CLAUDE.md` imports `@AGENTS.md` + `@LESSONS.md`).

<!-- GOV:START -->
> Governed with [repo-governance-kit](https://github.com/Acfufu/repo-governance-kit) (Apache-2.0) / 基于该套件治理 · upgrade via `bootstrap.mjs --upgrade`.

## Pre-Change Mandatory Actions / 改前硬动作

1. Always `read_file` [LESSONS.md](LESSONS.md) before editing or verifying. / 改码与验收前先读错题本。{{DECISIONS_READ_LINE_BI}}
2. **Domain lookup / 按域速查**：
{{DOMAIN_ROUTING_ROWS}}

## Governance & Verification Commands / 常用命令

```bash
{{FAST_CMD}}       # Sub-second gate / 亚秒级静态门禁
{{CHECK_CMD}}      # Full offline suites / 全量离线回归
{{RETRO_CMD}}      # Read-only retrospective / 只读复盘采集
git config core.hooksPath .githooks
```

## Anti-False-Green Discipline / 反假绿纪律

- Always report both `Ran:` and `Not run:` (`None` when fully covered). / 对称披露已跑与未跑项。
- `fix` requires a **Red check** on unfixed behavior + sibling sweep; high-risk security/isolation/cache guards require a **Break check**.
- Maintain [LESSONS.md](LESSONS.md) within its line budget using `Seen N× / Dd (YYYY-MM-DD, ...)` and promote chronic (`D >= 3`) rules here or into automated checks.
<!-- GOV:END -->

## Project-Specific Invariants / 项目专有红线

<!-- Keep project-specific rules outside GOV:START/END so --upgrade preserves them. -->
- Source roots: `{{SOURCE_ROOTS_LABEL}}`
- Primary stack: `{{STACK_LABEL}}`
