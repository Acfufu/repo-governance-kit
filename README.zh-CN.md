# repo-governance-kit

[English README](./README.md)

**零外部依赖的跨仓库工程治理套件与多 Agent 技能包**（`Apache-2.0` 净室重构实现，支持 Node / Python / Go / Rust / Swift 等任意技术栈）。

## 核心能力

1. **四元记忆分离文档**：`AGENTS.md`（唯一规范真源 + 按域速查表）、`CLAUDE.md`（仅 `@AGENTS.md` + `@LESSONS.md` 薄指针）、`LESSONS.md`（`<= 150` 行硬上限 + 双轴 `Seen N× / Dd`）、`docs/DECISIONS.md`（人类主权，同时记录选定与否决理由）、`docs/FACTS.md`（客观实测事实）。
2. **只读复盘采集（`core/retro-digest.mjs`）**：自动识别 72 小时同 `scope` 返工簇、多修文件热点、遗漏 `Not run` 的源码提交，以及 `LESSONS.md` 慢性（`D >= 3`）/ 急性（`N >= 3 && D < 3`）/ 观察期队列。
3. **配置驱动静态棘轮（`core/gov-ratchet.mjs` + `core/check-runner.mjs`）**：纯 Node `>= 20` 标准库驱动，支持三档预设（`lite` / `standard` / `strict-oss`）、孤儿测试检测、PR 无 `checkout` 分流与 CI→Draft Release 硬门禁。
4. **反假绿规范与 5 个可跑 L3 配方（`recipes/01..05`）**：覆盖 Red/Break check、变异自证三查、制造态三件套、构建产物防手改、基线棘轮（`core/baseline-ratchet.mjs`）、双端清理对称闭包、披露清单对齐与跨平台脚本真解析器门禁。
5. **多 Agent 插件（零全局侵入）**：同时携带根目录 `plugin.json`（Antigravity）与 `.claude-plugin/plugin.json`（Magpie / Claude Code），内置 4 个按需 Skill（`gov-bootstrap` / `gov-retro` / `gov-verify` / `gov-ratchet-author`），不带全局常驻规则或 Hook。

## 快速上手

### 1. 初始化或升级任意仓库

```bash
# 预览接入方案（--profile lite|standard|strict-oss，--lang en|zh|bilingual）
node /Users/acfufu/Codehub/repo-governance-kit/scripts/bootstrap.mjs --target /path/to/repo --profile standard --lang zh --dry-run

# 执行初始化（幂等保留已有手写文档）
node /Users/acfufu/Codehub/repo-governance-kit/scripts/bootstrap.mjs --target /path/to/repo --profile standard --lang zh

# 启用本地 pre-commit hook 并跑通首次校验
git -C /path/to/repo config core.hooksPath .githooks
node /path/to/repo/tools/gov/check-runner.mjs --fast

# 后续无损升级内嵌脚本与 GOV:START/END 块
node /Users/acfufu/Codehub/repo-governance-kit/scripts/bootstrap.mjs --target /path/to/repo --upgrade
```

### 2. 接入本机 Magpie 中转层或 Antigravity

```bash
# 经 Magpie Library 统一中转给所有 Agent（推荐）
magpie library plugin import /Users/acfufu/Codehub/repo-governance-kit

# 或按单个项目精确投放
magpie library plugin import /Users/acfufu/Codehub/repo-governance-kit agents=none
magpie library project plugin on /path/to/repo repo-governance-kit
```

## 许可

Apache License 2.0（详见 [LICENSE](./LICENSE) 与 [NOTICE](./NOTICE)）。
