# Contributing to repo-governance-kit

Please read [AGENTS.md](./AGENTS.md) and [docs/DECISIONS.md](./docs/DECISIONS.md) before proposing changes.

## Requirements

- **Zero npm dependencies**: Keep `core/`, `scripts/`, `recipes/`, and `tests/` pure Node.js >= 20 standard library.
- **Apache-2.0 clean-room**: Do not copy code from GPL-only projects or external repositories.
- **Verify locally**:
  ```bash
  git config core.hooksPath .githooks
  node core/check-runner.mjs --fast
  node core/check-runner.mjs
  ```
- Report both `Ran:` and `Not run:` in every PR, along with Red/Break check evidence where applicable.
