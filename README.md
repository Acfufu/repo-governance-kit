<div align="center">

# repo-governance-kit

**Zero-dependency AI engineering governance toolkit, 4-tier repository memory architecture, static ratchet engine, and multi-agent skill bundle.**

[![License: Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-blue.svg?style=flat-square)](./LICENSE)
[![Node.js >= 20](https://img.shields.io/badge/Node.js-%3E%3D%2020%20stdlib%20only-339933?style=flat-square&logo=node.js&logoColor=white)](./core/check-runner.mjs)
[![Dependencies: Zero](https://img.shields.io/badge/npm%20dependencies-0-brightgreen?style=flat-square)](#why-zero-npm-dependencies-and-vendored-toolsgov-scripts)
[![Version: 0.1.0](https://img.shields.io/badge/version-0.1.0-informational?style=flat-square)](./CHANGELOG.md)
[![Stacks](https://img.shields.io/badge/Stacks-Node%20%7C%20Python%20%7C%20Go%20%7C%20Rust%20%7C%20Swift-6e5494?style=flat-square)](#multi-stack-auto-detection)
[![Agents](https://img.shields.io/badge/Agents-Antigravity%20%7C%20Claude%20Code%20%7C%20Magpie-ff6b35?style=flat-square)](#5-multi-agent-plugin--4-on-demand-skills)

[English](./README.md) · [简体中文](./README.zh-CN.md) · [Architecture Decisions](./docs/DECISIONS.md) · [Recipes](./recipes/01-generated-artifact-freshness/README.md) · [Changelog](./CHANGELOG.md)

</div>

---

**`repo-governance-kit`** is a clean-room, Apache-2.0 open-source engineering governance toolkit for AI-assisted repositories. It gives human maintainers and coding agents (Antigravity, Claude Code, Codex, Cursor, and Magpie) a reproducible contract for **bounded context memory (`AGENTS.md`, `CLAUDE.md`, `LESSONS.md`)**, **objective git retrospectives (`retro-digest.mjs`)**, **anti-false-green verification (`Red` / `Break` checks & `Ran:` / `Not run:` reporting)**, and **zero-dependency CI/pre-commit ratchets (`gov-ratchet.mjs`, `check-runner.mjs`)** across **Node.js/TypeScript, Python, Go, Rust, and Swift** codebases.

> [!NOTE]
> **Built for offline & CI reliability:** Every core script runs on **Node.js >= 20 standard library only**—zero `package.json`, zero `node_modules`, and zero supply-chain install steps. Bootstrapped repositories vendor scripts into `tools/gov/` and upgrade idempotently without overwriting human-authored prose.

## Table of Contents

- [Why `repo-governance-kit`?](#why-repo-governance-kit)
- [Architecture Overview](#architecture-overview)
- [Core Capabilities](#core-capabilities)
  - [1. 4-Tier Context-Budgeted Memory](#1-4-tier-context-budgeted-memory)
  - [2. Dual-Axis `Seen` Funnel & Read-Only Retrospective](#2-dual-axis-seen-funnel--read-only-retrospective)
  - [3. Configuration-Driven Static Ratchet & Check Runner](#3-configuration-driven-static-ratchet--check-runner)
  - [4. Anti-False-Green Verification & 5 L3 Ratchet Recipes](#4-anti-false-green-verification--5-l3-ratchet-recipes)
  - [5. Multi-Agent Plugin & 4 On-Demand Skills](#5-multi-agent-plugin--4-on-demand-skills)
- [Quick Start](#quick-start)
- [Three Strictness Profiles (`lite` | `standard` | `strict-oss`)](#three-strictness-profiles-lite--standard--strict-oss)
- [Multi-Stack Auto-Detection](#multi-stack-auto-detection)
- [CLI Reference & `.governance.json`](#cli-reference--governancejson)
- [Repository Layout](#repository-layout)
- [Frequently Asked Questions (FAQ)](#frequently-asked-questions-faq)
- [Self-Verification & Contributing](#self-verification--contributing)
- [Attribution and Optional Badge](#attribution-and-optional-badge)
- [License](#license)

---

## Why `repo-governance-kit`?

AI coding assistants fail in predictable, recurring ways when repository rules are either too vague (prose checklists ignored under context pressure) or too bloated (monolithic instruction files that crowd out actual code in the initial context window).

| Common AI-Repo Failure Mode | How `repo-governance-kit` Prevents It | Mechanical Enforcement |
| :--- | :--- | :--- |
| **Instruction file bloat** (`CLAUDE.md` / `AGENTS.md` eating thousands of tokens on startup) | Separates slim startup rules from `docs/DECISIONS.md` and `docs/FACTS.md` | `gov-ratchet.mjs` rejects `CLAUDE.md` `@`-importing heavy docs and caps `LESSONS.md` at `150` lines |
| **Repeated mistakes across sessions** without systematic escalation | Dual-axis `Seen N× / Dd (dates)` tracking distinguishes chronic (`D >= 3`) from acute (`N >= 3, D < 3`) patterns | `retro-digest.mjs` emits promotion queues; `gov-ratchet.mjs` enforces valid `Seen` metadata |
| **False-green verification** (tests pass without exercising the bug, or omitted untested areas) | Enforces **Red checks**, **Break checks**, **3-step mutation checks**, and symmetric `Ran:` / `Not run:` reporting | `retro-digest.mjs` audits commits; `pr-triage.yml` enforces `Not run:` disclosures on PRs |
| **Unregistered orphan tests** & hand-edited build artifacts | Manifest-to-disk 1:1 checks and build freshness verification | `check-runner.mjs` fails on unregistered `*-test.mjs` files; Recipe `01` catches bundle drift |
| **`pull_request_target` security risks** on public OSS repositories | API-only PR triage (`no actions/checkout`, no `${{ ... }}` untrusted string interpolation) + CI-gated Draft Releases | `gov-ratchet.mjs` statically audits `.github/workflows/pr-triage.yml` and `release.yml` |
| **Destructive overwriting during adoption** on existing repos | Idempotent `GOV:START` .. `GOV:END` managed blocks preserve all human-written rules and hooks | `scripts/bootstrap.mjs --upgrade` updates scripts & marked blocks while leaving `.governance.json` untouched |

---

## Architecture Overview

```mermaid
flowchart LR
    Boot["bootstrap.mjs (--profile / --lang / --upgrade)"] --> Mem["4-Tier Memory Docs"]
    Boot --> Tools["tools/gov/*.mjs (0 npm deps)"]
    Boot --> Hooks[".githooks/pre-commit"]
    Boot --> GH[".github/workflows (CI, Triage, Draft Release)"]

    subgraph Mem["Context-Budgeted Memory"]
        CLAUDE["CLAUDE.md (@AGENTS + @LESSONS)"]
        AGENTS["AGENTS.md (Invariants + Lookup)"]
        LESSONS["LESSONS.md (<= 150 lines, Seen N× / Dd)"]
        HEAVY["On-Demand: DECISIONS.md, FACTS.md, HANDOFF.md"]
    end

    Tools --> Runner["check-runner.mjs (--fast / --ci)"]
    Tools --> Ratchet["gov-ratchet.mjs (7 Static Gates)"]
    Tools --> Retro["retro-digest.mjs (Read-Only Git Audit)"]
    Runner --> Ratchet
    Hooks --> Runner
```

### 3-Tier Lesson Promotion Funnel (`L1 -> L2 -> L3`)

Instead of letting `LESSONS.md` grow forever, recurring mistakes flow through an explicit graduation pipeline:

```mermaid
flowchart TD
    L1["L1: LESSONS.md Active Entry — Seen N× / Dd (YYYY-MM-DD, ...)"]
    L1 -->|"Same-day hit: N+1"| L1
    L1 -->|"New day hit: N+1, D+1"| Check{"D >= 3 or N >= 3?"}
    Check -->|"Chronic: D >= 3 distinct days"| Promote["Mandatory Graduation"]
    Check -->|"Acute: N >= 3 hits in < 3 days"| Review["Maintainer Review Hint"]
    Check -->|"D = 2"| Watch["Watchlist"]
    Promote -->|"Architectural / workflow rule"| L2["L2: Promote to AGENTS.md"]
    Promote -->|"Decidable by regex / AST / test"| L3["L3: Promote to gov-ratchet / recipes/01..05"]
    L2 --> Retire["Remove Entry from LESSONS.md (Stay <= 150 lines)"]
    L3 --> Retire
```

---

## Core Capabilities

### 1. 4-Tier Context-Budgeted Memory

Every governed repository separates knowledge by **read frequency** and **authority**:

| Document | Authority & Role | Initial Context Loading | Guardrail |
| :--- | :--- | :--- | :--- |
| **[`AGENTS.md`](./AGENTS.md)** | Single source of truth for invariants, governance commands, and domain lookup routing | Loaded at startup | Managed governance block inside `<!-- GOV:START -->` .. `<!-- GOV:END -->`; user prose outside markers is never overwritten |
| **[`CLAUDE.md`](./CLAUDE.md)** | Thin compatibility pointer for Claude Code and `@`-import tools | Imports `@AGENTS.md` and `@LESSONS.md` only | Verified **not** to `@`-import heavy docs (`DECISIONS.md`, `FACTS.md`) |
| **[`LESSONS.md`](./LESSONS.md)** | Active failure modes, root-cause guardrails, and `Done right:` pointers | Loaded at startup | Hard cap **`<= 150` lines** (`HINT` warning at `>= 135` lines); requires dual-axis `Seen N× / Dd` metadata |
| **[`docs/DECISIONS.md`](./docs/DECISIONS.md)** | Human sovereignty ledger (finalized choices **and** rejected alternatives) | Loaded on demand via lookup | Protects deliberate product/architecture decisions against accidental AI reversal |
| **`docs/FACTS.md`** | Objective runtime, compiler, OS, and external dependency measurements | Loaded on demand via lookup | Keeps empirical trivia out of `LESSONS.md` |
| **[`HANDOFF.md`](./HANDOFF.md)** | Living baseline, next priorities, and open technical debt (`strict-oss` / opt-in) | Loaded on demand | Fast multi-session continuity without cluttering rules |

### 2. Dual-Axis `Seen` Funnel & Read-Only Retrospective

Run `node core/retro-digest.mjs` (or `node tools/gov/retro-digest.mjs` in bootstrapped repos) at any time. It never modifies files and inspects git history since the last `LESSONS.md` update (or `--days N` / `--since <ref>`):

- **Same-scope rework clusters (`<= 72h`)**: Detects `fix(scope)` commits landing shortly after `feat/fix/perf(scope)` commits.
- **Multi-fix source hotspots**: Highlights non-doc, non-generated files patched repeatedly (`>= 2` fix commits) so they receive an invariant test or cleaner seam.
- **Verification & `Not run:` audit**: Flags source-modifying commits lacking verification signals or omitting an explicit `Not run:` disclosure (supports English and Chinese keywords).
- **Dual-axis `LESSONS.md` classification**: Validates `1 <= D <= N` and `D === unique date count`, surfacing `chronic` (`D >= 3`), `acute` (`N >= 3 && D < 3`), and `watchlist` (`D = 2`) queues.

### 3. Configuration-Driven Static Ratchet & Check Runner

- **[`core/gov-ratchet.mjs`](./core/gov-ratchet.mjs)** executes 7 deterministic gate sections driven by [`.governance.json`](./.governance.json):
  1. Built-in synthetic self-tests (ensuring the parser and security checks cannot silently regress).
  2. `LESSONS.md` line cap (`<= 150`), headroom hint (`>= 135`), and `Seen N× / Dd` consistency.
  3. Memory wiring & initial-context-budget protection across `AGENTS.md`, `CLAUDE.md`, and `docs/DECISIONS.md`.
  4. Tracked-file hygiene via `git ls-files -z` (blocks `.env`, `*.key`, `*.pem`, `*.p12`, `*.sqlite*`, `*.log`, enforces zero-dependency roots, and checks required community files).
  5. Cross-file version and SPDX license alignment (`Apache-2.0` / `MIT` / `GPL-3.0`).
  6. PR template & `pr-triage.yml` explicit `Not run` contract verification.
  7. CI ↔ Draft Release job-name alignment and GitHub Actions security invariants (`pull_request_target` with **zero checkout** and **zero `${{ ... }}` PR string interpolation**).
- **[`core/check-runner.mjs`](./core/check-runner.mjs)** unifies syntax pre-checks (`node --check`, `sh -n`, `bash -n`, PowerShell AST parser, `python -m py_compile`), **orphan `*-test.mjs` manifest detection**, `--fast` sub-second pre-commit gating, and OS-aware `--ci` execution.

### 4. Anti-False-Green Verification & 5 L3 Ratchet Recipes

All verification discipline is codified in [`skills/gov-verify/SKILL.md`](./skills/gov-verify/SKILL.md) and backed by 5 runnable L3 recipes in [`recipes/`](./recipes/01-generated-artifact-freshness/README.md):

| Recipe | Invariant Enforced | Core Pattern |
| :--- | :--- | :--- |
| **[`01-generated-artifact-freshness`](./recipes/01-generated-artifact-freshness/README.md)** | Generated bundles/SDKs match modular sources 1:1 with no orphan files or monoliths | Manifest == disk set, trailing-newline seam check, byte-identical freshness, module line cap |
| **[`02-numeric-baseline-ratchet`](./recipes/02-numeric-baseline-ratchet/README.md)** | Freeze legacy debt (`TODO`, hardcoded hex colors, unsafe casts) at `actual <= baseline` | Powered by [`core/baseline-ratchet.mjs`](./core/baseline-ratchet.mjs); emits tighten hints, refuses `--update-baseline` when failures exist |
| **[`03-symmetric-cleanup-closure`](./recipes/03-symmetric-cleanup-closure/README.md)** | Two separate teardown/unmount paths handle the exact same set of runtime IDs | Producer coverage + strict set equality `set(TeardownA) === set(TeardownB)` |
| **[`04-disclosure-inventory-sync`](./recipes/04-disclosure-inventory-sync/README.md)** | Client storage keys, env vars, or external hosts in code match `SECURITY.md` / `README.md` | Exact inventory closure `found === disclosed ∪ allowlist` + verbatim doc check |
| **[`05-cross-platform-script-gates`](./recipes/05-cross-platform-script-gates/README.md)** | Install/CLI scripts pass real host parsers and isolated temp-dir lifecycle tests | `sh -n` / PowerShell `Parser::ParseFile`, doc-to-CLI flag parity, `HOME` + `SKIP_SUPERVISOR` sandbox |

### 5. Multi-Agent Plugin & 4 On-Demand Skills

Ships dual plugin manifests ([`plugin.json`](./plugin.json) for Antigravity and [`.claude-plugin/plugin.json`](./.claude-plugin/plugin.json) for Claude Code / Magpie) with **zero always-on global `rules/` or `hooks.json`** (persistent rules belong inside each governed repository's `AGENTS.md`):

| Skill | Purpose | Trigger Scenarios |
| :--- | :--- | :--- |
| **[`gov-bootstrap`](./skills/gov-bootstrap/SKILL.md)** | Initialize or idempotently upgrade governance in any repo | *"Set up repo governance"*, *"Bootstrap AGENTS.md/LESSONS.md"*, *"Upgrade tools/gov"* |
| **[`gov-retro`](./skills/gov-retro/SKILL.md)** | Run `retro-digest.mjs`, update `Seen N× / Dd`, execute L1 → L2 → L3 promotions | *"Run a retro"*, *"Review rework patterns"*, *"Update LESSONS.md"* |
| **[`gov-verify`](./skills/gov-verify/SKILL.md)** | Red checks, Break checks, 3-step mutation checks, manufactured-state UI rules, `Ran:` / `Not run:` reporting | Before declaring any bug fix, security guard, or UI test complete |
| **[`gov-ratchet-author`](./skills/gov-ratchet-author/SKILL.md)** | Convert recurring prose lessons into mechanical checks using `recipes/01..05` | *"Promote chronic lesson to static check"*, *"Author a ratchet"* |

---

## Quick Start

### Option A: Bootstrap Any Repository via CLI

Requires **Node.js >= 20** and `git`. Clone `repo-governance-kit` once, then bootstrap any number of target repositories:

```bash
git clone https://github.com/Acfufu/repo-governance-kit.git

# 1. Preview planned files and merges (non-destructive dry run)
node ./repo-governance-kit/scripts/bootstrap.mjs \
  --target /path/to/your-repo \
  --profile standard \
  --lang en \
  --dry-run

# 2. Initialize governance (preserves existing AGENTS.md / CLAUDE.md / hooks via GOV markers)
node ./repo-governance-kit/scripts/bootstrap.mjs \
  --target /path/to/your-repo \
  --profile standard \
  --lang en

# 3. Enable local pre-commit hook and run sub-second verification
git -C /path/to/your-repo config core.hooksPath .githooks
node /path/to/your-repo/tools/gov/check-runner.mjs --fast

# 4. Run a read-only engineering retrospective anytime
node /path/to/your-repo/tools/gov/retro-digest.mjs
```

> [!TIP]
> **Upgrading later without losing custom rules:** Re-run with `--upgrade` to refresh vendored `tools/gov/*.mjs` scripts and `GOV:START` .. `GOV:END` blocks while keeping `.governance.json`, `LESSONS.md`, `docs/DECISIONS.md`, and your own `AGENTS.md` prose intact:
> ```bash
> node /path/to/repo-governance-kit/scripts/bootstrap.mjs --target /path/to/your-repo --upgrade
> ```

### Option B: Load as an On-Demand Multi-Agent Plugin

- **Magpie Library Hub (Cross-Agent Router — Recommended):**
  ```bash
  # Make all 4 gov-* skills available across supported agents
  magpie library plugin import /path/to/repo-governance-kit

  # Or target a specific repository only:
  magpie library plugin import /path/to/repo-governance-kit agents=none
  magpie library project plugin on /path/to/your-repo repo-governance-kit
  ```
- **Antigravity Native Plugin:**
  ```bash
  ln -s /path/to/repo-governance-kit ~/.gemini/config/plugins/repo-governance-kit
  ```

---

## Three Strictness Profiles (`lite` | `standard` | `strict-oss`)

| Capability / Generated File | `lite` | `standard` (Default) | `strict-oss` | Upgrade Behavior (`--upgrade`) |
| :--- | :---: | :---: | :---: | :--- |
| `tools/gov/*.mjs` + `NOTICE` + `LICENSE` (5 zero-dep engines + Apache-2.0 notices) | Yes | Yes | Yes | Overwritten cleanly with latest kit version |
| `.governance.json` | Yes | Yes | Yes | Never overwritten (preserves local tuning) |
| `AGENTS.md` + `CLAUDE.md` | Yes | Yes | Yes | Idempotent `<!-- GOV:START -->` .. `<!-- GOV:END -->` merge |
| `LESSONS.md` (`<= 150` lines, dual-axis `Seen`) | Yes | Yes | Yes | Never overwritten |
| `.githooks/pre-commit` (read-only hygiene + `--fast`) | Yes | Yes | Yes | Idempotent `# GOV:START` .. `# GOV:END` merge before `exit 0` |
| `docs/DECISIONS.md` + `docs/FACTS.md` | Opt-in | Yes | Yes | Never overwritten |
| `.github/PULL_REQUEST_TEMPLATE.md` + `ci.yml` | No | Lightweight | Strict (AI disclosure + UI screenshots + `Not run`) | Created if missing |
| `.github/workflows/pr-triage.yml` (`pull_request_target`, 0 checkout) | No | Opt-in (`--with-pr-triage`) | Yes | Created if missing |
| `.github/workflows/release.yml` (CI-gated Draft Release) | No | No | Yes | Created if missing |
| `HANDOFF.md` + `CONTRIBUTING.md`, `SECURITY.md`, `CODEOWNERS`, `dependabot.yml` | No | Opt-in (`--with-handoff`) | Yes | Created if missing |
| `AGENT-INSTALL.md` | Opt-in | Opt-in | Opt-in (`--with-agent-install`) | Created if missing |

---

## Multi-Stack Auto-Detection

`bootstrap.mjs --stack auto` inspects repository markers and pre-populates `.governance.json` automatically:

| Stack | Detection Markers | Auto-Configured Governance Defaults |
| :--- | :--- | :--- |
| **Node.js / TypeScript** | `package.json`, `src/`, `app/` | Populates `runner.syntax.jsRoots` (`node --check`) and `versionSync` candidate for `package.json` |
| **Python** | `pyproject.toml`, `setup.py`, `requirements.txt` | Populates `runner.syntax.pythonRoots` (`py_compile`), adds `pytest` to `verifySignalRegex`, `versionSync` candidate for `pyproject.toml` |
| **Go** | `go.mod` | Detects `pkg/` / `cmd/` / `src/` roots and adds `go test` to `verifySignalRegex` |
| **Rust** | `Cargo.toml` | Adds `target/**` to `generatedPaths`, `cargo test` to `verifySignalRegex`, `versionSync` candidate for `Cargo.toml` |
| **Swift** | `Package.swift` | Detects `Sources/` root and adds `swift test` to `verifySignalRegex` |
| **Polyglot / Generic** | Custom or mixed layout | Override via `--source-roots`, `--generated-paths`, `--ui-paths`, `--zero-dep` |

---

## CLI Reference & `.governance.json`

<details>
<summary><strong>Click to expand all CLI flags (`bootstrap.mjs`, `check-runner.mjs`, `retro-digest.mjs`, `gov-ratchet.mjs`, `baseline-ratchet.mjs`)</strong></summary>

### `scripts/bootstrap.mjs`
```text
--target <dir>            Target repository root (default: cwd)
--profile <p>             lite | standard | strict-oss (default: standard)
--lang <l>                en | zh | bilingual (default: en)
--stack <s>               auto | node | python | go | rust | swift | generic
--tools-dir <rel>         Where to vendor zero-dep core scripts (default: tools/gov)
--source-roots a,b        Override detected source roots
--generated-paths a,b     Override detected generated paths
--ui-paths a,b            Override detected UI paths
--zero-dep                Enforce zero npm manifests inside sourceRoots
--with-decisions          Force include docs/DECISIONS.md
--with-facts              Force include docs/FACTS.md
--with-handoff            Force include HANDOFF.md
--with-agent-install      Include AGENT-INSTALL.md installation contract
--with-pr-triage          Include strict PR template + pr-triage.yml
--upgrade                 Upgrade vendored core scripts and GOV:START/END blocks
--dry-run                 Preview planned operations without writing files
--json                    Emit JSON operation report
```

### `core/check-runner.mjs` (or `tools/gov/check-runner.mjs`)
```text
--repo <dir>     Target repository root (default: cwd)
--config <path>  Path to .governance.json
--fast           Run syntax checks + orphan manifest check + fast suites only
--ci             Auto-select CI profile for current OS
--ci-linux       Run Linux CI suites (platform: "all")
--ci-windows     Run Windows CI suites (platform: "all")
--ci-macos       Run macOS CI suites (platform: "macos" or "all")
--suite a,b      Run specific suite(s) by id or filename
--list           List registered suites
--bail           Stop on first failure
```

### `core/retro-digest.mjs`
```text
--repo <dir>        Target repository root (default: cwd)
--config <path>     Path to .governance.json
--since <ref|date>  Inspect commits after git ref or date
--days <N>          Inspect commits from the last N days
--limit <N>         Maximum commits to inspect (default: 120)
--json              Emit structured JSON report
```

### `core/gov-ratchet.mjs`
```text
--repo <dir>     Target repository root (default: cwd)
--config <path>  Path to .governance.json
--json           Emit structured JSON check report
```

### `core/baseline-ratchet.mjs`
```text
--repo <dir>         Repository root (default: cwd)
--baseline <file>    Path to baseline JSON file ({ schemaVersion: 1, files: { path: maxCount } })
--pattern <regex>    Regex pattern to count across tracked files
--flags <flags>      Regex flags (default: g)
--hash-comments      Also strip `# ...` comments
--update-baseline    Persist lowered counts only when all checks pass
--verbose            Print matched lines
```

</details>

## Repository Layout

<details>
<summary><strong>Click to expand repository directory layout</strong></summary>

```text
repo-governance-kit/
├── .claude-plugin/plugin.json   # Magpie / Claude Code plugin manifest
├── plugin.json                  # Antigravity plugin manifest
├── .governance.json             # Dogfooded strict-oss configuration for this repo
├── AGENTS.md / CLAUDE.md        # Authoritative invariants & thin compatibility pointer
├── LESSONS.md / HANDOFF.md      # Active mistakes (<=150 lines) & living handoff card
├── docs/DECISIONS.md            # Settled architecture & design ledger (Q1..Q11)
├── core/
│   ├── config.mjs               # Schema defaults, path globs, config loader
│   ├── baseline-ratchet.mjs     # Generic numeric debt ceiling engine
│   ├── retro-digest.mjs         # Read-only git rework, hotspot & Seen audit
│   ├── gov-ratchet.mjs          # 7-section static governance & workflow security ratchet
│   └── check-runner.mjs         # Unified test/syntax/orphan orchestrator
├── scripts/
│   └── bootstrap.mjs            # Non-destructive initializer & --upgrade engine
├── recipes/01..05/              # 5 runnable L3 ratchet blueprints + examples
├── skills/gov-*/                # 4 on-demand agent skills + reference guides
├── templates/                   # Localized memory, hook & GitHub workflow templates
└── tests/                       # Self-contained unit & sandbox E2E test suites
```

</details>

---

## Frequently Asked Questions (FAQ)

### How does `repo-governance-kit` prevent `AGENTS.md` and `CLAUDE.md` from bloating AI context windows?
It enforces a strict 4-tier split in both templates and static checks (`gov-ratchet.mjs`): `CLAUDE.md` may only `@`-import `@AGENTS.md` and `@LESSONS.md`, while `LESSONS.md` is hard-capped at `150` lines (emitting a warning hint at `135` lines). Detailed architecture trade-offs live in `docs/DECISIONS.md` and empirical runtime quirks live in `docs/FACTS.md`, fetched on demand via the domain lookup table in `AGENTS.md`.

### What is the dual-axis `Seen N× / Dd` rule and how does L1 → L2 → L3 promotion work?
Every entry in `LESSONS.md` tracks both total occurrences (`N`) and distinct calendar days (`D`), e.g. `Seen 3× / 3d (2026-12-01, 2026-12-04, 2026-12-08)`. Same-day retries increment `N` only; new-day recurrences increment both `N` and `D`. When `D >= 3` (**chronic**), the rule must graduate into `AGENTS.md` (L2) or an automated check/ratchet (L3) and be removed from `LESSONS.md`. When `N >= 3` across `< 3` days (**acute**), `retro-digest.mjs` surfaces a maintainer review hint instead of auto-promoting noisy single-session retries.

### Is `repo-governance-kit` safe for existing ("brownfield") repositories?
Yes. Running `bootstrap.mjs` on an existing repository never overwrites `.governance.json`, `LESSONS.md`, `docs/DECISIONS.md`, or human-authored prose. Managed blocks inside `AGENTS.md` (`<!-- GOV:START -->` .. `<!-- GOV:END -->`), `CLAUDE.md`, and `.githooks/pre-commit` (`# GOV:START` .. `# GOV:END` inserted before any trailing `exit 0`) are merged idempotently so repeated `--upgrade` runs stay byte-clean outside the managed markers.

### How does `pr-triage.yml` avoid `pull_request_target` security vulnerabilities?
In `strict-oss` (and `--with-pr-triage`), `.github/workflows/pr-triage.yml` gives first-time fork PRs instant feedback without risking secret exposure or arbitrary code execution: `gov-ratchet.mjs` verifies that `pr-triage.yml` **never** calls `actions/checkout`, **never** interpolates untrusted PR fields (`title`, `body`, `head_ref`) inside `${{ ... }}` shell expressions, and declares minimal permissions without `contents: write`. All triage logic runs purely via the GitHub REST API inside `actions/github-script`.

### What is anti-false-green verification (`Red` / `Break` checks and `Ran:` / `Not run:`)?
Green test output is meaningless if assertions never exercised the failure path. `gov-verify` requires: (1) a **Red check** proving a bug-fix test fails specifically on the unfixed behavior; (2) a **Break check** for high-risk security, lifecycle, or cache guards; (3) **3-step mutation self-verification** (`grep` the sentinel edit, check predicate direction, restore and verify parity); and (4) **symmetric `Ran:` / `Not run:` reporting** so untested surfaces are explicitly disclosed rather than silently omitted.

### Why zero npm dependencies and vendored `tools/gov/` scripts?
Governance checks must run identically in developer hooks, air-gapped environments, polyglot repos (Python, Go, Rust, Swift), and GitHub Actions without `npm install`, lockfile churn, or Node dependency vulnerabilities. Vendoring 5 pure Node.js `>= 20` standard-library files under `tools/gov/` makes each repository self-contained while remaining upgradeable via `bootstrap.mjs --upgrade`.

---

## Self-Verification & Contributing

`repo-governance-kit` dogfoods its own `strict-oss` profile. Before opening a PR, please read [AGENTS.md](./AGENTS.md), [docs/DECISIONS.md](./docs/DECISIONS.md), and [CONTRIBUTING.md](./CONTRIBUTING.md), and run:

```bash
# 1. Enable pre-commit hook (once per clone)
git config core.hooksPath .githooks

# 2. Sub-second syntax, orphan detection, static ratchet & fast unit suites
node core/check-runner.mjs --fast

# 3. Full offline suite including 3-profile / 3-language sandbox bootstrap E2E
node core/check-runner.mjs

# 4. Read-only retrospective audit
node core/retro-digest.mjs
```

> [!IMPORTANT]
> Report security issues privately via [SECURITY.md](./SECURITY.md). All PRs modifying `core/`, `scripts/`, `recipes/`, `skills/`, or `templates/` must explicitly list both `Ran:` and `Not run:` (`None` if fully covered).

---

## Attribution and Optional Badge

When you bootstrap a repository with `repo-governance-kit`, attribution is handled automatically without touching your project's root `LICENSE`:

- **`tools/gov/NOTICE` & `tools/gov/LICENSE`**: Vendored alongside `tools/gov/*.mjs` (with `SPDX-License-Identifier: Apache-2.0` file headers) so downstream redistributions comply with Apache-2.0 Section 4 out of the box.
- **`.governance.json` (`kit` metadata)** & managed `GOV:START` / `GOV:END` blocks (`AGENTS.md`, `.githooks/pre-commit`, `CONTRIBUTING.md`, `pr-triage.yml`): Carry lightweight links back to this repository without inflating AI startup context.

If you would like to publicly show that your repository uses this toolkit, you can add this optional badge to your `README.md`:

```markdown
[![Governance: repo-governance-kit](https://img.shields.io/badge/governance-repo--governance--kit-blue?style=flat-square)](https://github.com/Acfufu/repo-governance-kit)
```

---

## License

Licensed under the **Apache License 2.0** (`Apache-2.0`). See [LICENSE](./LICENSE), [NOTICE](./NOTICE), and [CITATION.cff](./CITATION.cff) for full copyright, attribution, and citation details.
