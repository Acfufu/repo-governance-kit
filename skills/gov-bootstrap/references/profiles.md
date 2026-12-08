# Governance Profiles & Stack Adaptation

## Profiles Matrix

| Capability / File | `lite` | `standard` | `strict-oss` | Notes |
| :--- | :---: | :---: | :---: | :--- |
| `tools/gov/*.mjs` + `NOTICE` + `LICENSE` (zero-dep Node >= 20 + Apache-2.0 notices) | Yes | Yes | Yes | Upgraded via `--upgrade` |
| `.governance.json` | Yes | Yes | Yes | Never overwritten on `--upgrade` |
| `AGENTS.md` + `CLAUDE.md` | Yes | Yes | Yes | Idempotent `GOV:START/END` merge |
| `LESSONS.md` (<=150 lines, dual-axis `Seen`) | Yes | Yes | Yes | Never overwritten |
| `.githooks/pre-commit` | Yes | Yes | Yes | `# GOV:START/END` idempotent merge |
| `docs/DECISIONS.md` + `docs/FACTS.md` | Optional | Yes | Yes | Enable via `--with-decisions` / `--with-facts` |
| `.github/PULL_REQUEST_TEMPLATE.md` + `ci.yml` | No | Lightweight | Strict | Strict adds AI disclosure + screenshots + `Not run` |
| `.github/workflows/pr-triage.yml` | No | Opt-in | Yes | `pull_request_target` with zero checkout |
| `.github/workflows/release.yml` | No | No | Yes | Draft Release gated on all CI job names |
| `HANDOFF.md` + community files | No | Opt-in | Yes | `CONTRIBUTING.md`, `SECURITY.md`, `CODEOWNERS`, `dependabot.yml` |
| `AGENT-INSTALL.md` | Opt-in | Opt-in | Opt-in | Enable with `--with-agent-install` for CLI/desktop apps |

## Stack Auto-Detection (`--stack auto`)

- **Node/TS** (`package.json`): populates `runner.syntax.jsRoots` and `versionSync.source` candidate.
- **Python** (`pyproject.toml` / `setup.py` / `requirements.txt`): populates `runner.syntax.pythonRoots` (`py_compile`) and adds `pytest` to `verifySignalRegex`.
- **Go** (`go.mod`): adds `go test` to `verifySignalRegex`, detects `pkg/`/`cmd/`/`src/`.
- **Rust** (`Cargo.toml`): adds `cargo test` to `verifySignalRegex`, adds `target/**` to `generatedPaths`.
- **Swift** (`Package.swift`): detects `Sources/`, adds `swift test` to `verifySignalRegex`.
