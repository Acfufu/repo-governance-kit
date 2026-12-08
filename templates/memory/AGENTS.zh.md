# AGENTS.md — {{PROJECT_NAME}}

> 本文件是 `{{PROJECT_NAME}}` 仓库的唯一 Agent 规范真源（`CLAUDE.md` 仅作 `@AGENTS.md` + `@LESSONS.md` 薄指针）。

<!-- GOV:START -->
> 本仓库工程治理框架基于 [repo-governance-kit](https://github.com/Acfufu/repo-governance-kit)（Apache-2.0）· 可通过 `bootstrap.mjs --upgrade` 幂等升级。

## 改码/验收前硬动作

1. **改前必读（勿凭记忆）**：开工前必须先 `read_file` [LESSONS.md](LESSONS.md)。{{DECISIONS_READ_LINE_ZH}}
2. **按改动域触发速查表**（只按需点读对应节，控制上下文体积）：
{{DOMAIN_ROUTING_ROWS_ZH}}

## 常用治理与校验命令

```bash
# 1. 亚秒级静态、语法与治理门禁
{{FAST_CMD}}

# 2. 全量离线测试回归
{{CHECK_CMD}}

# 3. 只读复盘采集（返工簇 / 多修热点 / Not-run 审计 / LESSONS 升格队列）
{{RETRO_CMD}}

# 4. 启用仓内零依赖 pre-commit hook（每个克隆配一次）
git config core.hooksPath .githooks
```

## 反假绿验收纪律

- **对称披露 `Ran:` / `Not run:`**：每次交付汇报、改动 `{{SOURCE_ROOTS_LABEL}}` 的 commit 与 PR，必须同时写出 `Ran:` 与 `Not run:`（全覆盖写 `None`，严禁省略未测面）。
- **所有 `fix` 必跑 Red check + 同类横扫**：确认新/强化断言在未修代码上以预期行为精准失败，并顺手排查同族入口是否共病。
- **高危 `feat` 守卫必跑 Break check**：涉及安全/路径过滤、状态/生命周期隔离、缓存失效的新守卫，须临时破坏守卫分支确认测试真红。
- **双轴 `LESSONS.md` 三级漏斗**：按 `Seen N× / Dd (YYYY-MM-DD, ...)` 记录失误与 `Done right`；跨 3 天（`D >= 3`）强制升格进本文件或静态棘轮门禁（`{{TOOLS_DIR}}/gov-ratchet.mjs`）并移出 `LESSONS.md`。
<!-- GOV:END -->

## 项目专有红线与架构速查

<!-- 将业务红线、目录地图与构建指令写在 GOV:START/END 之外，--upgrade 升级时会完整保留。 -->
- 源码根目录：`{{SOURCE_ROOTS_LABEL}}`
- 技术栈：`{{STACK_LABEL}}`
