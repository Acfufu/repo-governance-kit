<div align="center">

# repo-governance-kit

**零外部依赖的跨仓库 AI 工程治理套件、四层上下文记忆架构、静态门禁棘轮与多 Agent 技能包。**

[![License: Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-blue.svg?style=flat-square)](./LICENSE)
[![Node.js >= 20](https://img.shields.io/badge/Node.js-%3E%3D%2020%20%E6%A0%87%E5%87%86%E5%BA%93-339933?style=flat-square&logo=node.js&logoColor=white)](./core/check-runner.mjs)
[![零依赖](https://img.shields.io/badge/npm%20%E4%BE%9D%E8%B5%96-0-brightgreen?style=flat-square)](#为什么坚持零外部依赖并内嵌-toolsgov)
[![Version: 0.1.0](https://img.shields.io/badge/version-0.1.0-informational?style=flat-square)](./CHANGELOG.md)
[![多技术栈](https://img.shields.io/badge/Stacks-Node%20%7C%20Python%20%7C%20Go%20%7C%20Rust%20%7C%20Swift-6e5494?style=flat-square)](#多技术栈自动识别)
[![多 Agent 协同](https://img.shields.io/badge/Agents-Antigravity%20%7C%20Claude%20Code%20%7C%20Magpie-ff6b35?style=flat-square)](#5-多-agent-插件与-4-个按需技能零全局侵入)

[English](./README.md) · [简体中文](./README.zh-CN.md) · [架构决策账本](./docs/DECISIONS.md) · [L3 棘轮配方](./recipes/01-generated-artifact-freshness/README.md) · [更新日志](./CHANGELOG.md)

</div>

---

**`repo-governance-kit`** 是一套基于 `Apache-2.0` 协议净室编写的开源 AI 工程治理工具集与多 Agent 技能包。它为使用 **Antigravity、Claude Code、Codex、Cursor、Magpie** 等 AI 编程助手的工程团队提供可直接落地的仓库基础设施：包括**受控上下文记忆文档（`AGENTS.md` / `CLAUDE.md` / `LESSONS.md`）**、**只读 Git 复盘引擎（`retro-digest.mjs`）**、**反假绿验证纪律（`Red` / `Break` 自证与对称 `Ran:` / `Not run:` 披露）**，以及**零依赖静态棘轮门禁（`gov-ratchet.mjs` / `check-runner.mjs`）**，原生适配 **Node.js / TypeScript、Python、Go、Rust、Swift** 等任意仓库。

> [!NOTE]
> **离线与 CI 零摩擦：** 全部核心脚本仅依赖 **Node.js >= 20 标准库**——无 `package.json`、无 `node_modules`、无安装链路风险。初始化时会将 5 个精简引擎拷贝至目标仓库 `tools/gov/`，并支持通过 `--upgrade` 无损升级，不覆盖手写规范。

## 目录

- [为什么需要 `repo-governance-kit`？](#为什么需要-repo-governance-kit)
- [整体架构与晋升漏斗](#整体架构与晋升漏斗)
- [核心能力详解](#核心能力详解)
- [快速上手](#快速上手)
- [三档严格度预设（`lite` | `standard` | `strict-oss`）](#三档严格度预设lite--standard--strict-oss)
- [多技术栈自动识别](#多技术栈自动识别)
- [CLI 命令与参数速查](#cli-命令与参数速查)
- [常见问题（FAQ）](#常见问题faq)
- [自检与贡献](#自检与贡献)
- [署名声明与可选徽章](#署名声明与可选徽章)
- [开源许可](#开源许可)

---

## 为什么需要 `repo-governance-kit`？

AI 编程工程落地中最常见的两类退化：要么规范全靠自然语言叮嘱，上下文一满就被遗忘；要么把所有设计文档塞进 `CLAUDE.md` / `AGENTS.md`，开局即消耗大量 Token。

| 常见 AI 协作痛点 | `repo-governance-kit` 的工程解法 | 自动化兜底门禁 |
| :--- | :--- | :--- |
| **规则文档膨胀**（启动即加载上千行，挤占代码上下文窗口） | 区分常驻核心规则与按需查询账本（`DECISIONS.md` / `FACTS.md`） | `gov-ratchet.mjs` 禁止 `CLAUDE.md` `@`-导入重文档，并锁定 `LESSONS.md <= 150` 行 |
| **同类错误跨天反复发生**（踩坑记录只增不减、无人治理） | 引入双轴 `Seen N× / Dd (dates)`，区分**慢性重复（`D >= 3`）**与**急性高频（`N >= 3, D < 3`）** | `retro-digest.mjs` 自动输出晋升队列；`gov-ratchet.mjs` 校验元数据一致性 |
| **“假绿”验收与漏报未测项**（测试跑通却未测到核心分支，或隐瞒未跑平台） | 强制 **Red check**、**Break check**、**变异自证三查** 与对称 `Ran:` / `Not run:` 报告 | `retro-digest.mjs` 审计提交记录；`pr-triage.yml` 在 PR 中硬检 `Not run:` 披露 |
| **孤儿测试文件遗漏**与手改构建产物漂移 | 测试清单与磁盘文件 1:1 校验，构建产物字节级一致性校验 | `check-runner.mjs` 拦截未注册 `*-test.mjs`；配方 `01` 拦截构建产物漂移 |
| **开源仓库 `pull_request_target` 注入风险** | PR 分流全程**零 `checkout`**、零 `${{ ... }}` 不信任字符串插值、纯 API 巡检 + Draft Release CI 门禁 | `gov-ratchet.mjs` 静态扫描 `.github/workflows/pr-triage.yml` 与 `release.yml` |
| **存量仓库（Brownfield）改造成本高** | 通过 `GOV:START` .. `GOV:END` 幂等合并块，完整保留原有规则、笔记与 Git Hook | `bootstrap.mjs --upgrade` 仅更新受管块与 `tools/gov/`，绝不覆盖 `.governance.json` |

---

## 整体架构与晋升漏斗

```mermaid
flowchart LR
    Boot["bootstrap.mjs (--profile / --lang / --upgrade)"] --> Mem["四层记忆文档体系"]
    Boot --> Tools["tools/gov/*.mjs (零 npm 依赖)"]
    Boot --> Hooks[".githooks/pre-commit"]
    Boot --> GH[".github/workflows (CI, PR 分流, Draft Release)"]

    subgraph Mem["受控上下文记忆"]
        CLAUDE["CLAUDE.md (@AGENTS + @LESSONS)"]
        AGENTS["AGENTS.md (硬规范 + 按域速查表)"]
        LESSONS["LESSONS.md (<= 150 行, Seen N× / Dd)"]
        HEAVY["按需查阅: DECISIONS.md, FACTS.md, HANDOFF.md"]
    end

    Tools --> Runner["check-runner.mjs (--fast / --ci)"]
    Tools --> Ratchet["gov-ratchet.mjs (7 项静态门禁)"]
    Tools --> Retro["retro-digest.mjs (只读 Git 复盘)"]
    Runner --> Ratchet
    Hooks --> Runner
```

### L1 → L2 → L3 三层经验晋升漏斗

```mermaid
flowchart TD
    L1["L1: LESSONS.md 活跃条目 — Seen N× / Dd (YYYY-MM-DD, ...)"]
    L1 -->|"同日复发: N+1"| L1
    L1 -->|"跨天复发: N+1, D+1"| Check{"D >= 3 或 N >= 3?"}
    Check -->|"慢性问题 (D >= 3 个不同日期)"| Promote["强制晋升"]
    Check -->|"急性高频 (N >= 3 次且 D < 3)"| Review["提示维护者裁决"]
    Check -->|"观察期 (D = 2)"| Watch["Watchlist 跟踪"]
    Promote -->|"流程 / 架构规范"| L2["L2: 写入 AGENTS.md 长期规则"]
    Promote -->|"可静态 / 单元测试判定"| L3["L3: 固化为 gov-ratchet / recipes/01..05"]
    L2 --> Retire["从 LESSONS.md 移除条目（保持 <= 150 行）"]
    L3 --> Retire
```

---

## 核心能力详解

### 1. 四元记忆分离文档（保护初始上下文）

| 文档 | 定位与职责 | 启动加载策略 | 核心约束 |
| :--- | :--- | :--- | :--- |
| **[`AGENTS.md`](./AGENTS.md)** | 工程规范唯一真源 + 按域速查路由表 | 启动加载 | 仅更新 `<!-- GOV:START -->` .. `<!-- GOV:END -->` 托管块，块外手写规范永久保留 |
| **[`CLAUDE.md`](./CLAUDE.md)** | Claude Code 轻量兼容指针 | 仅 `@AGENTS.md` 与 `@LESSONS.md` | 静态门禁强制禁止 `@`-导入 `DECISIONS.md` / `FACTS.md` 等重文档 |
| **[`LESSONS.md`](./LESSONS.md)** | 活跃踩坑模式、避坑规则与 `Done right:` 指针 | 启动加载 | 硬上限 **`<= 150` 行**（`>= 135` 行提示收敛），强制携带双轴 `Seen N× / Dd` |
| **[`docs/DECISIONS.md`](./docs/DECISIONS.md)** | 人类架构主权账本（同步记录选定方案与否决理由） | 按需查表加载 | 防止 AI 在重构或“清理”中擅自推翻既定技术/产品决策 |
| **`docs/FACTS.md`** | 外部运行时、编译器、操作系统与依赖实测事实 | 按需查表加载 | 承接客观环境怪癖，不占用 `LESSONS.md` 宝贵行数 |
| **[`HANDOFF.md`](./HANDOFF.md)** | 跨会话基线、近期优先级与技术债卡片（`strict-oss` 默认启用） | 按需加载 | 快速交接上下文 |

### 2. 只读复盘采集（[`core/retro-digest.mjs`](./core/retro-digest.mjs)）

随时执行 `node core/retro-digest.mjs`（目标仓库为 `node tools/gov/retro-digest.mjs`），严格只读扫描：
- **72 小时同 `scope` 返工簇**：识别 `feat/fix/perf(scope)` 后短时间内紧跟 `fix(scope)` 的返工对。
- **多修文件热点**：统计被 `fix` 提交反复修改的源码文件（自动过滤文档与构建产物）。
- **验证与 `Not run:` 审计**：检查修改源码的提交是否遗漏验证记录或缺少 `Not run:` / `未验证` 声明。
- **双轴 `LESSONS.md` 队列**：校验 `1 <= D <= N` 与去重日期数对齐，分类输出慢性强制晋升、急性裁决与观察期条目。

### 3. 配置驱动静态棘轮与测试编排

- **[`core/gov-ratchet.mjs`](./core/gov-ratchet.mjs)** 基于 [`.governance.json`](./.governance.json) 执行 7 组检查：解析器自证测试、`LESSONS.md` 行预算与双轴校验、记忆文档防膨胀布线、`git ls-files -z` 敏感文件与零依赖根校验、版本号与 `Apache-2.0` 许可证一致性、PR `Not run` 契约，以及 CI ↔ Draft Release 门禁对齐与 `pull_request_target` 安全静态审计。
- **[`core/check-runner.mjs`](./core/check-runner.mjs)** 统一编排多语言真解析器预检（`node --check`、`sh -n`、`bash -n`、PowerShell AST、`python -m py_compile`）、**`*-test.mjs` 孤儿测试文件检测**、`--fast` 秒级 pre-commit 门禁与 `--ci` 跨平台过滤。

### 4. 反假绿纪律与 5 个可运行 L3 配方（`recipes/01..05`）

| 配方 | 防护目标 | 核心机制 |
| :--- | :--- | :--- |
| **[`01-generated-artifact-freshness`](./recipes/01-generated-artifact-freshness/README.md)** | 构建产物与源码模块 1:1 对齐，杜绝孤儿文件与巨石文件 | 列表与磁盘精确集合比对、换行拼接缝安全、字节级产物一致性、单文件行数上限 |
| **[`02-numeric-baseline-ratchet`](./recipes/02-numeric-baseline-ratchet/README.md)** | 存量技术债（`TODO`、裸色值、`as any` 等）只降不增 | 基于 [`core/baseline-ratchet.mjs`](./core/baseline-ratchet.mjs)，支持自动提示收紧基线并在报错时拒绝 `--update-baseline` |
| **[`03-symmetric-cleanup-closure`](./recipes/03-symmetric-cleanup-closure/README.md)** | 双端清理/卸载路径覆盖完全一致的运行时资源 | 生产者全覆盖校验 + 严格集合对称 `set(TeardownA) === set(TeardownB)` |
| **[`04-disclosure-inventory-sync`](./recipes/04-disclosure-inventory-sync/README.md)** | 代码中存储键、环境变量、外联域名与安全文档实时同步 | 精确闭包 `found === disclosed ∪ allowlist` + 文档逐字出现校验 |
| **[`05-cross-platform-script-gates`](./recipes/05-cross-platform-script-gates/README.md)** | 跨平台安装/运维脚本通过宿主真解析器与隔离生命周期测试 | `sh -n` / PowerShell `Parser::ParseFile`、文档 CLI 参数对齐、`HOME` + `SKIP_SUPERVISOR` 沙箱测试 |

### 5. 多 Agent 插件与 4 个按需技能（零全局侵入）

同时提供根目录 [`plugin.json`](./plugin.json)（Antigravity）与 [`.claude-plugin/plugin.json`](./.claude-plugin/plugin.json)（Magpie / Claude Code）。**绝不附带全局常驻 `rules/` 或 `hooks.json`**，所有按需工作流通过 4 个 Skill 触发：

- **[`gov-bootstrap`](./skills/gov-bootstrap/SKILL.md)**：在任意新/老仓库初始化或 `--upgrade` 升级治理基线。
- **[`gov-retro`](./skills/gov-retro/SKILL.md)**：运行 `retro-digest.mjs`、更新 `Seen N× / Dd` 并推动 L1 → L2 → L3 晋升。
- **[`gov-verify`](./skills/gov-verify/SKILL.md)**：执行 Red check、Break check、变异自证三查、UI 制造态三件套与对称 `Ran:` / `Not run:` 报告。
- **[`gov-ratchet-author`](./skills/gov-ratchet-author/SKILL.md)**：结合 `recipes/01..05` 将高频踩坑固化为自动化 L3 棘轮测试。

---

## 快速上手

### 方式一：通过 CLI 初始化或无损升级任意仓库

环境要求：**Node.js >= 20** 与 `git`（无需执行 `npm install`）：

```bash
git clone https://github.com/Acfufu/repo-governance-kit.git

# 1. 预览将生成/合并的文件清单（不落盘）
node ./repo-governance-kit/scripts/bootstrap.mjs \
  --target /path/to/your-repo \
  --profile standard \
  --lang zh \
  --dry-run

# 2. 执行初始化（幂等保留已有 AGENTS.md / CLAUDE.md / pre-commit 内容）
node ./repo-governance-kit/scripts/bootstrap.mjs \
  --target /path/to/your-repo \
  --profile standard \
  --lang zh

# 3. 启用本地 pre-commit 钩子并运行秒级门禁
git -C /path/to/your-repo config core.hooksPath .githooks
node /path/to/your-repo/tools/gov/check-runner.mjs --fast

# 4. 后续随时无损升级 tools/gov/*.mjs 与 GOV:START/END 托管块
node ./repo-governance-kit/scripts/bootstrap.mjs \
  --target /path/to/your-repo \
  --upgrade
```

### 方式二：作为多 Agent 按需插件加载

- **经 Magpie Library 统一中转（推荐）：**
  ```bash
  magpie library plugin import /path/to/repo-governance-kit

  # 或仅针对特定项目按需开启：
  magpie library plugin import /path/to/repo-governance-kit agents=none
  magpie library project plugin on /path/to/your-repo repo-governance-kit
  ```
- **Antigravity 原生插件：**
  ```bash
  ln -s /path/to/repo-governance-kit ~/.gemini/config/plugins/repo-governance-kit
  ```

---

## 三档严格度预设（`lite` | `standard` | `strict-oss`）

| 能力 / 产物 | `lite` | `standard`（默认） | `strict-oss` | `--upgrade` 升级行为 |
| :--- | :---: | :---: | :---: | :--- |
| `tools/gov/*.mjs` + `NOTICE` + `LICENSE`（5 个零依赖引擎与 Apache-2.0 声明） | 有 | 有 | 有 | 同步更新为最新版 |
| `.governance.json` | 有 | 有 | 有 | 永不覆盖（保留项目调优） |
| `AGENTS.md` + `CLAUDE.md` | 有 | 有 | 有 | `GOV:START`..`GOV:END` 幂等合并 |
| `LESSONS.md`（<=150 行 + 双轴 `Seen`） | 有 | 有 | 有 | 永不覆盖 |
| `.githooks/pre-commit` | 有 | 有 | 有 | 幂等注入于末尾 `exit 0` 之前 |
| `docs/DECISIONS.md` + `docs/FACTS.md` | 可选 | 有 | 有 | 永不覆盖 |
| `PULL_REQUEST_TEMPLATE.md` + `ci.yml` | 无 | 轻量版 | 严格版（含 AI 披露 + 截图 + `Not run`） | 缺失时创建 |
| `pr-triage.yml`（零 `checkout` PR 自动巡检） | 无 | 可选（`--with-pr-triage`） | 有 | 缺失时创建 |
| `release.yml`（CI 全绿门禁 → Draft Release） | 无 | 无 | 有 | 缺失时创建 |
| `HANDOFF.md` + `CONTRIBUTING.md` / `SECURITY.md` / `CODEOWNERS` | 无 | 可选（`--with-handoff`） | 有 | 缺失时创建 |
| `AGENT-INSTALL.md` | 可选 | 可选 | 可选（`--with-agent-install`） | 缺失时创建 |

---

## 多技术栈自动识别

`bootstrap.mjs --stack auto` 会自动识别目录标记并预填 `.governance.json`：

- **Node / TS**（`package.json`）：启用 `jsRoots` 语法门禁与 `versionSync` 候选配置。
- **Python**（`pyproject.toml` / `setup.py` / `requirements.txt`）：启用 `pythonRoots`（`py_compile`）并将 `pytest` 纳入验证信号正则。
- **Go**（`go.mod`）：识别 `pkg/` / `cmd/` / `src/` 并纳入 `go test` 验证信号。
- **Rust**（`Cargo.toml`）：将 `target/**` 记为 `generatedPaths`，纳入 `cargo test` 验证信号。
- **Swift**（`Package.swift`）：识别 `Sources/` 并纳入 `swift test` 验证信号。

---

## CLI 命令与参数速查

<details>
<summary><strong>展开查看 5 个核心 CLI 的完整参数说明</strong></summary>

- **`scripts/bootstrap.mjs`**：`--target <dir>`、`--profile lite|standard|strict-oss`、`--lang en|zh|bilingual`、`--stack auto|node|python|go|rust|swift|generic`、`--tools-dir <rel>`、`--source-roots a,b`、`--generated-paths a,b`、`--ui-paths a,b`、`--zero-dep`、`--with-decisions`、`--with-facts`、`--with-handoff`、`--with-agent-install`、`--with-pr-triage`、`--upgrade`、`--dry-run`、`--json`。
- **`core/check-runner.mjs`**：`--repo <dir>`、`--config <path>`、`--fast`、`--ci`、`--ci-linux`、`--ci-windows`、`--ci-macos`、`--suite a,b`、`--list`、`--bail`。
- **`core/retro-digest.mjs`**：`--repo <dir>`、`--config <path>`、`--since <ref|date>`、`--days <N>`、`--limit <N>`、`--json`。
- **`core/gov-ratchet.mjs`**：`--repo <dir>`、`--config <path>`、`--json`。
- **`core/baseline-ratchet.mjs`**：`--repo <dir>`、`--baseline <file>`、`--pattern <regex>`、`--flags <flags>`、`--hash-comments`、`--update-baseline`、`--verbose`。

</details>

---

## 常见问题（FAQ）

### 为什么 `repo-governance-kit` 不把所有规则和历史记录都写进 `AGENTS.md` / `CLAUDE.md`？
为了保护 AI 初始上下文窗口。`CLAUDE.md` 只允许 `@`-导入 `@AGENTS.md` 与 `@LESSONS.md`，且 `LESSONS.md` 硬上限为 `150` 行；架构取舍（`docs/DECISIONS.md`）与环境实测（`docs/FACTS.md`）仅通过 `AGENTS.md` 速查表按需读取。

### `Seen N× / Dd` 双轴漏斗是如何运作的？
`N` 记录累计命中次数，`D` 记录跨越的不同日历天数。同一天反复调试仅累加 `N`；只有跨天重复踩坑（`D >= 3`）才判定为**慢性问题**并强制晋升至 `AGENTS.md`（L2）或自动化棘轮（L3）后从 `LESSONS.md` 删除；短时间单日高频（`N >= 3 && D < 3`）仅触发维护者裁决提示，避免误升噪点规则。

### 为什么坚持零外部依赖并内嵌 `tools/gov/`？
工程治理门禁需要在本地 Git Hook、离线环境、跨语言仓库（Python / Go / Rust / Swift）以及 GitHub Actions 中开箱即用。仅使用 Node.js >= 20 标准库意味着零 `npm install`、零锁文件噪音、零第三方依赖供应链风险。

### 在已有手写规范的存量仓库中使用安全吗？
安全。`bootstrap.mjs` 与 `--upgrade` 通过 `GOV:START` .. `GOV:END` 标记块精准合并治理段落，绝不覆盖块外的手写规则，也不会覆盖 `.governance.json`、`LESSONS.md` 或 `docs/DECISIONS.md`。

---

## 自检与贡献

本仓库自身使用 `strict-oss` 预设进行自举治理。修改代码前请先阅读 [AGENTS.md](./AGENTS.md)、[docs/DECISIONS.md](./docs/DECISIONS.md) 与 [CONTRIBUTING.md](./CONTRIBUTING.md)，安全漏洞请遵循 [SECURITY.md](./SECURITY.md) 私密披露：

```bash
git config core.hooksPath .githooks
node core/check-runner.mjs --fast
node core/check-runner.mjs
node core/retro-digest.mjs
```

---

## 署名声明与可选徽章

使用 `bootstrap.mjs` 初始化仓库时，工具会在不覆盖目标仓库根目录 `LICENSE` 的前提下自动完成 Apache-2.0 归属与溯源声明：

- **`tools/gov/NOTICE` 与 `tools/gov/LICENSE`**：随 `tools/gov/*.mjs`（均带 `SPDX-License-Identifier: Apache-2.0` 版权与来源头）一同落盘，直接满足 Apache-2.0 第 4 条再分发声明义务，并在 `--upgrade` 时保持同步。
- **`.governance.json`（`kit` 元数据）与受管区块**：在 `AGENTS.md`、`.githooks/pre-commit`、`CONTRIBUTING.md` 及 `pr-triage.yml` 底部附带轻量溯源链接，且不增加 AI 启动上下文负担。

如果你想在自己项目的 `README.md` 中公开声明采用了本治理套件，可复制以下可选徽章：

```markdown
[![Governance: repo-governance-kit](https://img.shields.io/badge/governance-repo--governance--kit-blue?style=flat-square)](https://github.com/Acfufu/repo-governance-kit)
```

---

## 开源许可

基于 **Apache License 2.0**（`Apache-2.0`）发布，详见 [LICENSE](./LICENSE)、[NOTICE](./NOTICE) 与 [CITATION.cff](./CITATION.cff)。
